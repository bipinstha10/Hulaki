import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { isAppPath } from "./navigation";

// Each side brings its own global CSS, so only the one that is shown gets loaded.
async function loadPage() {
  if (isAppPath(window.location.pathname)) {
    return (await import("./App")).App;
  }

  return (await import("./landing/LandingPage")).LandingPage;
}

loadPage().then((Page) => {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <Page />
    </StrictMode>,
  );
});
