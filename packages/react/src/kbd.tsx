import type { HTMLAttributes, ReactElement, Ref } from "react";
import { cx } from "./internal/cx.ts";

export interface KbdProps extends HTMLAttributes<HTMLElement> {
  /** `sm` for dense hints, `md` (default) in text, `lg` next to larger type. */
  size?: "sm" | "md" | "lg";
  ref?: Ref<HTMLElement>;
}

/** A keyboard key or shortcut, such as `⌘K`, in a `<kbd>` element. */
export function Kbd({ size = "md", className, ...props }: KbdProps): ReactElement {
  return <kbd className={cx("ts-kbd", className)} data-size={size} {...props} />;
}
