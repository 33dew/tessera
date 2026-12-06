import type { ReactNode } from "react";
import { compareValues, isEmptyValue } from "../internal/compare.ts";
import type { SortDirection } from "../table.tsx";

export type RowId = string;

/** Kind of data in a column. Sets the default alignment, sort, search and filter. */
export type DataGridColumnType = "text" | "number" | "date" | "enum" | "boolean";

/** What a cell renderer gets. */
export interface DataGridCellContext<Row> {
  row: Row;
  rowId: RowId;
  /** Index in the sorted and filtered rows. */
  rowIndex: number;
  value: unknown;
  column: DataGridColumn<Row>;
  selected: boolean;
}

export interface DataGridColumn<Row> {
  /** Stable ID, used in sort and filter state. */
  id: string;
  header: ReactNode;
  /** Plain-text name for announcements and filter chips. Defaults to `header` when it is a string. */
  title?: string;
  /** The cell's value, used to sort, filter, search and (without `cell`) display. */
  accessor?: (row: Row) => unknown;
  /** Defaults to `text`. Numbers are right-aligned with tabular figures. */
  type?: DataGridColumnType;
  /** Cell content. Defaults to `format(value)`. */
  cell?: (context: DataGridCellContext<Row>) => ReactNode;
  /** Text of a value for display and for the global search. Defaults to `String(value)`. */
  format?: (value: unknown, row: Row) => string;
  /** Width in px. Defaults to 160. */
  width?: number;
  align?: "start" | "center" | "end";
  /** Defaults to `true` when the column has an `accessor` or `compare`. */
  sortable?: boolean;
  /** Custom order. Defaults to comparing values by type. */
  compare?: (a: Row, b: Row) => number;
  /** Include the column in the global search. Defaults to `true` for text and enum columns. */
  searchable?: boolean;
  /** Custom test for this column's filter. Required for `custom` filters. */
  filterFn?: (row: Row, filter: ColumnFilterValue, value: unknown) => boolean;
  /** Render cells as `rowheader`: the column that names the row, such as the order number. */
  rowHeader?: boolean;
  className?: string;

  /** Smallest width in px when resizing. Defaults to 56. */
  minWidth?: number;
  /** Largest width in px when resizing. Defaults to 800. */
  maxWidth?: number;
  /** Show a resize handle on the header. Defaults to `true`. */
  resizable?: boolean;
  /** Let the column be dragged or moved with Ctrl+Shift+← →. Defaults to `true`. */
  reorderable?: boolean;
  /** Initial pin when the grid has no `defaultColumnPinning`. */
  pinned?: ColumnPin;
  /** Offer “Pin to start/end” in the column menu. Defaults to `true`. */
  pinnable?: boolean;
  /** Hidden until shown from the column menu or the Columns menu. */
  hidden?: boolean;
  /** Offer “Hide column”. Defaults to `true` unless the column is a `rowHeader`. */
  hideable?: boolean;

  /** Offer “Group by” in the column menu. Defaults to `true` for text, enum, date and boolean columns. */
  groupable?: boolean;
  /** Content of a group row for this column, such as a status badge. Defaults to the formatted value. */
  groupLabel?: (context: DataGridGroupLabelContext<Row>) => ReactNode;
  /** Summary of the column in group rows and the aggregate row. */
  aggregate?: DataGridAggregation | ((values: unknown[], rows: readonly Row[]) => unknown);
  /** Text of an aggregate. Defaults to `format` for sum, average, min and max, and a number otherwise. */
  formatAggregate?: (value: unknown, aggregation: DataGridAggregation | "custom") => string;

  /** Known values for the set filter and the select editor, such as every status. Cells, CSV and filter chips show their labels. */
  options?: readonly DataGridOption[];
  /** Show a filter popover in the column menu. Defaults to `true` when the column has an `accessor`. */
  filterable?: boolean;

  /** Let the cell be edited with Enter, F2 or typing. A function decides per row. */
  editable?: boolean | ((row: Row) => boolean);
  /** The editor. Defaults to the column type: text, number, date, or select for enum columns with `options`. */
  editor?: DataGridEditorKind | ((context: DataGridEditorContext<Row>) => ReactNode);
  /** Checks a new value before it is committed. Return the message to show, or nothing. */
  validate?: (value: unknown, row: Row) => string | null | undefined;

  /** Value written to CSV. Defaults to the raw number, an ISO date, or the formatted text. */
  exportValue?: (row: Row) => unknown;
}

/** Where a column is pinned: the inline start (left in LTR) or end. */
export type ColumnPin = "start" | "end";

