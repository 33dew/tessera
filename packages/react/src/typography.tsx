import { Slot, VisuallyHidden } from "@tesseraui/core";
import type { AnchorHTMLAttributes, HTMLAttributes, ReactElement, Ref } from "react";
import { cx, flag } from "./internal/cx.ts";

export type TextSize = "2xs" | "xs" | "sm" | "base" | "md" | "lg" | "xl" | "2xl" | "3xl";
export type TextTone =
  | "default"
  | "muted"
  | "faint"
  | "accent"
  | "success"
  | "warning"
  | "danger"
  | "info";
export type TextWeight = "regular" | "medium" | "semibold";

export interface TextProps extends HTMLAttributes<HTMLElement> {
  /** Element to render. Defaults to `span`. */
  as?: "span" | "p" | "div" | "strong" | "em" | "small" | "label";
  /** Type scale step from the tokens. Inherits the surrounding size when omitted. */
  size?: TextSize;
  /** Text colour role. `success`, `warning`, `danger` and `info` use the readable `-text` tokens. */
  tone?: TextTone;
  weight?: TextWeight;
  /** Tabular figures, for numbers that line up in columns. */
  numeric?: boolean;
  /** The monospace font, for IDs and codes. */
  mono?: boolean;
  /** Cut to one line with an ellipsis. */
  truncate?: boolean;
  /** Render the child element with the text styles. */
  asChild?: boolean;
  ref?: Ref<HTMLElement>;
}

/**
 * Text with a size from the type scale, a colour role and optional tabular figures.
 *
 * @example
 * <Text size="sm" tone="muted" numeric>1–20 of 1,284</Text>
 */
export function Text({
  as = "span",
  size,
  tone,
  weight,
  numeric,
  mono,
  truncate,
  asChild,
  className,
  ...props
}: TextProps): ReactElement {
  const Component = (asChild ? Slot : as) as "span";
  return (
    <Component
      className={cx("ts-text", className)}
      data-size={size}
      data-tone={tone}
      data-weight={weight}
      data-numeric={flag(numeric)}
      data-mono={flag(mono)}
      data-truncate={flag(truncate)}
      {...props}
    />
  );
}

export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

export interface HeadingProps extends HTMLAttributes<HTMLHeadingElement> {
  /** Outline level, rendered as `h1`–`h6`. Defaults to 2. */
  level?: HeadingLevel;
  /** Visual size, independent of the level. Defaults to a size that matches the level. */
  size?: TextSize;
  asChild?: boolean;
  ref?: Ref<HTMLHeadingElement>;
}

const headingSizes: Record<HeadingLevel, TextSize> = {
  1: "3xl",
  2: "2xl",
  3: "xl",
  4: "lg",
  5: "md",
  6: "base",
};

/**
 * A heading whose level and look are set separately, so the outline stays correct when a small
 * heading is needed deep in a page.
 *
 * @example
 * <Heading level={3} size="md">Billing details</Heading>
 */
export function Heading({
  level = 2,
  size,
  asChild,
  className,
  ...props
}: HeadingProps): ReactElement {
  const Component = asChild ? Slot : (`h${level}` as const);
  return (
    <Component
      className={cx("ts-heading", className)}
      data-size={size ?? headingSizes[level]}
      {...props}
    />
  );
}

export interface LinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  /** `inline` is underlined for use in running text; `standalone` underlines on hover only. */
  variant?: "inline" | "standalone" | "muted";
  /**
   * Opens in a new tab with `rel="noopener noreferrer"` and tells screen readers so through
   * `externalLabel`.
   */
  external?: boolean;
  /** Text read after the link when `external`. Defaults to “(opens in a new tab)”. */
  externalLabel?: string;
  /** Render the child element, such as a router link, with the link styles. */
  asChild?: boolean;
  ref?: Ref<HTMLAnchorElement>;
}

/**
 * A text link in the accent text colour, with a visible focus ring.
 *
 * @example
 * <Link href="/invoices" variant="standalone">View all 18 events</Link>
 */
export function Link({
  variant = "inline",
  external = false,
  externalLabel = "(opens in a new tab)",
  asChild,
  className,
  children,
  ...props
}: LinkProps): ReactElement {
  const shared = { className: cx("ts-link", className), "data-variant": variant };
  if (asChild) {
    return (
      <Slot {...shared} {...props}>
        {children}
      </Slot>
    );
  }
  const externalProps = external ? { target: "_blank", rel: "noopener noreferrer" } : {};
  return (
    <a {...shared} {...externalProps} {...props}>
      {children}
      {external ? <VisuallyHidden> {externalLabel}</VisuallyHidden> : null}
    </a>
  );
}

export interface CodeProps extends HTMLAttributes<HTMLElement> {
  /** `soft` adds a sunken background; `plain` is only the monospace font. */
  variant?: "soft" | "plain";
  ref?: Ref<HTMLElement>;
}

/** Inline code or an identifier, such as `INV-2026-0412`, in the monospace font. */
export function Code({ variant = "soft", className, ...props }: CodeProps): ReactElement {
  return <code className={cx("ts-code", className)} data-variant={variant} {...props} />;
}

export interface SeparatorProps extends HTMLAttributes<HTMLDivElement> {
  orientation?: "horizontal" | "vertical";
  /**
   * Purely visual (the default): hidden from assistive technology. Set to `false` when the line
   * separates sections that a screen reader user should know about.
   */
  decorative?: boolean;
  ref?: Ref<HTMLDivElement>;
}

/** A 1px line between groups of content, horizontal or vertical. */
export function Separator({
  orientation = "horizontal",
  decorative = true,
  className,
  ...props
}: SeparatorProps): ReactElement {
  const semantics = decorative
    ? { role: "none" as const }
    : {
        role: "separator" as const,
        "aria-orientation": orientation === "vertical" ? ("vertical" as const) : undefined,
      };
  return (
    <div
      className={cx("ts-separator", className)}
      data-orientation={orientation}
      {...semantics}
      {...props}
    />
  );
}
