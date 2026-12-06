import type { HTMLAttributes, ReactElement, Ref } from "react";
import { cx } from "./internal/cx.ts";

export interface KbdProps extends HTMLAttributes<HTMLElement> {
  ref?: Ref<HTMLElement>;
}

/** A keyboard key or shortcut, such as `⌘K`. */
export function Kbd({ className, ...props }: KbdProps): ReactElement {
  return <kbd className={cx("ts-kbd", className)} {...props} />;
}
