import type { Publisher } from "../interfaces/publisher.js";
import type { Channel } from "../models/channel.js";
import type { Draft } from "../models/draft.js";
import { SERVICES } from "../models/post.js";

export class FakePublisher implements Publisher {
  readonly uploads: { bytes: Buffer; filename: string }[] = [];
  readonly drafts: Draft[] = [];

  async listChannels(): Promise<Channel[]> {
    return SERVICES.map((service) => ({
      id: `${service}-channel`,
      name: "My channel",
      service,
      isQueuePaused: false,
    }));
  }

  async uploadVideo(content: Blob, filename: string) {
    this.uploads.push({ bytes: Buffer.from(await content.arrayBuffer()), filename });

    return `asset-${this.uploads.length}`;
  }

  async createDraft(draft: Draft) {
    this.drafts.push(draft);

    return `post-${this.drafts.length}`;
  }
}
