import type { ComponentProps } from "react";

/** design.md §4: 4px radius (only rounded element besides badges). */
export const inputClass =
  "w-full rounded-input border border-border-strong bg-surface px-4 py-3 text-base text-fg placeholder:text-fg-muted";

export default function Input({ className = "", ...props }: ComponentProps<"input">) {
  return <input className={`${inputClass} ${className}`} {...props} />;
}
