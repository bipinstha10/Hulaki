import { afterAll, expect, test } from "vitest";
import { SESSION_LIFETIME_SECONDS } from "../constants/auth.js";
import { PostgresSessionRepository } from "../repositories/postgres-session-repository.js";
import { connectToTestDatabase } from "../testing/database.js";
import { AuthService } from "./auth-service.js";

const owner = { username: "owner", password: "a-long-test-password" };

const { pool, database } = connectToTestDatabase();
let now = new Date();
const authService = new AuthService(owner, new PostgresSessionRepository(database), () => now);

afterAll(async () => {
  await pool.end();
});

test("the right password opens a session", async () => {
  const token = await authService.signIn(owner);

  expect(token).not.toBeNull();
  expect(await authService.isSignedIn(token!)).toBe(true);
});

test("a wrong username or password is rejected", async () => {
  expect(await authService.signIn({ ...owner, password: "wrong" })).toBeNull();
  expect(await authService.signIn({ ...owner, username: "someone" })).toBeNull();
});

test("a missing or made-up token is not signed in", async () => {
  expect(await authService.isSignedIn(undefined)).toBe(false);
  expect(await authService.isSignedIn("made-up")).toBe(false);
});

test("signing out ends the session", async () => {
  const token = await authService.signIn(owner);

  await authService.signOut(token!);

  expect(await authService.isSignedIn(token!)).toBe(false);
});

test("a session expires", async () => {
  const token = await authService.signIn(owner);

  now = new Date(now.getTime() + SESSION_LIFETIME_SECONDS * 1000);

  expect(await authService.isSignedIn(token!)).toBe(false);
});
