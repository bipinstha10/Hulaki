import type { Channel } from "../../src/models/channel";
import type { PostMode, Service } from "../../src/models/post";
import type { VideoChanges, VideoWithPosts } from "../../src/models/video";

export type Video = Omit<VideoWithPosts, "createdAt" | "assetUploadedAt"> & {
  createdAt: string;
  assetUploadedAt: string | null;
};

export type VideoEdits = VideoChanges["details"] & { captions?: VideoChanges["captions"] };

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(method: string, url: string, body?: object): Promise<T> {
  const response = await fetch(url, {
    method,
    headers: body ? { "content-type": "application/json" } : {},
    body: body ? JSON.stringify(body) : null,
  }).catch(() => {
    throw new ApiError(0, "Hulaki is not answering. Check that it is running.");
  });

  if (!response.ok) {
    const reply = await response.json().catch(() => ({}));

    throw new ApiError(response.status, reply.error ?? "Hulaki is not answering. Check that it is running.");
  }

  return response.status === 204 ? (undefined as T) : response.json();
}

export const api = {
  session: () => request<{ username: string }>("GET", "/api/session"),
  login: (username: string, password: string) =>
    request<{ username: string }>("POST", "/api/login", { username, password }),
  logout: () => request<void>("POST", "/api/logout"),
  channels: () => request<Channel[]>("GET", "/api/channels"),
  videos: () => request<Video[]>("GET", "/api/videos"),
  updateVideo: (id: string, changes: VideoEdits) =>
    request<Video>("PATCH", `/api/videos/${id}`, changes),
  sendPosts: (id: string, services: Service[], mode: PostMode) =>
    request<Video>("POST", `/api/videos/${id}/drafts`, { services, mode }),
};
