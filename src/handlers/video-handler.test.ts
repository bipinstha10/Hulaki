import { randomBytes, randomUUID } from "node:crypto";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import { eq } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, expect, test } from "vitest";
import { buildApp } from "../app.js";
import { SESSION_COOKIE } from "../constants/auth.js";
import { MESSAGES } from "../constants/messages.js";
import { posts } from "../db/schema.js";
import type { VideoRepository } from "../interfaces/video-repository.js";
import type { Post } from "../models/post.js";
import type { VideoWithPosts } from "../models/video.js";
import { DiskMediaStorage } from "../repositories/disk-media-storage.js";
import { PostgresSessionRepository } from "../repositories/postgres-session-repository.js";
import { PostgresVideoRepository } from "../repositories/postgres-video-repository.js";
import { SERVICES } from "../models/post.js";
import { AuthService } from "../services/auth-service.js";
import { PublishService } from "../services/publish-service.js";
import { VideoService } from "../services/video-service.js";
import { connectToTestDatabase } from "../testing/database.js";
import { FakePublisher } from "../testing/fake-publisher.js";

const owner = { username: "owner", password: "a-long-test-password" };
const MAX_TEST_BYTES = 6 * 1024 * 1024;
const sameSite = { "sec-fetch-site": "same-origin" };

const { pool, database } = connectToTestDatabase();
const videos = new PostgresVideoRepository(database);
const publisher = new FakePublisher();
let now = new Date();
let publishService: PublishService;
let app: FastifyInstance;
let mediaDir: string;
let token: string;

