"use client";

import type { CSSProperties, HTMLAttributes, ReactElement, Ref } from "react";
import { Slot } from "./slot.tsx";

/** Styles that hide content visually while keeping it in the accessibility tree. */
export const visuallyHiddenStyle: CSSProperties = {
  position: "absolute",
  width: 1,
  height: 1,
  padding: 0,
  margin: -1,
  overflow: "hidden",
  clip: "rect(0, 0, 0, 0)",
  whiteSpace: "nowrap",
  border: 0,
};

export interface VisuallyHiddenProps extends HTMLAttributes<HTMLSpanElement> {
  /** Render the child element instead of a `span`. */
  asChild?: boolean;
  ref?: Ref<HTMLSpanElement>;
}

/** Content for screen readers only, such as a label for an icon-only button. */
export function VisuallyHidden({ asChild, style, ...props }: VisuallyHiddenProps): ReactElement {
  const Component = asChild ? Slot : "span";
  return <Component {...props} style={{ ...visuallyHiddenStyle, ...style }} />;
}
