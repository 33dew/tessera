"use client";

import { useCallbackRef } from "@tesseraui/core";
import { type RefObject, useEffect } from "react";

/**
 * Calls `onReset` when the `<form>` that contains `ref` is reset, so components that keep their
 * value in React state return to `defaultValue` together with native inputs.
 */
export function useFormReset(ref: RefObject<HTMLElement | null>, onReset: () => void): void {
  const handleReset = useCallbackRef(onReset);
  useEffect(() => {
    const element = ref.current;
    const form = element instanceof HTMLInputElement ? element.form : element?.closest("form");
    if (!form) return;
    const listener = () => handleReset();
    form.addEventListener("reset", listener);
    return () => form.removeEventListener("reset", listener);
  }, [ref, handleReset]);
}
