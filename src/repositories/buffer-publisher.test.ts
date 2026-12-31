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

async function startTusServer({ dropFrom = Infinity, location = "/uploads/u1" } = {}) {
  const requests: { method?: string; url?: string; offset?: string; size: number }[] = [];
  let stored = Buffer.alloc(0);
  let total = 0;

  const tus = createServer(async (request, response) => {
    const pieces: Buffer[] = [];

    for await (const piece of request) {
      pieces.push(piece);
    }

    const body = Buffer.concat(pieces);
    const offset = request.headers["upload-offset"] as string | undefined;

    requests.push({ method: request.method, url: request.url, offset, size: body.length });

    if (request.method === "POST") {
      total = Number(request.headers["upload-length"]);
      response.writeHead(201, { location }).end();

      return;
    }

    if (Number(offset) !== stored.length) {
      response.writeHead(409).end();

      return;
    }

    stored = Buffer.concat([stored, body]).subarray(0, dropFrom);

    if (stored.length === total) {
      response.writeHead(200).end(JSON.stringify({ id: "a1", status: "ready" }));
    } else {
      response.writeHead(204, { "upload-offset": String(stored.length) }).end();
    }
  });

  await new Promise<void>((resolve) => tus.listen(0, "127.0.0.1", resolve));

  const { port } = tus.address() as AddressInfo;
  const inParts = new BufferPublisher({
    apiKey: "test-key",
    organizationId: "org-1",
    uploadUrl: `http://127.0.0.1:${port}/uploads`,
    partBytes: 1000,
  });

  return { inParts, requests, getStored: () => stored, close: () => tus.close() };
}

test.each([
  ["with a smaller last part", 2500, [1000, 1000, 500]],
  ["that divides evenly", 2000, [1000, 1000]],
])("a large video %s arrives complete and in order", async (_case, size, parts) => {
  const tus = await startTusServer();
  const content = randomBytes(size);

  expect(await tus.inParts.uploadVideo(new Blob([content]), "story.mp4")).toBe("a1");
  expect(tus.getStored().equals(content)).toBe(true);
  expect(tus.requests).toEqual([
    { method: "POST", url: "/uploads", offset: undefined, size: 0 },
    ...parts.map((partSize, index) => ({
      method: "PATCH",
      url: "/uploads/u1",
      offset: String(index * 1000),
      size: partSize,
    })),
  ]);

  tus.close();
});

test("an upload stops when a part does not fully arrive", async () => {
  const tus = await startTusServer({ dropFrom: 1500 });

  await expect(
    tus.inParts.uploadVideo(new Blob([randomBytes(2500)]), "story.mp4"),
  ).rejects.toThrow(MESSAGES.bufferFailed);
  expect(tus.requests).toHaveLength(3);

  tus.close();
});

test("the key is never sent to another address", async () => {
  const tus = await startTusServer({ location: "http://evil.example/uploads/u1" });

  await expect(
    tus.inParts.uploadVideo(new Blob([randomBytes(2500)]), "story.mp4"),
  ).rejects.toThrow(MESSAGES.bufferFailed);
  expect(tus.requests).toHaveLength(1);

  tus.close();
});

const draft: Draft = {
  mode: "draft",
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

test("a queued post is not saved as a draft", async () => {
  reply = { status: 200, body: JSON.stringify({ data: { createPost: { post: { id: "p1" } } } }) };

  await publisher.createDraft({ ...draft, service: "tiktok", mode: "queue" });

  const { input } = JSON.parse(received.body.toString()).variables;

  expect(input.saveToDraft).toBe(false);
  expect(input.mode).toBe("addToQueue");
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

test("a connection lost after sending means the result is unknown", async () => {
  let attempts = 0;
  const dropping = createServer((request) => {
    attempts += 1;
    request.resume().on("end", () => request.socket.destroy());
  });

  await new Promise<void>((resolve) => dropping.listen(0, "127.0.0.1", resolve));

  const { port } = dropping.address() as AddressInfo;
  const cutOff = new BufferPublisher({
    apiKey: "test-key",
    organizationId: "org-1",
    apiUrl: `http://127.0.0.1:${port}`,
  });

  await expect(cutOff.createDraft(draft)).rejects.toThrow(MESSAGES.bufferResultUnknown);
  expect(attempts).toBe(1);

  dropping.close();
});
