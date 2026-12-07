"use client";

import { composeEventHandlers, useComposedRefs, useControllableState } from "@tesseraui/core";
import {
  createContext,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type ReactElement,
  type ReactNode,
  type Ref,
  useContext,
  useMemo,
  useRef,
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
import { useFormReset } from "./internal/use-form-reset.ts";
import { Spinner } from "./spinner.tsx";

interface SwitchContextValue {
  checked: boolean;
  setChecked: (checked: boolean) => void;
  name: string | undefined;
  value: string;
  disabled: boolean;
  readOnly: boolean;
  invalid: boolean;
  required: boolean;
  loading: boolean;
  describedBy: string | undefined;
}

const SwitchContext = createContext<SwitchContextValue | null>(null);

function useSwitchContext(part: string): SwitchContextValue {
  const context = useContext(SwitchContext);
  if (context === null) throw new Error(`Switch.${part} must be rendered inside Switch.Root`);
  return context;
}

export interface SwitchRootProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "defaultChecked" | "onChange">,
    FormControlProps {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  /** Submitted value when on. */
  value?: string;
  name?: string;
  /** Shows a spinner in the thumb, sets `aria-busy` and ignores input, while a change is saved. */
  loading?: boolean;
  /** Side of the label. `start` puts the switch at the end of the row, as in settings lists. */
  labelPosition?: "start" | "end";
  /** Id of the native input. */
  inputId?: string;
  ref?: Ref<HTMLDivElement>;
}

function SwitchRoot({
  checked: checkedProp,
  defaultChecked = false,
  onCheckedChange,
  value = "on",
  name,
  loading = false,
  labelPosition = "start",
  inputId,
  disabled,
  readOnly,
  invalid,
  required,
  className,
  ref,
  ...props
}: SwitchRootProps): ReactElement {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const composedRef = useComposedRefs(ref, rootRef);
  const control = useFieldControl(
    { id: inputId, disabled, readOnly, invalid, required },
    "ts-switch",
  );
  const [checked, setChecked] = useControllableState({
    value: checkedProp,
    defaultValue: defaultChecked,
    onChange: onCheckedChange,
  });
  useFormReset(rootRef, () => setChecked(defaultChecked));
  const context = useMemo<SwitchContextValue>(
    () => ({
      checked,
      setChecked,
      name,
      value,
      disabled: control.disabled,
      readOnly: control.readOnly,
      invalid: control.invalid,
      required: control.required,
      loading,
      describedBy: control.describedBy,
    }),
    [checked, setChecked, name, value, control, loading],
  );
  return (
    <ChoiceProvider kind="switch" id={control.id}>
      <SwitchContext.Provider value={context}>
        <div
          className={cx("ts-switch", "ts-choice", className)}
          data-state={checked ? "checked" : "unchecked"}
          data-disabled={flag(control.disabled)}
          data-readonly={flag(control.readOnly)}
          data-invalid={flag(control.invalid)}
          data-loading={flag(loading)}
          data-label-position={labelPosition}
          {...props}
          ref={composedRef}
        />
      </SwitchContext.Provider>
    </ChoiceProvider>
  );
}

export interface SwitchControlProps
  extends Omit<
    InputHTMLAttributes<HTMLInputElement>,
    "type" | "checked" | "defaultChecked" | "value" | "name" | "disabled" | "readOnly" | "required"
  > {
  ref?: Ref<HTMLInputElement>;
}

/** A native checkbox with `role="switch"` (visually hidden, on top of the track) and the track. */
function SwitchControl({
  className,
  onClick,
  onChange,
  ref,
  "aria-describedby": describedBy,
  ...props
}: SwitchControlProps): ReactElement {
  const context = useSwitchContext("Control");
  const choice = useChoice("Control", "Switch");
  const blocked = context.readOnly || context.loading;
  return (
    <span className={cx("ts-choice-control", "ts-switch-control", className)}>
      <input
        id={choice.inputId}
        type="checkbox"
        role="switch"
        className="ts-choice-input"
        checked={context.checked}
        aria-checked={context.checked}
        name={context.name}
        value={context.value}
        disabled={context.disabled}
        required={context.required}
        aria-invalid={context.invalid || undefined}
        aria-readonly={context.readOnly || undefined}
        aria-busy={context.loading || undefined}
        aria-describedby={joinIds(
          choice.hasDescription && choice.descriptionId,
          context.describedBy,
          describedBy,
        )}
        {...props}
        ref={ref}
        onClick={onClick}
        onChange={composeEventHandlers(onChange, (event) => {
          if (!blocked) context.setChecked(event.target.checked);
        })}
      />
      <span className="ts-switch-track" aria-hidden="true">
        <span className="ts-switch-thumb">
          {context.loading ? <Spinner className="ts-switch-spinner" /> : null}
        </span>
      </span>
    </span>
  );
}

function SwitchLabel(props: ChoiceLabelProps): ReactElement {
  return <ChoiceLabel component="Switch" {...props} />;
}

function SwitchDescription(props: ChoiceDescriptionProps): ReactElement {
  return <ChoiceDescription component="Switch" {...props} />;
}

export interface SwitchProps extends Omit<SwitchRootProps, "children"> {
  /** Label of the setting. `children` works too. */
  label?: ReactNode;
  /** Muted text under the label, linked with `aria-describedby`. */
  description?: ReactNode;
  children?: ReactNode;
  /** Props for the native input, such as `aria-label` when there is no visible label. */
  inputProps?: SwitchControlProps;
}

function SwitchComposed({
  label,
  description,
  children,
  inputProps,
  ...props
}: SwitchProps): ReactElement {
  return (
    <SwitchRoot {...props}>
      <ChoiceText label={label ?? children} description={description} component="Switch" />
      <SwitchStatus />
      <SwitchControl {...inputProps} />
    </SwitchRoot>
  );
}

function SwitchStatus(): ReactElement | null {
  const context = useSwitchContext("Status");
  return <ChoiceStatus readOnly={context.readOnly} invalid={context.invalid} />;
}

/**
 * An on/off switch for settings that apply immediately, with a description and a loading state.
 * In forms that save on submit, prefer a `Checkbox`.
 *
 * @example
 * <Switch label="Weekly digest" description="A summary every Monday" defaultChecked />
 */
export const Switch: typeof SwitchComposed & {
  Root: typeof SwitchRoot;
  Control: typeof SwitchControl;
  Label: typeof SwitchLabel;
  Description: typeof SwitchDescription;
} = Object.assign(SwitchComposed, {
  Root: SwitchRoot,
  Control: SwitchControl,
  Label: SwitchLabel,
  Description: SwitchDescription,
});
