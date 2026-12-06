import { useControllableState } from "@tessera/core";
import { useCallback, useMemo, useRef } from "react";
import {
  type ColumnFilter,
  type ColumnFilterValue,
  type DataGridColumn,
  type DataGridSort,
  emptySelection,
  filterRows,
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
}

export interface DataGridInstance<Row> {
  columns: readonly DataGridColumn<Row>[];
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
}

const defaultPagination: PaginationState = { pageIndex: 0, pageSize: 50 };
const noFilters: readonly ColumnFilter[] = [];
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
  const pageSize = Math.max(1, pagination.pageSize);
  const pageCount = paginated ? Math.max(1, Math.ceil(rowCount / pageSize)) : 1;
  const pageIndex = paginated ? Math.min(Math.max(0, pagination.pageIndex), pageCount - 1) : 0;
  const rowOffset = paginated ? pageIndex * pageSize : 0;
  const pageOffset = manualPagination ? 0 : rowOffset;
  const pageRows = useMemo(
    () => (paginated && !manualPagination ? rows.slice(pageOffset, pageOffset + pageSize) : rows),
    [paginated, manualPagination, rows, pageOffset, pageSize],
  );
  const pageRowIds = useMemo(
    () =>
      paginated && !manualPagination ? rowIds.slice(pageOffset, pageOffset + pageSize) : rowIds,
    [paginated, manualPagination, rowIds, pageOffset, pageSize],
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
  const selectedCount = getSelectedCount(
    rowSelection,
    rowCount,
    manualPagination || (manualFiltering && options.rowCount !== undefined) ? undefined : loadedIds,
  );

  const toggleRow = useCallback(
    (id: RowId, { range = false, selected }: { range?: boolean; selected?: boolean } = {}) => {
      const current = selectionRef.current;
      const select = selected ?? !isRowSelected(current, id);
      const to = loadedIds.indexOf(id);
      const from = anchor.current === null ? -1 : loadedIds.indexOf(anchor.current);
      const ids =
        range && from !== -1 && to !== -1
          ? loadedIds.slice(Math.min(from, to), Math.max(from, to) + 1)
          : [id];
      anchor.current = id;
      setRowSelection(setRowsSelected(current, ids, select));
    },
    [loadedIds, setRowSelection],
  );

  const pageSelectionState = getSelectionState(rowSelection, pageRowIds);

  return {
    columns,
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
  };
}
