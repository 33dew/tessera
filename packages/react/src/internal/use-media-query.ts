"use client";

import { useCallback, useSyncExternalStore } from "react";

/** Whether `query` matches; `false` on the server and before hydration. */
export function useMediaQuery(query: string | null): boolean {
  const subscribe = useCallback(
    (listener: () => void) => {
      if (query === null || typeof window === "undefined" || !window.matchMedia) return () => {};
      const media = window.matchMedia(query);
      media.addEventListener("change", listener);
      return () => media.removeEventListener("change", listener);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () =>
      query !== null &&
      typeof window !== "undefined" &&
      Boolean(window.matchMedia?.(query).matches),
    () => false,
  );
}

/** A query for viewports narrower than a breakpoint token such as `--ts-bp-md`. */
export function belowBreakpoint(token: string, fallback: string): string {
  if (typeof document === "undefined") return `(width < ${fallback})`;
  const value = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  return `(width < ${value || fallback})`;
}
