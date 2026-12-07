"use client";

import {
  composeEventHandlers,
  useComposedRefs,
  useControllableState,
  useId,
} from "@tesseraui/core";
import {
  createContext,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  useContext,
  useMemo,
  useRef,
} from "react";
import type { FormControlProps } from "./field.tsx";
import {
  ChoiceDescription,
  type ChoiceDescriptionProps,
  ChoiceLabel,
  type ChoiceLabelProps,
  ChoiceProvider,
  ChoiceText,
  useChoice,
} from "./internal/choice.tsx";
import { cx, flag, joinIds } from "./internal/cx.ts";
import { GroupField } from "./internal/group-field.tsx";
import { Icon } from "./internal/icons.tsx";
import { useFormReset } from "./internal/use-form-reset.ts";

interface RadioGroupContextValue {
  value: string | null;
  setValue: (value: string) => void;
  name: string;
  disabled: boolean;
  readOnly: boolean;
  invalid: boolean;
  required: boolean;
}

const RadioGroupContext = createContext<RadioGroupContextValue | null>(null);

function useRadioGroup(part: string): RadioGroupContextValue {
  const context = useContext(RadioGroupContext);
  if (context === null) throw new Error(`RadioGroup.${part} must be rendered inside RadioGroup`);
  return context;
}

const arrowKeys = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);

export interface RadioGroupProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "defaultValue" | "role">,
    FormControlProps {
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string) => void;
  /** Name of the native radios. Generated when omitted, so arrow keys always work. */
  name?: string;
  /** Group label, read before every option. */
  label?: ReactNode;
  description?: ReactNode;
  /** Error message, shown while the group is invalid. */
  error?: ReactNode;
  /** Layout of the options. The arrow keys work in both directions either way (APG). */
  orientation?: "horizontal" | "vertical";
  ref?: Ref<HTMLDivElement>;
}

function RadioGroupRoot({
  value: valueProp,
  defaultValue = null,
  onValueChange,
  name,
  label,
  description,
  error,
  orientation = "vertical",
  disabled = false,
  readOnly = false,
  invalid,
  required = false,
  className,
  children,
  ref,
  ...props
}: RadioGroupProps): ReactElement {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const composedRef = useComposedRefs(ref, rootRef);
  const generatedName = useId(undefined, "ts-radio");
  const [value, setValue] = useControllableState<string | null>({
    value: valueProp,
    defaultValue,
    onChange: onValueChange as ((value: string | null) => void) | undefined,
  });
  useFormReset(rootRef, () => setValue(defaultValue));
  const isInvalid =
    invalid ?? (error !== undefined && error !== null && error !== false && error !== "");
  const context = useMemo<RadioGroupContextValue>(
    () => ({
      value,
      setValue,
      name: name ?? generatedName,
      disabled,
      readOnly,
      invalid: isInvalid,
      required,
    }),
    [value, setValue, name, generatedName, disabled, readOnly, isInvalid, required],
  );
  return (
    <RadioGroupContext.Provider value={context}>
      <GroupField
        role="radiogroup"
        className={cx("ts-radio-group", className) ?? ""}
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
    </RadioGroupContext.Provider>
  );
}

function useRadioInput(value: string, disabledProp: boolean | undefined, part: string) {
  const group = useRadioGroup(part);
  const checked = group.value === value;
  const disabled = group.disabled || Boolean(disabledProp);
  const inputProps = (
    own: Pick<InputHTMLAttributes<HTMLInputElement>, "onChange" | "onKeyDown" | "onClick">,
  ): InputHTMLAttributes<HTMLInputElement> => ({
    type: "radio",
    name: group.name,
    value,
    checked,
    disabled,
    required: group.required,
    onClick: own.onClick,
    onKeyDown: composeEventHandlers(own.onKeyDown, (event: KeyboardEvent<HTMLInputElement>) => {
      if (group.readOnly && arrowKeys.has(event.key)) event.preventDefault();
    }),
    onChange: composeEventHandlers(own.onChange, (event) => {
      if (!group.readOnly && event.target.checked) group.setValue(value);
    }),
  });
  return { group, checked, disabled, inputProps };
}

export interface RadioGroupItemProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  /** Value selected by this option. */
  value: string;
  disabled?: boolean;
  /** Label next to the circle. `children` works too. */
  label?: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  /** Props for the native radio input. */
  inputProps?: Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "value" | "checked" | "name">;
  ref?: Ref<HTMLDivElement>;
}

/** One option: a native radio (visually hidden, on top of the circle), the circle and the label. */
function RadioGroupItem({
  value,
  disabled: disabledProp,
  label,
  description,
  children,
  inputProps,
  className,
  id,
  ...props
}: RadioGroupItemProps): ReactElement {
  const { group, checked, disabled } = useRadioInput(value, disabledProp, "Item");
  return (
    <ChoiceProvider kind="radio" id={id}>
      <div
        className={cx("ts-radio", "ts-choice", className)}
        data-state={checked ? "checked" : "unchecked"}
        data-disabled={flag(disabled)}
        data-readonly={flag(group.readOnly)}
        data-invalid={flag(group.invalid)}
        {...props}
      >
        <RadioControl value={value} disabled={disabledProp} {...inputProps} />
        <ChoiceText label={label ?? children} description={description} component="RadioGroup" />
      </div>
    </ChoiceProvider>
  );
}

