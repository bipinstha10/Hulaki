import type { Service } from "../models/post.js";

export const BUFFER_API_URL = "https://api.buffer.com";
export const BUFFER_UPLOAD_URL = "https://uploads.buffer.com/uploads";
export const BUFFER_TIMEOUT_MS = 15_000;
export const BUFFER_UPLOAD_TIMEOUT_MS = 10 * 60 * 1000;
export const BUFFER_PART_BYTES = 48 * 1024 * 1024;
export const ASSET_REUSE_MS = 6 * 24 * 60 * 60 * 1000;
// Buffer has paused automatic YouTube posts on the Free plan, and visibility defaults to public.
export const QUEUE_BLOCKED_SERVICES: readonly Service[] = ["youtube"];
