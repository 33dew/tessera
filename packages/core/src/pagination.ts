/** One entry of a pagination bar: a page button or a gap shown as “…”. */
export type PageItem =
  | { type: "page"; page: number }
  | { type: "ellipsis"; position: "start" | "end" };

export interface GetPageItemsOptions {
  /** Current page, 1-based. */
  page: number;
  /** Number of pages. */
  pageCount: number;
  /** Pages shown on each side of the current one. Defaults to 1. */
  siblings?: number;
  /** Pages always shown at the start and at the end. Defaults to 1. */
  boundaries?: number;
}

/**
 * The pages of a pagination bar: the first and last pages, a window around the current page and
 * “…” for the gaps. A gap that would hide a single page shows that page instead.
 *
 * @example
 * getPageItems({ page: 7, pageCount: 65 }); // 1 … 6 7 8 … 65
 */
export function getPageItems({
  page,
  pageCount,
  siblings = 1,
  boundaries = 1,
}: GetPageItemsOptions): PageItem[] {
  const count = Math.max(0, Math.floor(pageCount));
  if (count === 0) return [];
  const current = Math.min(Math.max(1, Math.floor(page)), count);
  const windowSize = siblings * 2 + 1;
  const windowStart = Math.max(1, Math.min(current - siblings, count - windowSize + 1));
  const windowEnd = Math.min(count, windowStart + windowSize - 1);
  const pages = new Set<number>();
  for (let index = 1; index <= Math.min(boundaries, count); index += 1) pages.add(index);
  for (let index = windowStart; index <= windowEnd; index += 1) pages.add(index);
  for (let index = Math.max(1, count - boundaries + 1); index <= count; index += 1)
    pages.add(index);
  const sorted = [...pages].sort((a, b) => a - b);
  const items: PageItem[] = [];
  let previous = 0;
  for (const value of sorted) {
    if (value - previous === 2) items.push({ type: "page", page: value - 1 });
    else if (value - previous > 2) {
      items.push({ type: "ellipsis", position: value > current ? "end" : "start" });
    }
    items.push({ type: "page", page: value });
    previous = value;
  }
  return items;
}
