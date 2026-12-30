import { useEffect, useRef, useState } from "react";
import { PostmanLogo } from "../art/PostmanLogo";
import { LOGIN_PATH } from "../navigation";

export function LandingHeader() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const header = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isMenuOpen) {
      return;
    }

    function closeOutside({ target }: PointerEvent) {
      if (!header.current?.contains(target as Node)) {
        setIsMenuOpen(false);
      }
    }

    function closeOnEscape({ key }: KeyboardEvent) {
      if (key === "Escape") {
        setIsMenuOpen(false);
        menuButton.current?.focus();
      }
    }

    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);

    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isMenuOpen]);

  return (
    <header ref={header} className="site-header">
      <a href="#top" className="brand">
        <PostmanLogo variant="colour" width="44" height="45" />
        hulaki
      </a>
      <button
        ref={menuButton}
        type="button"
        className="menu-button"
        aria-label="Menu"
        aria-expanded={isMenuOpen}
        aria-controls="main-menu"
        onClick={() => setIsMenuOpen(!isMenuOpen)}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24">
          <path
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            d={isMenuOpen ? "M5 5L19 19M19 5L5 19" : "M3 6H21M3 12H21M3 18H21"}
          />
        </svg>
      </button>
      <nav
        id="main-menu"
        className={isMenuOpen ? "nav nav-open" : "nav"}
        aria-label="Main"
        onClick={() => setIsMenuOpen(false)}
      >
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
