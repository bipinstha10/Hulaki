import { CatVideo } from "./art/CatVideo";
import { Hills } from "./art/Hills";
import { PostmanLogo } from "./art/PostmanLogo";
import { Footer } from "./Footer";
import { LoginForm } from "./LoginForm";
import { Logo } from "./Logo";

interface LoginPageProps {
  error: string;
  onSignedIn: (username: string) => void;
}

export function LoginPage({ error, onSignedIn }: LoginPageProps) {
  return (
    <>
      <header>
        <Logo />
      </header>
      <main className="login">
        <div className="login-form">
          <h1>Welcome back.</h1>
          <p>Sign in and hand over your next video.</p>
          {error && <p role="alert">{error}</p>}
          <LoginForm onSignedIn={onSignedIn} />
        </div>
        <div className="scene" aria-hidden="true">
          <Hills />
          <div className="road" />
          <div className="phone">
            <CatVideo />
          </div>
          <PostmanLogo variant="outlined" className="postman" />
        </div>
      </main>
      <Footer />
    </>
  );
}
