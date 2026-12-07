import { VisuallyHidden } from "@tesseraui/core";
import type { HTMLAttributes, ReactElement, Ref } from "react";
import { cx } from "./internal/cx.ts";

export interface SpinnerProps extends HTMLAttributes<HTMLSpanElement> {
  /**
   * Text for screen readers. With a label the spinner is a polite `role="status"` region; without
   * one it is decorative, for use inside a control that already sets `aria-busy`.
   */
  label?: string;
  /** Size of the spinner. `inherit` follows the surrounding icon size. */
  size?: "sm" | "md" | "lg" | "inherit";
  ref?: Ref<HTMLSpanElement>;
}

/** An indeterminate loading indicator. Slows down instead of stopping under reduced motion. */
export function Spinner({
  label,
  size = "inherit",
  className,
  ...props
}: SpinnerProps): ReactElement {
  const labelled = label !== undefined && label !== "";
  return (
    <span
      role={labelled ? "status" : undefined}
      aria-hidden={labelled ? undefined : true}
      className={cx("ts-spinner", className)}
      data-size={size}
      {...props}
    >
      {/* biome-ignore lint/a11y/noSvgWithoutTitle: decorative; the wrapper carries the status role and label */}
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
        focusable="false"
      >
        <circle cx="12" cy="12" r="9" opacity="0.3" />
        <path d="M21 12a9 9 0 0 0-9-9" strokeLinecap="round" />
      </svg>
      {labelled ? <VisuallyHidden>{label}</VisuallyHidden> : null}
    </span>
  );
}
