import { useEffect, useState } from "react";
import { api, ApiError } from "./api";
import { Dashboard } from "./Dashboard";
import { Landing } from "./Landing";
import { Logo } from "./Logo";
import { DASHBOARD_PATH, LOGIN_PATH } from "./navigation";
import "./styles.css";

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

  useEffect(() => {
    const path = username ? DASHBOARD_PATH : LOGIN_PATH;

    if (!isLoading && window.location.pathname !== path) {
      window.history.replaceState(null, "", path + window.location.hash);
    }
  }, [isLoading, username]);

  function signIn(name: string) {
    setError("");
    setUsername(name);
  }

  async function signOut() {
    try {
      await api.logout();
      setError("");
      setUsername(null);
    } catch (failure) {
      setError((failure as Error).message);
    }
  }

  if (isLoading) {
    return <main>Loading…</main>;
  }

  if (!username) {
    return <Landing error={error} onSignedIn={signIn} />;
  }

  return (
    <>
      <header>
        <h1>
          <Logo />
        </h1>
        <button type="button" className="quiet" onClick={signOut}>
          Log out
        </button>
      </header>
      <main>
        {error && <p role="alert">{error}</p>}
        <Dashboard />
      </main>
    </>
  );
}
