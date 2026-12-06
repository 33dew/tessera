import {
  composeEventHandlers,
  useComposedRefs,
  useControllableState,
  useIsomorphicLayoutEffect,
} from "@tessera/core";
import {
  type ButtonHTMLAttributes,
  type CSSProperties,
  createContext,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefObject,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { type FormControlProps, useFieldControl, useFieldLength } from "./field.tsx";
import { cx, flag } from "./internal/cx.ts";
import { Icon } from "./internal/icons.tsx";
import { useFormReset } from "./internal/use-form-reset.ts";
import { Kbd } from "./kbd.tsx";
import { Spinner } from "./spinner.tsx";

interface TextFieldContextValue {
  inputRef: RefObject<HTMLInputElement | null>;
  value: string;
  setValue: (value: string) => void;
  disabled: boolean;
  readOnly: boolean;
}

const TextFieldContext = createContext<TextFieldContextValue | null>(null);

function useTextFieldContext(part: string): TextFieldContextValue {
  const context = useContext(TextFieldContext);
  if (context === null) throw new Error(`TextField.${part} must be rendered inside TextField.Root`);
  return context;
}

type InputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "value" | "defaultValue" | "prefix" | "size" | "disabled" | "readOnly" | "required"
>;

export interface TextFieldRootProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "defaultValue">,
    FormControlProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Shows a spinner and sets `aria-busy` on the input. */
  loading?: boolean;
  ref?: Ref<HTMLDivElement>;
}

function TextFieldRoot({
  value: valueProp,
  defaultValue = "",
  onValueChange,
  disabled,
  readOnly,
  invalid,
  required,
  loading = false,
  className,
  onPointerDown,
  children,
  ...props
}: TextFieldRootProps): ReactElement {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [value, setValue] = useControllableState({
    value: valueProp,
    defaultValue,
    onChange: onValueChange,
  });
  const control = useFieldControl({ disabled, readOnly, invalid, required });
  useFieldLength(value.length);
  useFormReset(inputRef, () => setValue(defaultValue));
  const context = useMemo<TextFieldContextValue>(
    () => ({
      inputRef,
      value,
      setValue,
      disabled: control.disabled,
      readOnly: control.readOnly,
    }),
    [value, setValue, control.disabled, control.readOnly],
  );
  return (
    <TextFieldContext.Provider value={context}>
      <TextFieldStateContext.Provider value={{ ...control, loading }}>
        <div
          className={cx("ts-input", className)}
          data-disabled={flag(control.disabled)}
          data-readonly={flag(control.readOnly)}
          data-invalid={flag(control.invalid)}
          data-loading={flag(loading)}
          data-filled={flag(value !== "")}
          onPointerDown={composeEventHandlers(onPointerDown, (event) => {
            const target = event.target as HTMLElement;
            if (target.closest("button, input, a, textarea")) return;
            event.preventDefault();
            inputRef.current?.focus();
          })}
          {...props}
        >
          {children}
          {loading ? <Spinner className="ts-input-icon" /> : null}
          {control.readOnly && !loading ? <Icon name="lock" className="ts-input-icon" /> : null}
        </div>
      </TextFieldStateContext.Provider>
    </TextFieldContext.Provider>
  );
}

interface TextFieldState extends ReturnType<typeof useFieldControl> {
  loading: boolean;
}

const TextFieldStateContext = createContext<TextFieldState | null>(null);

export interface TextFieldInputProps extends InputProps {
  ref?: Ref<HTMLInputElement>;
}

function TextFieldInput({
  id,
  className,
  onChange,
  ref,
  "aria-describedby": describedBy,
  ...props
}: TextFieldInputProps): ReactElement {
  const context = useTextFieldContext("Input");
  const state = useContext(TextFieldStateContext);
  const control = useFieldControl({
    id,
    "aria-describedby": describedBy,
    disabled: state?.disabled,
    readOnly: state?.readOnly,
    invalid: state?.invalid,
    required: state?.required,
  });
  const composedRef = useComposedRefs(ref, context.inputRef);
  return (
    <input
      id={control.id}
      className={cx("ts-input-control", className)}
      value={context.value}
      disabled={control.disabled}
      readOnly={control.readOnly}
      required={control.required}
      aria-invalid={control.invalid || undefined}
      aria-describedby={control.describedBy}
      aria-busy={state?.loading || undefined}
      {...props}
      ref={composedRef}
      onChange={composeEventHandlers(onChange, (event) => context.setValue(event.target.value))}
    />
  );
}

export interface TextFieldSlotProps extends HTMLAttributes<HTMLSpanElement> {
  ref?: Ref<HTMLSpanElement>;
}

/** Text or an icon inside the border, before or after the input (`kg`, a mail icon). */
function TextFieldSlot({ className, ...props }: TextFieldSlotProps): ReactElement {
  return <span className={cx("ts-input-slot", className)} {...props} />;
}

