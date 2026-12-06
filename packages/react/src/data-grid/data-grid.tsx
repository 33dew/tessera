import { useCallbackRef } from "@tessera/core";
import { type ReactElement, type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { Chip } from "../badge.tsx";
import { Button } from "../button.tsx";
import { cx } from "../internal/cx.ts";
import { Icon } from "../internal/icons.tsx";
import { Pagination } from "../pagination.tsx";
import { SearchField } from "../text-field.tsx";
import { DataGridView, type DataGridViewProps, defaultDataGridLabels } from "./data-grid-view.tsx";
import { type ColumnFilterValue, getColumnTitle, type RowId } from "./model.ts";
import { type UseDataGridOptions, useDataGrid } from "./use-data-grid.ts";

/** Texts of the `DataGrid` toolbar and footer, for translation. */
export interface DataGridChromeLabels {
  search: string;
  searchPlaceholder: string;
  selected: (count: string) => string;
  selectAll: (count: string) => string;
  clearSelection: string;
  filteredBy: string;
  removeFilter: (column: string, value: string) => string;
  clearAll: string;
  rowCount: (shown: string, total: string, filtered: boolean) => ReactNode;
  visibleRange: (first: string, last: string) => string;
  filterValue: (filter: ColumnFilterValue) => string;
}

const formatFilterValue = (filter: ColumnFilterValue): string => {
  switch (filter.type) {
    case "text":
      return `${filter.operator === "notContains" ? "not " : ""}“${filter.value}”`;
    case "range":
      if (filter.min !== undefined && filter.max !== undefined)
        return `${String(filter.min)} – ${String(filter.max)}`;
      return filter.min !== undefined ? `≥ ${String(filter.min)}` : `≤ ${String(filter.max)}`;
    case "set": {
      const shown = filter.values.slice(0, 2).map(String).join(", ");
      const more = filter.values.length > 2 ? ` +${filter.values.length - 2}` : "";
      return `${filter.exclude ? "not " : ""}${shown}${more}`;
    }
    default:
      return String(filter.value);
  }
};

export const defaultDataGridChromeLabels: DataGridChromeLabels = {
  search: "Search",
  searchPlaceholder: "Search",
  selected: (count) => `${count} selected`,
  selectAll: (count) => `Select all ${count}`,
  clearSelection: "Clear selection (Esc)",
  filteredBy: "Filtered by",
  removeFilter: (column, value) => `Remove filter ${column} ${value}`,
  clearAll: "Clear all",
  rowCount: (shown, total, filtered) =>
    filtered ? (
      <>
        Showing <strong>{shown}</strong> of {total} rows
      </>
    ) : (
      <>
        Showing <strong>{shown}</strong> rows
      </>
    ),
  visibleRange: (first, last) => `rows ${first}–${last}`,
  filterValue: formatFilterValue,
};

export interface DataGridBulkContext {
  /** IDs of the selected rows that are loaded. With `allSelected`, act on the filters instead. */
  selectedIds: RowId[];
  selectedCount: number;
  allSelected: boolean;
  clearSelection: () => void;
}

export interface DataGridProps<Row>
  extends UseDataGridOptions<Row>,
    Omit<DataGridViewProps<Row>, "grid" | "labels"> {
  /** Name of the grid. Required: the grid is one widget for assistive technology. */
  "aria-label"?: string;
  "aria-labelledby"?: string;
  /** Show the search field. Defaults to `true`. */
  searchable?: boolean;
  /** Milliseconds the search waits after typing. Defaults to 250. */
  searchDelay?: number;
  /** Extra toolbar content on the trailing side, such as a density switch or Export. */
  toolbar?: ReactNode;
  /** Actions in the bar that replaces the toolbar while rows are selected. */
  bulkActions?: (context: DataGridBulkContext) => ReactNode;
  /** Extra text after the selected count, such as the sum of the selected totals. */
  selectionSummary?: (context: DataGridBulkContext) => ReactNode;
  /** Page sizes for the paginated footer. */
  pageSizeOptions?: number[];
  /** Hide the footer with the row count or pagination. */
  hideFooter?: boolean;
  /** Content above the footer, such as aggregates. */
  summary?: ReactNode;
  /** Locale for numbers in the chrome. */
  locale?: string;
  labels?: Partial<typeof defaultDataGridLabels & DataGridChromeLabels>;
}

function useDebouncedSearch(
  current: string,
  delay: number,
  apply: (value: string) => void,
): { schedule: (value: string) => void; flush: (value: string) => void } {
  const applyRef = useCallbackRef(apply);
  const currentRef = useRef(current);
  currentRef.current = current;
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const flush = useCallback(
    (value: string) => {
      clearTimeout(timer.current);
      if (value !== currentRef.current) applyRef(value);
    },
    [applyRef],
  );
  const schedule = useCallback(
    (value: string) => {
      clearTimeout(timer.current);
      timer.current = setTimeout(() => flush(value), delay);
    },
    [delay, flush],
  );
  return { schedule, flush };
}

/**
 * The ready-made DataGrid: `useDataGrid` plus a toolbar with search, a bulk bar with “Select all
 * 1 284”, chips for the column filters, the grid and a footer with pagination or the row count.
 * Every piece of state can be controlled, and the `manual*` options hand sorting, filtering and
 * paging to a server.
 *
 * @example
 * <DataGrid aria-label="Orders" columns={columns} rows={orders} getRowId={(o) => o.id}
 *   selectable defaultSort={[{ columnId: "date", direction: "descending" }]}
 *   bulkActions={({ selectedCount }) => <Button size="sm">Export {selectedCount}</Button>} />
 */
export function DataGrid<Row>(props: DataGridProps<Row>): ReactElement {
  const {
    columns,
    rows,
    getRowId,
    sort,
    defaultSort,
    onSortChange,
    globalFilter,
    defaultGlobalFilter,
    onGlobalFilterChange,
    columnFilters,
    defaultColumnFilters,
    onColumnFiltersChange,
    rowSelection,
    defaultRowSelection,
    onRowSelectionChange,
    paginated,
    pagination,
    defaultPagination,
    onPaginationChange,
    manualSorting,
    manualFiltering,
    manualPagination,
    rowCount,
    searchable = true,
    searchDelay = 250,
    toolbar,
    bulkActions,
    selectionSummary,
    pageSizeOptions = [25, 50, 100],
    hideFooter = false,
    summary,
    locale,
    labels: labelsProp,
    className,
    onVisibleRangeChange,
    selectable,
    ...viewProps
  } = props;
  const grid = useDataGrid<Row>({
    columns,
    rows,
    getRowId,
    sort,
    defaultSort,
    onSortChange,
    globalFilter,
    defaultGlobalFilter,
    onGlobalFilterChange,
    columnFilters,
    defaultColumnFilters,
    onColumnFiltersChange,
    rowSelection,
    defaultRowSelection,
    onRowSelectionChange,
    paginated,
    pagination,
    defaultPagination,
    onPaginationChange,
    manualSorting,
    manualFiltering,
    manualPagination,
    rowCount,
  });
  const labels = { ...defaultDataGridLabels, ...defaultDataGridChromeLabels, ...labelsProp };
  const format = new Intl.NumberFormat(locale);
  const [search, setSearch] = useState(grid.globalFilter);
  useEffect(() => {
    setSearch((current) =>
      current.trim() === grid.globalFilter.trim() ? current : grid.globalFilter,
    );
  }, [grid.globalFilter]);
  const debouncedSearch = useDebouncedSearch(grid.globalFilter, searchDelay, grid.setGlobalFilter);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const [range, setRange] = useState<{ first: number; last: number } | null>(null);

  const bulk: DataGridBulkContext = {
    selectedIds: selectable ? grid.getSelectedRowIds() : [],
    selectedCount: grid.selectedCount,
    allSelected: grid.allSelected,
    clearSelection: grid.clearSelection,
  };
  const selecting = Boolean(selectable) && grid.selectedCount > 0;
  const canSelectAll = selecting && !grid.allSelected && grid.rowCount > grid.selectedCount;

  return (
    <div className={cx("ts-data-grid", className)} data-selecting={selecting ? "" : undefined}>
      {selecting ? (
        // biome-ignore lint/a11y/useSemanticElements: a fieldset adds form semantics the bar does not need
        <div
          className="ts-dg-toolbar ts-dg-bulk-bar"
          role="group"
          aria-label={labels.selected(format.format(grid.selectedCount))}
        >
          <span className="ts-dg-bulk-count" role="status">
            {labels.selected(format.format(grid.selectedCount))}
            {selectionSummary ? (
              <span className="ts-dg-bulk-summary"> · {selectionSummary(bulk)}</span>
            ) : null}
          </span>
          {canSelectAll ? (
            <button type="button" className="ts-dg-select-all" onClick={grid.selectAll}>
              {labels.selectAll(format.format(grid.rowCount))}
            </button>
          ) : null}
          <span className="ts-dg-toolbar-spacer" />
          {bulkActions ? <span className="ts-dg-bulk-actions">{bulkActions(bulk)}</span> : null}
          <span className="ts-dg-divider" aria-hidden="true" />
          <button
            type="button"
            className="ts-dg-icon-button"
            aria-label={labels.clearSelection}
            onClick={grid.clearSelection}
          >
            <Icon name="x" />
          </button>
        </div>
      ) : searchable || toolbar ? (
        <div className="ts-dg-toolbar">
          {searchable ? (
            <SearchField
              className="ts-dg-search"
              aria-label={labels.search}
              placeholder={labels.searchPlaceholder}
              value={search}
              onValueChange={(value) => {
                setSearch(value);
                debouncedSearch.schedule(value);
              }}
              onSearch={debouncedSearch.flush}
              ref={searchRef}
            />
          ) : null}
          <span className="ts-dg-toolbar-spacer" />
          {toolbar}
        </div>
      ) : null}
      {grid.columnFilters.length > 0 ? (
        <div className="ts-dg-filters">
          <span className="ts-dg-filters-label">{labels.filteredBy}</span>
          {grid.columnFilters.map((filter) => {
            const column = columns.find((item) => item.id === filter.id);
            const title = column ? getColumnTitle(column) : filter.id;
            const value = labels.filterValue(filter.value);
            return (
              <Chip
                key={filter.id}
                label={title}
                avatar={<Icon name="filter" />}
                removeLabel={labels.removeFilter(title, value)}
                onRemove={() => grid.setColumnFilter(filter.id, undefined)}
              >
                {value}
              </Chip>
            );
          })}
          <Button variant="link" size="sm" onClick={() => grid.setColumnFilters([])}>
            {labels.clearAll}
          </Button>
        </div>
      ) : null}
      <DataGridView
        {...viewProps}
        grid={grid}
        selectable={selectable}
        labels={labels}
        onKeyDown={(event) => {
          viewProps.onKeyDown?.(event);
          if (event.defaultPrevented || event.key !== "/" || !searchable) return;
          const target = event.target as HTMLElement;
          if (target.closest("input, textarea, [contenteditable=true]")) return;
          event.preventDefault();
          searchRef.current?.focus();
        }}
        onVisibleRangeChange={(next) => {
          setRange((current) =>
            current?.first === next.first && current.last === next.last ? current : next,
          );
          onVisibleRangeChange?.(next);
        }}
      />
      {summary === undefined ? null : <div className="ts-dg-summary">{summary}</div>}
      {hideFooter ? null : (
        <div className="ts-dg-footer">
          {grid.paginated ? (
            <Pagination
              total={grid.rowCount}
              page={grid.pagination.pageIndex + 1}
              onPageChange={(page) =>
                grid.setPagination({ ...grid.pagination, pageIndex: page - 1 })
              }
              pageSize={grid.pagination.pageSize}
              onPageSizeChange={(pageSize) => grid.setPagination({ pageIndex: 0, pageSize })}
              pageSizeOptions={pageSizeOptions}
              locale={locale}
            />
          ) : (
            <>
              <span className="ts-dg-count">
                {labels.rowCount(
                  format.format(grid.rowCount),
                  format.format(grid.totalRowCount),
                  grid.filtered,
                )}
              </span>
              {range === null || grid.rowCount === 0 ? null : (
                <span className="ts-dg-range" aria-hidden="true">
                  {labels.visibleRange(
                    format.format(range.first + 1),
                    format.format(range.last + 1),
                  )}
                </span>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
