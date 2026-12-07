"use client";

import {
  composeEventHandlers,
  useComposedRefs,
  useControllableState,
  useIsomorphicLayoutEffect,
} from "@tesseraui/core";
import {
  type ReactElement,
  type Ref,
  type TextareaHTMLAttributes,
  useCallback,
  useRef,
} from "react";
import { type FormControlProps, useFieldControl, useFieldLength } from "./field.tsx";
import { cx, flag } from "./internal/cx.ts";
import { useFormReset } from "./internal/use-form-reset.ts";

export interface TextareaProps
  extends Omit<
      TextareaHTMLAttributes<HTMLTextAreaElement>,
      "value" | "defaultValue" | "disabled" | "readOnly" | "required"
    >,
    FormControlProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Grow with the content between `minRows` and `maxRows`, then scroll. */
  autoResize?: boolean;
  /** Smallest height in lines. */
  minRows?: number;
  /** Largest height in lines before the textarea scrolls. */
  maxRows?: number;
  ref?: Ref<HTMLTextAreaElement>;
}

function resize(element: HTMLTextAreaElement, minRows: number, maxRows: number): void {
  const style = getComputedStyle(element);
  const lineHeight = Number.parseFloat(style.lineHeight) || 20;
  const chrome =
    Number.parseFloat(style.paddingTop) +
    Number.parseFloat(style.paddingBottom) +
    Number.parseFloat(style.borderTopWidth) +
    Number.parseFloat(style.borderBottomWidth);
  element.style.height = "auto";
  const content =
    element.scrollHeight -
    Number.parseFloat(style.paddingTop) -
    Number.parseFloat(style.paddingBottom);
  const lines = Math.min(maxRows, Math.max(minRows, Math.ceil(content / lineHeight)));
  element.style.height = `${lines * lineHeight + chrome}px`;
  element.style.overflowY = content > maxRows * lineHeight ? "auto" : "hidden";
}

/**
 * A multi-line text input that grows with its content (up to `maxRows`). Inside a `Field` with
 * `maxLength`, it feeds the character counter.
 *
 * @example
 * <Field label="Delivery notes" maxLength={280}><Textarea name="notes" /></Field>
 */
export function Textarea({
  value: valueProp,
  defaultValue = "",
  onValueChange,
  autoResize = true,
  minRows = 2,
  maxRows = 8,
  rows,
  id,
  disabled,
  readOnly,
  invalid,
  required,
  className,
  onChange,
  ref,
  "aria-describedby": describedBy,
  ...props
}: TextareaProps): ReactElement {
  const elementRef = useRef<HTMLTextAreaElement | null>(null);
  const composedRef = useComposedRefs(ref, elementRef);
  const [value, setValue] = useControllableState({
    value: valueProp,
    defaultValue,
    onChange: onValueChange,
  });
  const control = useFieldControl(
    { id, disabled, readOnly, invalid, required, "aria-describedby": describedBy },
    "ts-textarea",
  );
  useFieldLength(value.length);
  useFormReset(elementRef, () => setValue(defaultValue));

  const update = useCallback(() => {
    if (autoResize && elementRef.current) resize(elementRef.current, minRows, maxRows);
  }, [autoResize, minRows, maxRows]);

  useIsomorphicLayoutEffect(() => {
    update();
  }, [update, value]);

  useIsomorphicLayoutEffect(() => {
    const element = elementRef.current;
    if (!autoResize || !element || typeof ResizeObserver === "undefined") return;
    let width = element.clientWidth;
    const observer = new ResizeObserver(() => {
      if (element.clientWidth === width) return;
      width = element.clientWidth;
      update();
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [autoResize, update]);

  return (
    <textarea
      id={control.id}
      rows={rows ?? minRows}
      className={cx("ts-textarea", className)}
      value={value}
      disabled={control.disabled}
      readOnly={control.readOnly}
      required={control.required}
      aria-invalid={control.invalid || undefined}
      aria-describedby={control.describedBy}
      data-invalid={flag(control.invalid)}
      data-auto-resize={flag(autoResize)}
      {...props}
      ref={composedRef}
      onChange={composeEventHandlers(onChange, (event) => setValue(event.target.value))}
    />
  );
}
