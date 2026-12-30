import { useEffect, useState } from "react";
import { api, ApiError } from "./api";
import logoOnDark from "./assets/hulaki-runner-logo-on-dark.svg";
import logo from "./assets/hulaki-runner-logo.svg";
import { Dashboard } from "./Dashboard";
import { LoginForm } from "./LoginForm";

export function App() {
  const [username, setUsername] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .session()
      .then((session) => setUsername(session.username))
      .catch((failure: Error) => {
        if (!(failure instanceof ApiError && failure.status === 401)) {
          setError(failure.message);
        }
      })
      .finally(() => setIsLoading(false));
  }, []);

  async function signOut() {
    try {
      await api.logout();
      setUsername(null);
    } catch (failure) {
      setError((failure as Error).message);
    }
  }

  if (isLoading) {
    return <main>Loading…</main>;
  }

  return (
    <main>
      <header>
        <h1 className="logo">
          <picture>
            <source srcSet={logoOnDark} media="(prefers-color-scheme: dark)" />
            <img src={logo} alt="Hulaki" />
          </picture>
        </h1>
        {username && (
          <button type="button" className="quiet" onClick={signOut}>
            Sign out
          </button>
        )}
      </header>
      {error && <p role="alert">{error}</p>}
      {username ? <Dashboard /> : <LoginForm onSignedIn={setUsername} />}
    </main>
  );
}
