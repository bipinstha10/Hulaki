import { useState, type FormEvent } from "react";
import { api } from "./api";

export function LoginForm({ onSignedIn }: { onSignedIn: (username: string) => void }) {
  const [error, setError] = useState("");
  const [isSending, setIsSending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = new FormData(event.currentTarget);

    setError("");
    setIsSending(true);

    try {
      const session = await api.login(String(form.get("username")), String(form.get("password")));

      onSignedIn(session.username);
    } catch (failure) {
      setError((failure as Error).message);
      setIsSending(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <label>
        Username
        <input name="username" autoComplete="username" required />
      </label>
      <label>
        Password
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      {error && <p role="alert">{error}</p>}
      <button disabled={isSending}>{isSending ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}
