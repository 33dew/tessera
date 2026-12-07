"use client";

import {
  composeEventHandlers,
  useComposedRefs,
  useControllableState,
  useIsomorphicLayoutEffect,
} from "@tesseraui/core";
import {
  type ButtonHTMLAttributes,
  createContext,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type ReactElement,
  type Ref,
  type RefObject,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import { type FieldControlState, type FormControlProps, useFieldControl } from "./field.tsx";
import { cx, flag } from "./internal/cx.ts";
import { Icon } from "./internal/icons.tsx";
import { clamp, decimalPlaces, roundTo, snapToStep } from "./internal/number.ts";
import { useFormReset } from "./internal/use-form-reset.ts";

/** Parses and formats numbers for one locale and set of `Intl.NumberFormat` options. */
export interface NumberFormatter {
  format: (value: number) => string;
  formatForEditing: (value: number) => string;
  parse: (text: string) => number | null;
}

/**
 * Creates a locale-aware formatter: `format` for display (`1 250,00 zł`), `formatForEditing` for the
 * raw value while typing (`1250`) and `parse`, which accepts both and returns `null` for empty or
 * invalid input.
 */
export function createNumberFormatter(
  locale?: string,
  options: Intl.NumberFormatOptions = {},
): NumberFormatter {
  const display = new Intl.NumberFormat(locale, options);
  const percent = options.style === "percent";
  const editing = new Intl.NumberFormat(locale, { useGrouping: false, maximumFractionDigits: 20 });
  const parts = display.formatToParts(-12345.6);
  const group = parts.find((part) => part.type === "group")?.value ?? ",";
  const decimal =
    new Intl.NumberFormat(locale).formatToParts(1.5).find((part) => part.type === "decimal")
      ?.value ?? ".";
  return {
    format: (value) => display.format(value),
    formatForEditing: (value) => editing.format(percent ? roundTo(value * 100, 12) : value),
    parse: (text) => {
      let normalized = text.trim().replace(/[−‒–]/g, "-");
      if (normalized === "") return null;
      if (group.trim() === "") normalized = normalized.replace(/[\s  ]/g, "");
      else normalized = normalized.split(group).join("");
      if (decimal !== ".") {
        normalized = normalized.split(decimal).join(".");
      }
      const negative = normalized.includes("-");
      const digits = normalized.replace(/[^\d.]/g, "");
      if (!/\d/.test(digits) || digits.split(".").length > 2) return null;
      const parsed = Number.parseFloat(digits) * (negative ? -1 : 1);
      if (!Number.isFinite(parsed)) return null;
      return percent ? roundTo(parsed / 100, 12) : parsed;
    },
  };
}

interface NumberFieldContextValue {
  value: number | null;
  inputId: string;
  inputRef: RefObject<HTMLInputElement | null>;
  commitDraftRef: RefObject<() => void>;
  control: FieldControlState;
  min: number;
  max: number;
  canIncrement: boolean;
  canDecrement: boolean;
  increment: (multiplier?: number) => void;
  decrement: (multiplier?: number) => void;
  setValue: (value: number | null) => void;
  formatter: NumberFormatter;
  step: number;
  largeStep: number;
}

const NumberFieldContext = createContext<NumberFieldContextValue | null>(null);

function useNumberFieldContext(part: string): NumberFieldContextValue {
  const context = useContext(NumberFieldContext);
  if (context === null)
    throw new Error(`NumberField.${part} must be rendered inside NumberField.Root`);
  return context;
}

export interface NumberFieldRootProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "defaultValue">,
    FormControlProps {
  /** Controlled value. `null` means empty. */
  value?: number | null;
  defaultValue?: number | null;
  onValueChange?: (value: number | null) => void;
  min?: number;
  max?: number;
  /** Amount added by the arrow keys and the steppers. */
  step?: number;
  /** Amount added by Page Up / Page Down and Shift with an arrow. Defaults to `step * 10`. */
  largeStep?: number;
  /** BCP 47 locale for formatting and parsing. Defaults to the browser locale. */
  locale?: string;
  /** `Intl.NumberFormat` options, such as `{ style: "currency", currency: "PLN" }`. */
  formatOptions?: Intl.NumberFormatOptions;
  /** Name of the hidden input that submits the raw number. */
  name?: string;
  /** Id of the input. Taken from the surrounding `Field` when omitted. */
  inputId?: string;
  ref?: Ref<HTMLDivElement>;
}

function NumberFieldRoot({
  value: valueProp,
  defaultValue = null,
  onValueChange,
  min = Number.NEGATIVE_INFINITY,
  max = Number.POSITIVE_INFINITY,
  step = 1,
  largeStep,
  locale,
  formatOptions,
  name,
  inputId,
  disabled,
  readOnly,
  invalid,
  required,
  className,
  children,
  ...props
}: NumberFieldRootProps): ReactElement {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const commitDraftRef = useRef<() => void>(() => {});
  const [value, setValue] = useControllableState<number | null>({
    value: valueProp,
    defaultValue,
    onChange: onValueChange,
  });
  const control = useFieldControl(
    { id: inputId, disabled, readOnly, invalid, required },
    "ts-number",
  );
  useFormReset(inputRef, () => setValue(defaultValue));
  const optionsKey = JSON.stringify(formatOptions ?? {});
  // biome-ignore lint/correctness/useExhaustiveDependencies: options are compared by value through optionsKey
  const formatter = useMemo(
    () => createNumberFormatter(locale, formatOptions),
    [locale, optionsKey],
  );
  const big = largeStep ?? step * 10;
  const interactive = !control.disabled && !control.readOnly;

  const context = useMemo<NumberFieldContextValue>(() => {
    const base = Number.isFinite(min) ? min : 0;
    const places = Math.max(decimalPlaces(step), decimalPlaces(big), decimalPlaces(base));
    const stepBy = (amount: number) =>
      setValue((previous) => {
        if (previous === null)
          return clamp(amount > 0 ? Math.max(base, 0) : Math.min(max, 0), min, max);
        return roundTo(clamp(snapToStep(previous + amount, step, base), min, max), places);
      });
    return {
      value,
      inputId: control.id,
      inputRef,
      commitDraftRef,
      control,
      min,
      max,
      step,
      largeStep: big,
      formatter,
      canIncrement: interactive && (value === null || value < max),
      canDecrement: interactive && (value === null || value > min),
      increment: (multiplier = 1) => stepBy(step * multiplier),
      decrement: (multiplier = 1) => stepBy(-step * multiplier),
      setValue: (next) => setValue(next === null ? null : clamp(next, min, max)),
    };
  }, [value, control, min, max, step, big, formatter, interactive, setValue]);

  return (
    <NumberFieldContext.Provider value={context}>
      <div
        className={cx("ts-number-field", className)}
        data-disabled={flag(control.disabled)}
        data-readonly={flag(control.readOnly)}
        data-invalid={flag(control.invalid)}
        {...props}
      >
        {children}
        {name !== undefined ? (
          <input type="hidden" name={name} value={value ?? ""} disabled={control.disabled} />
        ) : null}
      </div>
    </NumberFieldContext.Provider>
  );
}

export interface NumberFieldInputProps
  extends Omit<
    InputHTMLAttributes<HTMLInputElement>,
    "value" | "defaultValue" | "type" | "min" | "max" | "step" | "name"
  > {
  ref?: Ref<HTMLInputElement>;
}

/** The `role="spinbutton"` input. Shows the formatted value, and the raw number while focused. */
function NumberFieldInput({
  className,
  onFocus,
  onBlur,
  onKeyDown,
  onChange,
  ref,
  ...props
}: NumberFieldInputProps): ReactElement {
  const context = useNumberFieldContext("Input");
  const { control, formatter, value } = context;
  const composedRef = useComposedRefs(ref, context.inputRef);
  const [draft, setDraft] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  const editing = focused && !control.readOnly;
  const displayed =
    draft ??
    (value === null ? "" : editing ? formatter.formatForEditing(value) : formatter.format(value));

  const commit = () => {
    if (draft === null) return;
    const parsed = formatter.parse(draft);
    setDraft(null);
    if (parsed !== null) context.setValue(parsed);
    else if (draft.trim() === "") context.setValue(null);
  };
  useIsomorphicLayoutEffect(() => {
    context.commitDraftRef.current = commit;
  });

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (control.disabled || control.readOnly) return;
    const ratio = context.largeStep / context.step;
    const run = (action: () => void) => {
      event.preventDefault();
      commit();
      action();
    };
    switch (event.key) {
      case "ArrowUp":
        run(() => context.increment(event.shiftKey ? ratio : 1));
        break;
      case "ArrowDown":
        run(() => context.decrement(event.shiftKey ? ratio : 1));
        break;
      case "PageUp":
        run(() => context.increment(ratio));
        break;
      case "PageDown":
        run(() => context.decrement(ratio));
        break;
      case "Home":
        if (Number.isFinite(context.min)) run(() => context.setValue(context.min));
        break;
      case "End":
        if (Number.isFinite(context.max)) run(() => context.setValue(context.max));
        break;
      case "Enter":
        commit();
        break;
      default:
        return;
    }
  };

  const valueText = value === null ? undefined : formatter.format(value);
  return (
    <input
      id={context.inputId}
      type="text"
      role="spinbutton"
      inputMode="decimal"
      autoComplete="off"
      autoCorrect="off"
      spellCheck={false}
      className={cx("ts-number-field-input", className)}
      value={displayed}
      disabled={control.disabled}
      readOnly={control.readOnly}
      required={control.required}
      aria-valuenow={value ?? undefined}
      aria-valuemin={Number.isFinite(context.min) ? context.min : undefined}
      aria-valuemax={Number.isFinite(context.max) ? context.max : undefined}
      aria-valuetext={valueText}
      aria-invalid={control.invalid || undefined}
      aria-describedby={control.describedBy}
      {...props}
      ref={composedRef}
      onFocus={composeEventHandlers(onFocus, () => setFocused(true))}
      onBlur={composeEventHandlers(onBlur, () => {
        commit();
        setFocused(false);
      })}
      onChange={composeEventHandlers(onChange, (event) => setDraft(event.target.value))}
      onKeyDown={composeEventHandlers(onKeyDown, handleKeyDown)}
    />
  );
}

