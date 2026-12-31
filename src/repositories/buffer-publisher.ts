import { z } from "zod";
import {
  BUFFER_API_URL,
  BUFFER_PART_BYTES,
  BUFFER_TIMEOUT_MS,
  BUFFER_UPLOAD_TIMEOUT_MS,
  BUFFER_UPLOAD_URL,
} from "../constants/buffer.js";
import { MESSAGES } from "../constants/messages.js";
import type { Publisher } from "../interfaces/publisher.js";
import type { Channel } from "../models/channel.js";
import type { Draft } from "../models/draft.js";
import { PublisherError } from "../models/errors.js";
import { SERVICES } from "../models/post.js";

const LIST_CHANNELS = `
  query GetChannels($orgId: OrganizationId!) {
    channels(input: { organizationId: $orgId }) {
      id
      name
      service
      isQueuePaused
    }
  }
`;

const CREATE_POST = `
  mutation CreatePost($input: CreatePostInput!) {
    createPost(input: $input) {
      ... on PostActionSuccess {
        post {
          id
        }
      }
      ... on MutationError {
        message
      }
    }
  }
`;

const createPostSchema = z.object({
  createPost: z.union([
    z.object({ post: z.object({ id: z.string().min(1) }) }),
    z.object({ message: z.string() }),
  ]),
});

const channelsSchema = z.object({
  channels: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      service: z.string(),
      isQueuePaused: z.boolean(),
    }),
  ),
});

const assetSchema = z.object({ id: z.string().min(1), status: z.literal("ready") });

const UPLOAD_ERRORS: Record<number, string> = {
  401: MESSAGES.bufferKeyRejected,
  403: MESSAGES.bufferUploadNotAllowed,
  413: MESSAGES.bufferVideoRejected,
  415: MESSAGES.bufferVideoRejected,
  422: MESSAGES.bufferVideoRejected,
  429: MESSAGES.bufferTooManyUploads,
};

function buildMetadata(draft: Draft) {
  const isAiGenerated = draft.aiGenerated;

  switch (draft.service) {
    case "youtube":
      return {
        youtube: {
          title: draft.title,
          categoryId: draft.youtubeCategory,
          type: draft.youtubeType === "short" ? "short" : "regularVideo",
          madeForKids: draft.madeForKids,
          isAiGenerated,
        },
      };
    case "instagram":
      return { instagram: { type: "reel", shouldShareToFeed: true, isAiGenerated } };
    case "tiktok":
      return { tiktok: { isAiGenerated } };
  }
}

function toBase64(text: string) {
  return Buffer.from(text).toString("base64");
}

interface BufferSettings {
  apiKey: string;
  organizationId: string;
  apiUrl?: string;
  uploadUrl?: string;
  partBytes?: number;
}

export class BufferPublisher implements Publisher {
  constructor(private readonly settings: BufferSettings) {}

  async listChannels(): Promise<Channel[]> {
    const data = await this.query(LIST_CHANNELS, { orgId: this.settings.organizationId });
    const { channels } = channelsSchema.parse(data);

    return channels.flatMap((channel) => {
      const service = SERVICES.find((name) => name === channel.service);

      return service ? [{ ...channel, service }] : [];
    });
  }

  async uploadVideo(content: Blob, filename: string): Promise<string> {
    const partBytes = this.settings.partBytes ?? BUFFER_PART_BYTES;
    const uploadUrl = this.settings.uploadUrl ?? BUFFER_UPLOAD_URL;
    const details = {
      "upload-length": String(content.size),
      "upload-metadata": `filename ${toBase64(filename)},organizationId ${toBase64(this.settings.organizationId)}`,
    };

    if (content.size <= partBytes) {
      const response = await this.sendUpload(uploadUrl, "POST", details, content);

      return assetSchema.parse(await response.json()).id;
    }

    const created = await this.sendUpload(uploadUrl, "POST", details);
    const partUrl = new URL(created.headers.get("location") ?? "", uploadUrl);

    if (partUrl.origin !== new URL(uploadUrl).origin) {
      throw new PublisherError(MESSAGES.bufferFailed, { cause: "unexpected upload address" });
    }

    return this.sendParts(content, partUrl.href, partBytes);
  }

  private async sendParts(content: Blob, url: string, partBytes: number): Promise<string> {
    let offset = 0;

    while (true) {
      const part = content.slice(offset, offset + partBytes);
      const response = await this.sendUpload(
        url,
        "PATCH",
        { "upload-offset": String(offset) },
        part,
      );

      offset += part.size;

      if (offset >= content.size) {
        return assetSchema.parse(await response.json()).id;
      }

      if (response.headers.get("upload-offset") !== String(offset)) {
        throw new PublisherError(MESSAGES.bufferFailed, { cause: "a part did not fully arrive" });
      }
    }
  }

  private async sendUpload(
    url: string,
    method: "POST" | "PATCH",
    headers: Record<string, string>,
    body?: Blob,
  ) {
    const response = await this.send(
      url,
      {
        ...headers,
        "tus-resumable": "1.0.0",
        ...(body && { "content-type": "application/offset+octet-stream" }),
      },
      body,
      BUFFER_UPLOAD_TIMEOUT_MS,
      method,
    );

    if (!response.ok) {
      throw new PublisherError(UPLOAD_ERRORS[response.status] ?? MESSAGES.bufferFailed, {
        cause: { status: response.status, body: await response.text() },
      });
    }

    return response;
  }

  async createDraft(draft: Draft): Promise<string> {
    const result = await this.sendDraft({
      channelId: draft.channelId,
      text: draft.caption,
      schedulingType: "automatic",
      mode: "addToQueue",
      saveToDraft: draft.mode === "draft",
      assets: [{ video: { id: draft.assetId } }],
      metadata: buildMetadata(draft),
    });

    if ("message" in result) {
      throw new PublisherError(`${MESSAGES.bufferRefusedPost} ${result.message}`);
    }

    return result.post.id;
  }

  private async sendDraft(input: object) {
    try {
      return createPostSchema.parse(await this.query(CREATE_POST, { input })).createPost;
    } catch (error) {
      if (error instanceof PublisherError && error.message === MESSAGES.bufferKeyRejected) {
        throw error;
      }

      throw new PublisherError(MESSAGES.bufferResultUnknown, { cause: error });
    }
  }

  private async query(query: string, variables: object): Promise<unknown> {
    const response = await this.send(
      this.settings.apiUrl ?? BUFFER_API_URL,
      { "content-type": "application/json" },
      JSON.stringify({ query, variables }),
      BUFFER_TIMEOUT_MS,
    );

    if (response.status === 401) {
      throw new PublisherError(MESSAGES.bufferKeyRejected);
    }

    const body = await response.json().catch(() => null);

    if (!response.ok || !body?.data || body.errors) {
      throw new PublisherError(MESSAGES.bufferFailed, {
        cause: { status: response.status, errors: body?.errors },
      });
    }

    return body.data;
  }

  private async send(
    url: string,
    headers: Record<string, string>,
    body: string | Blob | undefined,
    timeoutMs: number,
    method = "POST",
  ) {
    try {
      return await fetch(url, {
        method,
        headers: { ...headers, authorization: `Bearer ${this.settings.apiKey}` },
        body,
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (error) {
      throw new PublisherError(MESSAGES.bufferUnreachable, { cause: error });
    }
  }
}
