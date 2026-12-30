import type { Post, Service } from "./post.js";

export const LANGUAGES = ["nepali", "english", "both"] as const;
export const YOUTUBE_TYPES = ["short", "regular"] as const;

export type Language = (typeof LANGUAGES)[number];
export type YoutubeType = (typeof YOUTUBE_TYPES)[number];

export interface Video {
  id: string;
  originalName: string;
  storedName: string;
  size: number;
  story: string;
  language: Language;
  title: string | null;
  youtubeCategory: string;
  youtubeType: YoutubeType;
  madeForKids: boolean;
  aiGenerated: boolean;
  bufferAssetId: string | null;
  assetUploadedAt: Date | null;
  createdAt: Date;
}

export type NewVideo = Pick<
  Video,
  "originalName" | "storedName" | "size" | "story" | "language"
>;

export type VideoWithPosts = Video & { posts: Post[] };

export type VideoDetails = Pick<
  Video,
  | "title"
  | "story"
  | "language"
  | "youtubeCategory"
  | "youtubeType"
  | "madeForKids"
  | "aiGenerated"
>;

export interface VideoChanges {
  details: Partial<VideoDetails>;
  captions: Partial<Record<Service, string>>;
}
