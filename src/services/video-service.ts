import path from "node:path";
import type { Readable } from "node:stream";
import { MESSAGES } from "../constants/messages.js";
import { MAX_VIDEO_BYTES, VIDEO_EXTENSIONS } from "../constants/media.js";
import type { MediaStorage } from "../interfaces/media-storage.js";
import type { VideoRepository } from "../interfaces/video-repository.js";
import { PostNotAllowedError, UnsupportedVideoError, VideoNotFoundError } from "../models/errors.js";
import type { Language, VideoChanges, VideoWithPosts } from "../models/video.js";

export interface VideoUpload {
  originalName: string;
  story: string;
  language: Language;
  content: Readable;
}

const YOUTUBE_FIELDS = ["title", "youtubeCategory", "youtubeType", "madeForKids"] as const;

function checkNotSending(video: VideoWithPosts) {
  if (video.posts.some(({ status }) => status === "sending")) {
    throw new PostNotAllowedError(MESSAGES.sendingNow);
  }
}

function checkEditable(video: VideoWithPosts, { details, captions }: VideoChanges) {
  checkNotSending(video);

  const sent = video.posts.filter(({ status }) => status === "sent");
  const isCaptionLocked = sent.some(
    ({ service, caption }) => captions[service] !== undefined && captions[service] !== caption,
  );
  const lockedFields = [
    ...(sent.some(({ service }) => service === "youtube") ? YOUTUBE_FIELDS : []),
    ...(sent.length > 0 ? (["aiGenerated"] as const) : []),
  ];
  const isFieldLocked = lockedFields.some(
    (field) => details[field] !== undefined && details[field] !== video[field],
  );

  if (isCaptionLocked || isFieldLocked) {
    throw new PostNotAllowedError(MESSAGES.lockedAfterSending);
  }
}

export class VideoService {
  constructor(
    private readonly storage: MediaStorage,
    private readonly videos: VideoRepository,
    private readonly maxBytes = MAX_VIDEO_BYTES,
  ) {}

  async upload({ content, ...details }: VideoUpload): Promise<VideoWithPosts> {
    const extension = path.extname(details.originalName).toLowerCase();

    if (!VIDEO_EXTENSIONS.includes(extension)) {
      throw new UnsupportedVideoError();
    }

    const file = await this.storage.save(content, extension, this.maxBytes);

    try {
      return await this.videos.create({ ...details, ...file });
    } catch (error) {
      await this.storage.delete(file.storedName);

      throw error;
    }
  }

  async list(): Promise<VideoWithPosts[]> {
    return this.videos.list();
  }

  async find(id: string): Promise<VideoWithPosts> {
    const video = await this.videos.findById(id);

    if (!video) {
      throw new VideoNotFoundError();
    }

    return video;
  }

  async update(id: string, changes: VideoChanges): Promise<VideoWithPosts> {
    await this.videos.update(id, changes, (video) => checkEditable(video, changes));

    return this.find(id);
  }

  async delete(id: string): Promise<void> {
    const video = await this.find(id);

    await this.videos.delete(id, checkNotSending);
    await this.storage.delete(video.storedName);
  }
}
