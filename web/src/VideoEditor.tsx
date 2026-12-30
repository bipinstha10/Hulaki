import { useState, type FormEvent } from "react";
import { MAX_CAPTION_LENGTH, MAX_TITLE_LENGTH } from "../../src/constants/limits";
import { YOUTUBE_CATEGORIES } from "../../src/constants/youtube";
import type { Service } from "../../src/models/post";
import { LANGUAGES, YOUTUBE_TYPES, type Language, type YoutubeType } from "../../src/models/video";
import { api, type Video, type VideoEdits } from "./api";
import { SendPanel } from "./SendPanel";
import { CATEGORY_NAMES, LANGUAGE_NAMES, SERVICE_NAMES, YOUTUBE_TYPE_NAMES } from "./labels";

function readFields(video: Video) {
  return {
    title: video.title ?? "",
    story: video.story,
    language: video.language,
    youtubeCategory: video.youtubeCategory,
    youtubeType: video.youtubeType,
    madeForKids: video.madeForKids,
    aiGenerated: video.aiGenerated,
  };
}

function readCaptions(video: Video) {
  return Object.fromEntries(video.posts.map(({ service, caption }) => [service, caption])) as Record<
    Service,
    string
  >;
}

function pickChanges<T extends object>(before: T, after: T): Partial<T> {
  const keys = Object.keys(after) as (keyof T)[];

  return Object.fromEntries(
    keys.filter((key) => after[key] !== before[key]).map((key) => [key, after[key]]),
  ) as Partial<T>;
}

interface VideoEditorProps {
  video: Video;
  isSending: boolean;
  onSaved: (video: Video) => void;
  onSend: (services: Service[]) => Promise<void>;
}

export function VideoEditor({ video, isSending, onSaved, onSend }: VideoEditorProps) {
  const [fields, setFields] = useState(() => readFields(video));
  const [captions, setCaptions] = useState(() => readCaptions(video));
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  const changedCaptions = pickChanges(readCaptions(video), captions);
  const changes: VideoEdits = pickChanges(readFields(video), fields);
  const sent = video.posts.filter(({ status }) => status === "sent").map(({ service }) => service);
  const isYoutubeSent = sent.includes("youtube");

  if (Object.keys(changedCaptions).length > 0) {
    changes.captions = changedCaptions;
  }

  const isChanged = Object.keys(changes).length > 0;

  function change(update: Partial<typeof fields>) {
    setFields({ ...fields, ...update });
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setError("");

    if (/[<>]/.test(fields.title + captions.youtube)) {
      setError("YouTube does not allow < or > in the title or caption.");

      return;
    }

    setIsSaving(true);

    try {
      const saved = await api.updateVideo(video.id, changes);

      setFields(readFields(saved));
      setCaptions(readCaptions(saved));
      onSaved(saved);
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="editor">
      <video controls playsInline preload="metadata" src={`/api/videos/${video.id}/file`} />
      <fieldset disabled={isSaving || isSending}>
        <label>
          Title
          <input
            value={fields.title}
            maxLength={MAX_TITLE_LENGTH}
            disabled={isYoutubeSent}
            onChange={({ target }) => change({ title: target.value })}
          />
          <small>
            {fields.title.length} / {MAX_TITLE_LENGTH}
          </small>
        </label>
        {video.posts.map(({ service }) => (
          <label key={service}>
            {SERVICE_NAMES[service]} caption
            <textarea
              rows={4}
              value={captions[service]}
              maxLength={MAX_CAPTION_LENGTH[service]}
              disabled={sent.includes(service)}
              onChange={({ target }) => setCaptions({ ...captions, [service]: target.value })}
            />
            <small>
              {sent.includes(service)
                ? "Already in Buffer. Change it there."
                : `${captions[service].length} / ${MAX_CAPTION_LENGTH[service]}`}
            </small>
          </label>
        ))}
        <label>
          YouTube type
          <select
            value={fields.youtubeType}
            disabled={isYoutubeSent}
            onChange={({ target }) => change({ youtubeType: target.value as YoutubeType })}
          >
            {YOUTUBE_TYPES.map((type) => (
              <option key={type} value={type}>
                {YOUTUBE_TYPE_NAMES[type]}
              </option>
            ))}
          </select>
        </label>
        <label>
          YouTube category
          <select
            value={fields.youtubeCategory}
            disabled={isYoutubeSent}
            onChange={({ target }) => change({ youtubeCategory: target.value })}
          >
            {YOUTUBE_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {CATEGORY_NAMES[category]}
              </option>
            ))}
          </select>
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={fields.madeForKids}
            disabled={isYoutubeSent}
            onChange={({ target }) => change({ madeForKids: target.checked })}
          />
          Made for kids (YouTube)
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={fields.aiGenerated}
            disabled={sent.length > 0}
            onChange={({ target }) => change({ aiGenerated: target.checked })}
          />
          Contains AI-generated content
        </label>
        <label>
          Story notes
          <textarea
            rows={4}
            required
            value={fields.story}
            onChange={({ target }) => change({ story: target.value })}
          />
        </label>
        <label>
          Caption language
          <select
            value={fields.language}
            onChange={({ target }) => change({ language: target.value as Language })}
          >
            {LANGUAGES.map((language) => (
              <option key={language} value={language}>
                {LANGUAGE_NAMES[language]}
              </option>
            ))}
          </select>
        </label>
        {error && <p role="alert">{error}</p>}
        <button disabled={!isChanged}>
          {isSaving ? "Saving…" : isChanged ? "Save changes" : "Saved"}
        </button>
      </fieldset>
      <SendPanel
        video={video}
        isSending={isSending}
        hasUnsavedChanges={isChanged || isSaving}
        onSend={onSend}
      />
    </form>
  );
}
