import { useState, type FormEvent } from "react";
import { MAX_VIDEO_BYTES, VIDEO_EXTENSIONS } from "../../src/constants/media";
import { MESSAGES } from "../../src/constants/messages";
import { LANGUAGES } from "../../src/models/video";
import type { Video } from "./api";
import { LANGUAGE_NAMES } from "./labels";
import { uploadVideo } from "./upload";

function findProblem(file: File) {
  if (!VIDEO_EXTENSIONS.some((extension) => file.name.toLowerCase().endsWith(extension))) {
    return MESSAGES.unsupportedVideo;
  }

  return file.size > MAX_VIDEO_BYTES ? MESSAGES.videoTooLarge : "";
}

export function UploadForm({ onUploaded }: { onUploaded: (video: Video) => void }) {
  const [percent, setPercent] = useState<number | null>(null);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const element = event.currentTarget;
    const form = new FormData(element);
    const problem = findProblem(form.get("video") as File);

    setError(problem);

    if (problem) {
      return;
    }

    setPercent(0);

    try {
      onUploaded(await uploadVideo(form, setPercent));
      element.reset();
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setPercent(null);
    }
  }

  return (
    <section>
      <h2>New video</h2>
      <form onSubmit={submit}>
        {/* The server reads the fields in order, so the video stays last. */}
        <label>
          Story notes
          <textarea name="story" rows={5} required />
        </label>
        <label>
          Caption language
          <select name="language">
            {LANGUAGES.map((language) => (
              <option key={language} value={language}>
                {LANGUAGE_NAMES[language]}
              </option>
            ))}
          </select>
        </label>
        <label>
          Video
          <input name="video" type="file" accept={VIDEO_EXTENSIONS.join(",")} required />
        </label>
        {error && <p role="alert">{error}</p>}
        {percent !== null && <progress value={percent} max={100} aria-label="Upload progress" />}
        <button disabled={percent !== null}>
          {percent === null ? "Upload" : percent < 100 ? `Uploading ${percent}%` : "Saving…"}
        </button>
      </form>
    </section>
  );
}
