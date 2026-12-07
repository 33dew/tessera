import { VisuallyHidden } from "@tesseraui/core";
import type { CSSProperties, HTMLAttributes, ReactElement, ReactNode, Ref } from "react";
import { cx } from "./internal/cx.ts";

type Length = number | string;

const toLength = (value: Length | undefined) => (typeof value === "number" ? `${value}px` : value);

export interface SkeletonProps extends HTMLAttributes<HTMLSpanElement> {
  /** Width as px or any CSS length. Defaults to 100%. */
  width?: Length;
  /** Height as px or any CSS length. Defaults to one line of text. */
  height?: Length;
  /** `circle` makes a round placeholder for avatars; set `width` only. */
  shape?: "text" | "rect" | "circle";
  /** Corner radius token. Defaults to `sm` for text and `md` for rectangles. */
  radius?: "sm" | "md" | "lg" | "full";
  ref?: Ref<HTMLSpanElement>;
}

/**
 * A placeholder that keeps the layout of content that is loading. It shimmers every 1.4s and is
 * static under reduced motion. Hidden from assistive technology: mark the container with
 * `aria-busy` or wrap it in `SkeletonGroup`.
 *
 * @example
 * <Skeleton shape="circle" width={40} />
 * <Skeleton width="60%" />
 */
export function Skeleton({
  width,
  height,
  shape = "text",
  radius,
  className,
  style,
  ...props
}: SkeletonProps): ReactElement {
  const size =
    shape === "circle"
      ? { inlineSize: toLength(width ?? 40), blockSize: toLength(width ?? 40) }
      : {};
  return (
    <span
      aria-hidden="true"
      className={cx("ts-skeleton", className)}
      data-shape={shape}
      data-radius={radius}
      style={
        {
          inlineSize: toLength(width),
          blockSize: toLength(height),
          ...size,
          ...style,
        } as CSSProperties
      }
      {...props}
    />
  );
}

export interface SkeletonGroupProps extends HTMLAttributes<HTMLDivElement> {
  /** What is loading, such as “Loading customer”. Announced politely. */
  label: string;
  /**
   * Milliseconds before the skeletons appear, so fast responses never flash a placeholder. The
   * design asks for 300ms. Defaults to 0.
   */
  delay?: number;
  children?: ReactNode;
  ref?: Ref<HTMLDivElement>;
}

/**
 * Groups skeletons into one busy region with a spoken label, optionally appearing after a delay.
 *
 * @example
 * <SkeletonGroup label="Loading orders" delay={300}><Skeleton /><Skeleton width="80%" /></SkeletonGroup>
 */
export function SkeletonGroup({
  label,
  delay = 0,
  className,
  style,
  children,
  ...props
}: SkeletonGroupProps): ReactElement {
  return (
    <div
      aria-busy="true"
      className={cx("ts-skeleton-group", className)}
      style={{ "--ts-skeleton-delay": `${delay}ms`, ...style } as CSSProperties}
      {...props}
    >
      <VisuallyHidden role="status">{label}</VisuallyHidden>
      {children}
    </div>
  );
}
