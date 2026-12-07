"use client";

import { getPageItems, useControllableState } from "@tesseraui/core";
import { type HTMLAttributes, type ReactElement, type Ref, useMemo, useState } from "react";
import { cx } from "./internal/cx.ts";
import { Icon } from "./internal/icons.tsx";
import { belowBreakpoint, useMediaQuery } from "./internal/use-media-query.ts";
import { Select } from "./select.tsx";

/** Texts of `Pagination`, for translation. */
export interface PaginationLabels {
  nav: string;
  previous: string;
  next: string;
  page: (page: number) => string;
  /** The range shown next to the pages, with numbers already formatted. */
  range: (from: string, to: string, total: string) => string;
  /** The compact summary, with numbers already formatted. */
  compact: (page: string, pageCount: string) => string;
  pageSize: string;
  perPage: (size: string) => string;
}

const defaultLabels: PaginationLabels = {
  nav: "Pagination",
  previous: "Previous page",
  next: "Next page",
  page: (page) => `Page ${page}`,
  range: (from, to, total) => `${from}–${to} of ${total}`,
  compact: (page, pageCount) => `Page ${page} of ${pageCount}`,
  pageSize: "Rows per page",
  perPage: (size) => `${size} per page`,
};

export interface PaginationProps
  extends Omit<HTMLAttributes<HTMLElement>, "onChange" | "children"> {
  /** Controlled current page, 1-based. */
  page?: number;
  /** Initial page when uncontrolled. Defaults to 1. */
  defaultPage?: number;
  onPageChange?: (page: number) => void;
  /** Number of items across all pages, for the range text and the page count. */
  total: number;
  /** Controlled page size. */
  pageSize?: number;
  /** Initial page size when uncontrolled. Defaults to 20. */
  defaultPageSize?: number;
  onPageSizeChange?: (pageSize: number) => void;
  /** Sizes offered in the page size select. Pass an empty array to hide the select. */
  pageSizeOptions?: number[];
  /** Pages shown on each side of the current one. Defaults to 1. */
  siblings?: number;
  /**
   * `compact` shows only “Page 7 of 65” with previous and next. `auto` (the default) switches to
   * it below the `sm` breakpoint.
   */
  variant?: "full" | "compact" | "auto";
  /** Locale for the numbers. Defaults to the browser's. */
  locale?: string;
  /** Texts for translation. */
  labels?: Partial<PaginationLabels>;
  ref?: Ref<HTMLElement>;
}

/**
 * Moves through pages of a list: page buttons with “…” gaps, previous and next, a page size
 * select and the range, such as “1–20 of 1,284”, formatted with `Intl`.
 *
 * @example
 * <Pagination total={1284} page={page} onPageChange={setPage} />
 */
export function Pagination({
  page: pageProp,
  defaultPage = 1,
  onPageChange,
  total,
  pageSize: pageSizeProp,
  defaultPageSize = 20,
  onPageSizeChange,
  pageSizeOptions = [10, 20, 50, 100],
  siblings = 1,
  variant = "auto",
  locale,
  labels: labelsProp,
  className,
  ...props
}: PaginationProps): ReactElement {
  const labels = { ...defaultLabels, ...labelsProp };
  const [pageSize, setPageSize] = useControllableState({
    value: pageSizeProp,
    defaultValue: defaultPageSize,
    onChange: onPageSizeChange,
  });
  const [rawPage, setPage] = useControllableState({
    value: pageProp,
    defaultValue: defaultPage,
    onChange: onPageChange,
  });
  const pageCount = Math.max(1, Math.ceil(total / Math.max(1, pageSize)));
  const page = Math.min(Math.max(1, rawPage), pageCount);
  const [query] = useState(() => belowBreakpoint("--ts-bp-sm", "640px"));
  const narrow = useMediaQuery(variant === "auto" ? query : null);
  const compact = variant === "compact" || (variant === "auto" && narrow);
  const format = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const items = getPageItems({ page, pageCount, siblings });

  const go = (next: number) => setPage(Math.min(Math.max(1, next), pageCount));

  return (
    <nav
      aria-label={labels.nav}
      className={cx("ts-pagination", className)}
      data-variant={compact ? "compact" : "full"}
      {...props}
    >
      <span className="ts-pagination-range">
        {compact
          ? labels.compact(format.format(page), format.format(pageCount))
          : labels.range(format.format(from), format.format(to), format.format(total))}
      </span>
      <div className="ts-pagination-pages">
        <button
          type="button"
          className="ts-pagination-button"
          data-direction="previous"
          aria-label={labels.previous}
          disabled={page <= 1}
          onClick={() => go(page - 1)}
        >
          <Icon name="chevronLeft" />
        </button>
        {compact
          ? null
          : items.map((item) =>
              item.type === "ellipsis" ? (
                <span key={item.position} aria-hidden="true" className="ts-pagination-gap">
                  …
                </span>
              ) : (
                <button
                  key={item.page}
                  type="button"
                  className="ts-pagination-button"
                  aria-label={labels.page(item.page)}
                  aria-current={item.page === page ? "page" : undefined}
                  data-current={item.page === page ? "" : undefined}
                  onClick={() => go(item.page)}
                >
                  {format.format(item.page)}
                </button>
              ),
            )}
        <button
          type="button"
          className="ts-pagination-button"
          data-direction="next"
          aria-label={labels.next}
          disabled={page >= pageCount}
          onClick={() => go(page + 1)}
        >
          <Icon name="chevronRight" />
        </button>
      </div>
      {compact || pageSizeOptions.length === 0 ? null : (
        <Select
          aria-label={labels.pageSize}
          className="ts-pagination-size"
          value={String(pageSize)}
          onValueChange={(value) => {
            if (value === null) return;
            const size = Number(value);
            const first = (page - 1) * pageSize;
            setPageSize(size);
            go(Math.floor(first / size) + 1);
          }}
          formatValues={(values) => labels.perPage(values[0] ?? "")}
          options={pageSizeOptions.map((size) => ({
            value: String(size),
            label: format.format(size),
          }))}
        />
      )}
    </nav>
  );
}
