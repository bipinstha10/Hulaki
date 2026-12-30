import type { SVGProps } from "react";

const BODY = "M22 91H47L60 70L70 44L87 62L105 53M60 70L83 79L77 107L86 109";

const VARIANTS = {
  colour: { lines: "#1B2333", body: "#C22F22", dark: "#1B2333", play: "#fff" },
  outlined: { lines: "#fff", body: "#C22F22", dark: "#1B2333", play: "#fff" },
  white: { lines: "#fff", body: "#fff", dark: "#fff", play: "#C22F22" },
};

interface PostmanLogoProps extends SVGProps<SVGSVGElement> {
  variant: keyof typeof VARIANTS;
}

export function PostmanLogo({ variant, ...props }: PostmanLogoProps) {
  const colours = VARIANTS[variant];
  const outline =
    variant === "outlined"
      ? { stroke: "#fff", strokeWidth: 6, style: { paintOrder: "stroke" } }
      : {};

  return (
    <svg aria-hidden="true" viewBox="-4 -2 118 120" {...props}>
      <g fill="none" stroke={colours.lines} strokeWidth="6" strokeLinecap="round">
        <path d="M5 36H12" />
        <path d="M1 51H9" />
        <path d="M5 66H14" />
      </g>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {variant === "outlined" && <path stroke="#fff" strokeWidth="18" d={BODY} />}
        <path stroke={colours.body} strokeWidth="12" d={BODY} />
      </g>
      <g
        transform="rotate(7 84 25)"
        strokeLinejoin={variant === "outlined" ? "round" : undefined}
        {...outline}
      >
        <path fill={colours.body} d="M74.1 21.5A10.5 10.5 0 1 0 93.9 21.5z" />
        <path fill={colours.dark} d="M72 18L75 5.500L91.500 2L96.500 18z" />
      </g>
      <g transform="rotate(20 39 47)">
        <rect x="17" y="29" width="42" height="36" rx="5" fill={colours.dark} {...outline} />
        <path fill={colours.play} d="M30 37L49 47L30 57z" />
      </g>
    </svg>
  );
}
