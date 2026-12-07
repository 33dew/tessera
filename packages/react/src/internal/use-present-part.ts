"use client";

import { useIsomorphicLayoutEffect } from "@tesseraui/core";

/** Reports that an optional part (a title or description) is mounted, so its id can be referenced. */
export function usePresentPart(setPresent: (present: boolean) => void): void {
  useIsomorphicLayoutEffect(() => {
    setPresent(true);
    return () => setPresent(false);
  }, [setPresent]);
}
