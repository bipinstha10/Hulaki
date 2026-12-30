export const SERVICES = ["youtube", "tiktok", "instagram"] as const;
export const POST_STATUSES = ["pending", "sending", "sent", "failed"] as const;
export const POST_MODES = ["draft", "queue"] as const;

export type Service = (typeof SERVICES)[number];
export type PostStatus = (typeof POST_STATUSES)[number];
export type PostMode = (typeof POST_MODES)[number];

export type PostResult = Pick<Post, "status" | "mode" | "bufferPostId" | "error">;

export interface Post {
  id: string;
  videoId: string;
  service: Service;
  caption: string;
  status: PostStatus;
  mode: PostMode | null;
  bufferPostId: string | null;
  error: string | null;
}
