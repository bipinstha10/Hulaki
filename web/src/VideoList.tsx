import type { Video } from "./api";
import { SERVICE_NAMES, STATUS_NAMES } from "./labels";

export function VideoList({ videos }: { videos: Video[] }) {
  return (
    <section>
      <h2>Your videos</h2>
      {videos.length === 0 && <p>No videos yet.</p>}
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
                <span key={post.id}>
                  {SERVICE_NAMES[post.service]}: {STATUS_NAMES[post.status]}
                </span>
              ))}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
