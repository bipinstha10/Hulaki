import { tmpdir } from "node:os";
import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, expect, test } from "vitest";
import { buildApp } from "./app.js";
import { SESSION_COOKIE } from "./constants/auth.js";
import { DiskMediaStorage } from "./repositories/disk-media-storage.js";
import { PostgresSessionRepository } from "./repositories/postgres-session-repository.js";
import { PostgresVideoRepository } from "./repositories/postgres-video-repository.js";
import { AuthService } from "./services/auth-service.js";
import { PublishService } from "./services/publish-service.js";
import { VideoService } from "./services/video-service.js";
import { connectToTestDatabase } from "./testing/database.js";
import { FakePublisher } from "./testing/fake-publisher.js";

const owner = { username: "owner", password: "a-long-test-password" };
const sameSite = { "sec-fetch-site": "same-origin" };

const { pool, database } = connectToTestDatabase();
const authService = new AuthService(owner, new PostgresSessionRepository(database));
const storage = new DiskMediaStorage(tmpdir());
const videos = new PostgresVideoRepository(database);
const videoService = new VideoService(storage, videos);
const publishService = new PublishService(new FakePublisher(), storage, videos);
let app: FastifyInstance;

beforeAll(async () => {
  app = await buildApp({ authService, videoService, publishService, mediaDir: tmpdir(), username: owner.username, secureCookie: false });
});

afterAll(async () => {
  await app.close();
  await pool.end();
});

function login(payload: object, headers: Record<string, string> = sameSite) {
  return app.inject({ method: "POST", url: "/api/login", payload, headers });
}

function getSession(token: string) {
  return app.inject({ url: "/api/session", cookies: { [SESSION_COOKIE]: token } });
}

test("GET /health answers without sign-in", async () => {
  const response = await app.inject({ url: "/health" });

  expect(response.statusCode).toBe(200);
  expect(response.json()).toEqual({ status: "ok" });
});

test.each(["/api/session", "/api/channels", "/", "/unknown"])("%s is blocked without sign-in", async (url) => {
  const response = await app.inject({ url });

  expect(response.statusCode).toBe(401);
});

test("a made-up session is blocked", async () => {
  expect((await getSession("made-up")).statusCode).toBe(401);
});

test("a wrong password is rejected and sets no cookie", async () => {
  const response = await login({ ...owner, password: "wrong" });

  expect(response.statusCode).toBe(401);
  expect(response.cookies).toEqual([]);
});

test("a login without a password is rejected", async () => {
  expect((await login({ username: "owner" })).statusCode).toBe(400);
});

test("signing in opens protected routes until signing out", async () => {
  const response = await login(owner);
  const cookie = response.cookies[0]!;

  expect(response.statusCode).toBe(200);
  expect(cookie).toMatchObject({ name: SESSION_COOKIE, httpOnly: true, sameSite: "Strict" });
  expect((await getSession(cookie.value)).json()).toEqual({ username: "owner" });

  const logout = await app.inject({
    method: "POST",
    url: "/api/logout",
    headers: sameSite,
    cookies: { [SESSION_COOKIE]: cookie.value },
  });

  expect(logout.statusCode).toBe(204);
  expect((await getSession(cookie.value)).statusCode).toBe(401);
});

test("the cookie is marked secure in production", async () => {
  const productionApp = await buildApp({ authService, videoService, publishService, mediaDir: tmpdir(), username: owner.username, secureCookie: true });
  const response = await productionApp.inject({
    method: "POST",
    url: "/api/login",
    payload: owner,
    headers: sameSite,
  });

  expect(response.cookies[0]).toMatchObject({ secure: true });

  await productionApp.close();
});

test.each<[string, Record<string, string>]>([
  ["another site", { "sec-fetch-site": "cross-site" }],
  ["a sibling subdomain", { "sec-fetch-site": "same-site" }],
  ["another origin", { origin: "https://evil.example", host: "hulaki.example" }],
  ["a hidden origin", { origin: "null", host: "hulaki.example" }],
  ["an unknown source", {}],
])("a write from %s is blocked", async (_source, headers) => {
  expect((await login(owner, headers)).statusCode).toBe(403);
});

test("a write from the app's own address is allowed", async () => {
  const headers = { origin: "http://192.168.1.5:3000", host: "192.168.1.5:3000" };

  expect((await login(owner, headers)).statusCode).toBe(200);
});
