// biome-ignore-all lint/a11y/useSemanticElements: virtualised rows and columns are absolutely positioned, which table elements cannot do; the ARIA grid roles carry the semantics
// biome-ignore-all lint/a11y/useFocusableInteractive: cells use a roving tabindex set at render time; rows and row groups are not focus targets in the APG grid pattern
// biome-ignore-all lint/a11y/useAriaPropsSupportedByRole: cells are gridcell or rowheader, and both support aria-colindex
// biome-ignore-all lint/a11y/useKeyWithClickEvents: header clicks sort; the keyboard sorts with Enter and Space in the grid's key handler
import {
  getVirtualRangeForOffsets,
  useCallbackRef,
  useIsomorphicLayoutEffect,
  useVirtualList,
  VisuallyHidden,
} from "@tessera/core";
import {
  type CSSProperties,
  type FocusEvent,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  memo,
  type ReactElement,
  type ReactNode,
  type Ref,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Button } from "../button.tsx";
import { Checkbox } from "../checkbox.tsx";
import { cx, flag } from "../internal/cx.ts";
import { isRtl } from "../internal/direction.ts";
import { Icon } from "../internal/icons.tsx";
import { Skeleton } from "../skeleton.tsx";
import { Spinner } from "../spinner.tsx";
import {
  type DataGridColumn,
  type DataGridSort,
  describeSort,
  formatCellValue,
  getColumnAlign,
  isColumnSortable,
  type RowId,
  type SortDescriptionLabels,
} from "./model.ts";
import type { DataGridInstance } from "./use-data-grid.ts";

/** Texts of `DataGrid`, for translation. */
export interface DataGridLabels extends SortDescriptionLabels {
  selectPage: string;
  selectAllRows: string;
  selectRow: (rowLabel: string) => string;
  loading: string;
  cancelLoading: string;
  empty: string;
  emptyFiltered: string;
  emptyFilteredDescription: string;
  clearFilters: string;
  /** Read after a header name to say Shift+click adds a level, such as “sort level 2”. */
  sortLevel: (level: number) => string;
}

export const defaultDataGridLabels: DataGridLabels = {
  selectPage: "Select all rows on this page",
  selectAllRows: "Select all rows",
  selectRow: (label) => `Select ${label}`,
  loading: "Loading…",
  cancelLoading: "Cancel",
  empty: "No rows yet",
  emptyFiltered: "No rows match these filters",
  emptyFilteredDescription: "Change the search or remove a filter.",
  clearFilters: "Clear all filters",
  sortLevel: (level) => `sort level ${level}`,
  ascending: "ascending",
  descending: "descending",
  sortedBy: (parts) => `Sorted by ${parts}`,
  thenBy: "then",
  unsorted: "Not sorted",
};

export interface DataGridEmptyContext {
  filtered: boolean;
  clearFilters: () => void;
}

export interface DataGridViewProps<Row> extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  grid: DataGridInstance<Row>;
  /** Adds a checkbox column and `aria-multiselectable`. Space toggles the focused row. */
  selectable?: boolean;
  /** Name of a row for its checkbox, such as the order number. Defaults to the row ID. */
  getRowLabel?: (row: Row) => string;
  /** Height of the scrolling area. Defaults to 480px. */
  height?: number | string;
  /** Dims the rows behind a status overlay. The header stays usable. */
  loading?: boolean;
  /** Shows a Cancel button in the loading overlay. */
  onCancelLoading?: () => void;
  /** Content when no rows are left. Defaults to a message that offers to clear the filters. */
  emptyState?: ReactNode | ((context: DataGridEmptyContext) => ReactNode);
  /** Rows rendered beyond the visible ones. Defaults to 6. */
  overscan?: number;
  /** Called with the first and last visible row index, for “rows 401–432” and lazy loading. */
  onVisibleRangeChange?: (range: { first: number; last: number }) => void;
  labels?: Partial<DataGridLabels>;
  ref?: Ref<HTMLDivElement>;
}

interface CellPosition {
  row: number;
  col: number;
}

const SELECT_WIDTH = 44;
const DEFAULT_WIDTH = 160;
const FOCUSABLE =
  'a[href], button, input, select, textarea, [tabindex]:not([data-cell]), [contenteditable="true"]';

