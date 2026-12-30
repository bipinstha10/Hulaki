import type { Service } from "../../src/models/post";
import type { Video } from "./api";
import { SERVICE_NAMES, STATUS_NAMES } from "./labels";
import { canSend, isChosen, type ChannelChoices } from "./sending";

interface SendPanelProps {
  video: Video;
  choices: ChannelChoices;
  isSending: boolean;
  onChoose: (service: Service, isChecked: boolean) => void;
}

export function SendPanel({ video, choices, isSending, onChoose }: SendPanelProps) {
  return (
    <section className="glass panel">
      <h3>Send to</h3>
      <ul className="channels">
        {video.posts.map((post) => (
          <li key={post.id} className="inset">
            <label className="check">
              <input
                type="checkbox"
                checked={isChosen(post, choices)}
                disabled={isSending || !canSend(post)}
                onChange={({ target }) => onChoose(post.service, target.checked)}
              />
              <strong>{SERVICE_NAMES[post.service]}</strong>
            </label>
            <small role="status" data-status={post.status}>
              {STATUS_NAMES[post.status]}
            </small>
            {post.error && <p role="alert">{post.error}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}