/**
 * Built-in summaries for group rows and the summary row. `sum`, `avg`, `min` and `max` skip empty
 * values; `count` counts rows and `distinct` counts different non-empty values.
 */
export type DataGridAggregation = "sum" | "avg" | "min" | "max" | "count" | "distinct";

/** A known value of a column, for filters and the select editor. */
export interface DataGridOption {
  value: unknown;
  label: string;
}

export type DataGridEditorKind = "text" | "number" | "date" | "select";

export interface DataGridGroupLabelContext<Row> {
  value: unknown;
  count: number;
  rows: readonly Row[];
}

/** What a custom editor gets. Call `commit` with the new value or `cancel` to keep the old one. */
export interface DataGridEditorContext<Row> {
  row: Row;
  rowId: RowId;
  column: DataGridColumn<Row>;
  value: unknown;
  /** Message from `validate` or a rejected save, shown under the cell. */
  error: string | null;
  commit: (value: unknown) => void;
  cancel: () => void;
  /** Spread on the editor's input: accessible name, `aria-invalid`, `aria-describedby` and focus. */
  inputProps: {
    "aria-label": string;
    "aria-invalid": boolean | undefined;
    "aria-describedby": string | undefined;
    autoFocus: boolean;
  };
}

/**
 * A column filter. The shape matches the filter popovers: text with an operator, a numeric or
 * date range, a set of allowed (or excluded) values, or a custom value for `filterFn`.
 */
export type ColumnFilterValue =
  | {
      type: "text";
      operator?: "contains" | "equals" | "startsWith" | "endsWith" | "notContains";
      value: string;
    }
  | { type: "range"; min?: unknown; max?: unknown }
  | { type: "set"; values: readonly unknown[]; exclude?: boolean }
  | { type: "custom"; value: unknown };

export interface ColumnFilter {
  id: string;
  value: ColumnFilterValue;
}

export interface DataGridSortItem {
  columnId: string;
  direction: SortDirection;
}

export type DataGridSort = readonly DataGridSortItem[];

/**
 * Which rows are selected. `include` lists the selected IDs; `exclude` means every row that
 * matches the filters except the listed IDs, so “select all 100 000” stays cheap and works with
 * server-side data.
 */
export interface RowSelection {
  mode: "include" | "exclude";
  ids: ReadonlySet<RowId>;
}

export const emptySelection: RowSelection = { mode: "include", ids: new Set() };

export interface PaginationState {
  /** 0-based page. */
  pageIndex: number;
  pageSize: number;
}

/** Plain-text title of a column. */
export function getColumnTitle<Row>(column: DataGridColumn<Row>): string {
  if (column.title !== undefined) return column.title;
  return typeof column.header === "string" ? column.header : column.id;
}

export function getColumnAlign<Row>(column: DataGridColumn<Row>): "start" | "center" | "end" {
  return column.align ?? (column.type === "number" ? "end" : "start");
}

export function isColumnSortable<Row>(column: DataGridColumn<Row>): boolean {
  return column.sortable ?? (column.accessor !== undefined || column.compare !== undefined);
}