beforeAll(async () => {
  const authService = new AuthService(owner, new PostgresSessionRepository(database));

  mediaDir = await mkdtemp(path.join(tmpdir(), "hulaki-test-"));
  token = (await authService.signIn(owner))!;
  const storage = new DiskMediaStorage(mediaDir);

  publishService = new PublishService(publisher, storage, videos, () => now);

  app = await buildApp({
    authService,
    videoService: new VideoService(storage, videos, MAX_TEST_BYTES),
    publishService,
    mediaDir,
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

function get(url: string, headers: Record<string, string> = {}) {
  return app.inject({ url, headers, cookies: { [SESSION_COOKIE]: token } });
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
    list: () => Promise.resolve([]),
    saveAsset: async () => {},
    savePostResult: async () => {},
    claimPosts: async () => [],
    failInterruptedPosts: async () => 0,
    findById: () => Promise.resolve(null),
    update: () => Promise.resolve(),
    delete: () => Promise.resolve(),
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

test("the list shows the newest video first, with its posts", async () => {
  const older = (await upload(videoForm(new Uint8Array(10), "older.mp4"))).json();
  const newer = (await upload(videoForm(new Uint8Array(10), "newer.mp4"))).json();
  const list: VideoWithPosts[] = (await get("/api/videos")).json();
  const ids = list.map((video) => video.id);

  expect(ids.indexOf(newer.id)).toBeLessThan(ids.indexOf(older.id));
  expect(list.find((video) => video.id === newer.id)?.posts).toHaveLength(3);
});

test("one video can be opened by its id", async () => {
  const { id } = (await upload(videoForm(new Uint8Array(10)))).json();

  expect((await get(`/api/videos/${id}`)).json()).toMatchObject({ id, ...details });
});

test.each([randomUUID(), "not-an-id"])("video %s does not exist", async (id) => {
  for (const url of [`/api/videos/${id}`, `/api/videos/${id}/file`]) {
    const response = await get(url);

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ error: MESSAGES.videoNotFound });
  }
});

test("the preview sends the whole video or just the requested part", async () => {
  const content = new Uint8Array(randomBytes(1000));
  const { id } = (await upload(videoForm(content))).json();
  const whole = await get(`/api/videos/${id}/file`);
  const part = await get(`/api/videos/${id}/file`, { range: "bytes=100-199" });

  expect(whole.statusCode).toBe(200);
  expect(whole.headers["content-type"]).toBe("video/mp4");
  expect(whole.rawPayload.equals(content)).toBe(true);
  expect(part.statusCode).toBe(206);
  expect(part.headers["content-range"]).toBe("bytes 100-199/1000");
  expect(part.rawPayload.equals(content.subarray(100, 200))).toBe(true);
});

test("the list and the preview need sign-in", async () => {
  const { id } = (await upload(videoForm(new Uint8Array(10)))).json();

  expect((await app.inject({ url: "/api/videos" })).statusCode).toBe(401);
  expect((await app.inject({ url: `/api/videos/${id}/file` })).statusCode).toBe(401);
});

function change(method: "PATCH" | "DELETE", id: string, payload?: object) {
  return app.inject({
    method,
    url: `/api/videos/${id}`,
    payload,
    headers: sameSite,
    cookies: { [SESSION_COOKIE]: token },
  });
}

test("an edit changes only what was sent", async () => {
  const { id } = (await upload(videoForm(new Uint8Array(10)))).json();

  await change("PATCH", id, { title: "नयाँ कथा", captions: { tiktok: "TikTok caption" } });

  const response = await change("PATCH", id, { youtubeType: "regular", madeForKids: true });
  const saved = (await get(`/api/videos/${id}`)).json() as VideoWithPosts;
  const captions = Object.fromEntries(saved.posts.map((post) => [post.service, post.caption]));

  expect(response.statusCode).toBe(200);
  expect(response.json()).toEqual(saved);
  expect(saved).toMatchObject({
    ...details,
    title: "नयाँ कथा",
    youtubeType: "regular",
    madeForKids: true,
  });
  expect(captions).toEqual({ youtube: "", tiktok: "TikTok caption", instagram: "" });
});

test.each<[string, object]>([
  ["title", { title: "a".repeat(101) }],
  ["title", { title: "a < b" }],
  ["story", { story: " " }],
  ["youtubeCategory", { youtubeCategory: "3" }],
  ["captions.youtube", { captions: { youtube: "a".repeat(5001) } }],
  ["captions.youtube", { captions: { youtube: "<b>" } }],
  ["captions.tiktok", { captions: { tiktok: "a".repeat(2201) } }],
  ["captions.instagram", { captions: { instagram: "a".repeat(2201) } }],
  ["", { storedName: "other.mp4" }],
])("a wrong value for '%s' is rejected and changes nothing", async (field, payload) => {
  const { id } = (await upload(videoForm(new Uint8Array(10)))).json();
  const before = (await get(`/api/videos/${id}`)).json();
  const response = await change("PATCH", id, payload);

  expect(response.statusCode).toBe(400);
  expect(response.json()).toEqual({ error: MESSAGES.invalidChanges, fields: [field] });
  expect((await get(`/api/videos/${id}`)).json()).toEqual(before);
});

test("deleting a video removes its row, its posts and its file", async () => {
  const { id, storedName } = (await upload(videoForm(new Uint8Array(10)))).json();
  const response = await change("DELETE", id);
  const remainingPosts = await database.select().from(posts).where(eq(posts.videoId, id));

  expect(response.statusCode).toBe(204);
  expect((await get(`/api/videos/${id}`)).statusCode).toBe(404);
  expect(remainingPosts).toEqual([]);
  expect(await readdir(mediaDir)).not.toContain(storedName);
});

test("editing or deleting an unknown video answers 404", async () => {
  expect((await change("PATCH", randomUUID(), { title: "Title" })).statusCode).toBe(404);
  expect((await change("DELETE", randomUUID())).statusCode).toBe(404);
});

function uploadToBuffer(id: string) {
  return app.inject({
    method: "POST",
    url: `/api/videos/${id}/buffer-upload`,
    headers: sameSite,
    cookies: { [SESSION_COOKIE]: token },
  });
}

test("a video is uploaded to Buffer once and reused for six days", async () => {
  const content = randomBytes(1024);
  const { id, storedName } = (await upload(videoForm(content))).json();
  const day = 24 * 60 * 60 * 1000;
  const start = now.getTime();

  expect((await uploadToBuffer(id)).json()).toEqual({ assetId: "asset-1" });
  expect(publisher.uploads[0]?.filename).toBe(storedName);
  expect(publisher.uploads[0]?.bytes.equals(content)).toBe(true);

  now = new Date(start + 5 * day);
  expect((await uploadToBuffer(id)).json()).toEqual({ assetId: "asset-1" });

  now = new Date(start + 6 * day);
  expect((await uploadToBuffer(id)).json()).toEqual({ assetId: "asset-2" });
});

test("an unknown video cannot be uploaded to Buffer", async () => {
  expect((await uploadToBuffer(randomUUID())).statusCode).toBe(404);
});

const captions = { youtube: "युट्युब", tiktok: "टिकटक", instagram: "इन्स्टाग्राम" };

function createDrafts(id: string, services: string[] = [...SERVICES]) {
  return app.inject({
    method: "POST",
    url: `/api/videos/${id}/drafts`,
    payload: { services },
    headers: sameSite,
    cookies: { [SESSION_COOKIE]: token },
  });
}

test("one request creates a draft on each channel, using one upload", async () => {
  const { id } = (await upload(videoForm(randomBytes(16)))).json();
  const uploadsBefore = publisher.uploads.length;

  publisher.drafts.length = 0;
  await videos.update(id, { details: { title: "एक्लो आमा" }, captions });

  const response = await createDrafts(id);

  expect(response.statusCode).toBe(200);
  expect(response.json().posts).toHaveLength(3);

  for (const post of response.json().posts) {
    expect(post).toMatchObject({ status: "sent", mode: "draft", error: null });
  }

  expect(new Set(response.json().posts.map((post: Post) => post.bufferPostId)).size).toBe(3);
  expect(publisher.uploads).toHaveLength(uploadsBefore + 1);
  expect(publisher.drafts).toHaveLength(3);

  for (const service of ["youtube", "tiktok", "instagram"] as const) {
    expect(publisher.drafts).toContainEqual(
      expect.objectContaining({
        service,
        channelId: `${service}-channel`,
        caption: captions[service],
        title: "एक्लो आमा",
      }),
    );
  }

  expect((await createDrafts(id)).statusCode).toBe(409);
  expect(publisher.drafts).toHaveLength(3);
});

test("a channel that already has its draft is skipped", async () => {
  const { id, posts: saved } = (await upload(videoForm(randomBytes(16)))).json();
  const youtube = saved.find((post: Post) => post.service === "youtube");

  publisher.drafts.length = 0;
  await videos.update(id, { details: { title: "एक्लो आमा" }, captions });
  await videos.savePostResult(youtube.id, {
    status: "sent",
    mode: "draft",
    bufferPostId: "earlier",
    error: null,
  });

  expect((await createDrafts(id)).statusCode).toBe(200);
  expect(publisher.drafts.map(({ service }) => service).sort()).toEqual(["instagram", "tiktok"]);
});

test.each([
  ["title", { details: {}, captions }, MESSAGES.missingTitle],
  [
    "TikTok caption",
    { details: { title: "एक्लो आमा" }, captions: { ...captions, tiktok: "" } },
    MESSAGES.missingCaption,
  ],
])("drafts without a %s are refused before anything is sent", async (_field, changes, message) => {
  const { id } = (await upload(videoForm(randomBytes(16)))).json();
  const uploadsBefore = publisher.uploads.length;
  const draftsBefore = publisher.drafts.length;

  await videos.update(id, changes);

  const response = await createDrafts(id);

  expect(response.statusCode).toBe(409);
  expect(response.json().error).toBe(message);
  expect(publisher.uploads).toHaveLength(uploadsBefore);
  expect(publisher.drafts).toHaveLength(draftsBefore);
});

test("two requests at the same moment create one set of drafts", async () => {
  const { id } = (await upload(videoForm(randomBytes(16)))).json();
  const uploadsBefore = publisher.uploads.length;

  publisher.drafts.length = 0;
  await videos.update(id, { details: { title: "एक्लो आमा" }, captions });

  let arrived = 0;
  let release = () => {};
  const bothArrived = new Promise<void>((resolve) => {
    release = resolve;
  });

  publisher.beforeListing = async () => {
    arrived += 1;

    if (arrived === 2) {
      release();
    }

    await bothArrived;
  };

  const responses = await Promise.all([createDrafts(id), createDrafts(id)]);

  publisher.beforeListing = async () => {};

  expect(responses.map(({ statusCode }) => statusCode).sort()).toEqual([200, 409]);
  expect(publisher.drafts).toHaveLength(3);
  expect(publisher.uploads).toHaveLength(uploadsBefore + 1);
});

test.each(["youtube", "tiktok", "instagram"] as const)(
  "a failure on %s does not stop the other channels",
  async (failing) => {
    const { id } = (await upload(videoForm(randomBytes(16)))).json();

    await videos.update(id, { details: { title: "एक्लो आमा" }, captions });
    publisher.failing = failing;

    const response = await createDrafts(id);

    publisher.failing = null;

    expect(response.statusCode).toBe(200);

    for (const post of response.json().posts) {
      expect(post).toMatchObject(
        post.service === failing
          ? { status: "failed", error: "Buffer is down", bufferPostId: null }
          : { status: "sent", error: null, bufferPostId: expect.any(String) },
      );
    }
  },
);

test("a failed upload marks every post failed and creates no drafts", async () => {
  const { id } = (await upload(videoForm(randomBytes(16)))).json();
  const draftsBefore = publisher.drafts.length;

  await videos.update(id, { details: { title: "एक्लो आमा" }, captions });
  publisher.isUploadFailing = true;

  const response = await createDrafts(id);

  publisher.isUploadFailing = false;

  const saved = await videos.findById(id);

  expect(response.statusCode).toBe(502);
  expect(publisher.drafts).toHaveLength(draftsBefore);
  expect(saved?.posts).toHaveLength(3);

  for (const post of saved?.posts ?? []) {
    expect(post).toMatchObject({ status: "failed", error: "Upload refused" });
  }
});

test("trying again sends only the failed channel and reuses the upload", async () => {
  const { id } = (await upload(videoForm(randomBytes(16)))).json();
  const uploadsBefore = publisher.uploads.length;

  publisher.drafts.length = 0;
  await videos.update(id, { details: { title: "एक्लो आमा" }, captions });
  publisher.failing = "tiktok";
  await createDrafts(id);
  publisher.failing = null;

  const first = await videos.findById(id);
  const second = (await createDrafts(id)).json();

  expect(publisher.drafts.map(({ service }) => service).sort()).toEqual([
    "instagram",
    "tiktok",
    "youtube",
  ]);
  expect(publisher.uploads).toHaveLength(uploadsBefore + 1);

  for (const post of second.posts) {
    const earlier = first?.posts.find(({ service }) => service === post.service);

    expect(post).toMatchObject({ status: "sent", error: null });

    if (post.service !== "tiktok") {
      expect(post.bufferPostId).toBe(earlier?.bufferPostId);
    }
  }
});

async function uploadReady() {
  const { id, storedName } = (await upload(videoForm(randomBytes(16)))).json();

  await videos.update(id, { details: { title: "एक्लो आमा" }, captions });

  const video = await videos.findById(id);

  return { id: id as string, storedName: storedName as string, posts: video!.posts };
}

test("posts interrupted by a restart are marked failed with a warning", async () => {
  const { id, posts: ready } = await uploadReady();
  const [first, ...interrupted] = ready;

  await videos.savePostResult(first!.id, {
    status: "sent",
    mode: "draft",
    bufferPostId: "p1",
    error: null,
  });
  await videos.claimPosts(interrupted.map((post) => post.id), "draft");

  expect(await publishService.recoverInterruptedPosts()).toBe(2);

  const saved = await videos.findById(id);

  for (const post of saved!.posts) {
    expect(post).toMatchObject(
      post.id === first!.id
        ? { status: "sent", error: null }
        : { status: "failed", error: MESSAGES.sendingInterrupted },
    );
  }
});

test("a video cannot be edited or deleted while it is being sent", async () => {
  const { id, storedName, posts: ready } = await uploadReady();

  await videos.claimPosts([ready[0]!.id], "draft");

  const edit = await change("PATCH", id, { story: "नयाँ" });
  const removal = await change("DELETE", id);

  expect(edit.statusCode).toBe(409);
  expect(edit.json().error).toBe(MESSAGES.sendingNow);
  expect(removal.statusCode).toBe(409);
  expect(await videos.findById(id)).not.toBeNull();
  expect(await readdir(mediaDir)).toContain(storedName);

  await publishService.recoverInterruptedPosts();
});

test("text that was sent is locked, and the rest can still change", async () => {
  const { id } = await uploadReady();

  publisher.failing = "tiktok";
  await createDrafts(id);
  publisher.failing = null;

  expect((await change("PATCH", id, { captions: { youtube: "अर्को" } })).statusCode).toBe(409);
  expect((await change("PATCH", id, { title: "अर्को" })).statusCode).toBe(409);
  expect((await change("PATCH", id, { captions: { ...captions, tiktok: "नयाँ" } })).statusCode).toBe(200);
  expect((await change("DELETE", id)).statusCode).toBe(204);
});

test("only the chosen channels are sent, and the others can follow later", async () => {
  const { id } = await uploadReady();

  await videos.update(id, { details: {}, captions: { instagram: "" } });
  publisher.drafts.length = 0;

  const first = await createDrafts(id, ["youtube", "tiktok"]);

  expect(first.statusCode).toBe(200);
  expect(publisher.drafts.map(({ service }) => service).sort()).toEqual(["tiktok", "youtube"]);
  expect(
    first.json().posts.find(({ service }: { service: string }) => service === "instagram").status,
  ).toBe("pending");

  await videos.update(id, { details: {}, captions: { instagram: "Instagram" } });

  expect((await createDrafts(id, ["instagram"])).statusCode).toBe(200);
  expect(publisher.drafts).toHaveLength(3);
});

function sendPosts(id: string, payload: object) {
  return app.inject({
    method: "POST",
    url: `/api/videos/${id}/drafts`,
    payload,
    headers: sameSite,
    cookies: { [SESSION_COOKIE]: token },
  });
}

test("queue mode reaches Buffer and is saved on each post", async () => {
  const { id } = await uploadReady();

  publisher.drafts.length = 0;
  publisher.failing = "instagram";

  const response = await sendPosts(id, { services: ["tiktok", "instagram"], mode: "queue" });

  publisher.failing = null;

  const posts: Post[] = response.json().posts;

  expect(response.statusCode).toBe(200);
  expect(publisher.drafts).toEqual([
    expect.objectContaining({ service: "tiktok", mode: "queue" }),
  ]);
  expect(posts.find(({ service }) => service === "tiktok")).toMatchObject({
    status: "sent",
    mode: "queue",
  });
  expect(posts.find(({ service }) => service === "instagram")).toMatchObject({
    status: "failed",
    mode: "queue",
  });
});

test("a request without a mode only creates a draft", async () => {
  const { id } = await uploadReady();

  publisher.drafts.length = 0;

  expect((await sendPosts(id, { services: ["tiktok"] })).statusCode).toBe(200);
  expect(publisher.drafts).toEqual([expect.objectContaining({ mode: "draft" })]);
});

test("YouTube is refused in queue mode before anything is sent", async () => {
  const { id } = await uploadReady();
  const uploadsBefore = publisher.uploads.length;

  publisher.drafts.length = 0;

  const response = await sendPosts(id, { services: ["youtube", "tiktok"], mode: "queue" });

  expect(response.statusCode).toBe(409);
  expect(response.json()).toEqual({ error: MESSAGES.queueNotAvailable });
  expect(publisher.uploads).toHaveLength(uploadsBefore);
  expect(publisher.drafts).toHaveLength(0);
  expect((await videos.findById(id))!.posts.every(({ status }) => status === "pending")).toBe(true);
});

test("an unknown mode is refused", async () => {
  const { id } = await uploadReady();
  const response = await sendPosts(id, { services: ["tiktok"], mode: "now" });

  expect(response.statusCode).toBe(400);
  expect(response.json()).toEqual({ error: MESSAGES.invalidRequest });
});

test.each([[[]], [["facebook"]]])("the channels %j are refused", async (services) => {
  const { id } = await uploadReady();
  const response = await createDrafts(id, services);

  expect(response.statusCode).toBe(400);
  expect(response.json()).toEqual({ error: MESSAGES.missingChannels });
});
