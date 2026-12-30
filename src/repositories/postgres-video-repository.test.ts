import { randomUUID } from "node:crypto";
import { afterAll, expect, test } from "vitest";
import { connectToTestDatabase } from "../testing/database.js";
import { PostgresVideoRepository } from "./postgres-video-repository.js";

const { pool, database } = connectToTestDatabase();
const repository = new PostgresVideoRepository(database);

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
