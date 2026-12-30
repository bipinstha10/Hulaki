import { useState } from "react";
import { MESSAGES } from "../../src/constants/messages";
import type { Post, Service } from "../../src/models/post";
import type { Video } from "./api";
import { SERVICE_NAMES, STATUS_NAMES } from "./labels";

const CHECK_BUFFER_FIRST: string[] = [MESSAGES.bufferResultUnknown, MESSAGES.sendingInterrupted];

function canSend({ status }: Post) {
  return status === "pending" || status === "failed";
}

interface SendPanelProps {
  video: Video;
  isSending: boolean;
  hasUnsavedChanges: boolean;
  onSend: (services: Service[]) => Promise<void>;
}

export function SendPanel({ video, isSending, hasUnsavedChanges, onSend }: SendPanelProps) {
  const [choices, setChoices] = useState<Partial<Record<Service, boolean>>>({});
  const [error, setError] = useState("");

  const isChosen = (post: Post) =>
    canSend(post) &&
    (choices[post.service] ?? !(post.error && CHECK_BUFFER_FIRST.includes(post.error)));
  const chosen = video.posts.filter(isChosen).map(({ service }) => service);

  async function send() {
    setError("");

    try {
      await onSend(chosen);
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setChoices({});
    }
  }

  return (
    <section>
      <h3>Send to Buffer</h3>
      <ul>
        {video.posts.map((post) => (
          <li key={post.id}>
            <label className="check">
              <input
                type="checkbox"
                checked={isChosen(post)}
                disabled={isSending || !canSend(post)}
                onChange={({ target }) =>
                  setChoices({ ...choices, [post.service]: target.checked })
                }
              />
              {SERVICE_NAMES[post.service]}
            </label>
            <span className="status" role="status">
              {STATUS_NAMES[post.status]}
            </span>
            {post.error && <p role="alert">{post.error}</p>}
          </li>
        ))}
      </ul>
      {error && <p role="alert">{error}</p>}
      {video.posts.some(canSend) || isSending ? (
        <button
          type="button"
          disabled={isSending || hasUnsavedChanges || chosen.length === 0}
          onClick={send}
        >
          {isSending
            ? "Sending…"
            : hasUnsavedChanges
              ? "Save your changes first"
              : "Save as Buffer drafts"}
        </button>
      ) : (
        <p>All channels are in Buffer.</p>
      )}
    </section>
  );
}