export interface NumberFieldStepperProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  ref?: Ref<HTMLButtonElement>;
}

function Stepper({
  direction,
  className,
  onClick,
  onMouseDown,
  children,
  ...props
}: NumberFieldStepperProps & { direction: "increment" | "decrement" }): ReactElement {
  const context = useNumberFieldContext(direction === "increment" ? "Increment" : "Decrement");
  const enabled = direction === "increment" ? context.canIncrement : context.canDecrement;
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-controls={context.inputId}
      className={cx("ts-number-field-stepper", className)}
      data-direction={direction}
      disabled={!enabled}
      {...props}
      onMouseDown={composeEventHandlers(onMouseDown, (event) => {
        if (document.activeElement === context.inputRef.current) event.preventDefault();
      })}
      onClick={composeEventHandlers(onClick, () => {
        context.commitDraftRef.current();
        if (direction === "increment") context.increment();
        else context.decrement();
      })}
    >
      {children ?? <Icon name={direction === "increment" ? "plus" : "minus"} strokeWidth={2.5} />}
    </button>
  );
}

/** Button that subtracts one step. Out of the Tab order; the arrow keys do the same. */
function NumberFieldDecrement({
  "aria-label": label = "Decrease",
  ...props
}: NumberFieldStepperProps): ReactElement {
  return <Stepper direction="decrement" aria-label={label} {...props} />;
}

