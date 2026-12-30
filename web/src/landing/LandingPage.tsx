import { useEffect } from "react";
import { Captions } from "./Captions";
import { PAGE_TITLE } from "./constants";
import { Control } from "./Control";
import { Hero } from "./Hero";
import { HowItWorks } from "./HowItWorks";
import "./landing.css";
import { LandingFooter } from "./LandingFooter";
import { LandingHeader } from "./LandingHeader";
import { Start } from "./Start";
import { Statement } from "./Statement";

export function LandingPage() {
  useEffect(() => {
    document.title = PAGE_TITLE;
    // The browser looks for the section before React has drawn it.
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }, []);

  return (
    <div id="top" className="landing-page">
      <LandingHeader />
      <main>
        <Hero />
        <Statement />
        <HowItWorks />
        <Captions />
        <Control />
        <Start />
      </main>
      <LandingFooter />
    </div>
  );
}
