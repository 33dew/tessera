"use client";

import { useId as useReactId } from "react";

/**
 * Returns `id` when given, otherwise a stable, SSR-safe generated id with an optional prefix.
 * Used to wire `aria-labelledby`, `aria-describedby` and `aria-controls` between parts.
 */
export function useId(id?: string, prefix = "ts"): string {
  const generated = useReactId();
  return id ?? `${prefix}-${generated.replace(/[^a-zA-Z0-9_-]/g, "")}`;
}
