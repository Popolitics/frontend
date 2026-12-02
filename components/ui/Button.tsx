import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

/** design.md §6: 0 radius, Sans 16/600, padding 12×24. */
type Variant = "primary" | "secondary" | "accent";

const base =
  "inline-flex shrink-0 items-center justify-center gap-2 px-6 py-3 text-base font-semibold transition-colors";

const variants: Record<Variant, string> = {
  primary: "bg-brand text-fg-inverse hover:bg-ink-950",
  secondary:
    "border border-border-strong bg-transparent text-fg hover:bg-bg-subtle",
  accent: "bg-accent text-white hover:bg-ink-950",
};

export function buttonClass(variant: Variant = "primary", className = "") {
  return `${base} ${variants[variant]} ${className}`;
}

export function Button({
  variant = "primary",
  className,
  ...props
}: ComponentProps<"button"> & { variant?: Variant }) {
  return <button className={buttonClass(variant, className)} {...props} />;
}

export function ButtonLink({
  href,
  variant = "primary",
  className,
  children,
}: {
  href: string;
  variant?: Variant;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link href={href} className={buttonClass(variant, className)}>
      {children}
    </Link>
  );
}
