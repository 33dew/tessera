import { VisuallyHidden } from "@tesseraui/core";
import type { HTMLAttributes, OlHTMLAttributes, ReactElement, ReactNode, Ref } from "react";
import type { StatusTone } from "./badge.tsx";
import { cx } from "./internal/cx.ts";

export interface TimelineRootProps extends OlHTMLAttributes<HTMLOListElement> {
  ref?: Ref<HTMLOListElement>;
}

function TimelineRoot({ className, ...props }: TimelineRootProps): ReactElement {
  return <ol className={cx("ts-timeline", className)} {...props} />;
}

export interface TimelineItemProps extends Omit<HTMLAttributes<HTMLLIElement>, "content"> {
  /** The marker on the line: an icon (decorative) or an `Avatar`. */
  indicator?: ReactNode;
  /** Colour of an icon marker. Avatars bring their own. */
  tone?: StatusTone;
  /** When it happened, as shown, such as “4 Dec, 21:40”. */
  time?: ReactNode;
  /** Machine-readable time for the `<time>` element, such as `2026-12-04T21:40`. */
  dateTime?: string;
  /** Extra content under the event line: a comment, a change from one value to another. */
  content?: ReactNode;
  ref?: Ref<HTMLLIElement>;
}

function TimelineItem({
  indicator,
  tone = "neutral",
  time,
  dateTime,
  content,
  className,
  children,
  ...props
}: TimelineItemProps): ReactElement {
  return (
    <li className={cx("ts-timeline-item", className)} {...props}>
      <div className="ts-timeline-rail">
        <span className="ts-timeline-marker" data-tone={tone} aria-hidden="true">
          {indicator}
        </span>
        <span className="ts-timeline-line" aria-hidden="true" />
      </div>
      <div className="ts-timeline-body">
        <div className="ts-timeline-event">
          <span className="ts-timeline-text">{children}</span>
          {time === undefined ? null : (
            <time className="ts-timeline-time" dateTime={dateTime}>
              {time}
            </time>
          )}
        </div>
        {content === undefined ? null : <div className="ts-timeline-content">{content}</div>}
      </div>
    </li>
  );
}

export interface TimelineCommentProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement>;
}

function TimelineComment({ className, ...props }: TimelineCommentProps): ReactElement {
  return <div className={cx("ts-timeline-comment", className)} {...props} />;
}

export interface TimelineChangeProps extends HTMLAttributes<HTMLSpanElement> {
  from: ReactNode;
  to: ReactNode;
  /** Read between the values. Defaults to “changed to”. */
  separatorLabel?: string;
  ref?: Ref<HTMLSpanElement>;
}

function TimelineChange({
  from,
  to,
  separatorLabel = "changed to",
  className,
  ...props
}: TimelineChangeProps): ReactElement {
  return (
    <span className={cx("ts-timeline-change", className)} {...props}>
      <del className="ts-timeline-from">{from}</del>
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className="ts-icon">
        <path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.25" />
      </svg>
      <VisuallyHidden> {separatorLabel} </VisuallyHidden>
      <ins className="ts-timeline-to">{to}</ins>
    </span>
  );
}

/**
 * An activity feed in an ordered list: a marker (icon or avatar) on a line, the event, its time
 * in a `<time>` element and optional content such as a comment or a change.
 *
 * @example
 * <Timeline>
 *   <Timeline.Item indicator={<TruckIcon />} tone="info" time="4 Dec, 21:40" dateTime="2026-12-04T21:40">
 *     <strong>DHL Express</strong> marked the parcel <strong>In transit</strong>
 *   </Timeline.Item>
 * </Timeline>
 */
export const Timeline: typeof TimelineRoot & {
  Root: typeof TimelineRoot;
  Item: typeof TimelineItem;
  Comment: typeof TimelineComment;
  Change: typeof TimelineChange;
} = Object.assign(TimelineRoot, {
  Root: TimelineRoot,
  Item: TimelineItem,
  Comment: TimelineComment,
  Change: TimelineChange,
});
