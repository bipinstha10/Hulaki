import { useEffect, useState } from "react";
import type { Channel } from "../../src/models/channel";
import { api } from "./api";

const SERVICE_NAMES = { youtube: "YouTube", tiktok: "TikTok", instagram: "Instagram" };

export function ChannelList() {
  const [channels, setChannels] = useState<Channel[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .channels()
      .then(setChannels)
      .catch((failure: Error) => setError(failure.message));
  }, []);

  if (error) {
    return <p role="alert">{error}</p>;
  }

  if (!channels) {
    return <p>Loading channels…</p>;
  }

  return (
    <section>
      <h2>Your channels</h2>
      {channels.length === 0 && <p>No channels are connected in Buffer.</p>}
      <ul>
        {channels.map((channel) => (
          <li key={channel.id}>
            <strong>{SERVICE_NAMES[channel.service]}</strong>
            <span>{channel.name}</span>
            {channel.isQueuePaused && <em>Queue paused</em>}
          </li>
        ))}
      </ul>
    </section>
  );
}
