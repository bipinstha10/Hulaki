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

  async createYoutubeDraft(id: string): Promise<VideoWithPosts> {
    const video = await this.find(id);
    const post = video.posts.find(({ service }) => service === "youtube");

    if (!post || post.status === "sending" || post.status === "sent") {
      throw new PostNotAllowedError(MESSAGES.alreadySent);
    }

    if (!video.title) {
      throw new PostNotAllowedError(MESSAGES.missingTitle);
    }

    if (!post.caption) {
      throw new PostNotAllowedError(MESSAGES.missingCaption);
    }

    const channels = await this.publisher.listChannels();
    const channel = channels.find(({ service }) => service === post.service);

    if (!channel) {
      throw new PostNotAllowedError(MESSAGES.channelNotConnected);
    }

    const bufferPostId = await this.publisher.createDraft({
      channelId: channel.id,
      service: post.service,
      assetId: await this.ensureAsset(video),
      caption: post.caption,
      title: video.title,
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
