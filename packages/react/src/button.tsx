"use client";

import { composeEventHandlers, Slot, useControllableState } from "@tesseraui/core";
import {
  type ButtonHTMLAttributes,
  createContext,
  type HTMLAttributes,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  useContext,
  useMemo,
} from "react";
import { cx, flag } from "./internal/cx.ts";
import type { Side } from "./internal/floating.ts";
import { Icon } from "./internal/icons.tsx";
import { Spinner } from "./spinner.tsx";
import { Tooltip } from "./tooltip.tsx";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger" | "link";
export type ButtonSize = "sm" | "md" | "lg";

interface ButtonGroupContextValue {
  size: ButtonSize | undefined;
  variant: ButtonVariant | undefined;
  disabled: boolean;
  value: string | null;
  setValue: (value: string) => void;
}

const ButtonGroupContext = createContext<ButtonGroupContextValue | null>(null);

interface ButtonBaseProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Visual style. One `primary` per view, `danger` only for destructive actions. */
  variant?: ButtonVariant;
  /** Height and padding. `md` follows the density's control height. */
  size?: ButtonSize;
  /**
   * Shows a spinner, keeps the button's width, sets `aria-busy` and ignores clicks. The button stays
   * focusable so keyboard users do not lose their place.
   */
  loading?: boolean;
  /** Render the child element (for example a link) with the button's styles and props. */
  asChild?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

export interface ButtonProps extends ButtonBaseProps {
  /** Icon before the label. Replaced by the spinner while loading. */
  startIcon?: ReactNode;
  /** Icon after the label. */
  endIcon?: ReactNode;
  /** Stretch to the width of the container. */
  fullWidth?: boolean;
}

function useButtonState({
  variant,
  size,
  disabled,
  loading,
  onClick,
}: Pick<ButtonBaseProps, "variant" | "size" | "disabled" | "loading" | "onClick">) {
  const group = useContext(ButtonGroupContext);
  const isDisabled = Boolean(disabled || group?.disabled);
  return {
    variant: variant ?? group?.variant ?? "secondary",
    size: size ?? group?.size ?? "md",
    disabled: isDisabled,
    handleClick: composeEventHandlers<MouseEvent<HTMLButtonElement>>((event) => {
      if (loading) event.preventDefault();
    }, onClick),
  };
}

/**
 * A button in one of six variants and three sizes, with optional icons, a loading state and full
 * width. Use `asChild` to style a link as a button.
 *
 * @example
 * <Button variant="primary" startIcon={<PlusIcon />}>Create invoice</Button>
 */
export function Button({
  variant,
  size,
  loading = false,
  disabled,
  fullWidth = false,
  startIcon,
  endIcon,
  asChild = false,
  className,
  type = "button",
  children,
  onClick,
  ...props
}: ButtonProps): ReactElement {
  const state = useButtonState({ variant, size, disabled, loading, onClick });
  const shared = {
    className: cx("ts-button", className),
    "data-variant": state.variant,
    "data-size": state.size,
    "data-loading": flag(loading),
    "data-disabled": flag(state.disabled),
    "data-full-width": flag(fullWidth),
    "aria-busy": loading || undefined,
    "aria-disabled": loading || undefined,
    onClick: state.handleClick,
  };
  if (asChild) {
    return (
      <Slot {...shared} {...props} aria-disabled={state.disabled || loading || undefined}>
        {children}
      </Slot>
    );
  }
  const spinner = <Spinner className="ts-button-spinner" />;
  const overlay = loading && !startIcon && !endIcon;
  return (
    <button type={type} disabled={state.disabled} {...shared} {...props}>
      {loading && startIcon ? spinner : startIcon ? <ButtonIcon>{startIcon}</ButtonIcon> : null}
      {overlay ? (
        <>
          <span className="ts-button-label" data-hidden="">
            {children}
          </span>
          <span className="ts-button-overlay">{spinner}</span>
        </>
      ) : (
        <span className="ts-button-label">{children}</span>
      )}
      {loading && endIcon && !startIcon ? (
        spinner
      ) : endIcon ? (
        <ButtonIcon>{endIcon}</ButtonIcon>
      ) : null}
    </button>
  );
}

function ButtonIcon({ children }: { children: ReactNode }): ReactElement {
  return (
    <span className="ts-button-icon" aria-hidden="true">
      {children}
    </span>
  );
}

export interface IconButtonProps extends Omit<ButtonBaseProps, "aria-label"> {
  /** Accessible name. Required, because the button has no visible text. */
  "aria-label": string;
  /** The icon. Decorative: it is hidden from assistive technology. */
  children: ReactNode;
  /**
   * Show a tooltip on hover and keyboard focus. `true` repeats the `aria-label`; pass a node for
   * different text, which then also describes the button.
   */
  tooltip?: boolean | ReactNode;
  /** A shortcut shown in the tooltip, such as `⌘D`. */
  shortcut?: ReactNode;
  /** Side of the tooltip. Defaults to `top`. */
  tooltipSide?: Side;
}

/**
 * A square button with only an icon. `aria-label` is required by its type; `tooltip` shows it on
 * hover and focus.
 *
 * @example
 * <IconButton aria-label="Refresh" variant="ghost" tooltip><RefreshIcon /></IconButton>
 */
