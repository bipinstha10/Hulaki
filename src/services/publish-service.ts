import { ASSET_REUSE_MS } from "../constants/buffer.js";
import type { MediaStorage } from "../interfaces/media-storage.js";
import type { Publisher } from "../interfaces/publisher.js";
import type { VideoRepository } from "../interfaces/video-repository.js";
import { VideoNotFoundError } from "../models/errors.js";

export class PublishService {
  constructor(
    private readonly publisher: Publisher,
    private readonly storage: MediaStorage,
    private readonly videos: VideoRepository,
    private readonly now = () => new Date(),
  ) {}

  listChannels() {
    return this.publisher.listChannels();
  }

  async uploadVideo(id: string): Promise<string> {
    const video = await this.videos.findById(id);

    if (!video) {
      throw new VideoNotFoundError();
    }

    const age = this.now().getTime() - (video.assetUploadedAt?.getTime() ?? 0);

    if (video.bufferAssetId && age < ASSET_REUSE_MS) {
      return video.bufferAssetId;
    }

    const uploadedAt = this.now();
    const content = await this.storage.open(video.storedName);
    const assetId = await this.publisher.uploadVideo(content, video.storedName);

    await this.videos.saveAsset(id, assetId, uploadedAt);

    return assetId;
  }
}
