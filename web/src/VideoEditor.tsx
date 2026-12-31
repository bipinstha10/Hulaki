import { useEffect, useState, type FormEvent } from "react";
import { MAX_TITLE_LENGTH } from "../../src/constants/limits";
import { YOUTUBE_CATEGORIES } from "../../src/constants/youtube";
import type { PostMode, Service } from "../../src/models/post";
import { LANGUAGES, YOUTUBE_TYPES, type Language, type YoutubeType } from "../../src/models/video";
import { api, type Video, type VideoEdits } from "./api";
import { CaptionFields } from "./CaptionFields";
import { CATEGORY_NAMES, LANGUAGE_NAMES, YOUTUBE_TYPE_NAMES } from "./labels";
import { LIST_HREF } from "./navigation";
import { canQueue, canSend, describeQueueing, isChosen, type ChannelChoices } from "./sending";
import { SendPanel } from "./SendPanel";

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
  onSend: (services: Service[], mode: PostMode) => Promise<void>;
  onUnsavedChange: (hasUnsavedChanges: boolean) => void;
}

export function VideoEditor({
  video,
  isSending,
  onSaved,
  onSend,
  onUnsavedChange,
}: VideoEditorProps) {
  const [fields, setFields] = useState(() => readFields(video));
  const [captions, setCaptions] = useState(() => readCaptions(video));
  const [choices, setChoices] = useState<ChannelChoices>({});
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
  const isBusy = isSaving || isSending;
  const chosen = video.posts
    .filter((post) => isChosen(post, choices))
    .map(({ service }) => service);
  const queueable = chosen.filter(canQueue);

  useEffect(() => {
    if (!isChanged) {
      return;
    }

    const warn = (event: BeforeUnloadEvent) => event.preventDefault();

    onUnsavedChange(true);
    window.addEventListener("beforeunload", warn);

    return () => {
      onUnsavedChange(false);
      window.removeEventListener("beforeunload", warn);
    };
  }, [isChanged]);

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

    if (!fields.story.trim()) {
      setError("The story notes can't be empty. They are under “Notes”.");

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

  async function send(services: Service[], mode: PostMode) {
    setError("");

    try {
      await onSend(services, mode);
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setChoices({});
    }
  }

  function addToQueue() {
    if (window.confirm(describeQueueing(chosen))) {
      send(queueable, "queue");
    }
  }

  function describeState() {
    if (isSending) {
      return "Sending to Buffer…";
    }

    if (isChanged) {
      return "Unsaved changes";
    }

    return video.posts.some(canSend) ? "Saved" : "All channels are in Buffer";
  }

  return (
    <form onSubmit={save} className="editor">
      <div className="editor-bar">
        <a href={LIST_HREF} className="back">
          ← Your videos
        </a>
        <div className="editor-actions">
          {error && <p role="alert">{error}</p>}
          <small role="status">{describeState()}</small>
          <button className={isChanged ? undefined : "quiet"} disabled={!isChanged || isBusy}>
            {isSaving ? "Saving…" : "Save"}
          </button>
          {(isSending || video.posts.some(canSend)) && (
            <>
              <button
                type="button"
                className="quiet"
                disabled={isChanged || isBusy || queueable.length === 0}
                title={isChanged ? "Save your changes first" : undefined}
                onClick={addToQueue}
              >
                Add to queue
              </button>
              <button
                type="button"
                className={isChanged ? "quiet" : undefined}
                disabled={isChanged || isBusy || chosen.length === 0}
                title={isChanged ? "Save your changes first" : undefined}
                onClick={() => send(chosen, "draft")}
              >
                {isSending ? "Sending…" : "Send drafts"}
              </button>
            </>
          )}
        </div>
      </div>
      <h1>{video.title || video.originalName}</h1>
      <div className="editor-grid">
        <div className="preview">
          <video controls playsInline preload="metadata" src={`/api/videos/${video.id}/file`} />
        </div>
        <fieldset disabled={isBusy}>
          <section className="block pink">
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
            <CaptionFields posts={video.posts} captions={captions} onChange={setCaptions} />
          </section>
          <SendPanel
            video={video}
            choices={choices}
            isSending={isSending}
            onChoose={(service, isChecked) => setChoices({ ...choices, [service]: isChecked })}
          />
          <details className="block grey">
            <summary>
              <strong>Post settings</strong>
              <small>
                {YOUTUBE_TYPE_NAMES[fields.youtubeType]} ·{" "}
                {CATEGORY_NAMES[fields.youtubeCategory as keyof typeof CATEGORY_NAMES]}
                {fields.madeForKids && " · Made for kids"}
                {fields.aiGenerated && " · AI-generated"}
              </small>
            </summary>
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
          </details>
          <details className="block grey">
            <summary>
              <strong>Notes</strong>
              <small>Story and caption language</small>
            </summary>
            <label>
              Story notes
              <textarea
                rows={4}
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
          </details>
        </fieldset>
      </div>
    </form>
  );
}
