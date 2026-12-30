import { z } from "zod";
import { BUFFER_API_URL, BUFFER_TIMEOUT_MS } from "../constants/buffer.js";
import { MESSAGES } from "../constants/messages.js";
import type { Publisher } from "../interfaces/publisher.js";
import type { Channel } from "../models/channel.js";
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

interface BufferSettings {
  apiKey: string;
  organizationId: string;
  apiUrl?: string;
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

  private async query(query: string, variables: object): Promise<unknown> {
    const response = await this.send(JSON.stringify({ query, variables }));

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

  private async send(body: string) {
    try {
      return await fetch(this.settings.apiUrl ?? BUFFER_API_URL, {
        method: "POST",
        headers: {
          authorization: `Bearer ${this.settings.apiKey}`,
          "content-type": "application/json",
        },
        body,
        signal: AbortSignal.timeout(BUFFER_TIMEOUT_MS),
      });
    } catch (error) {
      throw new PublisherError(MESSAGES.bufferUnreachable, { cause: error });
    }
  }
}
