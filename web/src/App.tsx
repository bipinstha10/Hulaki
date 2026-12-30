import { useEffect, useState } from "react";
import { api, ApiError } from "./api";
import { Dashboard } from "./Dashboard";
import { Footer } from "./Footer";
import { LoginPage } from "./LoginPage";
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
    return <LoginPage error={error} onSignedIn={signIn} />;
  }

  return (
    <>
      <header>
        <Logo />
        <button type="button" className="quiet" onClick={signOut}>
          Sign out
        </button>
      </header>
      <main>
        {error && <p role="alert">{error}</p>}
        <Dashboard />
      </main>
      <Footer />
    </>
  );
}