function RadioControl({
  value,
  disabled,
  onChange,
  onKeyDown,
  onClick,
  className,
  "aria-describedby": describedBy,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, "value"> & { value: string }): ReactElement {
  const choice = useChoice("Item", "RadioGroup");
  const { group, checked, inputProps } = useRadioInput(value, disabled, "Item");
  return (
    <span className={cx("ts-choice-control", "ts-radio-control", className)}>
      <input
        id={choice.inputId}
        className="ts-choice-input"
        aria-invalid={group.invalid || undefined}
        aria-describedby={joinIds(choice.hasDescription && choice.descriptionId, describedBy)}
        {...props}
        {...inputProps({ onChange, onKeyDown, onClick })}
      />
      <span className="ts-radio-circle" aria-hidden="true">
        {checked ? <span className="ts-radio-dot" /> : null}
      </span>
    </span>
  );
}

function RadioGroupLabel(props: ChoiceLabelProps): ReactElement {
  return <ChoiceLabel component="RadioGroup" {...props} />;
}

function RadioGroupDescription(props: ChoiceDescriptionProps): ReactElement {
  return <ChoiceDescription component="RadioGroup" {...props} />;
}

/**
 * A single-choice group of native radios with a label, description and error. Arrow keys move and
 * select (in both orientations, wrapping, mirrored in RTL), and Tab enters at the checked option.
 *
 * @example
 * <RadioGroup label="Billing cycle" name="cycle" defaultValue="annual">
 *   <RadioGroup.Item value="monthly" label="Monthly" description="Billed on the 1st" />
 *   <RadioGroup.Item value="annual" label="Annually" description="Save 15%" />
 * </RadioGroup>
 */
export const RadioGroup: typeof RadioGroupRoot & {
  Item: typeof RadioGroupItem;
  Label: typeof RadioGroupLabel;
  Description: typeof RadioGroupDescription;
} = Object.assign(RadioGroupRoot, {
  Item: RadioGroupItem,
  Label: RadioGroupLabel,
  Description: RadioGroupDescription,
});

export interface RadioCardsProps extends RadioGroupProps {
  /** Number of cards per row. Wraps to fit narrow containers. */
  columns?: number;
}

function RadioCardsRoot({ columns, className, style, ...props }: RadioCardsProps): ReactElement {
  return (
    <RadioGroupRoot
      className={cx("ts-radio-cards", className)}
      style={columns ? { ...style, ["--ts-radio-cards-columns" as string]: columns } : style}
      orientation="horizontal"
      {...props}
    />
  );
}

export interface RadioCardsItemProps extends Omit<RadioGroupItemProps, "label"> {
  /** Title of the card; the radio's accessible name. */
  label: ReactNode;
  /** Extra content, such as a price. Read as part of the description. */
  children?: ReactNode;
}

/** A card-shaped option. The whole card is the click target; the title names the radio. */
function RadioCardsItem({
  value,
  disabled: disabledProp,
  label,
  description,
  children,
  inputProps,
  className,
  id,
  ...props
}: RadioCardsItemProps): ReactElement {
  const {
    group,
    checked,
    disabled,
    inputProps: getInputProps,
  } = useRadioInput(value, disabledProp, "Item");
  const inputId = useId(id, "ts-radio-card");
  const labelId = `${inputId}-label`;
  const descriptionId = `${inputId}-description`;
  const hasDetails = children !== undefined || description !== undefined;
  return (
    <div
      className={cx("ts-radio-card", className)}
      data-state={checked ? "checked" : "unchecked"}
      data-disabled={flag(disabled)}
      data-readonly={flag(group.readOnly)}
      data-invalid={flag(group.invalid)}
      {...props}
    >
      <label className="ts-radio-card-target" htmlFor={inputId}>
        <input
          id={inputId}
          className="ts-choice-input"
          aria-labelledby={labelId}
          aria-describedby={hasDetails ? descriptionId : undefined}
          aria-invalid={group.invalid || undefined}
          {...inputProps}
          {...getInputProps({
            onChange: inputProps?.onChange,
            onKeyDown: inputProps?.onKeyDown,
            onClick: inputProps?.onClick,
          })}
        />
        <span className="ts-radio-card-header">
          <span id={labelId} className="ts-radio-card-label">
            {label}
          </span>
          <span className="ts-radio-card-indicator" aria-hidden="true">
            {checked ? <Icon name="check" strokeWidth={4} /> : null}
          </span>
        </span>
        {hasDetails ? (
          <span id={descriptionId} className="ts-radio-card-body">
            {children}
            {description !== undefined ? (
              <span className="ts-radio-card-description">{description}</span>
            ) : null}
          </span>
        ) : null}
      </label>
    </div>
  );
}

/**
 * Radio options presented as cards, for choices that need more than a line, such as plans.
 * Same keyboard and form behaviour as `RadioGroup`.
 *
 * @example
 * <RadioCards label="Plan" name="plan" defaultValue="team" columns={3}>
 *   <RadioCards.Item value="starter" label="Starter" description="Up to 3 members">€0</RadioCards.Item>
 *   <RadioCards.Item value="team" label="Team" description="Unlimited projects">€12</RadioCards.Item>
 * </RadioCards>
 */
export const RadioCards: typeof RadioCardsRoot & { Item: typeof RadioCardsItem } = Object.assign(
  RadioCardsRoot,
  { Item: RadioCardsItem },
);
