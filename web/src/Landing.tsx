import { SERVICES } from "../../src/models/post";
import { DELIVERY_STEPS, SERVICE_NAMES } from "./labels";
import { LoginForm } from "./LoginForm";
import { Logo } from "./Logo";

interface LandingProps {
  error: string;
  onSignedIn: (username: string) => void;
}

export function Landing({ error, onSignedIn }: LandingProps) {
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
            <ul className="route" aria-label="Channels">
              {SERVICES.map((service) => (
                <li key={service}>{SERVICE_NAMES[service]}</li>
              ))}
            </ul>
          </div>
          <section className="card">
            <h2>Sign in</h2>
            {error && <p role="alert">{error}</p>}
            <LoginForm onSignedIn={onSignedIn} />
          </section>
        </div>
        <section>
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
    </>
  );
}
