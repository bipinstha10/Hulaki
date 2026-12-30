import type { Post, PostMode, PostResult } from "../models/post.js";
import type { NewVideo, VideoChanges, VideoWithPosts } from "../models/video.js";

export interface VideoRepository {
  create(video: NewVideo): Promise<VideoWithPosts>;
  list(): Promise<VideoWithPosts[]>;
  findById(id: string): Promise<VideoWithPosts | null>;
  update(id: string, changes: VideoChanges): Promise<void>;
  saveAsset(id: string, assetId: string, uploadedAt: Date): Promise<void>;
  claimPosts(postIds: string[], mode: PostMode): Promise<Post[]>;
  savePostResult(postId: string, result: PostResult): Promise<void>;
  delete(id: string): Promise<void>;
}
