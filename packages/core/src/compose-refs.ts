"use client";

import { type Ref, type RefCallback, useCallback } from "react";

type PossibleRef<T> = Ref<T> | undefined;

function setRef<T>(ref: PossibleRef<T>, value: T | null): (() => void) | undefined {
  if (typeof ref === "function") {
    const cleanup = ref(value);
    return typeof cleanup === "function" ? cleanup : undefined;
  }
  if (ref !== null && ref !== undefined) ref.current = value;
  return undefined;
}

/**
 * Combines several refs into one callback ref. Supports React 19 ref cleanup functions: when any
 * callback ref returns a cleanup, the composed ref returns one that runs it and resets the others.
 */
export function composeRefs<T>(...refs: PossibleRef<T>[]): RefCallback<T> {
  return (node) => {
    let hasCleanup = false;
    const cleanups = refs.map((ref) => {
      const cleanup = setRef(ref, node);
      if (typeof cleanup === "function") hasCleanup = true;
      return cleanup;
    });
    if (!hasCleanup) return;
    return () => {
      refs.forEach((ref, index) => {
        const cleanup = cleanups[index];
        if (typeof cleanup === "function") cleanup();
        else setRef(ref, null);
      });
    };
  };
}

/** Memoised {@link composeRefs}, so the composed ref keeps its identity between renders. */
export function useComposedRefs<T>(...refs: PossibleRef<T>[]): RefCallback<T> {
  // biome-ignore lint/correctness/useExhaustiveDependencies: the refs themselves are the dependencies
  return useCallback(composeRefs(...refs), refs);
}
