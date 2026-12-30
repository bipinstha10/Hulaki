import type { Service } from "./post.js";
import type { YoutubeType } from "./video.js";

export interface Draft {
  channelId: string;
  service: Service;
  assetId: string;
  caption: string;
  title: string;
  youtubeCategory: string;
  youtubeType: YoutubeType;
  madeForKids: boolean;
  aiGenerated: boolean;
}
