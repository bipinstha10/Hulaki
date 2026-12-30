import { useState } from "react";
import { MAX_CAPTION_LENGTH } from "../../src/constants/limits";
import type { Post, Service } from "../../src/models/post";
import { SERVICE_NAMES } from "./labels";

type Captions = Record<Service, string>;

interface CaptionFieldsProps {
  posts: Post[];
  captions: Captions;
  onChange: (captions: Captions) => void;
}

export function CaptionFields({ posts, captions, onChange }: CaptionFieldsProps) {
  const sent = posts.filter(({ status }) => status === "sent").map(({ service }) => service);
  const editable = posts.map(({ service }) => service).filter((service) => !sent.includes(service));
  const sharedCaption = editable[0] ? captions[editable[0]] : "";
  const isSame = editable.every((service) => captions[service] === sharedCaption);

  const [isShared, setIsShared] = useState(isSame);

  const canShare = editable.length > 1;
  const sharedLimit = Math.min(...editable.map((service) => MAX_CAPTION_LENGTH[service]));
  const separate = canShare && isShared ? sent : posts.map(({ service }) => service);

  function changeAll(caption: string) {
    onChange({ ...captions, ...Object.fromEntries(editable.map((service) => [service, caption])) });
  }

  function toggleShared() {
    if (!isShared && !isSame) {
      const source = SERVICE_NAMES[editable[0]!];

      if (!window.confirm(`Use the ${source} caption everywhere? The other captions are replaced.`)) {
        return;
      }

      changeAll(sharedCaption.slice(0, sharedLimit));
    }

    setIsShared(!isShared);
  }

  return (
    <>
      {canShare && isShared && (
        <label>
          {sent.length > 0 ? "Caption for the remaining channels" : "Caption for all channels"}
          <textarea
            rows={6}
            value={sharedCaption}
            maxLength={sharedLimit}
            onChange={({ target }) => changeAll(target.value)}
          />
          <small>
            {sharedCaption.length} / {sharedLimit}
          </small>
        </label>
      )}
      {separate.map((service) => (
        <label key={service}>
          {SERVICE_NAMES[service]} caption
          <textarea
            rows={4}
            value={captions[service]}
            maxLength={MAX_CAPTION_LENGTH[service]}
            disabled={sent.includes(service)}
            onChange={({ target }) => onChange({ ...captions, [service]: target.value })}
          />
          <small>
            {sent.includes(service)
              ? "Already in Buffer. Change it there."
              : `${captions[service].length} / ${MAX_CAPTION_LENGTH[service]}`}
          </small>
        </label>
      ))}
      {canShare && (
        <button type="button" className="link" onClick={toggleShared}>
          {isShared ? "Write a different caption for each channel" : "Use one caption for all channels"}
        </button>
      )}
    </>
  );
}
