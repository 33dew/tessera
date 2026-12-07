"use client";

import { useControllableState } from "@tesseraui/core";
import { useCallback, useMemo, useRef, useState } from "react";
import {
  type ColumnLayout,
  type ColumnPinning,
  type ColumnVisibility,
  type ColumnWidths,
  getColumnLayout,
  getColumnPin,
  getDefaultPinning,
  getDefaultVisibility,
  moveColumn as moveColumnInOrder,
  orderColumns,
  setColumnPin as setColumnPinState,
} from "./columns.ts";
import { type CsvOptions, downloadCsv, toCsv } from "./csv.ts";
import {
  allExpanded,
  computeAggregates,
  type DataGridDisplayRow,
  type ExpandedState,
  groupRows,
  isGroupExpanded,
  setGroupExpanded,
} from "./grouping.ts";
import {
  type ColumnFilter,
  type ColumnFilterValue,
  type ColumnPin,
  type DataGridColumn,
  type DataGridSort,
  emptySelection,
  filterRows,
  getEditorKind,
  getSelectedCount,
  getSelectedIds,
  getSelectionState,
  isRowSelected,
  type PaginationState,
  type RowId,
  type RowSelection,
  selectAllRows,
  setColumnFilter as setColumnFilterValue,
  setRowsSelected,
  sortRows,
  toggleSort as toggleSortState,
} from "./model.ts";

export interface UseDataGridOptions<Row> {
  columns: readonly DataGridColumn<Row>[];
  rows: readonly Row[];
  /** Stable row ID, used for keys and selection. Defaults to the row's index. */
  getRowId?: (row: Row, index: number) => RowId;

  sort?: DataGridSort;
  defaultSort?: DataGridSort;
  onSortChange?: (sort: DataGridSort) => void;

  /** Text searched in every searchable column. */
  globalFilter?: string;
  defaultGlobalFilter?: string;
  onGlobalFilterChange?: (value: string) => void;

  columnFilters?: readonly ColumnFilter[];
  defaultColumnFilters?: readonly ColumnFilter[];
  onColumnFiltersChange?: (filters: readonly ColumnFilter[]) => void;

  rowSelection?: RowSelection;
  defaultRowSelection?: RowSelection;
  onRowSelectionChange?: (selection: RowSelection) => void;

  /**
   * Page through the rows. Without it every row is in one virtualised list and the footer says
   * how many rows there are.
   */
  paginated?: boolean;
  pagination?: PaginationState;
  defaultPagination?: PaginationState;
  onPaginationChange?: (pagination: PaginationState) => void;

  /** `rows` are already sorted (for example by a server); only report sort changes. */
  manualSorting?: boolean;
  /** `rows` are already filtered; only report filter changes. */
  manualFiltering?: boolean;
  /** `rows` are already the current page; only report page changes. Needs `rowCount`. */
  manualPagination?: boolean;
  /** Total number of rows that match the filters, when the server knows more than `rows`. */
  rowCount?: number;

  /** Column IDs in display order. IDs left out keep their place after the listed ones. */
  columnOrder?: readonly string[];
  defaultColumnOrder?: readonly string[];
  onColumnOrderChange?: (order: readonly string[]) => void;

  /** Widths in px set by resizing. Columns not listed use their `width`. */
  columnWidths?: ColumnWidths;
  defaultColumnWidths?: ColumnWidths;
  onColumnWidthsChange?: (widths: ColumnWidths) => void;

  /** Columns pinned to the start and end edges. Defaults to the columns' `pinned` props. */
  columnPinning?: ColumnPinning;
  defaultColumnPinning?: ColumnPinning;
  onColumnPinningChange?: (pinning: ColumnPinning) => void;

  /** Hidden columns are `false`. Defaults to the columns' `hidden` props. */
  columnVisibility?: ColumnVisibility;
  defaultColumnVisibility?: ColumnVisibility;
  onColumnVisibilityChange?: (visibility: ColumnVisibility) => void;

  /** Column IDs to group rows by, outermost first. */
  grouping?: readonly string[];
  defaultGrouping?: readonly string[];
  onGroupingChange?: (grouping: readonly string[]) => void;

