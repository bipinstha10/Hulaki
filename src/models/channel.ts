import type { Service } from "./post.js";

export interface Channel {
  id: string;
  name: string;
  service: Service;
  isQueuePaused: boolean;
}
