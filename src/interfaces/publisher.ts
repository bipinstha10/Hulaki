import type { Channel } from "../models/channel.js";
import type { Draft } from "../models/draft.js";

export interface Publisher {
  listChannels(): Promise<Channel[]>;
  uploadVideo(content: Blob, filename: string): Promise<string>;
  createDraft(draft: Draft): Promise<string>;
}