  /** Which groups are open. Defaults to all of them. */
  expanded?: ExpandedState;
  defaultExpanded?: ExpandedState;
  onExpandedChange?: (expanded: ExpandedState) => void;

  /**
   * Called when an edited cell is committed with a valid value. Update `rows` here. Return a
   * promise to show the cell as saving; a rejection marks the cell invalid with the error message.
   */
  onCellEditCommit?: (edit: DataGridCellEdit<Row>) => void | Promise<void>;
}

/** A committed cell edit. */
export interface DataGridCellEdit<Row> {
  row: Row;
  rowId: RowId;
  columnId: string;
  value: unknown;
  previousValue: unknown;
}

export interface DataGridEditingCell {
  rowId: RowId;
  columnId: string;
}

/** Which rows to export: the current view (filters and sort, every page), all rows, the selection or the page. */
export type DataGridExportScope = "view" | "all" | "selected" | "page";

export interface DataGridExportOptions extends CsvOptions {
  /** File name. Defaults to `export.csv`. */
  filename?: string;
}

/** Key of a cell in `savingCells` and `cellErrors`. */
export const getCellKey = (rowId: RowId, columnId: string): string => `${rowId}\u001f${columnId}`;

export interface DataGridInstance<Row> {
  /** Visible columns in display order: pinned to the start, the rest, pinned to the end. */
  columns: readonly DataGridColumn<Row>[];
  /** Every column as passed in, hidden ones included. */
  allColumns: readonly DataGridColumn<Row>[];
  /** Visible columns split into pin zones with their widths and offsets. */
  layout: ColumnLayout<Row>;
  /** Rows after filtering and sorting, across all pages. */
  rows: readonly Row[];
  /** IDs of `rows`, in the same order. */
  rowIds: readonly RowId[];
  /** Rows of the current page, or all rows when not paginated. */
  pageRows: readonly Row[];
  pageRowIds: readonly RowId[];
  /** Index of the first page row in `rows`; 0 with `manualPagination`, where `rows` is the page. */
  pageOffset: number;
  /** Position of the first page row among all matching rows, also with `manualPagination`. */
  rowOffset: number;
  /** Rows that match the filters, on all pages. */
  rowCount: number;
  /** Rows before filtering. */
  totalRowCount: number;
  getRowId: (row: Row, index: number) => RowId;

  sort: DataGridSort;
  setSort: (sort: DataGridSort) => void;
  /** Plain click cycles one column; `multi` (Shift+click) adds a level. */
  toggleSort: (columnId: string, multi?: boolean) => void;

  globalFilter: string;
  setGlobalFilter: (value: string) => void;
  columnFilters: readonly ColumnFilter[];
  setColumnFilters: (filters: readonly ColumnFilter[]) => void;
  setColumnFilter: (columnId: string, value: ColumnFilterValue | undefined) => void;
  /** Clears the search and every column filter. */
  clearFilters: () => void;
  /** Whether the search or a column filter is active. */
  filtered: boolean;

  rowSelection: RowSelection;
  setRowSelection: (selection: RowSelection) => void;
  isRowSelected: (id: RowId) => boolean;
  /**
   * Toggles a row. With `range` it selects or clears every row between the last toggled row and
   * this one, like Shift+click in a file list.
   */
  toggleRow: (id: RowId, options?: { range?: boolean; selected?: boolean }) => void;
  /** Selects or clears the current page (or every loaded row when not paginated). */
  togglePage: () => void;
  /** Selects every row that matches the filters, including other pages. */
  selectAll: () => void;
  clearSelection: () => void;
  selectedCount: number;
  /** Whether every row that matches the filters is selected. */
  allSelected: boolean;
  /** Header checkbox state for the current page. */
  pageSelectionState: boolean | "indeterminate";
  /** IDs of selected rows among the loaded rows. */
  getSelectedRowIds: () => RowId[];

  paginated: boolean;
  pagination: PaginationState;
  setPagination: (pagination: PaginationState) => void;
  pageCount: number;
  /** Number of items being paged: rows, or group and data rows while grouping. */
  pageItemCount: number;

