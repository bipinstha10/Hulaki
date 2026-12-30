import { SERVICES } from "../../../src/models/post";
import { CatVideo } from "../art/CatVideo";
import { Hills } from "../art/Hills";
import { PostmanLogo } from "../art/PostmanLogo";
import { SERVICE_NAMES } from "../labels";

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
        <Hills />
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
