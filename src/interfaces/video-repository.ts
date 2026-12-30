import type { NewVideo, VideoChanges, VideoWithPosts } from "../models/video.js";

export interface VideoRepository {
  create(video: NewVideo): Promise<VideoWithPosts>;
  list(): Promise<VideoWithPosts[]>;
  findById(id: string): Promise<VideoWithPosts | null>;
  update(id: string, changes: VideoChanges): Promise<void>;
  delete(id: string): Promise<void>;
}