export function formatCellValue<Row>(column: DataGridColumn<Row>, row: Row): string {
  const value = column.accessor?.(row);
  if (column.format) return column.format(value, row);
  if (value === null || value === undefined) return "";
  const option = column.options?.find((candidate) => Object.is(candidate.value, value));
  if (option !== undefined) return option.label;
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

/**
 * The next sort after a header click. A plain click sorts by the column alone and cycles
 * ascending → descending → none; with `multi` (Shift+click) it adds the column as the next level,
 * flips it, then removes it.
 */
export function toggleSort(sort: DataGridSort, columnId: string, multi = false): DataGridSort {
  const index = sort.findIndex((item) => item.columnId === columnId);
  const current = sort[index];
  if (!multi) {
    if (current === undefined || sort.length > 1) return [{ columnId, direction: "ascending" }];
    return current.direction === "ascending" ? [{ columnId, direction: "descending" }] : [];
  }
  if (current === undefined) return [...sort, { columnId, direction: "ascending" }];
  if (current.direction === "ascending") {
    return sort.map((item, position) =>
      position === index ? { columnId, direction: "descending" } : item,
    );
  }
  return sort.filter((_, position) => position !== index);
}

type SortComparator<Row> =
  | ((a: Row, b: Row) => number)
  | { accessor: (row: Row) => unknown; sign: number; type: DataGridColumnType | undefined };

export function compareByType(
  type: DataGridColumnType | undefined,
  a: unknown,
  b: unknown,
): number {
  if (type === "number") {
    const left = typeof a === "number" ? a : Number.NaN;
    const right = typeof b === "number" ? b : Number.NaN;
    if (Number.isNaN(left) || Number.isNaN(right)) return compareValues(a, b);
    return left - right;
  }
  return compareValues(a, b);
}

/** Sorts rows by several columns; ties keep their original order. Returns `rows` when unsorted. */
export function sortRows<Row>(
  rows: readonly Row[],
  columns: readonly DataGridColumn<Row>[],
  sort: DataGridSort,
): readonly Row[] {
  const comparators: SortComparator<Row>[] = sort.flatMap((item): SortComparator<Row>[] => {
    const column = columns.find((candidate) => candidate.id === item.columnId);
    if (column === undefined || !isColumnSortable(column)) return [];
    const sign = item.direction === "ascending" ? 1 : -1;
    if (column.compare) {
      const compare = column.compare;
      return [(a: Row, b: Row) => compare(a, b) * sign];
    }
    const accessor = column.accessor;
    if (accessor === undefined) return [];
    return [{ accessor, sign, type: column.type }];
  });
  if (comparators.length === 0) return rows;
  const keyed = rows.map((row, index) => ({
    row,
    index,
    keys: comparators.map((comparator) =>
      typeof comparator === "function" ? undefined : comparator.accessor(row),
    ),
  }));
  keyed.sort((a, b) => {
    for (let level = 0; level < comparators.length; level += 1) {
      const comparator = comparators[level];
      if (comparator === undefined) continue;
      let result: number;
      if (typeof comparator === "function") result = comparator(a.row, b.row);
      else {
        const left = a.keys[level];
        const right = b.keys[level];
        const leftEmpty = isEmptyValue(left);
        const rightEmpty = isEmptyValue(right);
        result =
          leftEmpty || rightEmpty
            ? Number(leftEmpty) - Number(rightEmpty)
            : compareByType(comparator.type, left, right) * comparator.sign;
      }
      if (result !== 0) return result;
    }
    return a.index - b.index;
  });
  return keyed.map((item) => item.row);
}

const foldMap: Record<string, string> = {
  ł: "l",
  ø: "o",
  đ: "d",
  ħ: "h",
  ı: "i",
  ß: "ss",
  æ: "ae",
  œ: "oe",
};

const fold = (text: string) =>
  text
    .toLocaleLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[łøđħıßæœ]/g, (char) => foldMap[char] ?? char);

/** Whether a value passes a column filter. Empty filters pass everything. */
export function matchesFilter(value: unknown, filter: ColumnFilterValue): boolean {
  switch (filter.type) {
    case "text": {
      const needle = fold(filter.value.trim());
      if (needle === "") return true;
      const haystack = fold(value === null || value === undefined ? "" : String(value));
      switch (filter.operator ?? "contains") {
        case "equals":
          return haystack === needle;
        case "startsWith":
          return haystack.startsWith(needle);
        case "endsWith":
          return haystack.endsWith(needle);
        case "notContains":
          return !haystack.includes(needle);
        default:
          return haystack.includes(needle);
      }
    }
    case "range": {
      if (value === null || value === undefined || value === "") {
        return filter.min === undefined && filter.max === undefined;
      }
      if (filter.min !== undefined && compareValues(value, filter.min) < 0) return false;
      if (filter.max !== undefined && compareValues(value, filter.max) > 0) return false;
      return true;
    }
    case "set": {
      if (filter.values.length === 0) return true;
      const included = filter.values.includes(value);
      return filter.exclude ? !included : included;
    }
    default:
      return true;
  }
}

/** Whether a filter has no effect, so it can be dropped from the state. */
export function isFilterEmpty(filter: ColumnFilterValue): boolean {
  switch (filter.type) {
    case "text":
      return filter.value.trim() === "";
    case "range":
      return filter.min === undefined && filter.max === undefined;
    case "set":
      return filter.values.length === 0;
    default:
      return filter.value === undefined || filter.value === null;
  }
}

export interface FilterRowsOptions {
  globalFilter: string;
  columnFilters: readonly ColumnFilter[];
}

/**
 * Keeps the rows that match every column filter and, when `globalFilter` is set, contain each of
 * its words in some searchable column (ignoring case and diacritics).
 */
