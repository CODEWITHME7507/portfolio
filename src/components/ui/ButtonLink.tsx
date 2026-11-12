import Link from "next/link";
import type { ComponentProps } from "react";

type ButtonLinkProps = ComponentProps<typeof Link> & {
  variant?: "primary" | "secondary";
};

const base =
  "inline-flex items-center justify-center rounded-full px-5 py-2.5 text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5";

const variants = {
  primary:
    "bg-brand text-white shadow-lg shadow-brand/25 hover:brightness-110",
  secondary:
    "border border-border bg-surface text-foreground hover:border-accent hover:text-accent",
};

export default function ButtonLink({
  variant = "primary",
  className = "",
  ...props
}: ButtonLinkProps) {
  return (
    <Link {...props} className={`${base} ${variants[variant]} ${className}`} />
  );
}
