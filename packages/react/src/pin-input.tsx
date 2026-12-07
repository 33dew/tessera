"use client";

import { useCallbackRef, useComposedRefs, useControllableState } from "@tesseraui/core";
import {
  type ClipboardEvent,
  type FocusEvent,
  Fragment,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactElement,
  type Ref,
  useRef,
} from "react";
import { type FormControlProps, useFieldControl } from "./field.tsx";
import { cx, flag } from "./internal/cx.ts";
import { isRtl } from "./internal/direction.ts";
import { useFormReset } from "./internal/use-form-reset.ts";

const patterns = {
  numeric: /^\d$/,
  alphanumeric: /^[a-zA-Z0-9]$/,
} as const;

export interface PinInputProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "defaultValue" | "onChange">,
    FormControlProps {
  /** Number of cells, usually 4 or 6. */
  length?: number;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Called once every cell is filled. */
  onComplete?: (value: string) => void;
  /** Allowed characters. */
  type?: "numeric" | "alphanumeric";
  /** Hide the characters like a password. */
  mask?: boolean;
  /** Show a separator after every `groupSize` cells, such as 3 for `482-913`. */
  groupSize?: number;
  /** Name of the hidden input that submits the whole code. */
  name?: string;
  /** Mark the code as a one-time code so browsers and phones can fill it in. On by default. */
  otp?: boolean;
  /** Accessible name of each cell. Receives the 1-based position and the length. */
  getCellLabel?: (position: number, length: number) => string;
  /** Focus the first cell on mount. */
  autoFocus?: boolean;
  ref?: Ref<HTMLDivElement>;
}

const defaultCellLabel = (position: number, length: number) => `Character ${position} of ${length}`;

/**
 * One cell per character for verification codes and PINs. Typing moves forward, Backspace moves
 * back, arrows and Home/End navigate, and pasting fills every cell. Submits the whole code through
 * a hidden input.
 *
 * @example
 * <PinInput aria-label="Verification code" length={6} groupSize={3} name="code" onComplete={verify} />
 */
