import type { Channel } from "../models/channel.js";

export interface Publisher {
  listChannels(): Promise<Channel[]>;
}
