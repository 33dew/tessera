import { Slot, useId, useIsomorphicLayoutEffect } from "@tessera/core";
import {
  createContext,
  type HTMLAttributes,
  type LabelHTMLAttributes,
  type ReactElement,
  type ReactNode,
  type Ref,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import { cx, flag, joinIds } from "./internal/cx.ts";
import { Icon } from "./internal/icons.tsx";

type FieldPart = "description" | "error" | "counter";

interface FieldContextValue {
  controlId: string;
  labelId: string;
  descriptionId: string;
  errorId: string;
  counterId: string;
  parts: Record<FieldPart, boolean>;
  setPart: (part: FieldPart, present: boolean) => void;
  invalid: boolean;
  required: boolean;
  disabled: boolean;
  readOnly: boolean;
  maxLength: number | undefined;
  length: number;
  setLength: (length: number) => void;
}

const FieldContext = createContext<FieldContextValue | null>(null);

/** The nearest `Field`, or `null` outside of one. */
export function useField(): FieldContextValue | null {
  return useContext(FieldContext);
}

/** Props every form control accepts for its validation and interaction state. */
export interface FormControlProps {
  /** Ignore input and render as unavailable. */
  disabled?: boolean | undefined;
  /** Show the value without allowing changes. The value is still submitted. */
  readOnly?: boolean | undefined;
  /** Mark the value as wrong: sets `aria-invalid` and the error style. */
  invalid?: boolean | undefined;
  /** A value is needed to submit the form. */
  required?: boolean | undefined;
}

interface FieldControlOptions extends FormControlProps {
  id?: string | undefined;
  "aria-describedby"?: string | undefined;
}

export interface FieldControlState {
  id: string;
  describedBy: string | undefined;
  labelledBy: string | undefined;
  invalid: boolean;
  required: boolean;
  disabled: boolean;
  readOnly: boolean;
}

/**
 * Merges a control's own props with the surrounding `Field`: the control gets the field's id, its
 * description, error and counter in `aria-describedby`, and inherits `invalid`, `required`,
 * `disabled` and `readOnly`. Works without a `Field` too.
 */
export function useFieldControl(
  options: FieldControlOptions,
  fallbackPrefix = "ts-control",
): FieldControlState {
  const field = useField();
  const generated = useId(undefined, fallbackPrefix);
  return {
    id: options.id ?? field?.controlId ?? generated,
    describedBy: joinIds(
      field?.parts.description && field.descriptionId,
      field?.parts.error && field.invalid && field.errorId,
      field?.parts.counter && field.counterId,
      options["aria-describedby"],
    ),
    labelledBy: field ? field.labelId : undefined,
    invalid: Boolean(options.invalid ?? field?.invalid),
    required: Boolean(options.required ?? field?.required),
    disabled: Boolean(options.disabled ?? field?.disabled),
    readOnly: Boolean(options.readOnly ?? field?.readOnly),
  };
}

/** Reports the length of a text control's value to the field counter. */
export function useFieldLength(length: number): void {
  const field = useField();
  const setLength = field?.setLength;
  useIsomorphicLayoutEffect(() => {
    setLength?.(length);
  }, [setLength, length]);
}

function useFieldPart(part: FieldPart): FieldContextValue | null {
  const field = useField();
  const setPart = field?.setPart;
  useIsomorphicLayoutEffect(() => {
    if (!setPart) return;
    setPart(part, true);
    return () => setPart(part, false);
  }, [setPart, part]);
  return field;
}

export interface FieldRootProps extends HTMLAttributes<HTMLDivElement>, FormControlProps {
  /** Id of the control. Generated when omitted. */
  controlId?: string;
  /** Soft character limit shown by `Field.Counter`. Going over it marks the field invalid. */
  maxLength?: number;
  ref?: Ref<HTMLDivElement>;
}

function FieldRoot({
  controlId,
  invalid = false,
  required = false,
  disabled = false,
  readOnly = false,
  maxLength,
  className,
  ...props
}: FieldRootProps): ReactElement {
  const id = useId(controlId, "ts-field");
  const [parts, setParts] = useState<Record<FieldPart, boolean>>({
    description: false,
    error: false,
    counter: false,
  });
  const [length, setLength] = useState(0);
  const setPart = useCallback(
    (part: FieldPart, present: boolean) =>
      setParts((current) =>
        current[part] === present ? current : { ...current, [part]: present },
      ),
    [],
  );
  const over = maxLength !== undefined && length > maxLength;
  const isInvalid = invalid || over;
  const context = useMemo<FieldContextValue>(
    () => ({
      controlId: id,
      labelId: `${id}-label`,
      descriptionId: `${id}-description`,
      errorId: `${id}-error`,
      counterId: `${id}-counter`,
      parts,
      setPart,
      invalid: isInvalid,
      required,
      disabled,
      readOnly,
      maxLength,
      length,
      setLength,
    }),
    [id, parts, setPart, isInvalid, required, disabled, readOnly, maxLength, length],
  );
  return (
    <FieldContext.Provider value={context}>
      <div
        className={cx("ts-field", className)}
        data-invalid={flag(isInvalid)}
        data-disabled={flag(disabled)}
        data-readonly={flag(readOnly)}
        data-required={flag(required)}
        {...props}
      />
    </FieldContext.Provider>
  );
}

export interface FieldLabelProps extends LabelHTMLAttributes<HTMLLabelElement> {
  /** Muted hint after the label, such as “Optional”. Read together with the label. */
  hint?: ReactNode;
  ref?: Ref<HTMLLabelElement>;
}

/** The visible label, linked to the control. Required fields get an asterisk hidden from screen readers, which announce `required` instead. */
function FieldLabel({ hint, className, children, ...props }: FieldLabelProps): ReactElement {
  const field = useField();
  return (
    <label
      id={field?.labelId}
      htmlFor={field?.controlId}
      className={cx("ts-field-label", className)}
      data-disabled={flag(field?.disabled)}
      {...props}
    >
      {children}
      {field?.required ? (
        <span className="ts-field-required" aria-hidden="true">
          *
        </span>
      ) : null}
      {hint ? (
        <>
          {" "}
          <span className="ts-field-hint">{hint}</span>
        </>
      ) : null}
    </label>
  );
}

export interface FieldTextProps extends HTMLAttributes<HTMLSpanElement> {
  ref?: Ref<HTMLSpanElement>;
}

/** Help text under the label, referenced by `aria-describedby`. */
function FieldDescription({ className, ...props }: FieldTextProps): ReactElement {
  const field = useFieldPart("description");
  return (
    <span id={field?.descriptionId} className={cx("ts-field-description", className)} {...props} />
  );
}

/** Error message with an icon. Rendered only while the field is invalid. */
function FieldError({ children, ...props }: FieldTextProps): ReactElement | null {
  const field = useField();
  if (field && !field.invalid) return null;
  if (children === undefined || children === null || children === false || children === "") {
    return null;
  }
  return <FieldErrorMessage {...props}>{children}</FieldErrorMessage>;
}

function FieldErrorMessage({ className, children, ...props }: FieldTextProps): ReactElement {
  const field = useFieldPart("error");
  return (
    <span id={field?.errorId} className={cx("ts-field-error", className)} {...props}>
      <Icon name="xCircle" />
      <span>{children}</span>
    </span>
  );
}

export interface FieldCounterProps extends FieldTextProps {
  /** Current length. Taken from the control inside the field when omitted. */
  count?: number;
  /** Limit. Taken from the field's `maxLength` when omitted. */
  max?: number;
}

/** Character counter, turns into an error when over the limit. */
function FieldCounter({ count, max, className, ...props }: FieldCounterProps): ReactElement {
  const field = useFieldPart("counter");
  const current = count ?? field?.length ?? 0;
  const limit = max ?? field?.maxLength;
  const over = limit !== undefined && current > limit;
  return (
    <span
      id={field?.counterId}
      className={cx("ts-field-counter", className)}
      data-over={flag(over)}
      {...props}
    >
      {over ? <Icon name="xCircle" /> : null}
      {limit === undefined ? current : `${current} / ${limit}`}
    </span>
  );
}

export interface FieldControlProps extends HTMLAttributes<HTMLElement> {
  children: ReactNode;
  ref?: Ref<HTMLElement>;
}

/**
 * Wires any control (a native input, a third-party component) to the field: id,
 * `aria-describedby`, `aria-invalid` and `aria-required` are merged into the only child.
 */
function FieldControl({ children, ...props }: FieldControlProps): ReactElement {
  const control = useFieldControl({
    id: props.id,
    "aria-describedby": props["aria-describedby"],
  });
  return (
    <Slot
      {...props}
      id={control.id}
      aria-describedby={control.describedBy}
      aria-invalid={control.invalid || undefined}
      aria-required={control.required || undefined}
    >
      {children}
    </Slot>
  );
}

export interface FieldProps extends Omit<FieldRootProps, "children"> {
  /** Visible label of the control. */
  label?: ReactNode;
  /** Muted hint after the label. Pass `true` for the default “Optional”. */
  optional?: ReactNode;
  /** Help text under the label. */
  description?: ReactNode;
  /** Error message. Shown, and the field marked invalid, whenever it is set. */
  error?: ReactNode;
  /** Show a character counter. On by default when `maxLength` is set. */
  counter?: boolean;
  /** The control: `TextField`, `Textarea`, `NumberField`, or any element wired with `Field.Control`. */
  children: ReactNode;
}

function FieldComposed({
  label,
  optional,
  description,
  error,
  counter,
  invalid,
  maxLength,
  children,
  ...props
}: FieldProps): ReactElement {
  const hasError = error !== undefined && error !== null && error !== false && error !== "";
  const showCounter = counter ?? maxLength !== undefined;
  return (
    <FieldRoot invalid={invalid ?? hasError} maxLength={maxLength} {...props}>
      {label !== undefined ? (
        <FieldLabel hint={optional === true ? "Optional" : optional}>{label}</FieldLabel>
      ) : null}
      {description !== undefined ? <FieldDescription>{description}</FieldDescription> : null}
      {children}
      {hasError || showCounter ? (
        <div className="ts-field-footer">
          {hasError ? <FieldError>{error}</FieldError> : null}
          {showCounter ? <FieldCounter /> : null}
        </div>
      ) : null}
    </FieldRoot>
  );
}

/**
 * Label, description, error and counter around one control, wired with ids and ARIA. Use the
 * parts (`Field.Root`, `Field.Label`, `Field.Description`, `Field.Error`, `Field.Counter`,
 * `Field.Control`) for custom layouts.
 *
 * @example
 * <Field label="Billing email" required description="Invoices are sent here." error={error}>
 *   <TextField type="email" name="email" />
 * </Field>
 */
export const Field: typeof FieldComposed & {
  Root: typeof FieldRoot;
  Label: typeof FieldLabel;
  Description: typeof FieldDescription;
  Error: typeof FieldError;
  Counter: typeof FieldCounter;
  Control: typeof FieldControl;
} = Object.assign(FieldComposed, {
  Root: FieldRoot,
  Label: FieldLabel,
  Description: FieldDescription,
  Error: FieldError,
  Counter: FieldCounter,
  Control: FieldControl,
});
