import { useRef } from "react";
import { SERVICES } from "../../src/models/post";
import { DELIVERY_STEPS, SERVICE_NAMES } from "./labels";
import { LoginForm } from "./LoginForm";
import { Logo } from "./Logo";

interface LandingProps {
  error: string;
  onSignedIn: (username: string) => void;
}

export function Landing({ error, onSignedIn }: LandingProps) {
  const dialog = useRef<HTMLDialogElement>(null);

  function openLogin() {
    dialog.current?.showModal();
    dialog.current?.querySelector("input")?.focus();
  }

  return (
    <>
      <header>
        <Logo />
      </header>
      <main className="landing">
        <div className="hero">
          <div className="pitch">
            <h1>One video, delivered everywhere.</h1>
            <p>
              Upload a video once. Hulaki sends it to each channel as a Buffer draft, so you can
              check it before it goes live.
            </p>
            {error && <p role="alert">{error}</p>}
            <button type="button" onClick={openLogin}>
              Log in
            </button>
          </div>
          <div className="parcel">
            <div className="glass parcel-video" aria-hidden="true" />
            <ul aria-label="Channels">
              {SERVICES.map((service) => (
                <li key={service} className="glass">
                  {SERVICE_NAMES[service]}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <section className="glass panel">
          <h2>How a video gets delivered</h2>
          <ol className="steps">
            {DELIVERY_STEPS.map(({ title, text }) => (
              <li key={title}>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>
      <footer>
        <span lang="ne">हुलाकी</span> is Nepali for postal carrier. This is a private app with one
        owner.
      </footer>
      <dialog ref={dialog} className="glass" aria-labelledby="login-title">
        <div className="section-head">
          <h2 id="login-title">Log in</h2>
          <button type="button" className="quiet" onClick={() => dialog.current?.close()}>
            Close
          </button>
        </div>
        <LoginForm onSignedIn={onSignedIn} />
      </dialog>
    </>
  );
}
