import { PostmanLogo } from "../art/PostmanLogo";
import { LOGIN_PATH } from "../navigation";

export function Start() {
  return (
    <section id="start" className="start dark">
      <div className="start-inner">
        <div className="start-intro">
          <h2>Give it to the postman.</h2>
          <p>Go make the next story. Hulaki will carry this one.</p>
          <a href={LOGIN_PATH}>Sign in</a>
        </div>
        <PostmanLogo variant="white" className="start-postman" />
      </div>
    </section>
  );
}
