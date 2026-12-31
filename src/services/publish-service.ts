import { ASSET_REUSE_MS, QUEUE_BLOCKED_SERVICES } from "../constants/buffer.js";
import { MESSAGES } from "../constants/messages.js";
import type { MediaStorage } from "../interfaces/media-storage.js";
import type { Publisher } from "../interfaces/publisher.js";
import type { VideoRepository } from "../interfaces/video-repository.js";
import type { Channel } from "../models/channel.js";
import { PostNotAllowedError, PublisherError, VideoNotFoundError } from "../models/errors.js";
import type { Post, PostMode, Service } from "../models/post.js";
import type { VideoWithPosts } from "../models/video.js";

type LogError = (error: unknown) => void;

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

  recoverInterruptedPosts(): Promise<number> {
    return this.videos.failInterruptedPosts(MESSAGES.sendingInterrupted);
  }

  async uploadVideo(id: string): Promise<string> {
    return this.ensureAsset(await this.find(id));
  }

  async sendPosts(
    id: string,
    services: Service[],
    mode: PostMode,
    logError: LogError,
  ): Promise<VideoWithPosts> {
    const video = await this.find(id);
    const { title } = video;
    const posts = video.posts.filter(
      ({ service, status }) =>
        services.includes(service) && (status === "pending" || status === "failed"),
    );

    if (posts.length === 0) {
      throw new PostNotAllowedError(MESSAGES.alreadySent);
    }

    if (mode === "queue" && posts.some(({ service }) => QUEUE_BLOCKED_SERVICES.includes(service))) {
      throw new PostNotAllowedError(MESSAGES.queueNotAvailable);
    }

    if (!title) {
      throw new PostNotAllowedError(MESSAGES.missingTitle);
    }

    if (posts.some(({ caption }) => !caption)) {
      throw new PostNotAllowedError(MESSAGES.missingCaption);
    }

    const channels = await this.publisher.listChannels();

    if (posts.some((post) => !channels.some(({ service }) => service === post.service))) {
      throw new PostNotAllowedError(MESSAGES.channelNotConnected);
    }

    const claimed = await this.videos.claimPosts(posts.map((post) => post.id), mode);

    if (claimed.length === 0) {
      throw new PostNotAllowedError(MESSAGES.alreadySent);
    }

    const current = await this.find(id);

    await this.sendClaimed(
      { ...current, title: current.title ?? title },
      claimed,
      mode,
      channels,
      logError,
    );

    return this.find(id);
  }

  private async sendClaimed(
    video: VideoWithPosts & { title: string },
    posts: Post[],
    mode: PostMode,
    channels: Channel[],
    logError: LogError,
  ) {
    let assetId: string;

    try {
      assetId = await this.ensureAsset(video);
    } catch (error) {
      await Promise.all(posts.map((post) => this.saveFailure(post, mode, error)));

      throw error;
    }

    await Promise.all(
      posts.map(async (post) => {
        let bufferPostId: string;

        try {
          bufferPostId = await this.publisher.createDraft({
            mode,
            channelId: channels.find(({ service }) => service === post.service)!.id,
            service: post.service,
            assetId,
            caption: post.caption,
            title: video.title,
            youtubeCategory: video.youtubeCategory,
            youtubeType: video.youtubeType,
            madeForKids: video.madeForKids,
            aiGenerated: video.aiGenerated,
          });
        } catch (error) {
          logError(error);

          return this.saveFailure(post, mode, error);
        }

        await this.videos.savePostResult(post.id, {
          status: "sent",
          mode,
          bufferPostId,
          error: null,
        });
      }),
    );
  }

  private saveFailure(post: Post, mode: PostMode, error: unknown) {
    return this.videos.savePostResult(post.id, {
      status: "failed",
      mode,
      bufferPostId: null,
      error: error instanceof PublisherError ? error.message : MESSAGES.serverError,
    });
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
