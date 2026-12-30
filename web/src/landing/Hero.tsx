import { SERVICES } from "../../../src/models/post";
import { SERVICE_NAMES } from "../labels";
import { CatVideo } from "./CatVideo";
import { PostmanLogo } from "./PostmanLogo";

export function Hero() {
  return (
    <section className="hero">
      <h1>
        One video.
        <br />
        Delivered everywhere.
      </h1>
      <p className="hero-text">
        Upload once and approve the captions. Hulaki takes your video to YouTube, TikTok and
        Instagram.
      </p>
      <div className="hero-links">
        <a className="btn btn-large" href="#start">
          Send your first video
        </a>
        <a className="hero-more" href="#how">
          See how it works
        </a>
      </div>
      <div
        className="scene"
        role="img"
        aria-label="The Hulaki postman runs past three phones and delivers the same video to YouTube, TikTok and Instagram"
      >
        <svg
          className="hills"
          aria-hidden="true"
          viewBox="0 0 1300 300"
          preserveAspectRatio="none"
        >
          <path
            fill="#EFA51A"
            d="M0 170L170 60L300 140L470 20L640 150L800 50L960 150L1120 40L1300 150V300H0z"
          />
        </svg>
        <div className="road" />
        <div className="phones">
          {SERVICES.map((service, index) => (
            <div key={service} className="phone">
              <div className="phone-screen">
                <CatVideo />
              </div>
              <div className={`phone-label delivery-${index + 1}`}>
                <span>{SERVICE_NAMES[service]}</span>
              </div>
            </div>
          ))}
        </div>
        <div className="runner">
          <PostmanLogo variant="outlined" className="bob" />
        </div>
      </div>
    </section>
  );
}
