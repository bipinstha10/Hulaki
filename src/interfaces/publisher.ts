import type { Channel } from "../models/channel.js";

export interface Publisher {
  listChannels(): Promise<Channel[]>;
  uploadVideo(content: Blob, filename: string): Promise<string>;
}
