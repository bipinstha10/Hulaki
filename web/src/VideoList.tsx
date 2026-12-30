import { useState } from "react";
import type { Service } from "../../src/models/post";
import type { Video } from "./api";
import { SERVICE_NAMES, STATUS_NAMES } from "./labels";
import { VideoEditor } from "./VideoEditor";

interface VideoListProps {
  videos: Video[];
  sendingIds: string[];
  onSaved: (video: Video) => void;
  onSend: (id: string, services: Service[]) => Promise<void>;
}

export function VideoList({ videos, sendingIds, onSaved, onSend }: VideoListProps) {
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <>
      {videos.length === 0 && <p>No videos yet. Add one with “New video”.</p>}
      <ul>
        {videos.map((video) => (
          <li key={video.id} className="video">
            <strong>{video.title || video.originalName}</strong>
            <small>
              {Math.max(1, Math.round(video.size / 1_000_000))} MB ·{" "}
              {new Date(video.createdAt).toLocaleString()}
            </small>
            <span className="statuses">
              {video.posts.map((post) => (
                <span key={post.id} data-status={post.status}>
                  {SERVICE_NAMES[post.service]}: {STATUS_NAMES[post.status]}
                </span>
              ))}
            </span>
            <button
              type="button"
              className="quiet"
              aria-expanded={openId === video.id}
              onClick={() => setOpenId(openId === video.id ? null : video.id)}
            >
              {openId === video.id ? "Close" : "Open"}
            </button>
            {openId === video.id && (
              <VideoEditor
                video={video}
                isSending={
                  sendingIds.includes(video.id) ||
                  video.posts.some(({ status }) => status === "sending")
                }
                onSaved={onSaved}
                onSend={(services) => onSend(video.id, services)}
              />
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
