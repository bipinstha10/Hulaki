import type { Publisher } from "../interfaces/publisher.js";

export class FakePublisher implements Publisher {
  readonly uploads: { bytes: Buffer; filename: string }[] = [];

  async listChannels() {
    return [];
  }

  async uploadVideo(content: Blob, filename: string) {
    this.uploads.push({ bytes: Buffer.from(await content.arrayBuffer()), filename });

    return `asset-${this.uploads.length}`;
  }
}
