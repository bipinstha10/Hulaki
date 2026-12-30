import { PostmanLogo } from "./art/PostmanLogo";
import { LANDING_PATH } from "./navigation";

export function Logo() {
  return (
    <a href={LANDING_PATH} className="brand">
      <PostmanLogo variant="colour" width="44" height="45" />
      hulaki
    </a>
  );
}
