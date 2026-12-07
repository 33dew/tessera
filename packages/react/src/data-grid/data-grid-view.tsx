// biome-ignore-all lint/a11y/useSemanticElements: virtualised rows and columns are absolutely positioned, which table elements cannot do; the ARIA grid roles carry the semantics
// biome-ignore-all lint/a11y/useFocusableInteractive: cells use a roving tabindex set at render time; rows and row groups are not focus targets in the APG grid pattern
// biome-ignore-all lint/a11y/useAriaPropsSupportedByRole: cells are gridcell or rowheader, and both support aria-colindex
// biome-ignore-all lint/a11y/useKeyWithClickEvents: header clicks sort; the keyboard sorts with Enter and Space in the grid's key handler
// biome-ignore-all lint/a11y/noStaticElementInteractions: pointer handlers on headers start column drags; the keyboard moves columns with Ctrl+Shift+arrows
"use client";

import {
  getVirtualRangeForOffsets,
  useCallbackRef,
  useId,
  useIsomorphicLayoutEffect,
  useVirtualList,
  VisuallyHidden,
} from "@tesseraui/core";
import {
  type CSSProperties,
  type FocusEvent,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  memo,
  type PointerEvent,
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
import { cx, flag, joinIds } from "../internal/cx.ts";
import { isRtl } from "../internal/direction.ts";
import { Icon } from "../internal/icons.tsx";
import { clamp } from "../internal/number.ts";
import { Popover } from "../popover.tsx";
import { Skeleton } from "../skeleton.tsx";
import { Spinner } from "../spinner.tsx";
import { acceptsTypedStart, CellEditor, type CellEditorProps } from "./cell-editor.tsx";
import {
  ColumnFilterPanel,
  type DataGridFilterLabels,
  defaultDataGridFilterLabels,
  isColumnFilterable,
} from "./column-filter.tsx";
import {
  ColumnMenu,
  type DataGridColumnMenuLabels,
  defaultDataGridColumnMenuLabels,
} from "./column-menu.tsx";
import {
  type ColumnLayout,
  DEFAULT_MAX_WIDTH,
  DEFAULT_MIN_WIDTH,
  getColumnLayout,
} from "./columns.ts";
import { type DataGridGroupRow, formatAggregate } from "./grouping.ts";
import {
  type DataGridAggregation,
  type DataGridColumn,
  type DataGridSort,
  describeSort,
  formatCellValue,
  getColumnAlign,
  getColumnTitle,
  getEditorKind,
  isColumnSortable,
  type RowId,
  type SortDescriptionLabels,
} from "./model.ts";
import { type DataGridInstance, getCellKey } from "./use-data-grid.ts";

/** Texts of `DataGrid`, for translation. */
export interface DataGridLabels
  extends SortDescriptionLabels,
    DataGridColumnMenuLabels,
    DataGridFilterLabels {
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
  /** Read after a header name when the column is filtered. */
  filtered: string;
  editFilter: (column: string) => string;
  resizeColumn: (column: string) => string;
  movedColumn: (column: string, position: number, total: number) => string;
  expandGroup: (group: string) => string;
  collapseGroup: (group: string) => string;
  groupCount: (count: string) => string;
  aggregations: Record<DataGridAggregation | "custom", { symbol: string; name: string }>;
  /** Label of the row with aggregates of all rows. */
  summary: string;
  /** Name of an editor, such as “Total for order #10521”. */
  editCell: (column: string, row: string) => string;
  invalidNumber: string;
  readOnly: string;
  saving: string;
  error: string;
  errorDescription: string;
  errorRefreshing: string;
  retry: string;
}

export const defaultDataGridLabels: DataGridLabels = {
  ...defaultDataGridColumnMenuLabels,
  ...defaultDataGridFilterLabels,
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
  filtered: "filtered",
  editFilter: (column) => `Edit filter on ${column}`,
  resizeColumn: (column) => `Resize ${column}`,
  movedColumn: (column, position, total) => `Moved ${column}. Position ${position} of ${total}.`,
  expandGroup: (group) => `Expand ${group} group`,
  collapseGroup: (group) => `Collapse ${group} group`,
  groupCount: (count) => `${count} rows`,
  aggregations: {
    sum: { symbol: "Σ", name: "sum" },
    avg: { symbol: "avg", name: "average" },
    min: { symbol: "min", name: "minimum" },
    max: { symbol: "max", name: "maximum" },
    count: { symbol: "count", name: "count" },
    distinct: { symbol: "distinct", name: "distinct values" },
    custom: { symbol: "", name: "" },
  },
  summary: "All rows",
  editCell: (column, row) => `${column} for ${row}`,
  invalidNumber: "Enter a number.",
  readOnly: "read-only",
  saving: "Saving…",
  error: "Couldn’t load rows",
  errorDescription: "Check your connection and try again.",
  errorRefreshing: "Couldn’t refresh. Showing the last rows loaded.",
  retry: "Retry",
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
  /**
   * A failed load. Without rows the grid shows an error state; with rows it keeps them and shows
   * a banner. Pass `true` for the default text or your own message.
   */
  error?: boolean | ReactNode;
  /** Shows a Retry button with the error. */
  onRetry?: () => void;
  /** Content when no rows are left. Defaults to a message that offers to clear the filters. */
  emptyState?: ReactNode | ((context: DataGridEmptyContext) => ReactNode);
  /** Rows rendered beyond the visible ones. Defaults to 6. */
  overscan?: number;
  /** Called with the first and last visible row index, for “rows 401–432” and lazy loading. */
  onVisibleRangeChange?: (range: { first: number; last: number }) => void;
  /** Header menus with sort, filter, pin, group, autosize and hide. Defaults to `true`. */
  columnMenu?: boolean;
  /** Resize handles on headers. Defaults to `true`; columns opt out with `resizable: false`. */
  resizableColumns?: boolean;
  /** Drag headers or press Ctrl+Shift+← → to move columns. Defaults to `true`. */
  reorderableColumns?: boolean;
  /** Show the row with aggregates of all rows. Defaults to `true` when a column has `aggregate`. */
  showAggregates?: boolean;
  /** Locale for numbers in aggregates, counts and editors. */
  locale?: string;
  labels?: Partial<DataGridLabels>;
  ref?: Ref<HTMLDivElement>;
}

interface CellPosition {
  row: number;
  col: number;
}

type Zone = "start" | "center" | "end";

interface ViewColumn<Row> {
  column: DataGridColumn<Row>;
  /** Visual column index, the checkbox column included. */
  col: number;
  zone: Zone;
  /** Offset inside the zone. */
  x: number;
  width: number;
}

interface RenderColumns<Row> {
  start: readonly ViewColumn<Row>[];
  center: readonly ViewColumn<Row>[];
  end: readonly ViewColumn<Row>[];
  startWidth: number;
  centerWidth: number;
  endWidth: number;
  selectable: boolean;
}

const SELECT_WIDTH = 44;
const FOCUSABLE =
  'a[href], button, input, select, textarea, [tabindex]:not([data-cell]), [contenteditable="true"]';
const FLOATING = ".ts-popover, .ts-menu, [role='listbox'], [role='dialog']";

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

function cellStyle(column: ViewColumn<unknown>): CSSProperties {
  return { insetInlineStart: column.x, inlineSize: column.width };
}

function Zones<Row>({
  columns,
  render,
  before,
}: {
  columns: RenderColumns<Row>;
  render: (column: ViewColumn<Row>) => ReactNode;
  before?: ReactNode;
}): ReactElement {
  return (
    <>
      {columns.startWidth > 0 ? (
        <div
          role="presentation"
          className="ts-dg-zone"
          data-zone="start"
          data-pinned={flag(columns.start.length > 0)}
          style={{ inlineSize: columns.startWidth }}
        >
          {before}
          {columns.start.map(render)}
        </div>
      ) : null}
      <div
        role="presentation"
        className="ts-dg-zone"
        data-zone="center"
        style={{ minInlineSize: columns.centerWidth }}
      >
        {columns.center.map(render)}
      </div>
      {columns.endWidth > 0 ? (
        <div
          role="presentation"
          className="ts-dg-zone"
          data-zone="end"
          data-pinned=""
          style={{ inlineSize: columns.endWidth }}
        >
          {columns.end.map(render)}
        </div>
      ) : null}
    </>
  );
}

interface EditState {
  columnId: string;
  editor: ReactNode;
  error: string | null;
  errorId: string;
}

interface RowProps<Row> {
  row: Row;
  rowId: RowId;
  rowIndex: number;
  ariaRowIndex: number;
  ariaLevel: number | undefined;
  top: number;
  selected: boolean;
  selectable: boolean;
  columns: RenderColumns<Row>;
  activeCol: number;
  label: string;
  onToggle: (id: RowId, range: boolean) => void;
  edit: EditState | null;
  savingCells: ReadonlySet<string>;
  cellErrors: ReadonlyMap<string, string>;
  isCellEditable: (row: Row, column: DataGridColumn<Row>) => boolean;
  readOnlyLabel: string;
  savingLabel: string;
}

function DataGridRowImpl<Row>({
  row,
  rowId,
  rowIndex,
  ariaRowIndex,
  ariaLevel,
  top,
  selected,
  selectable,
  columns,
  activeCol,
  label,
  onToggle,
  edit,
  savingCells,
  cellErrors,
  isCellEditable,
  readOnlyLabel,
  savingLabel,
}: RowProps<Row>): ReactElement {
  const viewRow = rowIndex + 1;
  const renderCell = (view: ViewColumn<Row>) => {
    const { column, col } = view;
    const editingCell = edit?.columnId === column.id;
    const key = getCellKey(rowId, column.id);
    const saving = savingCells.has(key);
    const failure = cellErrors.get(key);
    const editableColumn = column.editable !== undefined && column.editable !== false;
    const readOnly = editableColumn && !isCellEditable(row, column);
    let content: ReactNode;
    if (editingCell) content = edit.editor;
    else {
      const value = column.accessor?.(row);
      content = column.cell
        ? column.cell({ row, rowId, rowIndex, value, column, selected })
        : formatCellValue(column, row);
    }
    const invalid = editingCell ? edit.error !== null : failure !== undefined;
    return (
      <div
        key={column.id}
        role={column.rowHeader ? "rowheader" : "gridcell"}
        aria-colindex={col + 1}
        aria-readonly={readOnly || undefined}
        aria-invalid={invalid || undefined}
        aria-busy={saving || undefined}
        className={cx("ts-dg-cell", column.className)}
        data-cell={`${viewRow}:${col}`}
        data-col-id={column.id}
        data-align={getColumnAlign(column)}
        data-type={column.type ?? "text"}
        data-editing={flag(editingCell)}
        data-invalid={flag(invalid)}
        data-saving={flag(saving)}
        data-readonly={flag(readOnly)}
        tabIndex={activeCol === col ? 0 : -1}
        style={cellStyle(view as ViewColumn<unknown>)}
      >
        {editingCell || failure !== undefined ? (
          <span className="ts-dg-cell-content">{content}</span>
        ) : (
          content
        )}
        {readOnly ? (
          <span className="ts-dg-cell-lock">
            <Icon name="lock" />
            <VisuallyHidden>, {readOnlyLabel}</VisuallyHidden>
          </span>
        ) : null}
        {saving ? <VisuallyHidden>, {savingLabel}</VisuallyHidden> : null}
        {editingCell && edit.error !== null ? (
          <span className="ts-dg-cell-error" id={edit.errorId} role="alert">
            <Icon name="xCircle" />
            {edit.error}
          </span>
        ) : failure !== undefined && !editingCell ? (
          <span className="ts-dg-cell-error" data-passive="">
            <Icon name="xCircle" />
            {failure}
          </span>
        ) : null}
      </div>
    );
  };
  return (
    <div
      role="row"
      aria-rowindex={ariaRowIndex}
      aria-level={ariaLevel}
      aria-selected={selectable ? selected : undefined}
      className="ts-dg-row"
      data-state={selected ? "selected" : undefined}
      data-editing={flag(edit !== null)}
      style={{ transform: `translateY(${top}px)` }}
    >
      <Zones
        columns={columns}
        render={renderCell}
        before={
          selectable ? (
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
          ) : null
        }
      />
    </div>
  );
}

const DataGridRow = memo(DataGridRowImpl) as typeof DataGridRowImpl;

function AggregateCell<Row>({
  view,
  row,
  value,
  rows,
  labels,
  locale,
  active,
}: {
  view: ViewColumn<Row>;
  row: number;
  value: unknown;
  rows: readonly Row[];
  labels: DataGridLabels;
  locale: string | undefined;
  active: boolean;
}): ReactElement {
  const { column } = view;
  const aggregation =
    typeof column.aggregate === "string" ? column.aggregate : column.aggregate ? "custom" : null;
  const names = aggregation === null ? null : labels.aggregations[aggregation];
  return (
    <div
      role="gridcell"
      aria-colindex={view.col + 1}
      className="ts-dg-cell ts-dg-aggregate"
      data-cell={`${row}:${view.col}`}
      data-col-id={column.id}
      data-align={getColumnAlign(column)}
      data-type={column.type ?? "text"}
      tabIndex={active ? 0 : -1}
      style={cellStyle(view as ViewColumn<unknown>)}
    >
      {names === null ? null : (
        <>
          {names.symbol ? (
            <span className="ts-dg-aggregate-fn" aria-hidden="true">
              {names.symbol}
            </span>
          ) : null}
          {names.name ? <VisuallyHidden>{names.name}: </VisuallyHidden> : null}
          <span className="ts-dg-aggregate-value">
            {formatAggregate(column, value, rows, locale)}
          </span>
        </>
      )}
    </div>
  );
}

/**
 * Renders a `useDataGrid` instance as an ARIA grid (a treegrid while grouping): one Tab stop,
 * arrows move between cells, Home/End and Ctrl+Home/End jump, Page Up/Down move by a screen, Enter
 * or F2 edit a cell or reach the controls inside it and Escape comes back. Headers sort, open a
 * column menu (Alt+↓), resize and move (Ctrl+Shift+← →). Rows and the unpinned columns are
 * virtualised, so 100 000 rows scroll smoothly; `aria-rowcount` and `aria-rowindex` keep the real
 * positions.
 */
export function DataGridView<Row>({
  grid,
  selectable = false,
  getRowLabel,
  height = 480,
  loading = false,
  onCancelLoading,
  error = false,
  onRetry,
  emptyState,
  overscan = 6,
  onVisibleRangeChange,
  columnMenu = true,
  resizableColumns = true,
  reorderableColumns = true,
  showAggregates,
  locale,
  labels: labelsProp,
  className,
  style,
  onKeyDown,
  ref,
  ...props
}: DataGridViewProps<Row>): ReactElement {
  const labels = { ...defaultDataGridLabels, ...labelsProp };
  const { pageRows, pageRowIds, rowOffset, sort, displayRows } = grid;
  const gridId = useId(undefined, "ts-dg");
  const selectOffset = selectable ? 1 : 0;
  const rowTotal = displayRows === null ? pageRows.length : displayRows.length;
  const hasAggregates = grid.allColumns.some((column) => column.aggregate !== undefined);
  const summaryRow = (showAggregates ?? hasAggregates) && hasAggregates && rowTotal > 0;
  const navRows = rowTotal + (summaryRow ? 1 : 0);

  const [resize, setResize] = useState<{ id: string; width: number; x: number } | null>(null);
  const layout: ColumnLayout<Row> = useMemo(
    () =>
      resize === null
        ? grid.layout
        : getColumnLayout(grid.columns, grid.columnPinning, {
            ...grid.columnWidths,
            [resize.id]: resize.width,
          }),
    [resize, grid.layout, grid.columns, grid.columnPinning, grid.columnWidths],
  );
  const columns = layout.columns;
  const colCount = columns.length + selectOffset;

  const viewColumns = useMemo(() => {
    const result: ViewColumn<Row>[] = [];
    const sel = selectable ? SELECT_WIDTH : 0;
    layout.start.columns.forEach((column, index) => {
      result.push({
        column,
        col: result.length + selectOffset,
        zone: "start",
        x: sel + (layout.start.offsets[index] ?? 0),
        width: layout.start.widths[index] ?? 0,
      });
    });
    layout.center.columns.forEach((column, index) => {
      result.push({
        column,
        col: result.length + selectOffset,
        zone: "center",
        x: layout.center.offsets[index] ?? 0,
        width: layout.center.widths[index] ?? 0,
      });
    });
    layout.end.columns.forEach((column, index) => {
      result.push({
        column,
        col: result.length + selectOffset,
        zone: "end",
        x: layout.end.offsets[index] ?? 0,
        width: layout.end.widths[index] ?? 0,
      });
    });
    return result;
  }, [layout, selectable, selectOffset]);
  const startWidth = (selectable ? SELECT_WIDTH : 0) + layout.start.width;
  const centerWidth = layout.center.width;
  const endWidth = layout.end.width;
  const totalWidth = startWidth + centerWidth + endWidth;
  const centerFirst = selectOffset + layout.start.columns.length;
  const centerCount = layout.center.columns.length;

  const [viewport, setViewport] = useState<HTMLDivElement | null>(null);
  const [probe, setProbe] = useState<HTMLDivElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const rowHeight = useRowHeight(probe);
  const virtual = useVirtualList({
    count: rowTotal,
    itemSize: rowHeight,
    overscan,
    paddingStart: rowHeight,
    paddingEnd: summaryRow ? rowHeight : 0,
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

  const [colRange, setColRange] = useState<[number, number] | null>(() =>
    centerCount === 0 ? null : [0, Math.min(centerCount - 1, 7)],
  );
  useIsomorphicLayoutEffect(() => {
    if (viewport === null) return;
    const update = () => {
      const width = viewport.clientWidth || 1200;
      const scroll = Math.abs(viewport.scrollLeft);
      const next = getVirtualRangeForOffsets(
        layout.center.offsets,
        layout.center.width,
        scroll,
        Math.max(1, width - startWidth - endWidth),
        1,
      );
      setColRange((current) =>
        current?.[0] === next?.[0] && current?.[1] === next?.[1] ? current : next,
      );
      const max = viewport.scrollWidth - viewport.clientWidth;
      viewport.toggleAttribute("data-overflow-start", scroll > 0);
      viewport.toggleAttribute("data-overflow-end", scroll < max - 1);
    };
    update();
    viewport.addEventListener("scroll", update, { passive: true });
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    observer?.observe(viewport);
    return () => {
      viewport.removeEventListener("scroll", update);
      observer?.disconnect();
    };
  }, [viewport, layout, startWidth, endWidth]);

  const [active, setActive] = useState<CellPosition>({ row: 0, col: 0 });
  const activeRow = Math.min(active.row, navRows);
  const activeCol = Math.min(active.col, Math.max(0, colCount - 1));
  const pendingFocus = useRef(false);
  const [interacting, setInteracting] = useState(false);

  const firstAggregate = viewColumns.findIndex((view) => view.column.aggregate !== undefined);
  const pinnedLabel = layout.start.columns.length > 0;
  const labelSpan = pinnedLabel
    ? centerFirst
    : selectOffset + Math.max(1, firstAggregate === -1 ? viewColumns.length : firstAggregate);
  const clipLabel = viewColumns[labelSpan - selectOffset]?.column.aggregate !== undefined;
  const labelWidth = pinnedLabel
    ? startWidth
    : (selectable ? SELECT_WIDTH : 0) +
      viewColumns.slice(0, labelSpan - selectOffset).reduce((sum, view) => sum + view.width, 0);

  const renderColumns = useMemo<RenderColumns<Row>>(() => {
    const center: ViewColumn<Row>[] = [];
    const activeCenter = activeCol - centerFirst;
    for (let index = 0; index < centerCount; index += 1) {
      const inRange = colRange !== null && index >= colRange[0] && index <= colRange[1];
      if (inRange || index === activeCenter) {
        const view = viewColumns[centerFirst - selectOffset + index];
        if (view) center.push(view);
      }
    }
    return {
      start: viewColumns.filter((view) => view.zone === "start"),
      center,
      end: viewColumns.filter((view) => view.zone === "end"),
      startWidth,
      centerWidth,
      endWidth,
      selectable,
    };
  }, [
    viewColumns,
    colRange,
    activeCol,
    centerFirst,
    centerCount,
    selectOffset,
    startWidth,
    centerWidth,
    endWidth,
    selectable,
  ]);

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
    ) - (summaryRow ? 2 : 1),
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
      const view = viewColumns[col - selectOffset];
      if (view === undefined || view.zone !== "center") return;
      const start = startWidth + view.x;
      const end = start + view.width;
      const left = Math.abs(viewport.scrollLeft);
      const width = viewport.clientWidth;
      if (width === 0) return;
      const sign = viewport.scrollLeft < 0 ? -1 : 1;
      if (start - startWidth < left) viewport.scrollLeft = (start - startWidth) * sign;
      else if (end > left + width - endWidth) viewport.scrollLeft = (end - width + endWidth) * sign;
    },
    [viewport, viewColumns, selectOffset, startWidth, endWidth],
  );

  const focusCell = useCallback(
    (row: number, col: number) => {
      const nextRow = Math.max(0, Math.min(row, navRows));
      const nextCol = Math.max(0, Math.min(col, colCount - 1));
      if (nextRow > 0 && nextRow <= rowTotal) virtual.scrollToIndex(nextRow - 1);
      scrollColumnIntoView(nextCol);
      pendingFocus.current = true;
      setInteracting(false);
      setActive({ row: nextRow, col: nextCol });
    },
    [navRows, rowTotal, colCount, virtual, scrollColumnIntoView],
  );

  const getDisplayItem = (row: number) =>
    row < 1 || row > rowTotal ? undefined : displayRows?.[row - 1];
  const isSpanRow = (row: number) =>
    getDisplayItem(row)?.kind === "group" || (summaryRow && row === rowTotal + 1);

  useIsomorphicLayoutEffect(() => {
    if (viewport === null) return;
    for (const element of viewport.querySelectorAll<HTMLElement>(`[data-cell] :is(${FOCUSABLE})`)) {
      if (element.tabIndex !== -1) element.tabIndex = -1;
    }
    if (!pendingFocus.current) return;
    pendingFocus.current = false;
    const target =
      viewport.querySelector<HTMLElement>(`[data-cell="${activeRow}:${activeCol}"]`) ??
      (isSpanRow(activeRow)
        ? viewport.querySelector<HTMLElement>(`[data-cell="${activeRow}:0"]`)
        : null);
    target?.focus({ preventScroll: true });
  });

  const announcer = useRef<HTMLDivElement | null>(null);
  const announce = useCallback((text: string) => {
    if (announcer.current) announcer.current.textContent = text;
  }, []);
  const previousSort = useRef<DataGridSort>(sort);
  useEffect(() => {
    if (previousSort.current === sort) return;
    previousSort.current = sort;
    announce(describeSort(sort, grid.allColumns, labels));
  });

  const onToggle = useCallback(
    (id: RowId, range: boolean) => grid.toggleRow(id, { range }),
    [grid.toggleRow],
  );

  const [menuColumn, setMenuColumn] = useState<string | null>(null);
  const [filterColumn, setFilterColumn] = useState<string | null>(null);
  const focusHeader = (columnId: string) => {
    const view = viewColumns.find((item) => item.column.id === columnId);
    if (view) focusCell(0, view.col);
  };

  const autosize = (columnId: string) => {
    if (viewport === null) return;
    const column = grid.allColumns.find((item) => item.id === columnId);
    if (column === undefined) return;
    let widest = 0;
    for (const element of viewport.querySelectorAll<HTMLElement>("[data-col-id]")) {
      if (element.dataset.colId !== columnId) continue;
      const previous = element.style.inlineSize;
      element.style.inlineSize = "max-content";
      widest = Math.max(widest, element.getBoundingClientRect().width);
      element.style.inlineSize = previous;
    }
    if (widest > 0) {
      grid.setColumnWidth(
        columnId,
        clamp(
          Math.ceil(widest) + 2,
          column.minWidth ?? DEFAULT_MIN_WIDTH,
          column.maxWidth ?? DEFAULT_MAX_WIDTH,
        ),
      );
    }
  };

  const isResizable = (column: DataGridColumn<Row>) =>
    resizableColumns && column.resizable !== false;
  const isReorderable = (column: DataGridColumn<Row>) =>
    reorderableColumns && column.reorderable !== false;

  const moveByKeyboard = (view: ViewColumn<Row>, direction: -1 | 1) => {
    const zone = viewColumns.filter((item) => item.zone === view.zone);
    const position = zone.indexOf(view);
    const target = zone[position + direction];
    if (target === undefined || !isReorderable(view.column) || !isReorderable(target.column)) {
      return;
    }
    grid.moveColumn(view.column.id, target.column.id, direction === 1 ? "after" : "before");
    focusCell(0, view.col + direction);
    announce(
      labels.movedColumn(getColumnTitle(view.column), position + direction + 1, zone.length),
    );
  };

  const [editSeed, setEditSeed] = useState<string | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const draftRef = useRef<CellEditorProps<Row>["draftRef"]["current"]>(null);
  const editing = grid.editing;
  const editError = parseError ?? grid.editError;

  const startEditing = (row: number, view: ViewColumn<Row>, seed: string | null) => {
    const id = pageRowIdAt(row);
    if (id === undefined) return false;
    setParseError(null);
    setEditSeed(seed);
    return grid.startEditing(id, view.column.id);
  };

  const pageRowIdAt = (row: number): RowId | undefined => {
    const item = getDisplayItem(row);
    if (displayRows !== null) return item?.kind === "row" ? item.rowId : undefined;
    return pageRowIds[row - 1];
  };

  const commitDraft = (move: { row: number; col: number } | null): boolean => {
    const read = draftRef.current;
    if (read === null) return false;
    const result = read();
    if (!result.ok) {
      setParseError(result.error);
      return false;
    }
    setParseError(null);
    const committed = grid.commitEdit(result.value);
    if (committed) {
      const target = move ?? { row: activeRow, col: activeCol };
      focusCell(target.row, target.col);
    }
    return committed;
  };

  const cancelEditing = () => {
    setParseError(null);
    grid.cancelEdit();
    focusCell(activeRow, activeCol);
  };

  useIsomorphicLayoutEffect(() => {
    if (editing === null || viewport === null) return;
    const cell = viewport.querySelector<HTMLElement>(".ts-dg-cell[data-editing]");
    const active = document.activeElement;
    if (cell === null || (active !== cell && cell.contains(active))) return;
    cell.querySelector<HTMLElement>(FOCUSABLE)?.focus();
  }, [editing, viewport]);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    const target = event.target as HTMLElement;
    const cell = target.closest<HTMLElement>("[data-cell]");
    if (cell === null || !viewport?.contains(cell)) return;
    const inside = target !== cell;
    const handled = () => event.preventDefault();

    if (inside && cell.hasAttribute("data-editing")) {
      if (event.nativeEvent.isComposing) return;
      if (event.key === "Escape") {
        handled();
        cancelEditing();
        return;
      }
      if (event.key === "Enter" && !event.altKey && !event.ctrlKey && !event.metaKey) {
        if (draftRef.current === null) return;
        handled();
        commitDraft({
          row: Math.min(rowTotal, Math.max(1, activeRow + (event.shiftKey ? -1 : 1))),
          col: activeCol,
        });
        return;
      }
      if (event.key === "Tab") {
        if (draftRef.current === null) return;
        handled();
        commitDraft({ row: activeRow, col: activeCol + (event.shiftKey ? -1 : 1) });
      }
      return;
    }

    if (inside) {
      if (event.key === "Escape" || event.key === "F2") {
        handled();
        setInteracting(false);
        cell.focus();
        return;
      }
      if (event.key === "Tab") {
        const inner = [...cell.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
          (element) => !element.hasAttribute("disabled"),
        );
        if (inner.length > 1) {
          handled();
          const index = inner.indexOf(target);
          const next = inner[(index + (event.shiftKey ? -1 : 1) + inner.length) % inner.length];
          next?.focus();
        }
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
    const item = getDisplayItem(row);
    const spanRow = isSpanRow(row);
    const view = viewColumns[col - selectOffset];

    if (
      row === 0 &&
      view &&
      mod &&
      event.shiftKey &&
      (key === "ArrowLeft" || key === "ArrowRight")
    ) {
      handled();
      moveByKeyboard(view, key === "ArrowRight" ? 1 : -1);
      return;
    }
    if (row === 0 && view && event.altKey && key === "ArrowDown" && columnMenu) {
      handled();
      const trigger = cell.querySelector<HTMLElement>(".ts-dg-column-menu-button");
      if (trigger)
        trigger.dispatchEvent(
          new globalThis.KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }),
        );
      else setMenuColumn(view.column.id);
      return;
    }
    if (item?.kind === "group" && col < labelSpan) {
      if ((key === "ArrowRight" && !item.expanded) || (key === "ArrowLeft" && item.expanded)) {
        handled();
        grid.toggleGroup(item.key, key === "ArrowRight");
        return;
      }
      if (key === "Enter" || key === " ") {
        handled();
        grid.toggleGroup(item.key);
        return;
      }
    }

    switch (key) {
      case "ArrowRight":
        handled();
        focusCell(row, spanRow && col < labelSpan ? labelSpan : col + 1);
        return;
      case "ArrowLeft":
        handled();
        focusCell(row, spanRow && col <= labelSpan ? 0 : col - 1);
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
        focusCell(mod ? navRows : row, colCount - 1);
        return;
      case "PageDown":
        handled();
        focusCell(Math.min(navRows, Math.max(1, row + visibleCount)), col);
        return;
      case "PageUp":
        handled();
        focusCell(Math.max(row === 0 ? 0 : 1, row - visibleCount), col);
        return;
      default:
        break;
    }
    if (row === 0) {
      const column = view?.column;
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
    } else if (!spanRow) {
      const id = pageRowIdAt(row);
      if (key === " " && selectable && id !== undefined) {
        handled();
        grid.toggleRow(id, { range: event.shiftKey });
        return;
      }
      const rowValue = item?.kind === "row" ? item.row : pageRows[row - 1];
      if (
        view &&
        id !== undefined &&
        rowValue !== undefined &&
        grid.isCellEditable(rowValue, view.column)
      ) {
        const typed =
          key.length === 1 &&
          key !== " " &&
          !mod &&
          !event.altKey &&
          acceptsTypedStart(getEditorKind(view.column));
        if (key === "Enter" || key === "F2" || typed || key === "Backspace" || key === "Delete") {
          const seed = typed ? key : key === "Backspace" || key === "Delete" ? "" : null;
          if (seed !== "" || acceptsTypedStart(getEditorKind(view.column))) {
            handled();
            startEditing(row, view, seed);
            return;
          }
        }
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
    if (event.target !== cell && !cell?.hasAttribute("data-editing")) setInteracting(true);
  };

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (editing === null) return;
    const cell = (event.target as HTMLElement).closest<HTMLElement>("[data-editing]");
    if (cell === null) return;
    const next = event.relatedTarget as Node | null;
    if (next !== null && cell.contains(next)) return;
    requestAnimationFrame(() => {
      const focused = document.activeElement;
      if (!cell.isConnected || cell.contains(focused)) return;
      if (focused instanceof HTMLElement && focused.closest(FLOATING)) return;
      if (draftRef.current === null) return;
      const result = draftRef.current();
      if (!result.ok) {
        setParseError(result.error);
        return;
      }
      grid.commitEdit(result.value);
    });
  };

  const handleMouseDown = (event: MouseEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    const cell = target.closest<HTMLElement>("[data-cell]");
    if (cell === null) return;
    if (target.closest(".ts-dg-select") && target.closest("input")) cell.focus();
  };

  const handleDoubleClick = (event: MouseEvent<HTMLDivElement>) => {
    const cell = (event.target as HTMLElement).closest<HTMLElement>("[data-cell]");
    const position = cell?.dataset.cell?.split(":").map(Number);
    if (position === undefined || cell?.hasAttribute("data-editing")) return;
    const [row = 0, col = 0] = position;
    const view = viewColumns[col - selectOffset];
    const rowValue = getDisplayItem(row);
    const data =
      rowValue?.kind === "row"
        ? rowValue.row
        : displayRows === null
          ? pageRows[row - 1]
          : undefined;
    if (row > 0 && view && data !== undefined && grid.isCellEditable(data, view.column)) {
      startEditing(row, view, null);
    }
  };

  const suppressClick = useRef(false);
  const [drag, setDrag] = useState<{
    id: string;
    label: string;
    x: number;
    indicator: number | null;
  } | null>(null);

  const handleHeaderPointerDown = (event: PointerEvent<HTMLDivElement>, view: ViewColumn<Row>) => {
    if (event.button !== 0 || !isReorderable(view.column) || viewport === null) return;
    const origin = event.target as HTMLElement;
    if (!event.currentTarget.contains(origin) || origin.closest("button, [role='separator']"))
      return;
    const frame = frameRef.current;
    if (frame === null) return;
    const startX = event.clientX;
    const startY = event.clientY;
    const rtl = isRtl(viewport);
    let activeDrag = false;
    let target: { id: string; place: "before" | "after" } | null = null;
    const move = (moveEvent: globalThis.PointerEvent) => {
      if (!activeDrag) {
        if (Math.hypot(moveEvent.clientX - startX, moveEvent.clientY - startY) < 6) return;
        activeDrag = true;
      }
      const frameRect = frame.getBoundingClientRect();
      const cells = [
        ...viewport.querySelectorAll<HTMLElement>(
          `.ts-dg-head [data-zone="${view.zone}"] [data-col-id]`,
        ),
      ].filter((element) => {
        const column = grid.allColumns.find((item) => item.id === element.dataset.colId);
        return column !== undefined && isReorderable(column);
      });
      target = null;
      let indicator: number | null = null;
      for (const element of cells) {
        const rect = element.getBoundingClientRect();
        const middle = rect.left + rect.width / 2;
        const before = rtl ? moveEvent.clientX > middle : moveEvent.clientX < middle;
        if (before) {
          target = { id: element.dataset.colId ?? "", place: "before" };
          indicator = (rtl ? rect.right : rect.left) - frameRect.left;
          break;
        }
      }
      const last = cells[cells.length - 1];
      if (target === null && last !== undefined) {
        const rect = last.getBoundingClientRect();
        target = { id: last.dataset.colId ?? "", place: "after" };
        indicator = (rtl ? rect.left : rect.right) - frameRect.left;
      }
      setDrag({
        id: view.column.id,
        label: getColumnTitle(view.column),
        x: moveEvent.clientX - frameRect.left,
        indicator,
      });
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      if (!activeDrag) return;
      suppressClick.current = true;
      setTimeout(() => {
        suppressClick.current = false;
      }, 0);
      setDrag(null);
      if (target !== null && target.id !== view.column.id) {
        grid.moveColumn(view.column.id, target.id, target.place);
        const zone = viewColumns
          .filter((item) => item.zone === view.zone)
          .map((item) => item.column.id);
        const without = zone.filter((id) => id !== view.column.id);
        const index = without.indexOf(target.id) + (target.place === "after" ? 1 : 0);
        announce(labels.movedColumn(getColumnTitle(view.column), index + 1, zone.length));
      }
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  const handleHeaderClick = (event: MouseEvent<HTMLElement>, column: DataGridColumn<Row>) => {
    if (suppressClick.current || !isColumnSortable(column)) return;
    const target = event.target as HTMLElement;
    if (!event.currentTarget.contains(target) || target.closest("button, [role='separator']"))
      return;
    grid.toggleSort(column.id, event.shiftKey);
  };

  const startResize = (event: PointerEvent<HTMLDivElement>, view: ViewColumn<Row>) => {
    if (event.button !== 0 || viewport === null) return;
    event.preventDefault();
    event.stopPropagation();
    const handle = event.currentTarget;
    handle.setPointerCapture?.(event.pointerId);
    const frameLeft = frameRef.current?.getBoundingClientRect().left ?? 0;
    const startX = event.clientX;
    const sign = isRtl(viewport) ? -1 : 1;
    const min = view.column.minWidth ?? DEFAULT_MIN_WIDTH;
    const max = view.column.maxWidth ?? DEFAULT_MAX_WIDTH;
    let width = view.width;
    const move = (moveEvent: globalThis.PointerEvent) => {
      width = clamp(Math.round(view.width + (moveEvent.clientX - startX) * sign), min, max);
      setResize({ id: view.column.id, width, x: moveEvent.clientX - frameLeft });
    };
    const end = () => {
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", end);
      handle.removeEventListener("lostpointercapture", end);
      setResize(null);
      if (width !== view.width) grid.setColumnWidth(view.column.id, width);
    };
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", end);
    handle.addEventListener("lostpointercapture", end);
  };

  const resizeByKeyboard = (event: KeyboardEvent<HTMLDivElement>, view: ViewColumn<Row>) => {
    const rtl = viewport !== null && isRtl(viewport);
    const step = event.shiftKey ? 32 : 8;
    const min = view.column.minWidth ?? DEFAULT_MIN_WIDTH;
    const max = view.column.maxWidth ?? DEFAULT_MAX_WIDTH;
    let width: number | null = null;
    if (event.key === "ArrowRight") width = view.width + (rtl ? -step : step);
    else if (event.key === "ArrowLeft") width = view.width + (rtl ? step : -step);
    else if (event.key === "Home") width = min;
    else if (event.key === "End") width = max;
    else if (event.key === "Enter") {
      event.preventDefault();
      autosize(view.column.id);
      return;
    }
    if (width === null) return;
    event.preventDefault();
    grid.setColumnWidth(view.column.id, clamp(width, min, max));
  };

  const sortIndex = new Map(sort.map((item, index) => [item.columnId, index]));
  const multiSort = sort.length > 1;
  const filteredColumns = new Set(grid.columnFilters.map((filter) => filter.id));
  const showError = error !== false && error !== null && error !== undefined;
  const showEmpty = !loading && rowTotal === 0 && !showError;
  const showSkeleton = loading && rowTotal === 0;
  const bodyHeight = rowTotal * rowHeight;
  const emptyContent =
    typeof emptyState === "function"
      ? emptyState({ filtered: grid.filtered, clearFilters: grid.clearFilters })
      : (emptyState ?? <DefaultEmpty grid={grid} labels={labels} />);

  const renderHeader = (view: ViewColumn<Row>) => {
    const { column, col } = view;
    const title = getColumnTitle(column);
    const level = sortIndex.get(column.id);
    const item = level === undefined ? undefined : sort[level];
    const sortable = isColumnSortable(column);
    const filterable = isColumnFilterable(column);
    const filtered = filteredColumns.has(column.id);
    const resizable = isResizable(column);
    const base = `${gridId}-h${col}`;
    const isActive = activeRow === 0 && activeCol === col;
    return (
      <Popover.Root
        key={column.id}
        open={filterColumn === column.id}
        onOpenChange={(open) => setFilterColumn(open ? column.id : null)}
      >
        <Popover.Anchor asChild>
          <div
            role="columnheader"
            aria-colindex={col + 1}
            aria-sort={level === 0 && item ? item.direction : sortable ? "none" : undefined}
            aria-labelledby={joinIds(
              `${base}-label`,
              item && multiSort ? `${base}-sort` : undefined,
              filtered ? `${base}-filtered` : undefined,
            )}
            className={cx("ts-dg-cell", "ts-dg-header", column.className)}
            data-cell={`0:${col}`}
            data-col-id={column.id}
            data-align={getColumnAlign(column)}
            data-sortable={flag(sortable)}
            data-sorted={flag(item !== undefined)}
            data-reorderable={flag(isReorderable(column))}
            data-dragging={flag(drag?.id === column.id)}
            data-resizing={flag(resize?.id === column.id)}
            data-menu-open={flag(menuColumn === column.id || filterColumn === column.id)}
            tabIndex={isActive ? 0 : -1}
            style={cellStyle(view as ViewColumn<unknown>)}
            onClick={(event) => handleHeaderClick(event, column)}
            onPointerDown={(event) => handleHeaderPointerDown(event, view)}
          >
            <span className="ts-dg-header-label" id={`${base}-label`}>
              {column.header}
            </span>
            {item ? (
              <span className="ts-dg-sort">
                <Icon
                  name={item.direction === "ascending" ? "arrowUp" : "arrowDown"}
                  strokeWidth={2.75}
                />
                {multiSort && level !== undefined ? (
                  <span className="ts-dg-sort-level" id={`${base}-sort`}>
                    <span aria-hidden="true">{level + 1}</span>
                    <VisuallyHidden>, {labels.sortLevel(level + 1)}</VisuallyHidden>
                  </span>
                ) : null}
              </span>
            ) : null}
            {filtered ? (
              <>
                <VisuallyHidden id={`${base}-filtered`}>, {labels.filtered}</VisuallyHidden>
                <button
                  type="button"
                  className="ts-dg-header-filter"
                  aria-label={labels.editFilter(title)}
                  tabIndex={-1}
                  onClick={() => setFilterColumn(column.id)}
                >
                  <Icon name="funnel" strokeWidth={1.5} />
                </button>
              </>
            ) : null}
            {columnMenu ? (
              <ColumnMenu
                grid={grid}
                column={column}
                labels={labels}
                open={menuColumn === column.id}
                onOpenChange={(open) => setMenuColumn(open ? column.id : null)}
                filterable={filterable}
                resizable={resizable}
                onFilter={() => {
                  setMenuColumn(null);
                  setFilterColumn(column.id);
                }}
                onAutosize={() => {
                  autosize(column.id);
                }}
                onHide={() => {
                  grid.setColumnVisible(column.id, false);
                  focusCell(0, view.col);
                }}
                onRestoreFocus={() => focusHeader(column.id)}
              />
            ) : null}
            {resizable ? (
              <div
                role="separator"
                aria-orientation="vertical"
                aria-label={labels.resizeColumn(title)}
                aria-valuenow={view.width}
                aria-valuemin={column.minWidth ?? DEFAULT_MIN_WIDTH}
                aria-valuemax={column.maxWidth ?? DEFAULT_MAX_WIDTH}
                tabIndex={-1}
                className="ts-dg-resize"
                onPointerDown={(event) => startResize(event, view)}
                onDoubleClick={(event) => {
                  event.stopPropagation();
                  autosize(column.id);
                }}
                onKeyDown={(event) => resizeByKeyboard(event, view)}
              />
            ) : null}
          </div>
        </Popover.Anchor>
        {filterable ? (
          <Popover.Content
            className="ts-dg-filter-popover"
            aria-label={labels.filterTitle(title)}
            side="bottom"
            align={getColumnAlign(column) === "end" ? "end" : "start"}
            sideOffset={4}
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              focusHeader(column.id);
            }}
          >
            <ColumnFilterPanel
              grid={grid}
              column={column}
              labels={labels}
              locale={locale}
              onDone={() => setFilterColumn(null)}
            />
          </Popover.Content>
        ) : null}
      </Popover.Root>
    );
  };

  const groupLabelCell = (
    item: DataGridGroupRow<Row>,
    row: number,
    activeColumn: number,
  ): ReactElement => {
    const column = grid.allColumns.find((candidate) => candidate.id === item.columnId);
    const format = new Intl.NumberFormat(locale);
    const first = item.rows[0];
    const text =
      column !== undefined && first !== undefined
        ? formatCellValue(column, first)
        : item.value === null || item.value === undefined
          ? ""
          : String(item.value);
    const content = column?.groupLabel
      ? column.groupLabel({ value: item.value, count: item.rows.length, rows: item.rows })
      : text;
    return (
      <div
        role="gridcell"
        aria-colindex={1}
        aria-colspan={labelSpan}
        className="ts-dg-cell ts-dg-group-label"
        data-cell={`${row}:0`}
        data-clip={flag(clipLabel)}
        tabIndex={activeColumn >= 0 && activeColumn < labelSpan ? 0 : -1}
        style={{
          insetInlineStart: 0,
          inlineSize: labelWidth,
          paddingInlineStart: `calc(var(--ts-space-1) + var(--ts-space-4) * ${item.depth})`,
        }}
      >
        <button
          type="button"
          className="ts-dg-group-toggle"
          aria-label={item.expanded ? labels.collapseGroup(text) : labels.expandGroup(text)}
          aria-expanded={item.expanded}
          tabIndex={-1}
          onClick={() => grid.toggleGroup(item.key)}
        >
          <Icon name="chevronRight" />
        </button>
        <span className="ts-dg-group-value">{content}</span>
        <span className="ts-dg-group-count">
          {labels.groupCount(format.format(item.rows.length))}
        </span>
      </div>
    );
  };

  const renderSpanRow = (
    key: string,
    row: number,
    ariaRowIndex: number,
    top: number | null,
    values: Readonly<Record<string, unknown>>,
    rows: readonly Row[],
    label: ReactElement,
    extra: HTMLAttributes<HTMLDivElement> & Record<string, unknown>,
  ) => {
    const activeColumn = activeRow === row ? activeCol : -1;
    const centerViews = renderColumns.center.filter((view) => view.col >= labelSpan);
    const renderAggregate = (view: ViewColumn<Row>) => (
      <AggregateCell
        key={view.column.id}
        view={view}
        row={row}
        value={values[view.column.id]}
        rows={rows}
        labels={labels}
        locale={locale}
        active={activeColumn === view.col}
      />
    );
    return (
      <div
        key={key}
        role="row"
        aria-rowindex={ariaRowIndex}
        {...extra}
        style={top === null ? undefined : { transform: `translateY(${top}px)` }}
      >
        {centerFirst > 0 ? (
          <>
            <div
              role="presentation"
              className="ts-dg-zone"
              data-zone="start"
              data-pinned={flag(layout.start.columns.length > 0)}
              style={{ inlineSize: startWidth }}
            >
              {label}
            </div>
            <div
              role="presentation"
              className="ts-dg-zone"
              data-zone="center"
              style={{ minInlineSize: centerWidth }}
            >
              {centerViews.map(renderAggregate)}
            </div>
          </>
        ) : (
          <div
            role="presentation"
            className="ts-dg-zone"
            data-zone="center"
            style={{ minInlineSize: centerWidth }}
          >
            {label}
            {centerViews.map(renderAggregate)}
          </div>
        )}
        {endWidth > 0 ? (
          <div
            role="presentation"
            className="ts-dg-zone"
            data-zone="end"
            data-pinned=""
            style={{ inlineSize: endWidth }}
          >
            {renderColumns.end.map(renderAggregate)}
          </div>
        ) : null}
      </div>
    );
  };

  const editState = (rowId: RowId): EditState | null => {
    if (editing === null || editing.rowId !== rowId) return null;
    const column = grid.allColumns.find((item) => item.id === editing.columnId);
    const item = displayRows?.find((entry) => entry.kind === "row" && entry.rowId === rowId);
    const rowValue = item?.kind === "row" ? item.row : pageRows[pageRowIds.indexOf(rowId)];
    if (column === undefined || rowValue === undefined) return null;
    const errorId = `${gridId}-edit-error`;
    return {
      columnId: column.id,
      error: editError,
      errorId,
      editor: (
        <CellEditor
          key={`${rowId}:${column.id}`}
          row={rowValue}
          rowId={rowId}
          column={column}
          value={column.accessor?.(rowValue)}
          seed={editSeed}
          label={labels.editCell(getColumnTitle(column), getRowLabel?.(rowValue) ?? rowId)}
          error={editError}
          errorId={errorId}
          locale={locale}
          invalidNumber={labels.invalidNumber}
          onCommit={(value) => {
            setParseError(null);
            if (grid.commitEdit(value)) focusCell(activeRow, activeCol);
          }}
          onCancel={cancelEditing}
          draftRef={draftRef}
        />
      ),
    };
  };

  const sumLabel = (
    <div
      role="rowheader"
      aria-colindex={1}
      aria-colspan={labelSpan}
      className="ts-dg-cell ts-dg-group-label ts-dg-summary-label"
      data-cell={`${rowTotal + 1}:0`}
      data-clip={flag(clipLabel)}
      tabIndex={activeRow === rowTotal + 1 && activeCol < labelSpan ? 0 : -1}
      style={{
        insetInlineStart: 0,
        inlineSize: labelWidth,
      }}
    >
      <span className="ts-dg-aggregate-fn" aria-hidden="true">
        Σ
      </span>
      {labels.summary}
    </div>
  );

  return (
    <div
      ref={frameRef}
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
        role={grid.grouped ? "treegrid" : "grid"}
        aria-rowcount={grid.pageItemCount + 1 + (summaryRow ? 1 : 0)}
        aria-colcount={colCount}
        aria-multiselectable={selectable || undefined}
        aria-busy={loading || undefined}
        className="ts-dg-viewport"
        data-interacting={flag(interacting)}
        data-editing={flag(editing !== null)}
        data-dragging={flag(drag !== null)}
        {...props}
        ref={setViewportRef}
        onKeyDown={handleKeyDown}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onMouseDown={handleMouseDown}
        onDoubleClick={handleDoubleClick}
      >
        <div role="rowgroup" className="ts-dg-head" style={{ inlineSize: totalWidth }}>
          <div role="row" aria-rowindex={1} className="ts-dg-row ts-dg-header-row">
            <Zones
              columns={renderColumns}
              render={renderHeader}
              before={
                selectable ? (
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
                      disabled={grid.pageRowIds.length === 0}
                      inputProps={{
                        "aria-label": grid.paginated ? labels.selectPage : labels.selectAllRows,
                        tabIndex: -1,
                        onMouseDown: (event) => event.preventDefault(),
                      }}
                    />
                  </div>
                ) : null
              }
            />
          </div>
        </div>
        {showError && rowTotal === 0 ? (
          <div role="rowgroup" className="ts-dg-body" data-empty="">
            <div role="row" aria-rowindex={2} className="ts-dg-empty-row">
              <div
                role="gridcell"
                aria-colindex={1}
                aria-colspan={colCount}
                className="ts-dg-empty"
              >
                <div className="ts-empty-state" data-size="sm">
                  <span className="ts-empty-state-icon" data-tone="danger" aria-hidden="true">
                    <Icon name="alert" strokeWidth={1.75} />
                  </span>
                  <span className="ts-empty-state-title" role="alert">
                    {error === true ? labels.error : error}
                  </span>
                  <span className="ts-empty-state-description">{labels.errorDescription}</span>
                  {onRetry ? (
                    <div className="ts-empty-state-actions">
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={onRetry}
                        startIcon={<Icon name="refresh" />}
                      >
                        {labels.retry}
                      </Button>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        ) : showEmpty ? (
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
                    width={`${(viewColumns[position]?.width ?? 160) * (0.4 + ((index + position) % 4) * 0.12)}px`}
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
              const entry = displayRows?.[index];
              if (entry?.kind === "group") {
                const row = index + 1;
                return renderSpanRow(
                  entry.key,
                  row,
                  rowOffset + index + 2,
                  index * rowHeight,
                  entry.aggregates,
                  entry.rows,
                  groupLabelCell(entry, row, activeRow === row ? activeCol : -1),
                  {
                    "aria-level": entry.depth + 1,
                    "aria-expanded": entry.expanded,
                    className: "ts-dg-row ts-dg-group-row",
                    "data-depth": entry.depth,
                    "data-state": entry.expanded ? "open" : "closed",
                  },
                );
              }
              const row = entry?.kind === "row" ? entry.row : pageRows[index];
              const rowId = entry?.kind === "row" ? entry.rowId : pageRowIds[index];
              if (row === undefined || rowId === undefined) return null;
              return (
                <DataGridRow
                  key={rowId}
                  row={row}
                  rowId={rowId}
                  rowIndex={index}
                  ariaRowIndex={rowOffset + index + 2}
                  ariaLevel={entry?.kind === "row" ? entry.depth + 1 : undefined}
                  top={index * rowHeight}
                  selected={selectable && grid.isRowSelected(rowId)}
                  selectable={selectable}
                  columns={renderColumns}
                  activeCol={activeRow === index + 1 ? activeCol : -1}
                  label={labels.selectRow(getRowLabel?.(row) ?? rowId)}
                  onToggle={onToggle}
                  edit={editState(rowId)}
                  savingCells={grid.savingCells}
                  cellErrors={grid.cellErrors}
                  isCellEditable={grid.isCellEditable}
                  readOnlyLabel={labels.readOnly}
                  savingLabel={labels.saving}
                />
              );
            })}
          </div>
        )}
        {summaryRow && !showSkeleton ? (
          <div role="rowgroup" className="ts-dg-foot" style={{ inlineSize: totalWidth }}>
            {renderSpanRow(
              "summary",
              rowTotal + 1,
              grid.pageItemCount + 2,
              null,
              grid.aggregates,
              grid.rows,
              sumLabel,
              { className: "ts-dg-row ts-dg-summary-row" },
            )}
          </div>
        ) : null}
      </div>
      {drag?.indicator !== null && drag !== null ? (
        <>
          <span
            className="ts-dg-drop-indicator"
            aria-hidden="true"
            style={{ insetInlineStart: drag.indicator }}
          />
          <span className="ts-dg-drag-ghost" aria-hidden="true" style={{ left: drag.x }}>
            <Icon name="columns" />
            {drag.label}
          </span>
        </>
      ) : null}
      {resize !== null ? (
        <>
          <span className="ts-dg-resize-guide" aria-hidden="true" style={{ left: resize.x }} />
          <span className="ts-dg-resize-readout" aria-hidden="true" style={{ left: resize.x }}>
            {resize.width} px
          </span>
        </>
      ) : null}
      {showError && rowTotal > 0 ? (
        <div className="ts-dg-error-banner" role="alert">
          <Icon name="alert" />
          <span>{error === true ? labels.errorRefreshing : error}</span>
          {onRetry ? (
            <button type="button" className="ts-dg-loading-cancel" onClick={onRetry}>
              {labels.retry}
            </button>
          ) : null}
        </div>
      ) : loading && rowTotal > 0 ? (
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
      <div ref={announcer} className="ts-dg-announcer" aria-live="polite" aria-atomic="true" />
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
