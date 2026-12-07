"use client";

import { useComposedRefs, useIsomorphicLayoutEffect } from "@tesseraui/core";
import { type HTMLAttributes, type ReactElement, type Ref, useRef, useState } from "react";

export interface DialogBodyProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement>;
}

function hasFocusable(element: HTMLElement): boolean {
  return (
    element.querySelector(
      "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])",
    ) !== null
  );
}

/** A scrolling body that joins the tab order only when it overflows and holds nothing focusable. */
export function DialogBody({ ref, tabIndex, ...props }: DialogBodyProps): ReactElement {
  const localRef = useRef<HTMLDivElement | null>(null);
  const composedRef = useComposedRefs<HTMLDivElement>(ref, localRef);
  const [scrollable, setScrollable] = useState(false);
  useIsomorphicLayoutEffect(() => {
    const element = localRef.current;
    if (element === null) return;
    const measure = () =>
      setScrollable(element.scrollHeight > element.clientHeight + 1 && !hasFocusable(element));
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    for (const child of Array.from(element.children)) observer.observe(child);
    return () => observer.disconnect();
  }, []);
  return <div tabIndex={tabIndex ?? (scrollable ? 0 : undefined)} {...props} ref={composedRef} />;
}