  columnOrder: readonly string[];
  setColumnOrder: (order: readonly string[]) => void;
  /** Moves a column before or after another one. */
  moveColumn: (id: string, targetId: string, place: "before" | "after") => void;
  columnWidths: ColumnWidths;
  setColumnWidths: (widths: ColumnWidths) => void;
  setColumnWidth: (id: string, width: number) => void;
  columnPinning: ColumnPinning;
  setColumnPinning: (pinning: ColumnPinning) => void;
  getColumnPin: (id: string) => ColumnPin | null;
  /** Pins a column to an edge, or unpins it with `null`. */
  setColumnPin: (id: string, pin: ColumnPin | null) => void;
  columnVisibility: ColumnVisibility;
  setColumnVisibility: (visibility: ColumnVisibility) => void;
  setColumnVisible: (id: string, visible: boolean) => void;

  grouping: readonly string[];
  setGrouping: (grouping: readonly string[]) => void;
  /** Whether rows are grouped by at least one column. */
  grouped: boolean;
  expanded: ExpandedState;
  setExpanded: (expanded: ExpandedState) => void;
  /** Opens or closes a group; without `expanded` it toggles. */
  toggleGroup: (key: string, expanded?: boolean) => void;
  /** Group and data rows of the current page while grouping, or `null` without grouping (use `pageRows`). */
  displayRows: readonly DataGridDisplayRow<Row>[] | null;
  /** Aggregates of all matching rows, by column ID, for columns with `aggregate`. */
  aggregates: Readonly<Record<string, unknown>>;

  /** The cell being edited. */
  editing: DataGridEditingCell | null;
  /** Message from `validate` for the edited cell. */
  editError: string | null;
  isCellEditable: (row: Row, column: DataGridColumn<Row>) => boolean;
  /** Starts editing a cell when it is editable. Returns whether it started. */
  startEditing: (rowId: RowId, columnId: string) => boolean;
  /** Validates and commits the edited cell. Resolves to `false` when `validate` rejects the value. */
  commitEdit: (value: unknown) => boolean;
  cancelEdit: () => void;
  /** Cells whose `onCellEditCommit` promise is pending, by `getCellKey`. */
  savingCells: ReadonlySet<string>;
  /** Cells whose save was rejected, with the message, by `getCellKey`. */
  cellErrors: ReadonlyMap<string, string>;

  /**
   * How many rows would match with these column filters and the current search, for previews in
   * filter popovers. `null` with `manualFiltering`, where only the server knows.
   */
  countMatches: (filters: readonly ColumnFilter[]) => number | null;
  /** Values of a column across all rows before filtering, for facets. Empty with `manualFiltering`. */
  getColumnValues: (columnId: string) => unknown[];
  /** Rows before filtering, for facets that need the row (such as `format`). Empty with `manualFiltering`. */
  sourceRows: readonly Row[];

  /** Rows for an export scope. With `manual*` options only loaded rows are known. */
  getExportRows: (scope: DataGridExportScope) => readonly Row[];
  /** How many rows `getExportRows(scope)` returns, without sorting them. */
  getExportRowCount: (scope: DataGridExportScope) => number;
  /** CSV of the visible columns, in display order, for an export scope. */
  getCsv: (scope: DataGridExportScope, options?: CsvOptions) => string;
  /** Downloads `getCsv(scope)` as a file. */
  exportCsv: (scope: DataGridExportScope, options?: DataGridExportOptions) => void;
}

const defaultPagination: PaginationState = { pageIndex: 0, pageSize: 50 };
const noFilters: readonly ColumnFilter[] = [];
const noIds: readonly string[] = [];
const noRows: readonly never[] = [];
const noWidths: ColumnWidths = {};
const noCells: ReadonlySet<string> = new Set();
const noErrors: ReadonlyMap<string, string> = new Map();
const noSort: DataGridSort = [];
const indexId = (_row: unknown, index: number) => String(index);

