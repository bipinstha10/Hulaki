import path from "node:path";
import type { Readable } from "node:stream";
import { MAX_VIDEO_BYTES, VIDEO_EXTENSIONS } from "../constants/media.js";
import type { MediaStorage } from "../interfaces/media-storage.js";
import type { VideoRepository } from "../interfaces/video-repository.js";
import { UnsupportedVideoError, VideoNotFoundError } from "../models/errors.js";
import type { Language, VideoChanges, VideoWithPosts } from "../models/video.js";

export interface VideoUpload {
  originalName: string;
  story: string;
  language: Language;
  content: Readable;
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
    await this.videos.update(id, changes);

    return this.find(id);
  }

  async delete(id: string): Promise<void> {
    const video = await this.find(id);

    await this.videos.delete(id);
    await this.storage.delete(video.storedName);
  }
}
