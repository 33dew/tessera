"use client";

import { useComposedRefs } from "@tesseraui/core";
import {
  type Context,
  type CSSProperties,
  createContext,
  type HTMLAttributes,
  type ReactElement,
  type Ref,
  useContext,
} from "react";
import { cx } from "./cx.ts";

export interface ArrowContextValue {
  ref: (node: HTMLElement | null) => void;
  style: CSSProperties;
}

export const ArrowContext: Context<ArrowContextValue | null> =
  createContext<ArrowContextValue | null>(null);

export interface FloatingArrowProps extends HTMLAttributes<HTMLSpanElement> {
  ref?: Ref<HTMLSpanElement>;
}

/** Arrow positioned by the surrounding floating content; styled by `baseClassName`. */
export function FloatingArrow({
  baseClassName,
  className,
  style,
  ref,
  ...props
}: FloatingArrowProps & { baseClassName: string }): ReactElement {
  const arrow = useContext(ArrowContext);
  const composedRef = useComposedRefs<HTMLSpanElement>(ref, arrow?.ref);
  return (
    <span
      aria-hidden="true"
      className={cx(baseClassName, className)}
      {...props}
      style={{ ...arrow?.style, ...style }}
      ref={composedRef}
    />
  );
}