export function PinInput({
  length = 6,
  value: valueProp,
  defaultValue = "",
  onValueChange,
  onComplete,
  type = "numeric",
  mask = false,
  groupSize,
  name,
  otp = true,
  getCellLabel = defaultCellLabel,
  autoFocus,
  disabled,
  readOnly,
  invalid,
  required,
  className,
  ref,
  ...props
}: PinInputProps): ReactElement {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const composedRef = useComposedRefs(ref, rootRef);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const control = useFieldControl({ disabled, readOnly, invalid, required }, "ts-pin");
  const complete = useCallbackRef(onComplete);
  const [value, setValue] = useControllableState({
    value: valueProp,
    defaultValue,
    onChange: onValueChange,
  });
  useFormReset(rootRef, () => setValue(defaultValue));
  const pattern = patterns[type];
  const chars = Array.from({ length }, (_, index) => {
    const char = value[index];
    return char === undefined || char === " " ? "" : char;
  });
  const interactive = !control.disabled && !control.readOnly;

  const focusCell = (index: number) => {
    const target = inputs.current[clampIndex(index, length)];
    target?.focus();
    target?.select();
  };

  const write = (start: number, text: string): number => {
    const accepted = [...text].filter((char) => pattern.test(char));
    if (accepted.length === 0) return start;
    const next = [...chars];
    let index = start;
    for (const char of accepted) {
      if (index >= length) break;
      next[index] = type === "alphanumeric" ? char.toUpperCase() : char;
      index += 1;
    }
    setValue(trimGaps(next));
    if (next.every((char) => char !== "")) complete(next.join(""));
    return index;
  };

  const clear = (index: number) => {
    const next = [...chars];
    next[index] = "";
    setValue(trimGaps(next));
  };

  const handleKeyDown = (index: number) => (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    switch (event.key) {
      case "Backspace":
        event.preventDefault();
        if (!interactive) return;
        if (chars[index] !== "") clear(index);
        else if (index > 0) {
          clear(index - 1);
          focusCell(index - 1);
        }
        return;
      case "Delete":
        event.preventDefault();
        if (interactive) clear(index);
        return;
      case "ArrowLeft":
      case "ArrowRight": {
        event.preventDefault();
        const rtl = isRtl(event.currentTarget);
        const forward = (event.key === "ArrowRight") !== rtl;
        focusCell(index + (forward ? 1 : -1));
        return;
      }
      case "Home":
        event.preventDefault();
        focusCell(0);
        return;
      case "End":
        event.preventDefault();
        focusCell(Math.min(firstEmpty(chars), length - 1));
        return;
      default:
        if (event.key.length !== 1 || !interactive) return;
        event.preventDefault();
        if (!pattern.test(event.key)) return;
        focusCell(write(index, event.key));
    }
  };

  const handleChange = (index: number) => (text: string) => {
    if (!interactive) return;
    const current = chars[index] ?? "";
    const typed = current !== "" && text.startsWith(current) ? text.slice(current.length) : text;
    if (typed === "") {
      clear(index);
      return;
    }
    focusCell(write(index, typed));
  };

  const handlePaste = (index: number) => (event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    if (!interactive) return;
    const text = event.clipboardData.getData("text").replace(/\s|-/g, "");
    const start = text.length >= length ? 0 : index;
    focusCell(write(start, text));
  };

  const handleFocus = (event: FocusEvent<HTMLInputElement>) => event.currentTarget.select();

  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset brings form semantics and default styles this group does not need
    <div
      role="group"
      className={cx("ts-pin-input", className)}
      data-disabled={flag(control.disabled)}
      data-readonly={flag(control.readOnly)}
      data-invalid={flag(control.invalid)}
      data-complete={flag(chars.every((char) => char !== ""))}
      aria-labelledby={props["aria-label"] ? undefined : control.labelledBy}
      aria-describedby={control.describedBy}
      {...props}
      ref={composedRef}
    >
      {chars.map((char, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: cells are identified by position
        <Fragment key={index}>
          {groupSize && index > 0 && index % groupSize === 0 ? (
            <span className="ts-pin-input-separator" aria-hidden="true" />
          ) : null}
          <input
            ref={(node) => {
              inputs.current[index] = node;
            }}
            id={index === 0 ? control.id : undefined}
            className="ts-pin-input-cell"
            type={mask ? "password" : "text"}
            inputMode={type === "numeric" ? "numeric" : "text"}
            autoComplete={otp && index === 0 ? "one-time-code" : "off"}
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            // biome-ignore lint/a11y/noAutofocus: opt-in through the autoFocus prop
            autoFocus={autoFocus && index === 0}
            aria-label={getCellLabel(index + 1, length)}
            aria-invalid={control.invalid || undefined}
            disabled={control.disabled}
            readOnly={control.readOnly}
            required={control.required}
            value={char}
            data-filled={flag(char !== "")}
            onKeyDown={handleKeyDown(index)}
            onChange={(event) => handleChange(index)(event.target.value)}
            onPaste={handlePaste(index)}
            onFocus={handleFocus}
          />
        </Fragment>
      ))}
      {name !== undefined ? (
        <input type="hidden" name={name} value={value.trim()} disabled={control.disabled} />
      ) : null}
    </div>
  );
}

function clampIndex(index: number, length: number): number {
  return Math.min(length - 1, Math.max(0, index));
}

function firstEmpty(chars: readonly string[]): number {
  const index = chars.indexOf("");
  return index === -1 ? chars.length : index;
}

function trimGaps(chars: readonly string[]): string {
  const end = chars.findLastIndex((char) => char !== "");
  return chars
    .slice(0, end + 1)
    .map((char) => (char === "" ? " " : char))
    .join("");
}
