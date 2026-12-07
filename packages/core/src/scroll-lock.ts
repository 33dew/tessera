"use client";

import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.ts";

let lockCount = 0;
let restore: (() => void) | null = null;

function lock(): void {
  lockCount += 1;
  if (lockCount > 1) return;
  const root = document.documentElement;
  const scrollbarWidth = window.innerWidth - root.clientWidth;
  const { overflow, paddingRight } = root.style;
  const computedPadding = Number.parseFloat(getComputedStyle(root).paddingRight) || 0;
  root.style.overflow = "hidden";
  if (scrollbarWidth > 0) root.style.paddingRight = `${computedPadding + scrollbarWidth}px`;
  root.setAttribute("data-scroll-locked", "");
  restore = () => {
    root.style.overflow = overflow;
    root.style.paddingRight = paddingRight;
    root.removeAttribute("data-scroll-locked");
  };
}

function unlock(): void {
  lockCount = Math.max(0, lockCount - 1);
  if (lockCount > 0) return;
  restore?.();
  restore = null;
}

/**
 * Prevents the page from scrolling while `enabled`, compensating for the scrollbar width so the
 * layout does not shift. Locks are counted, so nested modals unlock only when the last one closes.
 */
export function useScrollLock(enabled = true): void {
  useIsomorphicLayoutEffect(() => {
    if (!enabled) return;
    lock();
    return unlock;
  }, [enabled]);
}

export interface ScrollLockProps {
  /** Whether the lock is active. Defaults to `true`. */
  enabled?: boolean;
}

/** Component form of {@link useScrollLock}. Renders nothing. */
export function ScrollLock({ enabled = true }: ScrollLockProps): null {
  useScrollLock(enabled);
  return null;
}
