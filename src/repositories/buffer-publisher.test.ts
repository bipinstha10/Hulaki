import { randomBytes } from "node:crypto";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, expect, test } from "vitest";
import { MESSAGES } from "../constants/messages.js";
import type { Draft } from "../models/draft.js";
import { BufferPublisher } from "./buffer-publisher.js";

const channel = { id: "c1", name: "My channel", service: "youtube", isQueuePaused: false };
let reply: { status: number; body: string };
let received: { headers: IncomingMessage["headers"]; body: Buffer };

const server = createServer(async (request: IncomingMessage, response: ServerResponse) => {
  const pieces: Buffer[] = [];

  for await (const piece of request) {
    pieces.push(piece);
  }

  received = { headers: request.headers, body: Buffer.concat(pieces) };
  response.writeHead(reply.status, { "content-type": "application/json" }).end(reply.body);
});
let publisher: BufferPublisher;

beforeAll(async () => {
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;

  publisher = new BufferPublisher({
    apiKey: "test-key",
    organizationId: "org-1",
    apiUrl: `http://127.0.0.1:${port}`,
    uploadUrl: `http://127.0.0.1:${port}/uploads`,
  });
});

afterAll(() => {
  server.close();
});

test("lists the channels Hulaki supports and skips the rest", async () => {
  const other = { ...channel, id: "c2", service: "linkedin" };
  reply = { status: 200, body: JSON.stringify({ data: { channels: [channel, other] } }) };

  expect(await publisher.listChannels()).toEqual([channel]);
  expect(received.headers.authorization).toBe("Bearer test-key");
  expect(JSON.parse(received.body.toString()).variables).toEqual({ orgId: "org-1" });
});

test("a rejected key gives a clear message", async () => {
  reply = { status: 401, body: "{}" };

  await expect(publisher.listChannels()).rejects.toThrow(MESSAGES.bufferKeyRejected);
});

test.each([
  ["an error in a 200 reply", 200, JSON.stringify({ data: null, errors: [{ message: "No" }] })],
  ["a server error", 500, "{}"],
  ["a reply that isn't JSON", 200, "<html>"],
])("%s is reported as a failure", async (_case, status, body) => {
  reply = { status, body };

  await expect(publisher.listChannels()).rejects.toThrow(MESSAGES.bufferFailed);
});

test("an unreachable Buffer is reported", async () => {
  const offline = new BufferPublisher({
    apiKey: "test-key",
    organizationId: "org-1",
    apiUrl: "http://127.0.0.1:1",
  });

  await expect(offline.listChannels()).rejects.toThrow(MESSAGES.bufferUnreachable);
});

test("uploads a video with every byte and the headers Buffer needs", async () => {
  const content = randomBytes(1024 * 1024);
  reply = { status: 201, body: JSON.stringify({ id: "a1", type: "video", status: "ready" }) };

  expect(await publisher.uploadVideo(new Blob([content]), "story.mp4")).toBe("a1");
  expect(received.body.equals(content)).toBe(true);
  expect(received.headers).toMatchObject({
    authorization: "Bearer test-key",
    "tus-resumable": "1.0.0",
    "content-type": "application/offset+octet-stream",
    "content-length": String(content.length),
    "upload-length": String(content.length),
    "upload-metadata": "filename c3RvcnkubXA0,organizationId b3JnLTE=",
  });
});

test.each([
  [401, MESSAGES.bufferKeyRejected],
  [403, MESSAGES.bufferUploadNotAllowed],
  [422, MESSAGES.bufferVideoRejected],
  [429, MESSAGES.bufferTooManyUploads],
  [500, MESSAGES.bufferFailed],
])("an upload refused with %i is explained", async (status, message) => {
  reply = { status, body: "refused" };

  await expect(publisher.uploadVideo(new Blob(["x"]), "story.mp4")).rejects.toThrow(message);
});

test("a video over 100 MB is refused before sending", async () => {
  const large = { size: 100_000_001 } as Blob;

  await expect(publisher.uploadVideo(large, "story.mp4")).rejects.toThrow(
    MESSAGES.bufferVideoTooLarge,
  );
});

const draft: Draft = {
  channelId: "c1",
  service: "youtube",
  assetId: "a1",
  caption: "मेरो कथा",
  title: "एक्लो आमा",
  youtubeCategory: "1",
  youtubeType: "regular",
  madeForKids: false,
  aiGenerated: true,
};

test("a YouTube post is always saved as a draft", async () => {
  reply = { status: 200, body: JSON.stringify({ data: { createPost: { post: { id: "p1" } } } }) };

  expect(await publisher.createDraft(draft)).toBe("p1");
  expect(JSON.parse(received.body.toString()).variables.input).toEqual({
    channelId: "c1",
    text: "मेरो कथा",
    schedulingType: "automatic",
    mode: "addToQueue",
    saveToDraft: true,
    assets: [{ video: { id: "a1" } }],
    metadata: {
      youtube: {
        title: "एक्लो आमा",
        categoryId: "1",
        type: "regularVideo",
        madeForKids: false,
        isAiGenerated: true,
      },
    },
  });
});

test.each([
  ["instagram", { instagram: { type: "reel", shouldShareToFeed: true, isAiGenerated: true } }],
  ["tiktok", { tiktok: { isAiGenerated: true } }],
] as const)("a post for %s is a draft with its own settings", async (service, metadata) => {
  reply = { status: 200, body: JSON.stringify({ data: { createPost: { post: { id: "p1" } } } }) };

  await publisher.createDraft({ ...draft, service });

  const { input } = JSON.parse(received.body.toString()).variables;

  expect(input.saveToDraft).toBe(true);
  expect(input.metadata).toEqual(metadata);
});

test("Buffer's reason for refusing a post is passed on", async () => {
  reply = {
    status: 200,
    body: JSON.stringify({ data: { createPost: { message: "Asset a1 not found." } } }),
  };

  await expect(publisher.createDraft(draft)).rejects.toThrow("Asset a1 not found.");
});

test.each([
  ["a server error", 500, "{}"],
  ["a reply without a post", 200, JSON.stringify({ data: { createPost: {} } })],
])("%s means the result is unknown", async (_case, status, body) => {
  reply = { status, body };

  await expect(publisher.createDraft(draft)).rejects.toThrow(MESSAGES.bufferResultUnknown);
});
