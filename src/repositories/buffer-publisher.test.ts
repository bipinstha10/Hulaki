import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, expect, test } from "vitest";
import { MESSAGES } from "../constants/messages.js";
import { BufferPublisher } from "./buffer-publisher.js";

const channel = { id: "c1", name: "My channel", service: "youtube", isQueuePaused: false };
let reply: { status: number; body: string };
let received: { authorization?: string; body: any };

const server = createServer(async (request: IncomingMessage, response: ServerResponse) => {
  let body = "";

  for await (const chunk of request) {
    body += chunk;
  }

  received = { authorization: request.headers.authorization, body: JSON.parse(body) };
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
  });
});

afterAll(() => {
  server.close();
});

test("lists the channels Hulaki supports and skips the rest", async () => {
  const other = { ...channel, id: "c2", service: "linkedin" };
  reply = { status: 200, body: JSON.stringify({ data: { channels: [channel, other] } }) };

  expect(await publisher.listChannels()).toEqual([channel]);
  expect(received.authorization).toBe("Bearer test-key");
  expect(received.body.variables).toEqual({ orgId: "org-1" });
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
