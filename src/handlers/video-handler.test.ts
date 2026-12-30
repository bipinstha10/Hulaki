import { randomBytes } from "node:crypto";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, expect, test } from "vitest";
import { buildApp } from "../app.js";
import { SESSION_COOKIE } from "../constants/auth.js";
import { MESSAGES } from "../constants/messages.js";
import type { VideoRepository } from "../interfaces/video-repository.js";
import { DiskMediaStorage } from "../repositories/disk-media-storage.js";
import { PostgresSessionRepository } from "../repositories/postgres-session-repository.js";
import { PostgresVideoRepository } from "../repositories/postgres-video-repository.js";
import { AuthService } from "../services/auth-service.js";
import { VideoService } from "../services/video-service.js";
import { connectToTestDatabase } from "../testing/database.js";

const owner = { username: "owner", password: "a-long-test-password" };
const MAX_TEST_BYTES = 6 * 1024 * 1024;
const sameSite = { "sec-fetch-site": "same-origin" };

const { pool, database } = connectToTestDatabase();
const videos = new PostgresVideoRepository(database);
let app: FastifyInstance;
let mediaDir: string;
let token: string;

beforeAll(async () => {
  const authService = new AuthService(owner, new PostgresSessionRepository(database));

  mediaDir = await mkdtemp(path.join(tmpdir(), "hulaki-test-"));
  token = (await authService.signIn(owner))!;
  app = await buildApp({
    authService,
    videoService: new VideoService(new DiskMediaStorage(mediaDir), videos, MAX_TEST_BYTES),
    username: owner.username,
    secureCookie: false,
  });
});

afterAll(async () => {
  await app.close();
  await pool.end();
  await rm(mediaDir, { recursive: true });
});

function upload(form: FormData, cookies = { [SESSION_COOKIE]: token }) {
  return app.inject({ method: "POST", url: "/api/videos", payload: form, headers: sameSite, cookies });
}

const details = { story: "एउटा सानो कथा", language: "both" };

function videoForm(
  content: Uint8Array<ArrayBuffer>,
  name = "My Story.MP4",
  fields: Record<string, string> = details,
) {
  const form = new FormData();

  for (const [field, value] of Object.entries(fields)) {
    form.append(field, value);
  }

  form.append("video", new Blob([content]), name);

  return form;
}

test("an uploaded video is saved complete under a new name", async () => {
  const content = new Uint8Array(randomBytes(5 * 1024 * 1024));
  const response = await upload(videoForm(content));
  const { storedName, size } = response.json();

  expect(response.statusCode).toBe(201);
  expect(size).toBe(content.length);
  expect(storedName).toMatch(/^[0-9a-f-]{36}\.mp4$/);
  expect((await readFile(path.join(mediaDir, storedName))).equals(content)).toBe(true);
});

test("a form without a file is rejected", async () => {
  const form = new FormData();

  form.append("note", "no file here");

  expect((await upload(form)).statusCode).toBe(400);
});

test("a signed-out upload is rejected and saves nothing", async () => {
  const before = await readdir(mediaDir);
  const response = await upload(videoForm(new Uint8Array(10)), { [SESSION_COOKIE]: "made-up" });

  expect(response.statusCode).toBe(401);
  expect(await readdir(mediaDir)).toEqual(before);
});

test.each(["notes.txt", "video.avi", "video.mp4.exe", "video"])(
  "%s is rejected and leaves no file",
  async (name) => {
    const before = await readdir(mediaDir);
    const response = await upload(videoForm(new Uint8Array(10), name));

    expect(response.statusCode).toBe(415);
    expect(response.json()).toEqual({ error: MESSAGES.unsupportedVideo });
    expect(await readdir(mediaDir)).toEqual(before);
  },
);

test("a video over the limit is rejected and leaves no file", async () => {
  const before = await readdir(mediaDir);
  const response = await upload(videoForm(new Uint8Array(MAX_TEST_BYTES + 1)));

  expect(response.statusCode).toBe(413);
  expect(response.json()).toEqual({ error: MESSAGES.videoTooLarge });
  expect(await readdir(mediaDir)).toEqual(before);
});

test("a video of exactly the limit is accepted", async () => {
  const response = await upload(videoForm(new Uint8Array(MAX_TEST_BYTES)));

  expect(response.statusCode).toBe(201);
});

test("an upload that stops halfway leaves no file", async () => {
  const before = await readdir(mediaDir);
  const interrupted = Readable.from(
    (async function* () {
      yield Buffer.alloc(1024);
      throw new Error("connection lost");
    })(),
  );
  const save = new DiskMediaStorage(mediaDir).save(interrupted, ".mp4", MAX_TEST_BYTES);

  await expect(save).rejects.toThrow("connection lost");
  expect(await readdir(mediaDir)).toEqual(before);
});

test("an upload saves one video with three pending posts", async () => {
  const response = await upload(videoForm(new Uint8Array(10)));
  const saved = await videos.findById(response.json().id);

  expect(saved).toMatchObject({ ...details, originalName: "My Story.MP4", size: 10 });
  expect(saved?.posts.map((post) => [post.service, post.status]).sort()).toEqual([
    ["instagram", "pending"],
    ["tiktok", "pending"],
    ["youtube", "pending"],
  ]);
});

test.each<[string, Record<string, string>]>([
  ["no story", { language: "nepali" }],
  ["an empty story", { story: "   ", language: "nepali" }],
  ["no language", { story: "A story" }],
  ["an unknown language", { story: "A story", language: "french" }],
])("an upload with %s is rejected and leaves no file", async (_problem, fields) => {
  const before = await readdir(mediaDir);
  const response = await upload(videoForm(new Uint8Array(10), "story.mp4", fields));

  expect(response.statusCode).toBe(400);
  expect(response.json()).toEqual({ error: MESSAGES.missingDetails });
  expect(await readdir(mediaDir)).toEqual(before);
});

test("a failed database save removes the file", async () => {
  const before = await readdir(mediaDir);
  const brokenVideos: VideoRepository = {
    create: () => Promise.reject(new Error("database is down")),
    findById: () => Promise.resolve(null),
  };
  const service = new VideoService(new DiskMediaStorage(mediaDir), brokenVideos);
  const saving = service.upload({
    originalName: "story.mp4",
    story: "A story",
    language: "english",
    content: Readable.from([Buffer.alloc(10)]),
  });

  await expect(saving).rejects.toThrow("database is down");
  expect(await readdir(mediaDir)).toEqual(before);
});
