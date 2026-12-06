import { Slot } from "@tessera/core";
import type {
  AnchorHTMLAttributes,
  ButtonHTMLAttributes,
  HTMLAttributes,
  MouseEvent,
  ReactElement,
  ReactNode,
  Ref,
} from "react";
import { cx, flag } from "./internal/cx.ts";
import { Icon } from "./internal/icons.tsx";

export type CardElevation = 0 | 1 | 2 | 3;

export interface CardRootProps extends HTMLAttributes<HTMLElement> {
  /**
   * Shadow level from the tokens: `0` flat (default), `1` raised, `2` floating, `3` overlay. Levels
   * above 0 use the raised surface; level 3 also gets the larger radius.
   */
  elevation?: CardElevation;
  /** Drop the padding of the header, body and footer, for cards that hold a table or a list. */
  flush?: boolean;
  /** Render the child element instead of an `article`, such as a `section` or a `li`. */
  asChild?: boolean;
  ref?: Ref<HTMLElement>;
}

function CardRoot({
  elevation = 0,
  flush,
  asChild,
  className,
  ...props
}: CardRootProps): ReactElement {
  const Component = asChild ? Slot : "article";
  return (
    <Component
      className={cx("ts-card", className)}
      data-elevation={elevation}
      data-flush={flag(flush)}
      {...props}
    />
  );
}

export interface CardSectionProps extends HTMLAttributes<HTMLDivElement> {
  asChild?: boolean;
  ref?: Ref<HTMLDivElement>;
}

function CardHeader({ asChild, className, ...props }: CardSectionProps): ReactElement {
  const Component = asChild ? Slot : "header";
  return <Component className={cx("ts-card-header", className)} {...props} />;
}

function CardBody({ asChild, className, ...props }: CardSectionProps): ReactElement {
  const Component = asChild ? Slot : "div";
  return <Component className={cx("ts-card-body", className)} {...props} />;
}

function CardFooter({ asChild, className, ...props }: CardSectionProps): ReactElement {
  const Component = asChild ? Slot : "footer";
  return <Component className={cx("ts-card-footer", className)} {...props} />;
}

/** Small mono text above the title, such as a category or level. */
function CardEyebrow({ asChild, className, ...props }: CardSectionProps): ReactElement {
  const Component = asChild ? Slot : "div";
  return <Component className={cx("ts-card-eyebrow", className)} {...props} />;
}

/** Trailing slot of the header, such as a menu button. */
function CardAction({ asChild, className, ...props }: CardSectionProps): ReactElement {
  const Component = asChild ? Slot : "div";
  return <Component className={cx("ts-card-action", className)} {...props} />;
}

export interface CardTitleProps extends HTMLAttributes<HTMLHeadingElement> {
  /** Heading level. Defaults to 3. */
  level?: 2 | 3 | 4 | 5 | 6;
  ref?: Ref<HTMLHeadingElement>;
}

function CardTitle({ level = 3, className, ...props }: CardTitleProps): ReactElement {
  const Component = `h${level}` as const;
  return <Component className={cx("ts-card-title", className)} {...props} />;
}

export interface CardDescriptionProps extends HTMLAttributes<HTMLParagraphElement> {
  ref?: Ref<HTMLParagraphElement>;
}

function CardDescription({ className, ...props }: CardDescriptionProps): ReactElement {
  return <p className={cx("ts-card-description", className)} {...props} />;
}

export interface CardMediaProps extends HTMLAttributes<HTMLDivElement> {
  asChild?: boolean;
  ref?: Ref<HTMLDivElement>;
}

function CardMedia({ asChild, className, ...props }: CardMediaProps): ReactElement {
  const Component = asChild ? Slot : "div";
  return <Component className={cx("ts-card-media", className)} {...props} />;
}

/**
 * A container for one object or metric: header (with an eyebrow, title, description and an
 * action), body, footer and media, in four elevations. Padding follows the `--ts-card-padding`
 * density token.
 *
 * @example
 * <Card elevation={1}>
 *   <Card.Header>
 *     <Card.Title>Shipments today</Card.Title>
 *     <Card.Description>All warehouses</Card.Description>
 *   </Card.Header>
 *   <Card.Body>318</Card.Body>
 *   <Card.Footer>Cut-off 14:00</Card.Footer>
 * </Card>
 */
export const Card: typeof CardRoot & {
  Root: typeof CardRoot;
  Header: typeof CardHeader;
  Eyebrow: typeof CardEyebrow;
  Title: typeof CardTitle;
  Description: typeof CardDescription;
  Action: typeof CardAction;
  Body: typeof CardBody;
  Footer: typeof CardFooter;
  Media: typeof CardMedia;
} = Object.assign(CardRoot, {
  Root: CardRoot,
  Header: CardHeader,
  Eyebrow: CardEyebrow,
  Title: CardTitle,
  Description: CardDescription,
  Action: CardAction,
  Body: CardBody,
  Footer: CardFooter,
  Media: CardMedia,
});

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
