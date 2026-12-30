import type { Publisher } from "../interfaces/publisher.js";
import type { Channel } from "../models/channel.js";
import type { Draft } from "../models/draft.js";
import { PublisherError } from "../models/errors.js";
import { SERVICES, type Service } from "../models/post.js";

export class FakePublisher implements Publisher {
  readonly uploads: { bytes: Buffer; filename: string }[] = [];
  readonly drafts: Draft[] = [];
  failing: Service | null = null;
  isUploadFailing = false;
  beforeListing = async () => {};

  async listChannels(): Promise<Channel[]> {
    await this.beforeListing();

    return SERVICES.map((service) => ({
      id: `${service}-channel`,
      name: "My channel",
      service,
      isQueuePaused: false,
    }));
  }

  async uploadVideo(content: Blob, filename: string) {
    if (this.isUploadFailing) {
      throw new PublisherError("Upload refused");
    }

    this.uploads.push({ bytes: Buffer.from(await content.arrayBuffer()), filename });

    return `asset-${this.uploads.length}`;
  }

  async createDraft(draft: Draft) {
    if (draft.service === this.failing) {
      throw new PublisherError("Buffer is down");
    }

    this.drafts.push(draft);

    return `post-${this.drafts.length}`;
  }
}
