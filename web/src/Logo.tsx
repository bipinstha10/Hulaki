import logoOnDark from "./assets/hulaki-runner-logo-on-dark.svg";
import logo from "./assets/hulaki-runner-logo.svg";

export function Logo() {
  return (
    <picture className="logo">
      <source srcSet={logoOnDark} media="(prefers-color-scheme: dark)" />
      <img src={logo} alt="Hulaki" />
    </picture>
  );
}
