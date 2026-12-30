import { useState } from "react";
import { SERVICES, type Service } from "../../../src/models/post";
import { SERVICE_NAMES } from "../labels";
import {
  CAPTION_LANGUAGES,
  CAPTIONS,
  FIRST_CAPTION_TEXT,
  type CaptionLanguage,
} from "./constants";

export function Captions() {
  const [channel, setChannel] = useState<Service>("youtube");
  const [language, setLanguage] = useState<CaptionLanguage>("ne");
  const [hasChosen, setHasChosen] = useState(false);

  const caption = CAPTIONS[language][channel];

  function chooseChannel(service: Service) {
    setChannel(service);
    setHasChosen(true);
  }

  function chooseLanguage(code: CaptionLanguage) {
    setLanguage(code);
    setHasChosen(true);
  }

  return (
    <section id="captions" className="captions dark">
      <div className="captions-card">
        <div className="captions-intro">
          <h2>Same story, said right for each app.</h2>
          <p>
            Write in Nepali, English or both. Hulaki works only from your story notes, so it doesn’t
            make up a plot you never told.
          </p>
          <div className="chips chips-channel" role="group" aria-label="Channel">
            {SERVICES.map((service) => (
              <button
                key={service}
                type="button"
                className="chip"
                aria-pressed={service === channel}
                onClick={() => chooseChannel(service)}
              >
                {SERVICE_NAMES[service]}
              </button>
            ))}
          </div>
          <div className="chips chips-language" role="group" aria-label="Caption language">
            {CAPTION_LANGUAGES.map(({ code, name }) => (
              <button
                key={code}
                type="button"
                className="chip"
                aria-pressed={code === language}
                onClick={() => chooseLanguage(code)}
              >
                {name}
              </button>
            ))}
          </div>
        </div>
        <div className="caption" aria-live="polite">
          <div className="caption-name">{SERVICE_NAMES[channel]}</div>
          <div className="caption-title" hidden={!caption.title}>
            {caption.title}
          </div>
          <div className="caption-text">{hasChosen ? caption.text : FIRST_CAPTION_TEXT}</div>
          <div className="caption-tags">{caption.tags}</div>
        </div>
      </div>
    </section>
  );
}
