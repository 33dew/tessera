import { Slot } from "@tesseraui/core";
import type { HTMLAttributes, ReactElement, Ref } from "react";
import { cx, flag } from "./internal/cx.ts";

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