export function IconButton({
  variant = "ghost",
  size,
  loading = false,
  disabled,
  asChild = false,
  className,
  type = "button",
  children,
  onClick,
  tooltip = false,
  shortcut,
  tooltipSide,
  ...props
}: IconButtonProps): ReactElement {
  const element = (
    <IconButtonElement
      variant={variant}
      size={size}
      loading={loading}
      disabled={disabled}
      asChild={asChild}
      className={className}
      type={type}
      onClick={onClick}
      {...props}
    >
      {children}
    </IconButtonElement>
  );
  if (tooltip === false || tooltip === null || tooltip === undefined) return element;
  const custom = tooltip !== true;
  return (
    <Tooltip
      content={custom ? tooltip : props["aria-label"]}
      shortcut={shortcut}
      side={tooltipSide}
      describe={custom}
    >
      {element}
    </Tooltip>
  );
}

function IconButtonElement({
  variant,
  size,
  loading = false,
  disabled,
  asChild = false,
  className,
  type,
  children,
  onClick,
  ...props
}: Omit<IconButtonProps, "tooltip" | "shortcut" | "tooltipSide">): ReactElement {
  const state = useButtonState({ variant, size, disabled, loading, onClick });
  const shared = {
    className: cx("ts-button", "ts-icon-button", className),
    "data-variant": state.variant,
    "data-size": state.size,
    "data-loading": flag(loading),
    "data-disabled": flag(state.disabled),
    "aria-busy": loading || undefined,
    "aria-disabled": loading || undefined,
    onClick: state.handleClick,
  };
  if (asChild) {
    return (
      <Slot {...shared} {...props}>
        {children}
      </Slot>
    );
  }
  return (
    <button type={type} disabled={state.disabled} {...shared} {...props}>
      {loading ? <Spinner className="ts-button-spinner" /> : <ButtonIcon>{children}</ButtonIcon>}
    </button>
  );
}

export interface ButtonGroupProps extends Omit<HTMLAttributes<HTMLDivElement>, "defaultValue"> {
  /** Join the buttons into one segmented control with shared borders. */
  attached?: boolean;
  orientation?: "horizontal" | "vertical";
  /** Default size of the buttons inside. */
  size?: ButtonSize;
  /** Default variant of the buttons inside. Attached groups use `outline`. */
  variant?: ButtonVariant;
  /** Disable every button in the group. */
  disabled?: boolean;
  /** Controlled value of the pressed `ButtonGroup.Item` (single selection). */
  value?: string | null;
  /** Initially pressed item when uncontrolled. */
  defaultValue?: string | null;
  onValueChange?: (value: string) => void;
  ref?: Ref<HTMLDivElement>;
}

function ButtonGroupRoot({
  attached = true,
  orientation = "horizontal",
  size,
  variant,
  disabled = false,
  value: valueProp,
  defaultValue = null,
  onValueChange,
  className,
  ...props
}: ButtonGroupProps): ReactElement {
  const [value, setValue] = useControllableState<string | null>({
    value: valueProp,
    defaultValue,
    onChange: onValueChange as ((value: string | null) => void) | undefined,
  });
  const context = useMemo<ButtonGroupContextValue>(
    () => ({
      size,
      variant: variant ?? (attached ? "outline" : undefined),
      disabled,
      value,
      setValue,
    }),
    [size, variant, attached, disabled, value, setValue],
  );
  return (
    <ButtonGroupContext.Provider value={context}>
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset adds form semantics this group does not need */}
      <div
        role="group"
        className={cx("ts-button-group", className)}
        data-attached={flag(attached)}
        data-orientation={orientation}
        data-disabled={flag(disabled)}
        {...props}
      />
    </ButtonGroupContext.Provider>
  );
}

export interface ButtonGroupItemProps extends ButtonProps {
  /** Value reported to `onValueChange` when this item is pressed. */
  value: string;
}

/** A toggle button inside a single-select `ButtonGroup`, with `aria-pressed` and a check mark. */
function ButtonGroupItem({
  value,
  onClick,
  startIcon,
  children,
  ...props
}: ButtonGroupItemProps): ReactElement {
  const group = useContext(ButtonGroupContext);
  if (group === null) throw new Error("ButtonGroup.Item must be rendered inside ButtonGroup");
  const pressed = group.value === value;
  const iconOnly = children === undefined || children === null;
  const icon = pressed && !iconOnly ? <Icon name="check" strokeWidth={2.5} /> : startIcon;
  return (
    <Button
      aria-pressed={pressed}
      data-state={pressed ? "on" : "off"}
      data-icon-only={flag(iconOnly)}
      startIcon={icon}
      onClick={composeEventHandlers(onClick, () => group.setValue(value))}
      {...props}
    >
      {children}
    </Button>
  );
}

/**
 * Groups related buttons. Attached groups share borders; with `ButtonGroup.Item` children and a
 * `value` they become a single-select segmented control.
 *
 * @example
 * <ButtonGroup aria-label="Date range" defaultValue="week">
 *   <ButtonGroup.Item value="day">Day</ButtonGroup.Item>
 *   <ButtonGroup.Item value="week">Week</ButtonGroup.Item>
 * </ButtonGroup>
 */
export const ButtonGroup: typeof ButtonGroupRoot & { Item: typeof ButtonGroupItem } = Object.assign(
  ButtonGroupRoot,
  { Item: ButtonGroupItem },
);