/** A shaded segment at the edge of the border (`€`, `https://`). */
function TextFieldAddon({ className, ...props }: TextFieldSlotProps): ReactElement {
  return <span className={cx("ts-input-addon", className)} {...props} />;
}

export interface TextFieldClearButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  ref?: Ref<HTMLButtonElement>;
}

/** Clears the value and returns focus to the input. Hidden while empty, disabled or read-only. */
function TextFieldClearButton({
  className,
  onClick,
  "aria-label": label = "Clear",
  ...props
}: TextFieldClearButtonProps): ReactElement | null {
  const context = useTextFieldContext("ClearButton");
  if (context.value === "" || context.disabled || context.readOnly) return null;
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-label={label}
      className={cx("ts-input-button", className)}
      onClick={composeEventHandlers(onClick, () => {
        context.setValue("");
        context.inputRef.current?.focus();
      })}
      {...props}
    >
      <Icon name="x" />
    </button>
  );
}

export interface TextFieldProps extends InputProps, FormControlProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Inline content before the input, inside the border. */
  prefix?: ReactNode;
  /** Inline content after the input, inside the border. */
  suffix?: ReactNode;
  /** Shaded segment at the start edge, such as a currency or protocol. */
  startAddon?: ReactNode;
  /** Shaded segment at the end edge. */
  endAddon?: ReactNode;
  /** Show a clear button once there is a value. Escape clears too. */
  clearable?: boolean;
  /** Accessible name of the clear button. */
  clearLabel?: string;
  /** Shows a spinner and sets `aria-busy`. */
  loading?: boolean;
  /** Class of the bordered box. */
  className?: string;
  /** Style of the bordered box. */
  style?: CSSProperties;
  /** Class of the `<input>` element. */
  inputClassName?: string;
  ref?: Ref<HTMLInputElement>;
}

function TextFieldComposed({
  value,
  defaultValue,
  onValueChange,
  disabled,
  readOnly,
  invalid,
  required,
  loading,
  prefix,
  suffix,
  startAddon,
  endAddon,
  clearable = false,
  clearLabel,
  className,
  style,
  inputClassName,
  onKeyDown,
  ...props
}: TextFieldProps): ReactElement {
  return (
    <TextFieldRoot
      value={value}
      defaultValue={defaultValue}
      onValueChange={onValueChange}
      disabled={disabled}
      readOnly={readOnly}
      invalid={invalid}
      required={required}
      loading={loading}
      className={className}
      style={style}
    >
      {startAddon !== undefined ? <TextFieldAddon>{startAddon}</TextFieldAddon> : null}
      {prefix !== undefined ? <TextFieldSlot>{prefix}</TextFieldSlot> : null}
      <ClearableInput
        clearable={clearable}
        className={inputClassName}
        onKeyDown={onKeyDown}
        {...props}
      />
      {suffix !== undefined ? <TextFieldSlot>{suffix}</TextFieldSlot> : null}
      {clearable ? <TextFieldClearButton aria-label={clearLabel} /> : null}
      {endAddon !== undefined ? <TextFieldAddon>{endAddon}</TextFieldAddon> : null}
    </TextFieldRoot>
  );
}

function ClearableInput({
  clearable,
  onKeyDown,
  ...props
}: TextFieldInputProps & { clearable: boolean }): ReactElement {
  const context = useTextFieldContext("Input");
  return (
    <TextFieldInput
      {...props}
      onKeyDown={composeEventHandlers(onKeyDown, (event: KeyboardEvent<HTMLInputElement>) => {
        if (!clearable || event.key !== "Escape" || context.value === "") return;
        if (context.readOnly || context.disabled) return;
        event.preventDefault();
        event.stopPropagation();
        context.setValue("");
      })}
    />
  );
}

/**
 * A single-line text input with optional prefix, suffix, addons, clear button and loading state.
 * Put it inside `Field` for a label, description and error.
 *
 * @example
 * <Field label="Invoice amount"><TextField startAddon="€" endAddon="EUR" inputMode="decimal" /></Field>
 */
export const TextField: typeof TextFieldComposed & {
  Root: typeof TextFieldRoot;
  Input: typeof TextFieldInput;
  Slot: typeof TextFieldSlot;
  Addon: typeof TextFieldAddon;
  ClearButton: typeof TextFieldClearButton;
} = Object.assign(TextFieldComposed, {
  Root: TextFieldRoot,
  Input: TextFieldInput,
  Slot: TextFieldSlot,
  Addon: TextFieldAddon,
  ClearButton: TextFieldClearButton,
});

export interface PasswordFieldProps extends Omit<TextFieldProps, "type" | "clearable"> {
  /** Controlled visibility of the password. */
  visible?: boolean;
  defaultVisible?: boolean;
  onVisibleChange?: (visible: boolean) => void;
  /** Accessible name of the toggle. Its pressed state tells whether the password is shown. */
  toggleLabel?: string;
}

/**
 * A password input with a show/hide toggle (`aria-pressed`). Revealed text switches to the mono
 * font so similar characters stay distinguishable.
 */