function useRowHeight(probe: HTMLElement | null): number {
  const [height, setHeight] = useState(40);
  useIsomorphicLayoutEffect(() => {
    if (probe === null) return;
    const measure = () => {
      const value = probe.getBoundingClientRect().height;
      if (value > 0) setHeight(value);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(probe);
    return () => observer.disconnect();
  }, [probe]);
  return height;
}

interface RowProps<Row> {
  row: Row;
  rowId: RowId;
  rowIndex: number;
  ariaRowIndex: number;
  top: number;
  selected: boolean;
  selectable: boolean;
  columns: readonly DataGridColumn<Row>[];
  colIndices: readonly number[];
  offsets: readonly number[];
  selectOffset: number;
  activeCol: number;
  label: string;
  onToggle: (id: RowId, range: boolean) => void;
}

function DataGridRowImpl<Row>({
  row,
  rowId,
  rowIndex,
  ariaRowIndex,
  top,
  selected,
  selectable,
  columns,
  colIndices,
  offsets,
  selectOffset,
  activeCol,
  label,
  onToggle,
}: RowProps<Row>): ReactElement {
  const viewRow = rowIndex + 1;
  return (
    <div
      role="row"
      aria-rowindex={ariaRowIndex}
      aria-selected={selectable ? selected : undefined}
      className="ts-dg-row"
      data-state={selected ? "selected" : undefined}
      style={{ transform: `translateY(${top}px)` }}
    >
      {selectable ? (
        <div
          role="gridcell"
          aria-colindex={1}
          className="ts-dg-cell ts-dg-select"
          data-cell={`${viewRow}:0`}
          tabIndex={activeCol === 0 ? 0 : -1}
        >
          <Checkbox
            checked={selected}
            onCheckedChange={() => undefined}
            inputProps={{
              "aria-label": label,
              tabIndex: -1,
              onMouseDown: (event) => event.preventDefault(),
              onClick: (event) => onToggle(rowId, event.shiftKey),
            }}
          />
        </div>
      ) : null}
      {colIndices.map((index) => {
        const column = columns[index];
        if (column === undefined) return null;
        const col = index + selectOffset;
        const value = column.accessor?.(row);
        const content = column.cell
          ? column.cell({ row, rowId, rowIndex, value, column, selected })
          : formatCellValue(column, row);
        return (
          <div
            key={column.id}
            role={column.rowHeader ? "rowheader" : "gridcell"}
            aria-colindex={col + 1}
            className={cx("ts-dg-cell", column.className)}
            data-cell={`${viewRow}:${col}`}
            data-align={getColumnAlign(column)}
            data-type={column.type ?? "text"}
            tabIndex={activeCol === col ? 0 : -1}
            style={{
              insetInlineStart: (selectable ? SELECT_WIDTH : 0) + (offsets[index] ?? 0),
              inlineSize: column.width ?? DEFAULT_WIDTH,
            }}
          >
            {content}
          </div>
        );
      })}
    </div>
  );
}

const DataGridRow = memo(DataGridRowImpl) as typeof DataGridRowImpl;

/**
 * Renders a `useDataGrid` instance as an ARIA grid: one Tab stop, arrows move between cells,
 * Home/End and Ctrl+Home/End jump, Page Up/Down move by a screen, Enter or F2 reach the controls
 * inside a cell and Escape comes back. Rows and columns are virtualised, so 100 000 rows scroll
 * smoothly; `aria-rowcount` and `aria-rowindex` keep the real positions.
 */
export function DataGridView<Row>({
  grid,
  selectable = false,
  getRowLabel,
  height = 480,
  loading = false,
  onCancelLoading,
  emptyState,
  overscan = 6,
  onVisibleRangeChange,
  labels: labelsProp,
  className,
  style,
  onKeyDown,
  ref,
  ...props
}: DataGridViewProps<Row>): ReactElement {
  const labels = { ...defaultDataGridLabels, ...labelsProp };
  const { columns, pageRows, pageRowIds, rowOffset, rowCount, sort } = grid;
  const selectOffset = selectable ? 1 : 0;
  const colCount = columns.length + selectOffset;
  const rowTotal = pageRows.length;

  const [viewport, setViewport] = useState<HTMLDivElement | null>(null);
  const [probe, setProbe] = useState<HTMLDivElement | null>(null);
  const rowHeight = useRowHeight(probe);
  const virtual = useVirtualList({
    count: rowTotal,
    itemSize: rowHeight,
    overscan,
    paddingStart: rowHeight,
    initialViewportSize: typeof height === "number" ? height : 480,
  });
  const setViewportRef = useCallback(
    (element: HTMLDivElement | null) => {
      setViewport(element);
      virtual.scrollRef(element);
      if (typeof ref === "function") ref(element);
      else if (ref) ref.current = element;
    },
    [virtual.scrollRef, ref],
  );

  const offsets = useMemo(() => {
    const result: number[] = [];
    let total = 0;
    for (const column of columns) {
      result.push(total);
      total += column.width ?? DEFAULT_WIDTH;
    }
    return result;
  }, [columns]);
  const dataWidth = columns.reduce((sum, column) => sum + (column.width ?? DEFAULT_WIDTH), 0);
  const totalWidth = dataWidth + (selectable ? SELECT_WIDTH : 0);

  const [colRange, setColRange] = useState<[number, number] | null>(() =>
    columns.length === 0 ? null : [0, Math.min(columns.length - 1, 7)],
  );
  useIsomorphicLayoutEffect(() => {
    if (viewport === null) return;
    const update = () => {
      const width = viewport.clientWidth || 1200;
      const scroll = Math.abs(viewport.scrollLeft);
      const next = getVirtualRangeForOffsets(
        offsets,
        dataWidth,
        Math.max(0, scroll - (selectable ? SELECT_WIDTH : 0)),
        width,
        1,
      );
      setColRange((current) =>
        current?.[0] === next?.[0] && current?.[1] === next?.[1] ? current : next,
      );
    };
    update();
    viewport.addEventListener("scroll", update, { passive: true });
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    observer?.observe(viewport);
    return () => {
      viewport.removeEventListener("scroll", update);
      observer?.disconnect();
    };
  }, [viewport, offsets, dataWidth, selectable]);

  const [active, setActive] = useState<CellPosition>({ row: 0, col: 0 });
  const activeRow = Math.min(active.row, rowTotal);
  const activeCol = Math.min(active.col, Math.max(0, colCount - 1));
  const pendingFocus = useRef(false);
  const [interacting, setInteracting] = useState(false);

  const colIndices = useMemo(() => {
    const indices: number[] = [];
    if (colRange !== null) for (let i = colRange[0]; i <= colRange[1]; i += 1) indices.push(i);
    const activeData = activeCol - selectOffset;
    if (activeData >= 0 && activeData < columns.length && !indices.includes(activeData)) {
      indices.push(activeData);
      indices.sort((a, b) => a - b);
    }
    return indices;
  }, [colRange, activeCol, selectOffset, columns.length]);

  const renderedRows = useMemo(() => {
    const items = virtual.items.map((item) => item.index);
    const activeData = activeRow - 1;
    if (activeData >= 0 && activeData < rowTotal && !items.includes(activeData)) {
      items.push(activeData);
      items.sort((a, b) => a - b);
    }
    return items;
  }, [virtual.items, activeRow, rowTotal]);

  const firstVisible = virtual.firstVisibleIndex;
  const visibleCount = Math.max(
    1,
    Math.floor(
      (viewport?.clientHeight || (typeof height === "number" ? height : 480)) / rowHeight,
    ) - 1,
  );
  const reportRange = useCallbackRef(onVisibleRangeChange);
  useEffect(() => {
    if (firstVisible < 0) return;
    reportRange({
      first: rowOffset + firstVisible,
      last: rowOffset + Math.min(rowTotal - 1, firstVisible + visibleCount - 1),
    });
  }, [reportRange, firstVisible, visibleCount, rowTotal, rowOffset]);

  const scrollColumnIntoView = useCallback(
    (col: number) => {
      if (viewport === null) return;
      const index = col - selectOffset;
      if (index < 0) return;
      const sticky = selectable ? SELECT_WIDTH : 0;
      const start = sticky + (offsets[index] ?? 0);
      const end = start + (columns[index]?.width ?? DEFAULT_WIDTH);
      const left = Math.abs(viewport.scrollLeft);
      const width = viewport.clientWidth;
      const sign = viewport.scrollLeft < 0 ? -1 : 1;
      if (start - sticky < left) viewport.scrollLeft = (start - sticky) * sign;
      else if (end > left + width) viewport.scrollLeft = (end - width) * sign;
    },
    [viewport, selectOffset, selectable, offsets, columns],
  );

  const focusCell = useCallback(
    (row: number, col: number) => {
      const nextRow = Math.max(0, Math.min(row, rowTotal));
      const nextCol = Math.max(0, Math.min(col, colCount - 1));
      if (nextRow > 0) virtual.scrollToIndex(nextRow - 1);
      scrollColumnIntoView(nextCol);
      pendingFocus.current = true;
      setInteracting(false);
      setActive({ row: nextRow, col: nextCol });
    },
    [rowTotal, colCount, virtual, scrollColumnIntoView],
  );

  useIsomorphicLayoutEffect(() => {
    if (viewport === null) return;
    for (const element of viewport.querySelectorAll<HTMLElement>(`[data-cell] :is(${FOCUSABLE})`)) {
      if (element.tabIndex !== -1) element.tabIndex = -1;
    }
    if (!pendingFocus.current) return;
    pendingFocus.current = false;
    viewport
      .querySelector<HTMLElement>(`[data-cell="${activeRow}:${activeCol}"]`)
      ?.focus({ preventScroll: true });
  });

  const announce = useRef<HTMLDivElement | null>(null);
  const previousSort = useRef<DataGridSort>(sort);
  useEffect(() => {
    if (previousSort.current === sort) return;
    previousSort.current = sort;
    if (announce.current) announce.current.textContent = describeSort(sort, columns, labels);
  });

  const onToggle = useCallback(
    (id: RowId, range: boolean) => grid.toggleRow(id, { range }),
    [grid.toggleRow],
  );

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    const target = event.target as HTMLElement;
    const cell = target.closest<HTMLElement>("[data-cell]");
    if (cell === null) return;
    const inside = target !== cell;
    if (inside) {
      if (event.key === "Escape" || event.key === "F2") {
        event.preventDefault();
        setInteracting(false);
        cell.focus();
      }
      return;
    }
    const rtl = viewport !== null && isRtl(viewport);
    const mod = event.ctrlKey || event.metaKey;
    const { row, col } = { row: activeRow, col: activeCol };
    const key =
      rtl && event.key === "ArrowLeft"
        ? "ArrowRight"
        : rtl && event.key === "ArrowRight"
          ? "ArrowLeft"
          : event.key;
    const handled = () => event.preventDefault();
    switch (key) {
      case "ArrowRight":
        handled();
        focusCell(row, col + 1);
        return;
      case "ArrowLeft":
        handled();
        focusCell(row, col - 1);
        return;
      case "ArrowDown":
        handled();
        focusCell(row + 1, col);
        return;
      case "ArrowUp":
        handled();
        focusCell(row - 1, col);
        return;
      case "Home":
        handled();
        focusCell(mod ? 0 : row, 0);
        return;
      case "End":
        handled();
        focusCell(mod ? rowTotal : row, colCount - 1);
        return;
      case "PageDown":
        handled();
        focusCell(Math.min(rowTotal, Math.max(1, row + visibleCount)), col);
        return;
      case "PageUp":
        handled();
        focusCell(Math.max(row === 0 ? 0 : 1, row - visibleCount), col);
        return;
      default:
        break;
    }
    if (row === 0) {
      const column = columns[col - selectOffset];
      if ((key === "Enter" || key === " ") && column && isColumnSortable(column)) {
        handled();
        grid.toggleSort(column.id, event.shiftKey);
        return;
      }
      if (key === " " && selectable && col === 0) {
        handled();
        grid.togglePage();
        return;
      }
    } else {
      const id = pageRowIds[row - 1];
      if (key === " " && selectable && id !== undefined) {
        handled();
        grid.toggleRow(id, { range: event.shiftKey });
        return;
      }
    }
    if (mod && key.toLowerCase() === "a" && selectable) {
      handled();
      grid.selectAll();
      return;
    }
    if (key === "Escape" && selectable && grid.selectedCount > 0) {
      handled();
      grid.clearSelection();
      return;
    }
    if (key === "Enter" || key === "F2") {
      const inner = cell.querySelector<HTMLElement>(FOCUSABLE);
      if (inner) {
        handled();
        setInteracting(true);
        inner.focus();
      }
    }
  };

  const handleFocus = (event: FocusEvent<HTMLDivElement>) => {
    const cell = (event.target as HTMLElement).closest<HTMLElement>("[data-cell]");
    const position = cell?.dataset.cell?.split(":").map(Number);
    if (position === undefined) return;
    const [row = 0, col = 0] = position;
    if (row !== activeRow || col !== activeCol) setActive({ row, col });
    if (event.target !== cell) setInteracting(true);
  };

  const handleMouseDown = (event: MouseEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    const cell = target.closest<HTMLElement>("[data-cell]");
    if (cell === null) return;
    if (target.closest(".ts-dg-select") && target.closest("input")) cell.focus();
  };

  const handleHeaderClick = (event: MouseEvent<HTMLElement>, column: DataGridColumn<Row>) => {
    if (!isColumnSortable(column)) return;
    grid.toggleSort(column.id, event.shiftKey);
  };

  const sortIndex = new Map(sort.map((item, index) => [item.columnId, index]));
  const multiSort = sort.length > 1;
  const showEmpty = !loading && rowTotal === 0;
  const showSkeleton = loading && rowTotal === 0;
  const bodyHeight = rowTotal * rowHeight;
  const emptyContent =
    typeof emptyState === "function"
      ? emptyState({ filtered: grid.filtered, clearFilters: grid.clearFilters })
      : (emptyState ?? <DefaultEmpty grid={grid} labels={labels} />);

  return (
    <div
      className={cx("ts-dg-frame", className)}
      data-loading={flag(loading)}
      style={
        {
          "--ts-dg-height": typeof height === "number" ? `${height}px` : height,
          ...style,
        } as CSSProperties
      }
    >
      <div ref={setProbe} className="ts-dg-probe" aria-hidden="true" />
      <div
        role="grid"
        aria-rowcount={rowCount + 1}
        aria-colcount={colCount}
        aria-multiselectable={selectable || undefined}
        aria-busy={loading || undefined}
        className="ts-dg-viewport"
        data-interacting={flag(interacting)}
        {...props}
        ref={setViewportRef}
        onKeyDown={handleKeyDown}
        onFocus={handleFocus}
        onMouseDown={handleMouseDown}
      >
        <div role="rowgroup" className="ts-dg-head" style={{ inlineSize: totalWidth }}>
          <div role="row" aria-rowindex={1} className="ts-dg-row ts-dg-header-row">
            {selectable ? (
              <div
                role="columnheader"
                aria-colindex={1}
                className="ts-dg-cell ts-dg-header ts-dg-select"
                data-cell="0:0"
                tabIndex={activeRow === 0 && activeCol === 0 ? 0 : -1}
              >
                <Checkbox
                  checked={grid.pageSelectionState}
                  onCheckedChange={() => grid.togglePage()}
                  disabled={rowTotal === 0}
                  inputProps={{
                    "aria-label": grid.paginated ? labels.selectPage : labels.selectAllRows,
                    tabIndex: -1,
                    onMouseDown: (event) => event.preventDefault(),
                  }}
                />
              </div>
            ) : null}
            {colIndices.map((index) => {
              const column = columns[index];
              if (column === undefined) return null;
              const col = index + selectOffset;
              const level = sortIndex.get(column.id);
              const item = level === undefined ? undefined : sort[level];
              const sortable = isColumnSortable(column);
              return (
                <div
                  key={column.id}
                  role="columnheader"
                  aria-colindex={col + 1}
                  aria-sort={level === 0 && item ? item.direction : sortable ? "none" : undefined}
                  className={cx("ts-dg-cell", "ts-dg-header", column.className)}
                  data-cell={`0:${col}`}
                  data-align={getColumnAlign(column)}
                  data-sortable={flag(sortable)}
                  data-sorted={flag(item !== undefined)}
                  tabIndex={activeRow === 0 && activeCol === col ? 0 : -1}
                  style={{
                    insetInlineStart: (selectable ? SELECT_WIDTH : 0) + (offsets[index] ?? 0),
                    inlineSize: column.width ?? DEFAULT_WIDTH,
                  }}
                  onClick={(event) => handleHeaderClick(event, column)}
                >
                  <span className="ts-dg-header-label">{column.header}</span>
                  {item ? (
                    <span className="ts-dg-sort">
                      <Icon
                        name={item.direction === "ascending" ? "arrowUp" : "arrowDown"}
                        strokeWidth={2.75}
                      />
                      {multiSort && level !== undefined ? (
                        <span className="ts-dg-sort-level">
                          <span aria-hidden="true">{level + 1}</span>
                          <VisuallyHidden>, {labels.sortLevel(level + 1)}</VisuallyHidden>
                        </span>
                      ) : null}
                    </span>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
        {showEmpty ? (
          <div role="rowgroup" className="ts-dg-body" data-empty="">
            <div role="row" aria-rowindex={2} className="ts-dg-empty-row">
              <div
                role="gridcell"
                aria-colindex={1}
                aria-colspan={colCount}
                className="ts-dg-empty"
              >
                {emptyContent}
              </div>
            </div>
          </div>
        ) : showSkeleton ? (
          <div role="rowgroup" className="ts-dg-body" aria-hidden="true">
            {Array.from({ length: 8 }, (_, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: placeholder rows have no identity
              <div key={index} className="ts-dg-skeleton-row" style={{ inlineSize: totalWidth }}>
                {columns.slice(0, 6).map((column, position) => (
                  <Skeleton
                    key={column.id}
                    width={`${(column.width ?? DEFAULT_WIDTH) * (0.4 + ((index + position) % 4) * 0.12)}px`}
                  />
                ))}
              </div>
            ))}
          </div>
        ) : (
          <div
            role="rowgroup"
            className="ts-dg-body"
            style={{ blockSize: bodyHeight, inlineSize: totalWidth }}
          >
            {renderedRows.map((index) => {
              const row = pageRows[index];
              const rowId = pageRowIds[index];
              if (row === undefined || rowId === undefined) return null;
              return (
                <DataGridRow
                  key={rowId}
                  row={row}
                  rowId={rowId}
                  rowIndex={index}
                  ariaRowIndex={rowOffset + index + 2}
                  top={index * rowHeight}
                  selected={selectable && grid.isRowSelected(rowId)}
                  selectable={selectable}
                  columns={columns}
                  colIndices={colIndices}
                  offsets={offsets}
                  selectOffset={selectOffset}
                  activeCol={activeRow === index + 1 ? activeCol : -1}
                  label={labels.selectRow(getRowLabel?.(row) ?? rowId)}
                  onToggle={onToggle}
                />
              );
            })}
          </div>
        )}
      </div>
      {loading && rowTotal > 0 ? (
        <div className="ts-dg-loading" role="status">
          <Spinner size="sm" />
          <span>{labels.loading}</span>
          {onCancelLoading ? (
            <button type="button" className="ts-dg-loading-cancel" onClick={onCancelLoading}>
              {labels.cancelLoading}
            </button>
          ) : null}
        </div>
      ) : showSkeleton ? (
        <VisuallyHidden role="status">{labels.loading}</VisuallyHidden>
      ) : null}
      <div ref={announce} className="ts-dg-announcer" aria-live="polite" aria-atomic="true" />
    </div>
  );
}

function DefaultEmpty<Row>({
  grid,
  labels,
}: {
  grid: DataGridInstance<Row>;
  labels: DataGridLabels;
}): ReactElement {
  return (
    <div className="ts-empty-state" data-size="sm">
      <span className="ts-empty-state-icon" aria-hidden="true">
        <Icon name={grid.filtered ? "filter" : "inbox"} strokeWidth={1.75} />
      </span>
      <span className="ts-empty-state-title" role="status">
        {grid.filtered ? labels.emptyFiltered : labels.empty}
      </span>
      {grid.filtered ? (
        <>
          <span className="ts-empty-state-description">{labels.emptyFilteredDescription}</span>
          <div className="ts-empty-state-actions">
            <Button variant="primary" size="sm" onClick={grid.clearFilters}>
              {labels.clearFilters}
            </Button>
          </div>
        </>
      ) : null}
    </div>
  );
}