export function filterRows<Row>(
  rows: readonly Row[],
  columns: readonly DataGridColumn<Row>[],
  { globalFilter, columnFilters }: FilterRowsOptions,
): readonly Row[] {
  const words = fold(globalFilter).split(/\s+/).filter(Boolean);
  const active = columnFilters.flatMap((filter) => {
    const column = columns.find((candidate) => candidate.id === filter.id);
    if (column === undefined || isFilterEmpty(filter.value)) return [];
    return [{ column, filter: filter.value }];
  });
  const searchable = columns.filter(
    (column) =>
      column.accessor !== undefined &&
      (column.searchable ??
        (column.type === undefined || column.type === "text" || column.type === "enum")),
  );
  if (words.length === 0 && active.length === 0) return rows;
  return rows.filter((row) => {
    for (const { column, filter } of active) {
      const value = column.accessor?.(row);
      const passes = column.filterFn
        ? column.filterFn(row, filter, value)
        : matchesFilter(value, filter);
      if (!passes) return false;
    }
    if (words.length === 0) return true;
    const text = fold(searchable.map((column) => formatCellValue(column, row)).join(" "));
    return words.every((word) => text.includes(word));
  });
}

/** Sets, replaces or (with `undefined` or an empty value) removes one column's filter. */
export function setColumnFilter(
  filters: readonly ColumnFilter[],
  id: string,
  value: ColumnFilterValue | undefined,
): ColumnFilter[] {
  const rest = filters.filter((filter) => filter.id !== id);
  if (value === undefined || isFilterEmpty(value)) return rest;
  const index = filters.findIndex((filter) => filter.id === id);
  const next = [...rest];
  next.splice(index === -1 ? next.length : index, 0, { id, value });
  return next;
}

export function isRowSelected(selection: RowSelection, id: RowId): boolean {
  return selection.mode === "include" ? selection.ids.has(id) : !selection.ids.has(id);
}

/** Number of selected rows out of `rowCount` rows that match the filters. */
export function getSelectedCount(
  selection: RowSelection,
  rowCount: number,
  rowIds?: readonly RowId[],
): number {
  if (selection.mode === "include") {
    if (rowIds === undefined) return selection.ids.size;
    let count = 0;
    for (const id of rowIds) if (selection.ids.has(id)) count += 1;
    return count;
  }
  if (rowIds === undefined) return Math.max(0, rowCount - selection.ids.size);
  let excluded = 0;
  for (const id of rowIds) if (selection.ids.has(id)) excluded += 1;
  return rowIds.length - excluded;
}

/** The IDs of the selected rows among `rowIds`. */
export function getSelectedIds(selection: RowSelection, rowIds: readonly RowId[]): RowId[] {
  return rowIds.filter((id) => isRowSelected(selection, id));
}

/** Selects or deselects the given rows, keeping the selection's mode. */
export function setRowsSelected(
  selection: RowSelection,
  ids: Iterable<RowId>,
  selected: boolean,
): RowSelection {
  const next = new Set(selection.ids);
  const add = selection.mode === "include" ? selected : !selected;
  for (const id of ids) {
    if (add) next.add(id);
    else next.delete(id);
  }
  return { mode: selection.mode, ids: next };
}

/** Selects every row that matches the filters, including those on other pages or not loaded. */
export function selectAllRows(): RowSelection {
  return { mode: "exclude", ids: new Set() };
}

/** Whether all, some or none of `rowIds` are selected, for a header checkbox. */
export function getSelectionState(
  selection: RowSelection,
  rowIds: readonly RowId[],
): boolean | "indeterminate" {
  if (rowIds.length === 0) return false;
  let selected = 0;
  for (const id of rowIds) if (isRowSelected(selection, id)) selected += 1;
  if (selected === 0) return false;
  return selected === rowIds.length ? true : "indeterminate";
}

/** Texts used to describe the sort in words. */
export interface SortDescriptionLabels {
  ascending: string;
  descending: string;
  sortedBy: (parts: string) => string;
  thenBy: string;
  unsorted: string;
}

/** The sort in words, such as “Sorted by Status ascending, then Total descending”. */
export function describeSort<Row>(
  sort: DataGridSort,
  columns: readonly DataGridColumn<Row>[],
  labels: SortDescriptionLabels,
): string {
  const parts = sort.flatMap((item) => {
    const column = columns.find((candidate) => candidate.id === item.columnId);
    if (column === undefined) return [];
    return [`${getColumnTitle(column)} ${labels[item.direction]}`];
  });
  if (parts.length === 0) return labels.unsorted;
  return labels.sortedBy(parts.join(`, ${labels.thenBy} `));
}

/** The editor a column uses, or `null` when it has none it can use. */
export function getEditorKind<Row>(
  column: DataGridColumn<Row>,
): DataGridEditorKind | "custom" | null {
  if (typeof column.editor === "function") return "custom";
  if (column.editor !== undefined) return column.editor;
  switch (column.type) {
    case "number":
      return "number";
    case "date":
      return "date";
    case "enum":
    case "boolean":
      return column.options === undefined ? null : "select";
    default:
      return "text";
  }
}
