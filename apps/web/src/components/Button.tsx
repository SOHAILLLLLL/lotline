import type { ButtonHTMLAttributes } from "react";

type Tone = "primary" | "secondary" | "danger";

const tones: Record<Tone, string> = {
  primary: "bg-primary text-white hover:bg-primary-dark disabled:bg-surface disabled:text-muted",
  secondary: "border-2 border-line bg-white text-ink hover:bg-surface disabled:text-muted",
  danger: "bg-danger text-white hover:opacity-90 disabled:bg-surface disabled:text-muted",
};

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: Tone;
  small?: boolean;
}

export function Button({
  tone = "primary",
  small,
  className = "",
  type = "button",
  ...rest
}: Props) {
  const size = small === true ? "min-h-9 px-3 text-sm" : "min-h-11 px-5";
  return (
    <button
      type={type}
      className={`${size} rounded-md font-semibold disabled:cursor-not-allowed ${tones[tone]} ${className}`}
      {...rest}
    />
  );
}