/** Button that adds one step. Out of the Tab order; the arrow keys do the same. */
function NumberFieldIncrement({
  "aria-label": label = "Increase",
  ...props
}: NumberFieldStepperProps): ReactElement {
  return <Stepper direction="increment" aria-label={label} {...props} />;
}

export interface NumberFieldProps
  extends Omit<NumberFieldRootProps, "children" | "onChange" | "onBlur" | "onFocus">,
    Pick<NumberFieldInputProps, "placeholder" | "onBlur" | "onFocus" | "autoFocus"> {
  /** Accessible name of the decrement button. */
  decrementLabel?: string;
  /** Accessible name of the increment button. */
  incrementLabel?: string;
  /** Hide the stepper buttons. */
  hideSteppers?: boolean;
  /** Text alignment of the value. */
  align?: "start" | "center" | "end";
  inputRef?: Ref<HTMLInputElement>;
  /** Accessible name when the field has no visible label. */
  "aria-label"?: string;
}

function NumberFieldComposed({
  decrementLabel,
  incrementLabel,
  hideSteppers = false,
  align = "end",
  placeholder,
  onBlur,
  onFocus,
  autoFocus,
  inputRef,
  "aria-label": ariaLabel,
  ...props
}: NumberFieldProps): ReactElement {
  return (
    <NumberFieldRoot data-align={align} {...props}>
      {hideSteppers ? null : <NumberFieldDecrement aria-label={decrementLabel} />}
      <NumberFieldInput
        ref={inputRef}
        placeholder={placeholder}
        onBlur={onBlur}
        onFocus={onFocus}
        autoFocus={autoFocus}
        aria-label={ariaLabel}
      />
      {hideSteppers ? null : <NumberFieldIncrement aria-label={incrementLabel} />}
    </NumberFieldRoot>
  );
}

/**
 * A number input with steppers, min/max, keyboard stepping (arrows, Shift, Page Up/Down,
 * Home/End) and `Intl.NumberFormat` formatting. Submits the raw number through a hidden input.
 *
 * @example
 * <Field label="Monthly budget">
 *   <NumberField name="budget" step={50} min={0} locale="pl-PL"
 *     formatOptions={{ style: "currency", currency: "PLN" }} defaultValue={1250} />
 * </Field>
 */
export const NumberField: typeof NumberFieldComposed & {
  Root: typeof NumberFieldRoot;
  Input: typeof NumberFieldInput;
  Decrement: typeof NumberFieldDecrement;
  Increment: typeof NumberFieldIncrement;
} = Object.assign(NumberFieldComposed, {
  Root: NumberFieldRoot,
  Input: NumberFieldInput,
  Decrement: NumberFieldDecrement,
  Increment: NumberFieldIncrement,
});
