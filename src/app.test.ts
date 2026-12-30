import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, expect, test } from "vitest";
import { buildApp } from "./app.js";
import { SESSION_COOKIE } from "./constants/auth.js";
import { PostgresSessionRepository } from "./repositories/postgres-session-repository.js";
import { AuthService } from "./services/auth-service.js";
import { connectToTestDatabase } from "./testing/database.js";

const owner = { username: "owner", password: "a-long-test-password" };

const { pool, database } = connectToTestDatabase();
const authService = new AuthService(owner, new PostgresSessionRepository(database));
let app: FastifyInstance;

beforeAll(async () => {
  app = await buildApp({ authService, username: owner.username, secureCookie: false });
});

afterAll(async () => {
  await app.close();
  await pool.end();
});

function login(payload: object) {
  return app.inject({ method: "POST", url: "/api/login", payload });
}

function getSession(token: string) {
  return app.inject({ url: "/api/session", cookies: { [SESSION_COOKIE]: token } });
}

test("GET /health answers without sign-in", async () => {
  const response = await app.inject({ url: "/health" });

  expect(response.statusCode).toBe(200);
  expect(response.json()).toEqual({ status: "ok" });
});

test.each(["/api/session", "/", "/unknown"])("%s is blocked without sign-in", async (url) => {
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
    cookies: { [SESSION_COOKIE]: cookie.value },
  });

  expect(logout.statusCode).toBe(204);
  expect((await getSession(cookie.value)).statusCode).toBe(401);
});

test("the cookie is marked secure in production", async () => {
  const productionApp = await buildApp({ authService, username: owner.username, secureCookie: true });
  const response = await productionApp.inject({ method: "POST", url: "/api/login", payload: owner });

  expect(response.cookies[0]).toMatchObject({ secure: true });

  await productionApp.close();
});