/**
 * The headless DataGrid: sorting by several columns, a global search and per-column filters,
 * selection with Shift ranges and “select all”, and pagination. Every piece of state is
 * controlled or uncontrolled, and `manual*` hands it to a server. Render it with `DataGridView`
 * or your own markup.
 *
 * @example
 * const grid = useDataGrid({ columns, rows: orders, getRowId: (order) => order.id });
 * <DataGridView grid={grid} aria-label="Orders" />
 */
export function useDataGrid<Row>(options: UseDataGridOptions<Row>): DataGridInstance<Row> {
  const {
    columns,
    rows: inputRows,
    getRowId = indexId,
    manualSorting = false,
    manualFiltering = false,
    manualPagination = false,
    paginated = false,
  } = options;

  const [sort, setSort] = useControllableState<DataGridSort>({
    value: options.sort,
    defaultValue: options.defaultSort ?? noSort,
    onChange: options.onSortChange,
  });
  const [globalFilter, setGlobalFilterState] = useControllableState<string>({
    value: options.globalFilter,
    defaultValue: options.defaultGlobalFilter ?? "",
    onChange: options.onGlobalFilterChange,
  });
  const [columnFilters, setColumnFiltersState] = useControllableState<readonly ColumnFilter[]>({
    value: options.columnFilters,
    defaultValue: options.defaultColumnFilters ?? noFilters,
    onChange: options.onColumnFiltersChange,
  });
  const [rowSelection, setRowSelection] = useControllableState<RowSelection>({
    value: options.rowSelection,
    defaultValue: options.defaultRowSelection ?? emptySelection,
    onChange: options.onRowSelectionChange,
  });
  const [pagination, setPaginationState] = useControllableState<PaginationState>({
    value: options.pagination,
    defaultValue: options.defaultPagination ?? defaultPagination,
    onChange: options.onPaginationChange,
  });

  const [columnOrder, setColumnOrder] = useControllableState<readonly string[]>({
    value: options.columnOrder,
    defaultValue: options.defaultColumnOrder ?? noIds,
    onChange: options.onColumnOrderChange,
  });
  const [columnWidths, setColumnWidths] = useControllableState<ColumnWidths>({
    value: options.columnWidths,
    defaultValue: options.defaultColumnWidths ?? noWidths,
    onChange: options.onColumnWidthsChange,
  });
  const [columnPinning, setColumnPinning] = useControllableState<ColumnPinning>({
    value: options.columnPinning,
    defaultValue: options.defaultColumnPinning ?? getDefaultPinning(columns),
    onChange: options.onColumnPinningChange,
  });
  const [columnVisibility, setColumnVisibility] = useControllableState<ColumnVisibility>({
    value: options.columnVisibility,
    defaultValue: options.defaultColumnVisibility ?? getDefaultVisibility(columns),
    onChange: options.onColumnVisibilityChange,
  });
  const [grouping, setGroupingState] = useControllableState<readonly string[]>({
    value: options.grouping,
    defaultValue: options.defaultGrouping ?? noIds,
    onChange: options.onGroupingChange,
  });
  const [expanded, setExpanded] = useControllableState<ExpandedState>({
    value: options.expanded,
    defaultValue: options.defaultExpanded ?? allExpanded,
    onChange: options.onExpandedChange,
  });

  const layout = useMemo(() => {
    const visible = orderColumns(columns, columnOrder).filter(
      (column) => columnVisibility[column.id] !== false,
    );
    return getColumnLayout(visible, columnPinning, columnWidths);
  }, [columns, columnOrder, columnVisibility, columnPinning, columnWidths]);

  const filteredRows = useMemo(
    () =>
      manualFiltering ? inputRows : filterRows(inputRows, columns, { globalFilter, columnFilters }),
    [manualFiltering, inputRows, columns, globalFilter, columnFilters],
  );
  const rows = useMemo(
    () => (manualSorting ? filteredRows : sortRows(filteredRows, columns, sort)),
    [manualSorting, filteredRows, columns, sort],
  );
  const rowIds = useMemo(() => rows.map(getRowId), [rows, getRowId]);
  const rowCount = options.rowCount ?? rows.length;
  const activeGrouping = useMemo(
    () => grouping.filter((id) => columns.some((column) => column.id === id && column.accessor)),
    [grouping, columns],
  );
  const grouped = activeGrouping.length > 0;
  const allDisplayRows = useMemo(
    () =>
      grouped
        ? groupRows({ rows, rowIds, columns, grouping: activeGrouping, sort, expanded })
        : null,
    [grouped, rows, rowIds, columns, activeGrouping, sort, expanded],
  );
  const pageItemCount =
    allDisplayRows !== null && !manualPagination ? allDisplayRows.length : rowCount;
  const pageSize = Math.max(1, pagination.pageSize);
  const pageCount = paginated ? Math.max(1, Math.ceil(pageItemCount / pageSize)) : 1;
  const pageIndex = paginated ? Math.min(Math.max(0, pagination.pageIndex), pageCount - 1) : 0;
  const rowOffset = paginated ? pageIndex * pageSize : 0;
  const pageOffset = manualPagination ? 0 : rowOffset;
  const slicePage = paginated && !manualPagination;
  const displayRows = useMemo(
    () =>
      allDisplayRows === null
        ? null
        : slicePage
          ? allDisplayRows.slice(pageOffset, pageOffset + pageSize)
          : allDisplayRows,
    [allDisplayRows, slicePage, pageOffset, pageSize],
  );
  const pageRows = useMemo(() => {
    if (displayRows !== null) {
      return displayRows.flatMap((item) => (item.kind === "row" ? [item.row] : []));
    }
    return slicePage ? rows.slice(pageOffset, pageOffset + pageSize) : rows;
  }, [displayRows, slicePage, rows, pageOffset, pageSize]);
  const pageRowIds = useMemo(() => {
    if (displayRows !== null) {
      return displayRows.flatMap((item) => (item.kind === "row" ? [item.rowId] : []));
    }
    return slicePage ? rowIds.slice(pageOffset, pageOffset + pageSize) : rowIds;
  }, [displayRows, slicePage, rowIds, pageOffset, pageSize]);
  const orderedIds = useMemo(
    () =>
      allDisplayRows === null || manualPagination
        ? null
        : allDisplayRows.flatMap((item) => (item.kind === "row" ? [item.rowId] : [])),
    [allDisplayRows, manualPagination],
  );
  const aggregates = useMemo(
    () =>
      columns.some((column) => column.aggregate !== undefined)
        ? computeAggregates(rows, columns)
        : {},
    [rows, columns],
  );

  const setPagination = useCallback(
    (next: PaginationState) => setPaginationState(next),
    [setPaginationState],
  );
  const resetPage = useCallback(() => {
    if (paginated && pagination.pageIndex !== 0) {
      setPaginationState({ pageIndex: 0, pageSize: pagination.pageSize });
    }
  }, [paginated, pagination, setPaginationState]);

  const setGlobalFilter = useCallback(
    (value: string) => {
      setGlobalFilterState(value);
      resetPage();
    },
    [setGlobalFilterState, resetPage],
  );
  const setColumnFilters = useCallback(
    (filters: readonly ColumnFilter[]) => {
      setColumnFiltersState(filters);
      resetPage();
    },
    [setColumnFiltersState, resetPage],
  );

  const anchor = useRef<RowId | null>(null);
  const selectionRef = useRef(rowSelection);
  selectionRef.current = rowSelection;

  const loadedIds = manualPagination ? pageRowIds : rowIds;
  const rangeIds = orderedIds ?? loadedIds;
  const selectedCount = getSelectedCount(
    rowSelection,
    rowCount,
    manualPagination || (manualFiltering && options.rowCount !== undefined) ? undefined : loadedIds,
  );

  const toggleRow = useCallback(
    (id: RowId, { range = false, selected }: { range?: boolean; selected?: boolean } = {}) => {
      const current = selectionRef.current;
      const select = selected ?? !isRowSelected(current, id);
      const to = rangeIds.indexOf(id);
      const from = anchor.current === null ? -1 : rangeIds.indexOf(anchor.current);
      const ids =
        range && from !== -1 && to !== -1
          ? rangeIds.slice(Math.min(from, to), Math.max(from, to) + 1)
          : [id];
      anchor.current = id;
      setRowSelection(setRowsSelected(current, ids, select));
    },
    [rangeIds, setRowSelection],
  );

  const pageSelectionState = getSelectionState(rowSelection, pageRowIds);

  const [editing, setEditing] = useState<DataGridEditingCell | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [savingCells, setSavingCells] = useState<ReadonlySet<string>>(noCells);
  const [cellErrors, setCellErrors] = useState<ReadonlyMap<string, string>>(noErrors);
  const editingRef = useRef(editing);
  editingRef.current = editing;
  const saveTokens = useRef(new Map<string, number>());
  const latest = useRef({ rows, rowIds, columns, onCommit: options.onCellEditCommit });
  latest.current = { rows, rowIds, columns, onCommit: options.onCellEditCommit };

  const isCellEditable = useCallback((row: Row, column: DataGridColumn<Row>) => {
    const editable = column.editable;
    if (editable === undefined || editable === false || column.accessor === undefined) return false;
    if (getEditorKind(column) === null) return false;
    return editable === true || editable(row);
  }, []);

  const findRow = (rowId: RowId): Row | undefined => {
    const { rows: current, rowIds: ids } = latest.current;
    const index = ids.indexOf(rowId);
    return index === -1 ? undefined : current[index];
  };

  const startEditing = (rowId: RowId, columnId: string): boolean => {
    const column = latest.current.columns.find((candidate) => candidate.id === columnId);
    const row = findRow(rowId);
    if (column === undefined || row === undefined || !isCellEditable(row, column)) return false;
    editingRef.current = { rowId, columnId };
    setEditing(editingRef.current);
    setEditError(cellErrors.get(getCellKey(rowId, columnId)) ?? null);
    return true;
  };

  const cancelEdit = () => {
    editingRef.current = null;
    setEditing(null);
    setEditError(null);
  };

  const commitEdit = (value: unknown): boolean => {
    const cell = editingRef.current;
    if (cell === null) return false;
    const column = latest.current.columns.find((candidate) => candidate.id === cell.columnId);
    const row = findRow(cell.rowId);
    if (column === undefined || row === undefined) {
      cancelEdit();
      return false;
    }
    const message = column.validate?.(value, row);
    if (message) {
      setEditError(message);
      return false;
    }
    const previousValue = column.accessor?.(row);
    const key = getCellKey(cell.rowId, cell.columnId);
    cancelEdit();
    const same =
      value instanceof Date && previousValue instanceof Date
        ? value.getTime() === previousValue.getTime()
        : Object.is(value, previousValue);
    if (same && !cellErrors.has(key)) return true;
    setCellErrors((current) => {
      if (!current.has(key)) return current;
      const next = new Map(current);
      next.delete(key);
      return next;
    });
    const result = latest.current.onCommit?.({
      row,
      rowId: cell.rowId,
      columnId: cell.columnId,
      value,
      previousValue,
    });
    const token = (saveTokens.current.get(key) ?? 0) + 1;
    saveTokens.current.set(key, token);
    if (result instanceof Promise) {
      setSavingCells((current) => new Set(current).add(key));
      const done = () => {
        if (saveTokens.current.get(key) !== token) return false;
        setSavingCells((current) => {
          const next = new Set(current);
          next.delete(key);
          return next;
        });
        return true;
      };
      result.then(done, (error: unknown) => {
        if (!done()) return;
        const text = error instanceof Error ? error.message : String(error);
        setCellErrors((current) => new Map(current).set(key, text));
      });
    } else {
      setSavingCells((current) => {
        if (!current.has(key)) return current;
        const next = new Set(current);
        next.delete(key);
        return next;
      });
    }
    return true;
  };

  const exportColumns = layout.columns;
  const getExportRows = (scope: DataGridExportScope): readonly Row[] => {
    switch (scope) {
      case "all":
        return manualSorting ? inputRows : sortRows(inputRows, columns, sort);
      case "page":
        return pageRows;
      case "selected": {
        const source = manualPagination ? pageRows : rows;
        const ids = manualPagination ? pageRowIds : rowIds;
        return source.filter((_, index) => isRowSelected(rowSelection, ids[index] as RowId));
      }
      default:
        return rows;
    }
  };
  const getExportRowCount = (scope: DataGridExportScope): number =>
    scope === "all" ? inputRows.length : getExportRows(scope).length;
  const getCsv = (scope: DataGridExportScope, csvOptions?: CsvOptions) =>
    toCsv(getExportRows(scope), exportColumns, csvOptions);

  return {
    columns: layout.columns,
    allColumns: columns,
    layout,
    rows,
    rowIds,
    pageRows,
    pageRowIds,
    pageOffset,
    rowOffset,
    rowCount,
    totalRowCount: manualFiltering ? rowCount : inputRows.length,
    getRowId,
    sort,
    setSort,
    toggleSort: (columnId, multi = false) => setSort(toggleSortState(sort, columnId, multi)),
    globalFilter,
    setGlobalFilter,
    columnFilters,
    setColumnFilters,
    setColumnFilter: (columnId, value) =>
      setColumnFilters(setColumnFilterValue(columnFilters, columnId, value)),
    clearFilters: () => {
      setGlobalFilterState("");
      setColumnFiltersState(noFilters);
      resetPage();
    },
    filtered: globalFilter.trim() !== "" || columnFilters.length > 0,
    rowSelection,
    setRowSelection,
    isRowSelected: (id) => isRowSelected(rowSelection, id),
    toggleRow,
    togglePage: () =>
      setRowSelection(setRowsSelected(rowSelection, pageRowIds, pageSelectionState !== true)),
    selectAll: () => setRowSelection(selectAllRows()),
    clearSelection: () => {
      anchor.current = null;
      setRowSelection(emptySelection);
    },
    selectedCount,
    allSelected: rowCount > 0 && selectedCount === rowCount,
    pageSelectionState,
    getSelectedRowIds: () => getSelectedIds(rowSelection, loadedIds),
    paginated,
    pagination: { pageIndex, pageSize },
    setPagination,
    pageCount,
    pageItemCount,
    columnOrder,
    setColumnOrder,
    moveColumn: (id, targetId, place) =>
      setColumnOrder(moveColumnInOrder(columns, columnOrder, id, targetId, place)),
    columnWidths,
    setColumnWidths,
    setColumnWidth: (id, width) => setColumnWidths({ ...columnWidths, [id]: Math.round(width) }),
    columnPinning,
    setColumnPinning,
    getColumnPin: (id) => getColumnPin(columnPinning, id),
    setColumnPin: (id, pin) => setColumnPinning(setColumnPinState(columnPinning, id, pin)),
    columnVisibility,
    setColumnVisibility,
    setColumnVisible: (id, visible) => {
      const next = { ...columnVisibility };
      if (visible) delete next[id];
      else next[id] = false;
      setColumnVisibility(next);
    },
    grouping,
    setGrouping: (next) => {
      setGroupingState(next);
      resetPage();
    },
    grouped,
    expanded,
    setExpanded,
    toggleGroup: (key, open) => {
      setExpanded(setGroupExpanded(expanded, key, open ?? !isGroupExpanded(expanded, key)));
    },
    displayRows,
    aggregates,
    editing,
    editError,
    isCellEditable,
    startEditing,
    commitEdit,
    cancelEdit,
    savingCells,
    cellErrors,
    countMatches: (filters) =>
      manualFiltering
        ? null
        : filterRows(inputRows, columns, { globalFilter, columnFilters: filters }).length,
    getColumnValues: (columnId) => {
      const accessor = columns.find((column) => column.id === columnId)?.accessor;
      return manualFiltering || accessor === undefined ? [] : inputRows.map((row) => accessor(row));
    },
    sourceRows: manualFiltering ? noRows : inputRows,
    getExportRows,
    getExportRowCount,
    getCsv,
    exportCsv: (scope, { filename = "export.csv", ...csvOptions } = {}) =>
      downloadCsv(getCsv(scope, csvOptions), filename),
  };
}
