"use client";

import {
  composeEventHandlers,
  useComposedRefs,
  useControllableState,
  useIsomorphicLayoutEffect,
} from "@tesseraui/core";
import {
  createContext,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type ReactElement,
  type ReactNode,
  type Ref,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import { type FormControlProps, useFieldControl } from "./field.tsx";
import {
  ChoiceDescription,
  type ChoiceDescriptionProps,
  ChoiceLabel,
  type ChoiceLabelProps,
  ChoiceProvider,
  ChoiceStatus,
  ChoiceText,
  useChoice,
} from "./internal/choice.tsx";
import { cx, flag, joinIds } from "./internal/cx.ts";
import { GroupField } from "./internal/group-field.tsx";
import { Icon } from "./internal/icons.tsx";
import { useFormReset } from "./internal/use-form-reset.ts";

/** `true`, `false` or `"indeterminate"` for a partially selected parent. */
export type CheckedState = boolean | "indeterminate";

const checkedToState = (checked: CheckedState) =>
  checked === "indeterminate" ? "indeterminate" : checked ? "checked" : "unchecked";

interface CheckboxContextValue {
  checked: CheckedState;
  setChecked: (checked: boolean) => void;
  name: string | undefined;
  value: string;
  disabled: boolean;
  readOnly: boolean;
  invalid: boolean;
  required: boolean;
  describedBy: string | undefined;
}

const CheckboxContext = createContext<CheckboxContextValue | null>(null);

function useCheckboxContext(part: string): CheckboxContextValue {
  const context = useContext(CheckboxContext);
  if (context === null) throw new Error(`Checkbox.${part} must be rendered inside Checkbox.Root`);
  return context;
}

interface CheckboxGroupContextValue {
  value: readonly string[];
  name: string | undefined;
  disabled: boolean;
  readOnly: boolean;
  invalid: boolean;
  limitReached: boolean;
  toggle: (value: string, checked: boolean) => void;
  setAll: (checked: boolean) => void;
  items: readonly string[];
  register: (value: string, disabled: boolean) => () => void;
}

const CheckboxGroupContext = createContext<CheckboxGroupContextValue | null>(null);

export interface CheckboxRootProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "defaultChecked" | "onChange">,
    FormControlProps {
  checked?: CheckedState;
  defaultChecked?: CheckedState;
  onCheckedChange?: (checked: CheckedState) => void;
  /** Submitted value when checked, and the item's value inside `CheckboxGroup`. */
  value?: string;
  name?: string;
  /** Id of the native input. */
  inputId?: string;
  ref?: Ref<HTMLDivElement>;
}

function CheckboxRoot({
  checked: checkedProp,
  defaultChecked = false,
  onCheckedChange,
  value = "on",
  name,
  inputId,
  disabled,
  readOnly,
  invalid,
  required,
  className,
  ref,
  ...props
}: CheckboxRootProps): ReactElement {
  const group = useContext(CheckboxGroupContext);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const composedRef = useComposedRefs(ref, rootRef);
  const control = useFieldControl(
    { id: inputId, disabled, readOnly, invalid, required },
    "ts-checkbox",
  );
  const [ownChecked, setOwnChecked] = useControllableState<CheckedState>({
    value: checkedProp,
    defaultValue: defaultChecked,
    onChange: onCheckedChange,
  });
  const inGroup = group !== null;
  useFormReset(rootRef, () => {
    if (!inGroup) setOwnChecked(defaultChecked);
  });
  const checked = inGroup ? group.value.includes(value) : ownChecked;
  const isDisabled =
    control.disabled || Boolean(group?.disabled) || Boolean(group?.limitReached && !checked);
  const register = group?.register;
  useIsomorphicLayoutEffect(
    () => register?.(value, control.disabled),
    [register, value, control.disabled],
  );

  const context = useMemo<CheckboxContextValue>(
    () => ({
      checked,
      setChecked: (next) => (group ? group.toggle(value, next) : setOwnChecked(next)),
      name: name ?? group?.name,
      value,
      disabled: isDisabled,
      readOnly: control.readOnly || Boolean(group?.readOnly),
      invalid: control.invalid || Boolean(group?.invalid),
      required: control.required,
      describedBy: control.describedBy,
    }),
    [checked, group, value, setOwnChecked, name, isDisabled, control],
  );
  return (
    <ChoiceProvider kind="checkbox" id={control.id}>
      <CheckboxContext.Provider value={context}>
        <div
          className={cx("ts-checkbox", "ts-choice", className)}
          data-state={checkedToState(checked)}
          data-disabled={flag(context.disabled)}
          data-readonly={flag(context.readOnly)}
          data-invalid={flag(context.invalid)}
          {...props}
          ref={composedRef}
        />
      </CheckboxContext.Provider>
    </ChoiceProvider>
  );
}

export interface CheckboxControlProps
  extends Omit<
    InputHTMLAttributes<HTMLInputElement>,
    "type" | "checked" | "defaultChecked" | "value" | "name" | "disabled" | "readOnly" | "required"
  > {
  /** Custom indicator. Defaults to a check or a dash. */
  children?: ReactNode;
  ref?: Ref<HTMLInputElement>;
}

/** The native checkbox (visually hidden, on top of the box) and the visible box with its mark. */
function CheckboxControl({
  className,
  children,
  onClick,
  onChange,
  ref,
  "aria-describedby": describedBy,
  ...props
}: CheckboxControlProps): ReactElement {
  const context = useCheckboxContext("Control");
  const choice = useChoice("Control", "Checkbox");
  const inputRef = useRef<HTMLInputElement | null>(null);
  const composedRef = useComposedRefs(ref, inputRef);
  const { checked, setChecked, readOnly } = context;
  useIsomorphicLayoutEffect(() => {
    if (inputRef.current) inputRef.current.indeterminate = checked === "indeterminate";
  }, [checked]);
  return (
    <span className={cx("ts-choice-control", "ts-checkbox-control", className)}>
      <input
        id={choice.inputId}
        type="checkbox"
        className="ts-choice-input"
        checked={checked === true}
        name={context.name}
        value={context.value}
        disabled={context.disabled}
        required={context.required}
        aria-invalid={context.invalid || undefined}
        aria-readonly={readOnly || undefined}
        aria-describedby={joinIds(
          choice.hasDescription && choice.descriptionId,
          context.describedBy,
          describedBy,
        )}
        {...props}
        ref={composedRef}
        onClick={onClick}
        onChange={composeEventHandlers(onChange, (event) => {
          if (!readOnly) setChecked(event.target.checked);
        })}
      />
      <span className="ts-checkbox-box" aria-hidden="true">
        {children ??
          (checked === "indeterminate" ? (
            <Icon name="minus" strokeWidth={3.2} />
          ) : checked ? (
            <Icon name="check" strokeWidth={3.2} />
          ) : null)}
      </span>
    </span>
  );
}

function CheckboxLabel(props: ChoiceLabelProps): ReactElement {
  return <ChoiceLabel component="Checkbox" {...props} />;
}

function CheckboxDescription(props: ChoiceDescriptionProps): ReactElement {
  return <ChoiceDescription component="Checkbox" {...props} />;
}

export interface CheckboxProps extends Omit<CheckboxRootProps, "children"> {
  /** Label next to the box. `children` works too. */
  label?: ReactNode;
  /** Muted text under the label, linked with `aria-describedby`. */
  description?: ReactNode;
  children?: ReactNode;
  /** Props for the native input, such as `aria-label` when there is no visible label. */
  inputProps?: CheckboxControlProps;
}

function CheckboxComposed({
  label,
  description,
  children,
  inputProps,
  ...props
}: CheckboxProps): ReactElement {
  return (
    <CheckboxRoot {...props}>
      <CheckboxControl {...inputProps} />
      <CheckboxStatus />
      <ChoiceText label={label ?? children} description={description} component="Checkbox" />
    </CheckboxRoot>
  );
}

function CheckboxStatus(): ReactElement | null {
  const context = useCheckboxContext("Status");
  const inGroup = useContext(CheckboxGroupContext) !== null;
  return (
    <ChoiceStatus readOnly={context.readOnly && !inGroup} invalid={context.invalid && !inGroup} />
  );
}

/**
 * A checkbox with checked, unchecked and indeterminate states, built on a native input so it
 * submits with forms and resets with them. Inside `CheckboxGroup`, `value` identifies the item.
 *
 * @example
 * <Checkbox name="terms" required label="I accept the terms" description="Version 3, May 2026" />
 */
export const Checkbox: typeof CheckboxComposed & {
  Root: typeof CheckboxRoot;
  Control: typeof CheckboxControl;
  Label: typeof CheckboxLabel;
  Description: typeof CheckboxDescription;
} = Object.assign(CheckboxComposed, {
  Root: CheckboxRoot,
  Control: CheckboxControl,
  Label: CheckboxLabel,
  Description: CheckboxDescription,
});

export interface CheckboxGroupProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "defaultValue" | "role">,
    FormControlProps {
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (value: string[]) => void;
  /** Name shared by every checkbox, so the form submits one entry per checked item. */
  name?: string;
  /** Group label, read before every option. */
  label?: ReactNode;
  description?: ReactNode;
  /** Error message, shown while the group is invalid. */
  error?: ReactNode;
  /** Most items that can be checked at once. The rest disable when the limit is reached. */
  max?: number;
  orientation?: "horizontal" | "vertical";
  ref?: Ref<HTMLDivElement>;
}

const emptyValue: readonly string[] = [];

function CheckboxGroupRoot({
  value: valueProp,
  defaultValue = emptyValue,
  onValueChange,
  name,
  label,
  description,
  error,
  max,
  orientation = "vertical",
  disabled = false,
  readOnly = false,
  invalid,
  required = false,
  className,
  children,
  ...props
}: CheckboxGroupProps): ReactElement {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const composedRef = useComposedRefs(props.ref, rootRef);
  const [value, setValue] = useControllableState<readonly string[]>({
    value: valueProp,
    defaultValue,
    onChange: onValueChange as ((value: readonly string[]) => void) | undefined,
  });
  const [registry, setRegistry] = useState<ReadonlyMap<string, boolean>>(new Map());
  useFormReset(rootRef, () => setValue(defaultValue));
  const isInvalid =
    invalid ?? (error !== undefined && error !== null && error !== false && error !== "");

  const register = useCallback((item: string, itemDisabled: boolean) => {
    setRegistry((current) => new Map(current).set(item, itemDisabled));
    return () =>
      setRegistry((current) => {
        const next = new Map(current);
        next.delete(item);
        return next;
      });
  }, []);

  const context = useMemo<CheckboxGroupContextValue>(() => {
    const enabled = [...registry].filter(([, itemDisabled]) => !itemDisabled).map(([item]) => item);
    return {
      value,
      name,
      disabled,
      readOnly,
      invalid: isInvalid,
      limitReached: max !== undefined && value.length >= max,
      items: enabled,
      register,
      toggle: (item, checked) =>
        setValue((current) =>
          checked
            ? current.includes(item)
              ? current
              : [...current, item]
            : current.filter((entry) => entry !== item),
        ),
      setAll: (checked) =>
        setValue((current) =>
          checked
            ? [...current, ...enabled.filter((item) => !current.includes(item))]
            : current.filter((item) => !enabled.includes(item)),
        ),
    };
  }, [value, name, disabled, readOnly, isInvalid, max, registry, register, setValue]);

  return (
    <CheckboxGroupContext.Provider value={context}>
      <GroupField
        role="group"
        className={cx("ts-checkbox-group", className) ?? ""}
        label={label}
        description={description}
        error={error}
        invalid={isInvalid}
        required={required}
        disabled={disabled}
        readOnly={readOnly}
        orientation={orientation}
        {...props}
        ref={composedRef}
      >
        {children}
      </GroupField>
    </CheckboxGroupContext.Provider>
  );
}

export interface CheckboxGroupSelectAllProps
  extends Omit<
    CheckboxProps,
    "checked" | "defaultChecked" | "onCheckedChange" | "value" | "name"
  > {}

/**
 * Parent checkbox that checks or clears every enabled item, and shows the indeterminate state when
 * only some are checked. It is not submitted with the form.
 */
function CheckboxGroupSelectAll({
  className,
  ...props
}: CheckboxGroupSelectAllProps): ReactElement {
  const group = useContext(CheckboxGroupContext);
  if (group === null)
    throw new Error("CheckboxGroup.SelectAll must be rendered inside CheckboxGroup");
  const checkedCount = group.items.filter((item) => group.value.includes(item)).length;
  const checked: CheckedState =
    checkedCount === 0 ? false : checkedCount === group.items.length ? true : "indeterminate";
  return (
    <CheckboxGroupContext.Provider value={null}>
      <CheckboxComposed
        className={cx("ts-checkbox-select-all", className)}
        checked={checked}
        disabled={group.disabled || group.items.length === 0}
        readOnly={group.readOnly}
        onCheckedChange={(next) => group.setAll(next === true)}
        {...props}
      />
    </CheckboxGroupContext.Provider>
  );
}

/** Indented list of items under `CheckboxGroup.SelectAll`. */
function CheckboxGroupItems({ className, ...props }: HTMLAttributes<HTMLDivElement>): ReactElement {
  return <div className={cx("ts-checkbox-group-nested", className)} {...props} />;
}

/**
 * A labelled group of checkboxes with an array value, an optional “select all” parent and an
 * optional limit. Every `Checkbox` inside with a `value` becomes an item.
 *
 * @example
 * <CheckboxGroup label="Notify me about" name="events" defaultValue={["deploys"]}>
 *   <CheckboxGroup.SelectAll label="All events" />
 *   <CheckboxGroup.Items>
 *     <Checkbox value="deploys" label="Deployments" />
 *     <Checkbox value="builds" label="Failed builds" />
 *   </CheckboxGroup.Items>
 * </CheckboxGroup>
 */
export const CheckboxGroup: typeof CheckboxGroupRoot & {
  SelectAll: typeof CheckboxGroupSelectAll;
  Items: typeof CheckboxGroupItems;
} = Object.assign(CheckboxGroupRoot, {
  SelectAll: CheckboxGroupSelectAll,
  Items: CheckboxGroupItems,
});
