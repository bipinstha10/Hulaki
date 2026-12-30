import { SERVICES } from "../../../src/models/post";
import { SERVICE_NAMES } from "../labels";
import { CAPTIONS, QUEUE_TIMES } from "./constants";

export function HowItWorks() {
  return (
    <section id="how" className="how">
      <h2>Hand it over once.</h2>
      <ol>
        <li className="step step-upload">
          <h3>1. Drop in the video</h3>
          <p>Add the file and paste your voiceover script, or a few lines about the story.</p>
          <div className="drop-zone" aria-hidden="true">
            <div className="drop">
              <svg viewBox="0 0 112 140">
                <rect width="112" height="140" rx="8" fill="#274267" />
                <circle cx="82" cy="32" r="14" fill="#FBE3A6" />
                <path
                  fill="#1D3353"
                  d="M0 92L30 62L56 88L82 58L112 90V132a8 8 0 0 1-8 8H8a8 8 0 0 1-8-8z"
                />
                <path fill="#fff" d="M44 54L74 72L44 90z" />
              </svg>
              <div className="file-name">black-cat.mp4</div>
            </div>
          </div>
        </li>
        <li className="step step-approve">
          <h3>2. Approve the words</h3>
          <p>
            AI drafts a title and a caption for each app. Change anything that doesn’t sound like
            you.
          </p>
          <div className="draft" aria-hidden="true">
            <div className="draft-text" lang="ne">
              {CAPTIONS.ne.youtube.title}
              <span className="blink" />
            </div>
            <div className="draft-approve">Approve</div>
          </div>
        </li>
        <li className="step step-queue">
          <h3>3. Off it goes</h3>
          <p>
            The video joins your Buffer queue for every channel and goes out at the times you set.
          </p>
          <div className="queue" aria-hidden="true">
            {SERVICES.map((service) => (
              <div key={service} className="queue-row">
                <span>{SERVICE_NAMES[service]}</span>
                <span className="queue-time">{QUEUE_TIMES[service]}</span>
              </div>
            ))}
          </div>
        </li>
      </ol>
    </section>
  );
}
