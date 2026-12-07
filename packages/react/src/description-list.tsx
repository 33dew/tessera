"use client";

import { VisuallyHidden } from "@tesseraui/core";
import {
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
  type Ref,
  useEffect,
  useRef,
  useState,
} from "react";
import { cx } from "./internal/cx.ts";
import { Icon } from "./internal/icons.tsx";

export interface DescriptionListRootProps extends HTMLAttributes<HTMLDListElement> {
  /** `inline` puts a 160px muted term beside the value; `stacked` puts it above. */
  layout?: "inline" | "stacked";
  /** Number of columns. Two columns suit stacked lists on wide cards. */
  columns?: 1 | 2;
  ref?: Ref<HTMLDListElement>;
}

function DescriptionListRoot({
  layout = "inline",
  columns = 1,
  className,
  ...props
}: DescriptionListRootProps): ReactElement {
  return (
    <dl
      className={cx("ts-description-list", className)}
      data-layout={layout}
      data-columns={columns}
      {...props}
    />
  );
}

export interface DescriptionListItemProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement>;
}

function DescriptionListItem({ className, ...props }: DescriptionListItemProps): ReactElement {
  return <div className={cx("ts-description-list-item", className)} {...props} />;
}

export interface DescriptionListTermProps extends HTMLAttributes<HTMLElement> {
  ref?: Ref<HTMLElement>;
}

function DescriptionListTerm({ className, ...props }: DescriptionListTermProps): ReactElement {
  return <dt className={cx("ts-description-list-term", className)} {...props} />;
}

export interface DescriptionListDetailsProps extends HTMLAttributes<HTMLElement> {
  /** Tabular figures for numbers and dates. */
  numeric?: boolean;
  /** The monospace font for IDs. */
  mono?: boolean;
  ref?: Ref<HTMLElement>;
}

function DescriptionListDetails({
  numeric,
  mono,
  className,
  ...props
}: DescriptionListDetailsProps): ReactElement {
  return (
    <dd
      className={cx("ts-description-list-details", className)}
      data-numeric={numeric ? "" : undefined}
      data-mono={mono ? "" : undefined}
      {...props}
    />
  );
}

export interface CopyButtonProps extends Omit<HTMLAttributes<HTMLButtonElement>, "children"> {
  /** Text written to the clipboard. */
  value: string;
  /** Accessible name, such as “Copy VAT ID”. */
  "aria-label": string;
  /** Announced after copying. Defaults to “Copied”. */
  copiedLabel?: string;
  /** Announced when the clipboard refuses the write. Defaults to “Couldn't copy”. */
  failedLabel?: string;
  ref?: Ref<HTMLButtonElement>;
}

/** A small icon button that copies `value` and confirms with a check and a polite announcement. */
export function CopyButton({
  value,
  copiedLabel = "Copied",
  failedLabel = "Couldn't copy",
  className,
  onClick,
  ...props
}: CopyButtonProps): ReactElement {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <>
      <button
        type="button"
        className={cx("ts-copy-button", className)}
        data-state={state}
        {...props}
        onClick={(event) => {
          onClick?.(event);
          if (event.defaultPrevented) return;
          const show = (next: "copied" | "failed") => {
            setState(next);
            clearTimeout(timer.current);
            timer.current = setTimeout(() => setState("idle"), 2000);
          };
          const write = navigator.clipboard?.writeText(value);
          if (write === undefined) {
            show("failed");
            return;
          }
          write.then(
            () => show("copied"),
            () => show("failed"),
          );
        }}
      >
        <Icon name={state === "copied" ? "check" : "copy"} strokeWidth={2} />
      </button>
      <VisuallyHidden role="status">
        {state === "copied" ? copiedLabel : state === "failed" ? failedLabel : ""}
      </VisuallyHidden>
    </>
  );
}

export interface DescriptionListItemData {
  /** Stable key. Defaults to the term when it is a string. */
  id?: string;
  term: ReactNode;
  description: ReactNode;
  numeric?: boolean;
  mono?: boolean;
  /** Adds a copy button for this text. Inline layout only. */
  copyValue?: string;
  /** Any other trailing action. */
  action?: ReactNode;
}

export interface DescriptionListProps extends DescriptionListRootProps {
  items: readonly DescriptionListItemData[];
  /** Accessible name of each copy button. Defaults to “Copy” plus the term. */
  copyLabel?: (term: string) => string;
}

function textOf(node: ReactNode): string {
  return typeof node === "string" || typeof node === "number" ? String(node) : "";
}

function DescriptionListComposed({
  items,
  copyLabel = (term) => `Copy ${term}`.trim(),
  ...props
}: DescriptionListProps): ReactElement {
  return (
    <DescriptionListRoot {...props}>
      {items.map((item, index) => {
        const trailing =
          item.action ??
          (item.copyValue === undefined ? null : (
            <CopyButton value={item.copyValue} aria-label={copyLabel(textOf(item.term))} />
          ));
        return (
          <DescriptionListItem key={item.id ?? (textOf(item.term) || index)}>
            <DescriptionListTerm>{item.term}</DescriptionListTerm>
            <DescriptionListDetails numeric={item.numeric} mono={item.mono}>
              {item.description}
            </DescriptionListDetails>
            {trailing === null ? null : <dd className="ts-description-list-action">{trailing}</dd>}
          </DescriptionListItem>
        );
      })}
    </DescriptionListRoot>
  );
}

/**
 * Facts about one object as term–value pairs in a `<dl>`, in one or two columns, with optional
 * copy buttons.
 *
 * @example
 * <DescriptionList items={[
 *   { term: "Customer", description: "Bergmann Logistik GmbH" },
 *   { term: "VAT ID", description: "DE 298 471 556", mono: true, copyValue: "DE298471556" },
 * ]} />
 */
export const DescriptionList: typeof DescriptionListComposed & {
  Root: typeof DescriptionListRoot;
  Item: typeof DescriptionListItem;
  Term: typeof DescriptionListTerm;
  Details: typeof DescriptionListDetails;
} = Object.assign(DescriptionListComposed, {
  Root: DescriptionListRoot,
  Item: DescriptionListItem,
  Term: DescriptionListTerm,
  Details: DescriptionListDetails,
});