export function PasswordField({
  visible: visibleProp,
  defaultVisible = false,
  onVisibleChange,
  toggleLabel = "Show password",
  suffix,
  inputClassName,
  autoComplete = "current-password",
  id,
  ...props
}: PasswordFieldProps): ReactElement {
  const [visible, setVisible] = useControllableState({
    value: visibleProp,
    defaultValue: defaultVisible,
    onChange: onVisibleChange,
  });
  const control = useFieldControl({ id }, "ts-password");
  return (
    <TextField
      {...props}
      id={control.id}
      type={visible ? "text" : "password"}
      autoComplete={autoComplete}
      spellCheck={false}
      autoCapitalize="off"
      inputClassName={cx(visible && "ts-input-mono", inputClassName)}
      data-visible={flag(visible)}
      suffix={
        <>
          {suffix}
          <button
            type="button"
            className="ts-input-button"
            aria-label={toggleLabel}
            aria-pressed={visible}
            aria-controls={control.id}
            disabled={props.disabled}
            onClick={() => setVisible(!visible)}
          >
            <Icon name={visible ? "eyeOff" : "eye"} strokeWidth={2} />
          </button>
        </>
      }
    />
  );
}

const isApple = (): boolean =>
  typeof navigator !== "undefined" && /Mac|iPhone|iPad|iPod/.test(navigator.platform);

function subscribeNever(): () => void {
  return () => {};
}

function parseShortcut(shortcut: string, apple: boolean) {
  const parts = shortcut.toLowerCase().split("+");
  const key = parts.pop() ?? "";
  const mod = parts.includes("mod");
  const shift = parts.includes("shift");
  const alt = parts.includes("alt");
  const label = [
    mod ? (apple ? "⌘" : "Ctrl+") : "",
    alt ? (apple ? "⌥" : "Alt+") : "",
    shift ? (apple ? "⇧" : "Shift+") : "",
    key.length === 1 ? key.toUpperCase() : key,
  ].join("");
  const aria = [
    mod ? (apple ? "Meta" : "Control") : "",
    alt ? "Alt" : "",
    shift ? "Shift" : "",
    key.toUpperCase(),
  ]
    .filter(Boolean)
    .join("+");
  return { key, mod, shift, alt, label, aria };
}

export interface SearchFieldProps extends Omit<TextFieldProps, "type" | "prefix"> {
  /**
   * Global shortcut that focuses the field, such as `mod+k` (⌘K on Apple devices, Ctrl+K
   * elsewhere). Shown as a hint while the field is empty.
   */
  shortcut?: string;
  /** Called with the value when Enter is pressed. */
  onSearch?: (value: string) => void;
}

/**
 * A search input (`role="searchbox"`) with a search icon, an optional global shortcut, a clear
 * button and Escape to clear.
 *
 * @example
 * <SearchField aria-label="Search" shortcut="mod+k" placeholder="Search orders" />
 */
export function SearchField({
  shortcut,
  onSearch,
  clearable = true,
  clearLabel = "Clear search",
  suffix,
  onKeyDown,
  ref,
  ...props
}: SearchFieldProps): ReactElement {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const composedRef = useComposedRefs(ref, inputRef);
  const apple = useSyncExternalStore(subscribeNever, isApple, () => true);
  const parsed = shortcut ? parseShortcut(shortcut, apple) : null;
  const [empty, setEmpty] = useState(() => (props.value ?? props.defaultValue ?? "") === "");

  useIsomorphicLayoutEffect(() => {
    if (props.value !== undefined) setEmpty(props.value === "");
  }, [props.value]);

  useEffect(() => {
    if (!shortcut) return;
    const target = parseShortcut(shortcut, apple);
    const listener = (event: globalThis.KeyboardEvent) => {
      if (event.key.toLowerCase() !== target.key) return;
      if (target.mod !== (event.metaKey || event.ctrlKey)) return;
      if (target.shift !== event.shiftKey || target.alt !== event.altKey) return;
      event.preventDefault();
      inputRef.current?.focus();
      inputRef.current?.select();
    };
    document.addEventListener("keydown", listener);
    return () => document.removeEventListener("keydown", listener);
  }, [shortcut, apple]);

  return (
    <TextField
      {...props}
      ref={composedRef}
      type="search"
      clearable={clearable}
      clearLabel={clearLabel}
      aria-keyshortcuts={parsed?.aria}
      prefix={<Icon name="search" strokeWidth={2} className="ts-input-icon" />}
      onValueChange={(next) => {
        setEmpty(next === "");
        props.onValueChange?.(next);
      }}
      suffix={
        suffix !== undefined || (parsed && empty) ? (
          <>
            {suffix}
            {parsed && empty ? (
              <Kbd aria-hidden="true" className="ts-input-kbd">
                {parsed.label}
              </Kbd>
            ) : null}
          </>
        ) : undefined
      }
      onKeyDown={composeEventHandlers(onKeyDown, (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === "Enter") onSearch?.(event.currentTarget.value);
      })}
    />
  );
}
