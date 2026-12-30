import { PostmanLogo } from "../art/PostmanLogo";
import { LOGIN_PATH } from "../navigation";

export function LandingHeader() {
  return (
    <header className="site-header">
      <a href="#top" className="brand">
        <PostmanLogo variant="colour" width="44" height="45" />
        hulaki
      </a>
      <nav className="nav" aria-label="Main">
        <a href="#how">How it works</a>
        <a href="#captions">Captions</a>
        <a href="#control">Control</a>
      </nav>
      <a className="btn btn-small" href={LOGIN_PATH}>
        Sign in
      </a>
    </header>
  );
}
