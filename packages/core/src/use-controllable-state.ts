"use client";

import { useCallback, useRef, useState } from "react";
import { useCallbackRef } from "./use-callback-ref.ts";

export interface UseControllableStateOptions<T> {
  /** Controlled value. When defined, the component never stores its own copy. */
  value?: T | undefined;
  /** Initial value used while uncontrolled. */
  defaultValue: T;
  /** Called with the next value whenever it changes, in both modes. */
  onChange?: ((value: T) => void) | undefined;
}

export type SetControllableState<T> = (next: T | ((previous: T) => T)) => void;

/**
 * State that can be controlled (`value` + `onChange`) or uncontrolled (`defaultValue`), the base of
 * every `value` / `defaultValue` / `onValueChange` and `open` / `defaultOpen` / `onOpenChange` pair.
 * `onChange` fires only when the value actually changes (`Object.is`).
 */
export function useControllableState<T>({
  value,
  defaultValue,
  onChange,
}: UseControllableStateOptions<T>): [T, SetControllableState<T>] {
  const [uncontrolled, setUncontrolled] = useState(defaultValue);
  const isControlled = value !== undefined;
  const current = isControlled ? value : uncontrolled;
  const currentRef = useRef(current);
  currentRef.current = current;
  const handleChange = useCallbackRef(onChange);

  const setValue = useCallback<SetControllableState<T>>(
    (next) => {
      const previous = currentRef.current;
      const resolved = typeof next === "function" ? (next as (previous: T) => T)(previous) : next;
      if (Object.is(resolved, previous)) return;
      currentRef.current = resolved;
      if (!isControlled) setUncontrolled(resolved);
      handleChange(resolved);
    },
    [isControlled, handleChange],
  );

  return [current, setValue];
}
