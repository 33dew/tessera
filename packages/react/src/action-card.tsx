"use client";

import type {
  AnchorHTMLAttributes,
  ButtonHTMLAttributes,
  MouseEvent,
  ReactElement,
  ReactNode,
  Ref,
} from "react";
import { cx, flag } from "./internal/cx.ts";
import { Icon } from "./internal/icons.tsx";

interface ActionCardBaseProps {
  /** Icon or thumbnail on the leading side. Decorative. */
  icon?: ReactNode;
  /** The card's name, which is also its accessible name. */
  title: ReactNode;
  /** Secondary line under the title. */
  description?: ReactNode;
  /**
   * Marks the current choice: an accent border and a check. Sets `aria-current` on a link and
   * `aria-pressed` on a button.
   */
  selected?: boolean;
  /** Fades the card and removes it from the tab order. */
  disabled?: boolean;
  /** Trailing content. Defaults to a chevron, or a check when selected. */
  trailing?: ReactNode;
}

export type ActionCardProps = ActionCardBaseProps &
  (
    | ({ href: string } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "title" | "href"> & {
          ref?: Ref<HTMLAnchorElement>;
        })
    | ({ href?: undefined } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "title"> & {
          ref?: Ref<HTMLButtonElement>;
        })
  );

/**
 * A card that is one link (with `href`) or one button as a whole. The content is phrasing only,
 * so nested buttons or links are not allowed; put secondary actions next to the card instead.
 *
 * @example
 * <ActionCard href="/warehouses/waw-1" icon={<BoxIcon />} title="Warsaw · WAW-1"
 *   description="412 open orders · cut-off 14:00" />
 */
export function ActionCard(props: ActionCardProps): ReactElement {
  const {
    icon,
    title,
    description,
    selected = false,
    disabled = false,
    trailing,
    className,
  } = props;
  const content = (
    <>
      {icon === undefined ? null : (
        <span className="ts-action-card-icon" aria-hidden="true">
          {icon}
        </span>
      )}
      <span className="ts-action-card-text">
        <span className="ts-action-card-title">{title}</span>
        {description === undefined ? null : (
          <span className="ts-action-card-description">{description}</span>
        )}
      </span>
      {trailing !== undefined ? (
        trailing
      ) : selected ? (
        <span className="ts-action-card-check" aria-hidden="true">
          <Icon name="check" strokeWidth={3.2} />
        </span>
      ) : disabled ? null : (
        <Icon name="chevronRight" className="ts-icon ts-action-card-chevron" />
      )}
    </>
  );
  const shared = {
    className: cx("ts-action-card", className),
    "data-selected": flag(selected),
    "data-disabled": flag(disabled),
  };
  if (props.href !== undefined) {
    const {
      icon: _icon,
      title: _title,
      description: _description,
      selected: _selected,
      disabled: _disabled,
      trailing: _trailing,
      className: _className,
      href,
      onClick,
      ...rest
    } = props;
    return (
      <a
        {...rest}
        {...shared}
        href={disabled ? undefined : href}
        aria-disabled={disabled || undefined}
        aria-current={selected ? "true" : undefined}
        onClick={(event: MouseEvent<HTMLAnchorElement>) => {
          if (disabled) {
            event.preventDefault();
            return;
          }
          onClick?.(event);
        }}
      >
        {content}
      </a>
    );
  }
  const {
    icon: _icon,
    title: _title,
    description: _description,
    selected: _selected,
    disabled: _disabled,
    trailing: _trailing,
    className: _className,
    href: _href,
    type = "button",
    ...rest
  } = props;
  return (
    <button
      type={type}
      {...rest}
      {...shared}
      disabled={disabled}
      aria-pressed={rest["aria-pressed"] ?? props.selected}
    >
      {content}
    </button>
  );
}
