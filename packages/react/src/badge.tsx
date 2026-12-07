"use client";

import { composeEventHandlers, Slot, useControllableState } from "@tesseraui/core";
import type {
  ButtonHTMLAttributes,
  HTMLAttributes,
  KeyboardEvent,
  ReactElement,
  ReactNode,
  Ref,
} from "react";
import { cx, flag } from "./internal/cx.ts";
import { Icon, type IconName } from "./internal/icons.tsx";

export type StatusTone = "neutral" | "accent" | "success" | "warning" | "danger" | "info";

const toneIcons: Record<StatusTone, IconName> = {
  neutral: "minusCircle",
  accent: "sparkle",
  success: "check",
  warning: "alert",
  danger: "xCircle",
  info: "clock",
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  /** Status colour. Always pair it with a word: colour alone does not carry meaning. */
  tone?: StatusTone;
  /**
   * `soft` (default) is a tinted label, `solid` a filled one, `dot` an outlined pill with a
   * coloured dot and `count` a round number badge.
   */
  variant?: "soft" | "solid" | "dot" | "count";
  size?: "sm" | "md";
  /** Icon before the text. `true` uses the tone's icon (check, alert, cross, clock, dash, spark). */
  icon?: ReactNode;
  asChild?: boolean;
  ref?: Ref<HTMLSpanElement>;
}

/**
 * A non-interactive status label: “Paid”, “Overdue”, “3”. Tones map to the status tokens.
 *
 * @example
 * <Badge tone="success" icon>Paid</Badge>
 * <Badge tone="danger" variant="count">2</Badge>
 */
export function Badge({
  tone = "neutral",
  variant = "soft",
  size = "md",
  icon,
  asChild,
  className,
  children,
  ...props
}: BadgeProps): ReactElement {
  const Component = asChild ? Slot : "span";
  const iconNode = icon === true ? <Icon name={toneIcons[tone]} strokeWidth={2.5} /> : icon || null;
  return (
    <Component
      className={cx("ts-badge", className)}
      data-tone={tone}
      data-variant={variant}
      data-size={size}
      {...props}
    >
      {asChild ? (
        children
      ) : (
        <>
          {variant === "dot" ? <span className="ts-badge-dot" aria-hidden="true" /> : null}
          {iconNode === null || variant === "dot" ? null : (
            <span className="ts-badge-icon" aria-hidden="true">
              {iconNode}
            </span>
          )}
          {children}
        </>
      )}
    </Component>
  );
}

export interface ChipProps extends HTMLAttributes<HTMLSpanElement> {
  /** Muted prefix, such as the filter's field: `Status:`. */
  label?: ReactNode;
  /** Leading avatar or icon. */
  avatar?: ReactNode;
  /** `soft` is a filled pill (applied filters); `outline` has a border (people, tags). */
  variant?: "soft" | "outline";
  /** Shows a remove button. Delete and Backspace on the button remove too. */
  onRemove?: () => void;
  /** Accessible name of the remove button. Defaults to “Remove” plus the chip's text. */
  removeLabel?: string;
  disabled?: boolean;
  ref?: Ref<HTMLSpanElement>;
}

function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  return "";
}

/**
 * A compact value, such as an applied filter or an assignee, with an optional remove button.
 * Only the remove button is interactive.
 *
 * @example
 * <Chip label="Country:" onRemove={() => removeFilter("country")}>Poland</Chip>
 */
export function Chip({
  label,
  avatar,
  variant = "soft",
  onRemove,
  removeLabel,
  disabled = false,
  className,
  children,
  ...props
}: ChipProps): ReactElement {
  const text = [textOf(label), textOf(children)].filter(Boolean).join(" ");
  return (
    <span
      className={cx("ts-chip", className)}
      data-variant={variant}
      data-removable={flag(onRemove !== undefined)}
      data-has-avatar={flag(avatar !== undefined)}
      data-disabled={flag(disabled)}
      {...props}
    >
      {avatar === undefined ? null : <span className="ts-chip-avatar">{avatar}</span>}
      {label === undefined ? null : <span className="ts-chip-label">{label}</span>}
      <span className="ts-chip-value">{children}</span>
      {onRemove === undefined ? null : (
        <button
          type="button"
          className="ts-chip-remove"
          aria-label={removeLabel ?? `Remove ${text}`.trim()}
          disabled={disabled}
          onClick={onRemove}
          onKeyDown={(event: KeyboardEvent<HTMLButtonElement>) => {
            if (event.key === "Delete" || event.key === "Backspace") {
              event.preventDefault();
              onRemove();
            }
          }}
        >
          <Icon name="x" strokeWidth={2.5} />
        </button>
      )}
    </span>
  );
}

export interface FilterChipProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onChange" | "value"> {
  /** Controlled pressed state. */
  pressed?: boolean;
  /** Initial pressed state when uncontrolled. */
  defaultPressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
  /** A count after the label, such as the number of matching rows. */
  count?: ReactNode;
  /** Leading avatar or icon, replaced by a check while pressed. */
  icon?: ReactNode;
  ref?: Ref<HTMLButtonElement>;
}

/**
 * A toggle button for a filter, with `aria-pressed`, a check while on and an optional count.
 * Group several in a `ChipGroup`.
 *
 * @example
 * <FilterChip count={214} defaultPressed>Paid</FilterChip>
 */
export function FilterChip({
  pressed: pressedProp,
  defaultPressed = false,
  onPressedChange,
  count,
  icon,
  className,
  children,
  onClick,
  type = "button",
  ...props
}: FilterChipProps): ReactElement {
  const [pressed, setPressed] = useControllableState({
    value: pressedProp,
    defaultValue: defaultPressed,
    onChange: onPressedChange,
  });
  return (
    <button
      type={type}
      className={cx("ts-chip", "ts-filter-chip", className)}
      aria-pressed={pressed}
      data-state={pressed ? "on" : "off"}
      data-disabled={flag(props.disabled)}
      {...props}
      onClick={composeEventHandlers(onClick, () => setPressed(!pressed))}
    >
      {pressed ? (
        <Icon name="check" strokeWidth={2.75} />
      ) : icon === undefined ? null : (
        <span className="ts-chip-avatar" aria-hidden="true">
          {icon}
        </span>
      )}
      <span className="ts-chip-value">{children}</span>
      {count === undefined ? null : <span className="ts-chip-count">{count}</span>}
    </button>
  );
}

export interface ChipGroupProps extends HTMLAttributes<HTMLDivElement> {
  /** Name of the group, such as “Filter by status”. */
  "aria-label"?: string;
  ref?: Ref<HTMLDivElement>;
}

/** Lays out chips in a wrapping row and names them as a group. */
export function ChipGroup({ className, ...props }: ChipGroupProps): ReactElement {
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset adds form semantics the chips do not need
    <div role="group" className={cx("ts-chip-group", className)} {...props} />
  );
}
