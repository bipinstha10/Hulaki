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

interface UploadFormProps {
  onUploaded: (video: Video) => void;
  onCancel: () => void;
}

export function UploadForm({ onUploaded, onCancel }: UploadFormProps) {
  const [percent, setPercent] = useState<number | null>(null);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = new FormData(event.currentTarget);
    const problem = findProblem(form.get("video") as File);

    setError(problem);

    if (problem) {
      return;
    }

    setPercent(0);

    try {
      onUploaded(await uploadVideo(form, setPercent));
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setPercent(null);
    }
  }

  return (
    <section className="block blue">
      <h2>New video</h2>
      <form onSubmit={submit}>
        {/* The server reads the fields in order, so the video stays last. */}
        <label>
          Story notes
          <textarea name="story" rows={5} required autoFocus />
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
          <input
            name="video"
            type="file"
            accept={VIDEO_EXTENSIONS.join(",")}
            required
            onChange={({ target }) => setFileName(target.files?.[0]?.name ?? "")}
          />
          {fileName && <small className="file-name">{fileName}</small>}
        </label>
        {error && <p role="alert">{error}</p>}
        {percent !== null && <progress value={percent} max={100} aria-label="Upload progress" />}
        <div className="actions">
          <button disabled={percent !== null}>
            {percent === null ? "Upload" : percent < 100 ? `Uploading ${percent}%` : "Saving…"}
          </button>
          <button type="button" className="quiet" disabled={percent !== null} onClick={onCancel}>
            Cancel
          </button>
        </div>
      </form>
    </section>
  );
}
