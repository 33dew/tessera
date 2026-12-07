"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.ts";

/** A row to render: its index and its offset and size in px. */
export interface VirtualItem {
  index: number;
  start: number;
  size: number;
}

export type ScrollAlign = "auto" | "start" | "center" | "end";

export interface UseVirtualListOptions {
  /** Number of rows. */
  count: number;
  /** Height of every row in px. Rows have a fixed size, such as the `--ts-item-height` token. */
  itemSize: number;
  /** Rows rendered above and below the visible ones. Defaults to 5. */
  overscan?: number;
  /** Viewport height used until it is measured, and where layout is not available. Defaults to 320. */
  initialViewportSize?: number;
  /** Space before the first row, such as the list's padding, in px. */
  paddingStart?: number;
  /** Space after the last row in px. */
  paddingEnd?: number;
}

export interface VirtualList {
  /** Attach to the scrolling element. */
  scrollRef: (element: HTMLElement | null) => void;
  /** Rows to render, positioned absolutely at `start`. */
  items: VirtualItem[];
  /** Height of the content box, padding included. */
  totalSize: number;
  /** Index of the first row in view, overscan excluded, or `-1` when there are no rows. */
  firstVisibleIndex: number;
  /** Scrolls so the row is visible. `auto` scrolls only as far as needed. */
  scrollToIndex: (index: number, align?: ScrollAlign) => void;
}

/**
 * The range of rows to render for a scroll position, overscan included, as `[first, last]`
 * indices, or `null` when there are no rows.
 */
export function getVirtualRange(
  count: number,
  itemSize: number,
  scrollOffset: number,
  viewportSize: number,
  overscan: number,
  paddingStart = 0,
): [number, number] | null {
  if (count <= 0 || itemSize <= 0) return null;
  const offset = Math.max(0, scrollOffset - paddingStart);
  const firstVisible = Math.min(count - 1, Math.floor(offset / itemSize));
  const lastVisible = Math.min(
    count - 1,
    Math.max(firstVisible, Math.ceil((offset + viewportSize) / itemSize) - 1),
  );
  return [Math.max(0, firstVisible - overscan), Math.min(count - 1, lastVisible + overscan)];
}

/**
 * The range of items with different sizes (such as grid columns) to render for a scroll
 * position, overscan included, as `[first, last]` indices, or `null` when there are none.
 * `offsets[i]` is where item `i` starts and `total` where the last one ends.
 */
export function getVirtualRangeForOffsets(
  offsets: readonly number[],
  total: number,
  scrollOffset: number,
  viewportSize: number,
  overscan: number,
): [number, number] | null {
  const count = offsets.length;
  if (count === 0) return null;
  const find = (position: number) => {
    let low = 0;
    let high = count - 1;
    while (low < high) {
      const middle = (low + high + 1) >> 1;
      if ((offsets[middle] ?? 0) <= position) low = middle;
      else high = middle - 1;
    }
    return low;
  };
  const start = Math.max(0, Math.min(scrollOffset, total));
  const first = find(start);
  const last = find(Math.max(start, Math.min(total, start + viewportSize) - 0.5));
  return [Math.max(0, first - overscan), Math.min(count - 1, last + overscan)];
}

/**
 * Renders only the rows of a long list that are in view, plus a few around them. Rows have a
 * fixed height, so the scrollbar is exact and scrolling to any row is instant. Used by Combobox
 * for thousands of options and by DataGrid.
 *
 * @example
 * const list = useVirtualList({ count: rows.length, itemSize: 32 });
 * <div ref={list.scrollRef} style={{ overflow: "auto", maxHeight: 320 }}>
 *   <div style={{ position: "relative", height: list.totalSize }}>
 *     {list.items.map((item) => <Row key={item.index} style={{ position: "absolute", top: item.start, height: item.size }} />)}
 *   </div>
 * </div>
 */
export function useVirtualList({
  count,
  itemSize,
  overscan = 5,
  initialViewportSize = 320,
  paddingStart = 0,
  paddingEnd = 0,
}: UseVirtualListOptions): VirtualList {
  const [element, setElement] = useState<HTMLElement | null>(null);
  const [scrollOffset, setScrollOffset] = useState(0);
  const [viewportSize, setViewportSize] = useState(initialViewportSize);
  const viewportRef = useRef(viewportSize);
  viewportRef.current = viewportSize;
  const totalSize = paddingStart + count * itemSize + paddingEnd;

  useIsomorphicLayoutEffect(() => {
    if (element === null) return;
    const measure = () => {
      const height = element.clientHeight;
      if (height > 0) setViewportSize(height);
    };
    const onScroll = () => setScrollOffset(element.scrollTop);
    measure();
    setScrollOffset(element.scrollTop);
    element.addEventListener("scroll", onScroll, { passive: true });
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(element);
    return () => {
      element.removeEventListener("scroll", onScroll);
      observer?.disconnect();
    };
  }, [element]);

  const maxOffset = Math.max(0, totalSize - viewportSize);
  const offset = Math.min(scrollOffset, maxOffset);

  const items = useMemo<VirtualItem[]>(() => {
    const range = getVirtualRange(count, itemSize, offset, viewportSize, overscan, paddingStart);
    if (range === null) return [];
    const result: VirtualItem[] = [];
    for (let index = range[0]; index <= range[1]; index += 1) {
      result.push({ index, start: paddingStart + index * itemSize, size: itemSize });
    }
    return result;
  }, [count, itemSize, offset, viewportSize, overscan, paddingStart]);

  const scrollToIndex = useCallback(
    (index: number, align: ScrollAlign = "auto") => {
      if (index < 0 || index >= count) return;
      const viewport = element?.clientHeight || viewportRef.current;
      const current = element?.scrollTop ?? offset;
      const start = paddingStart + index * itemSize;
      const end = start + itemSize;
      let target: number;
      if (align === "start") target = start;
      else if (align === "end") target = end - viewport;
      else if (align === "center") target = start - (viewport - itemSize) / 2;
      else if (start < current + paddingStart) target = start - paddingStart;
      else if (end > current + viewport - paddingEnd) target = end - viewport + paddingEnd;
      else return;
      const clamped = Math.max(0, Math.min(target, totalSize - viewport));
      if (element !== null) element.scrollTop = clamped;
      setScrollOffset(clamped);
    },
    [count, element, itemSize, offset, paddingStart, paddingEnd, totalSize],
  );

  const firstVisibleIndex =
    count > 0 && itemSize > 0
      ? Math.min(count - 1, Math.floor(Math.max(0, offset - paddingStart) / itemSize))
      : -1;

  return { scrollRef: setElement, items, totalSize, firstVisibleIndex, scrollToIndex };
}
