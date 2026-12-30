import type { Post } from "../../src/models/post";
import type { Video } from "./api";
import { SERVICE_NAMES, STATUS_NAMES } from "./labels";
import { videoHref } from "./navigation";

function VideoStatus({ posts }: { posts: Post[] }) {
  const [first] = posts;

  if (first && posts.every(({ status }) => status === first.status)) {
    return <span data-status={first.status}>{STATUS_NAMES[first.status]}</span>;
  }

  return posts.map(({ id, service, status }) => (
    <span key={id} data-status={status}>
      {SERVICE_NAMES[service]}: {STATUS_NAMES[status]}
    </span>
  ));
}

export function VideoList({ videos }: { videos: Video[] }) {
  if (videos.length === 0) {
    return <p className="glass panel">No videos yet. Add one with “New video”.</p>;
  }

  return (
    <ul className="videos">
      {videos.map((video) => (
        <li key={video.id}>
          <a href={videoHref(video.id)} className="glass video">
            <span className="video-name">
              <strong>{video.title || video.originalName}</strong>
              <small>
                {Math.max(1, Math.round(video.size / 1_000_000))} MB ·{" "}
                {new Date(video.createdAt).toLocaleString([], {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </small>
            </span>
            <span className="statuses">
              <VideoStatus posts={video.posts} />
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
