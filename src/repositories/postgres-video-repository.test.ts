import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, expect, test } from "vitest";
import { createDatabase, createPool } from "../db/client.js";
import { runMigrations } from "../db/migrate.js";
import { PostgresVideoRepository } from "./postgres-video-repository.js";

const TEST_DATABASE_URL = "postgres://hulaki:hulaki-test@127.0.0.1:5433/hulaki";

const pool = createPool(TEST_DATABASE_URL);
const database = createDatabase(pool);
const repository = new PostgresVideoRepository(database);

beforeAll(async () => {
  await runMigrations(database);
});

afterAll(async () => {
  await pool.end();
});

test("saves a video and reads it back with three pending posts", async () => {
  const created = await repository.create({
    originalName: "my-story.mp4",
    storedName: `${randomUUID()}.mp4`,
    size: 1_073_741_824,
    story: "एउटा सानो कथा",
    language: "both",
  });

  const found = await repository.findById(created.id);

  expect(found).toMatchObject({
    originalName: "my-story.mp4",
    size: 1_073_741_824,
    story: "एउटा सानो कथा",
    language: "both",
  });
  expect(found?.posts.map((post) => post.service).sort()).toEqual([
    "instagram",
    "tiktok",
    "youtube",
  ]);
  expect(found?.posts.every((post) => post.status === "pending")).toBe(true);
});

test("returns null for a video that does not exist", async () => {
  expect(await repository.findById(randomUUID())).toBeNull();
});
