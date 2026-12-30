import { ASSET_REUSE_MS } from "../constants/buffer.js";
import { MESSAGES } from "../constants/messages.js";
import type { MediaStorage } from "../interfaces/media-storage.js";
import type { Publisher } from "../interfaces/publisher.js";
import type { VideoRepository } from "../interfaces/video-repository.js";
import { PostNotAllowedError, VideoNotFoundError } from "../models/errors.js";
import type { VideoWithPosts } from "../models/video.js";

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
    return this.ensureAsset(await this.find(id));
  }

  async createDrafts(id: string): Promise<VideoWithPosts> {
    const video = await this.find(id);
    const { title } = video;
    const posts = video.posts.filter(({ status }) => status === "pending" || status === "failed");

    if (posts.length === 0) {
      throw new PostNotAllowedError(MESSAGES.alreadySent);
    }

    if (!title) {
      throw new PostNotAllowedError(MESSAGES.missingTitle);
    }

    if (posts.some(({ caption }) => !caption)) {
      throw new PostNotAllowedError(MESSAGES.missingCaption);
    }

    const channels = await this.publisher.listChannels();
    const targets = posts.map((post) => {
      const channel = channels.find(({ service }) => service === post.service);

      if (!channel) {
        throw new PostNotAllowedError(MESSAGES.channelNotConnected);
      }

      return { post, channelId: channel.id };
    });
    const assetId = await this.ensureAsset(video);

    for (const { post, channelId } of targets) {
      const bufferPostId = await this.publisher.createDraft({
        channelId,
        service: post.service,
        assetId,
        caption: post.caption,
        title,
        youtubeCategory: video.youtubeCategory,
        youtubeType: video.youtubeType,
        madeForKids: video.madeForKids,
        aiGenerated: video.aiGenerated,
      });

      await this.videos.savePostResult(post.id, {
        status: "sent",
        mode: "draft",
        bufferPostId,
        error: null,
      });
    }

    return this.find(id);
  }

  private async find(id: string): Promise<VideoWithPosts> {
    const video = await this.videos.findById(id);

    if (!video) {
      throw new VideoNotFoundError();
    }

    return video;
  }

  private async ensureAsset(video: VideoWithPosts): Promise<string> {
    const age = this.now().getTime() - (video.assetUploadedAt?.getTime() ?? 0);

    if (video.bufferAssetId && age < ASSET_REUSE_MS) {
      return video.bufferAssetId;
    }

    const uploadedAt = this.now();
    const content = await this.storage.open(video.storedName);
    const assetId = await this.publisher.uploadVideo(content, video.storedName);

    await this.videos.saveAsset(video.id, assetId, uploadedAt);

    return assetId;
  }
}
