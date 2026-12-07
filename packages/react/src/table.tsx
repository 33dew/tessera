"use client";

import { useControllableState, VisuallyHidden } from "@tesseraui/core";
import {
  type CSSProperties,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
  type Ref,
  type TdHTMLAttributes,
  type ThHTMLAttributes,
  useMemo,
  useRef,
} from "react";
import { Checkbox, type CheckedState } from "./checkbox.tsx";
import { compareValues, isEmptyValue } from "./internal/compare.ts";
import { cx, flag } from "./internal/cx.ts";
import { Icon } from "./internal/icons.tsx";
import { Skeleton } from "./skeleton.tsx";

export { compareValues };

export type SortDirection = "ascending" | "descending";

export interface TableSort {
  columnId: string;
  direction: SortDirection;
}

export type CellAlign = "start" | "center" | "end";

export interface TableRootProps extends HTMLAttributes<HTMLTableElement> {
  /** Max height of the scroll container. The header and footer stick while rows scroll. */
  maxHeight?: number | string;
  /** Sets `aria-busy`, dims the rows and shows a 2px bar under the header. */
  loading?: boolean;
  /** Props of the scroll container around the table. */
  containerProps?: HTMLAttributes<HTMLDivElement>;
  ref?: Ref<HTMLTableElement>;
}

function TableRoot({
  maxHeight,
  loading = false,
  containerProps,
  className,
  children,
  ...props
}: TableRootProps): ReactElement {
  return (
    <div
      {...containerProps}
      className={cx("ts-table-container", containerProps?.className)}
      data-loading={flag(loading)}
      style={{ maxBlockSize: maxHeight, ...containerProps?.style }}
    >
      <table className={cx("ts-table", className)} aria-busy={loading || undefined} {...props}>
        {children}
      </table>
      {loading ? <span className="ts-table-loading-bar" aria-hidden="true" /> : null}
    </div>
  );
}

export interface TableCaptionProps extends HTMLAttributes<HTMLTableCaptionElement> {
  /** Keep the caption for screen readers only. Defaults to `true`. */
  hidden?: boolean;
  ref?: Ref<HTMLTableCaptionElement>;
}

function TableCaption({ hidden = true, className, ...props }: TableCaptionProps): ReactElement {
  return (
    <caption className={cx("ts-table-caption", className)} data-hidden={flag(hidden)} {...props} />
  );
}

export interface TableSectionProps extends HTMLAttributes<HTMLTableSectionElement> {
  ref?: Ref<HTMLTableSectionElement>;
}

function TableHeader({ className, ...props }: TableSectionProps): ReactElement {
  return <thead className={cx("ts-table-header", className)} {...props} />;
}

function TableBody({ className, ...props }: TableSectionProps): ReactElement {
  return <tbody className={cx("ts-table-body", className)} {...props} />;
}

function TableFooter({ className, ...props }: TableSectionProps): ReactElement {
  return <tfoot className={cx("ts-table-footer", className)} {...props} />;
}

export interface TableRowProps extends HTMLAttributes<HTMLTableRowElement> {
  /** Highlights the row with the accent tint and an edge bar. */
  selected?: boolean;
  ref?: Ref<HTMLTableRowElement>;
}

function TableRow({ selected, className, ...props }: TableRowProps): ReactElement {
  return (
    <tr
      className={cx("ts-table-row", className)}
      data-state={selected === undefined ? undefined : selected ? "selected" : "idle"}
      {...props}
    />
  );
}

export interface TableHeadProps extends Omit<ThHTMLAttributes<HTMLTableCellElement>, "align"> {
  /** Current sort of this column; sets `aria-sort`. */
  sort?: SortDirection | "none";
  /** Makes the header a sort button. */
  onSort?: () => void;
  align?: CellAlign;
  ref?: Ref<HTMLTableCellElement>;
}

function TableHead({
  sort,
  onSort,
  align = "start",
  scope = "col",
  className,
  children,
  ...props
}: TableHeadProps): ReactElement {
  const sortable = onSort !== undefined;
  return (
    <th
      scope={scope}
      aria-sort={sortable || sort !== undefined ? (sort ?? "none") : undefined}
      className={cx("ts-table-head", className)}
      data-align={align}
      data-sorted={flag(sort !== undefined && sort !== "none")}
      {...props}
    >
      {sortable ? (
        <button type="button" className="ts-table-sort" onClick={onSort}>
          <span>{children}</span>
          <Icon
            name={
              sort === "ascending" ? "arrowUp" : sort === "descending" ? "arrowDown" : "sortable"
            }
            className="ts-icon ts-table-sort-icon"
            strokeWidth={2.5}
          />
        </button>
      ) : (
        children
      )}
    </th>
  );
}

export interface TableCellProps extends Omit<TdHTMLAttributes<HTMLTableCellElement>, "align"> {
  align?: CellAlign;
  /** Right-aligned tabular figures. */
  numeric?: boolean;
  ref?: Ref<HTMLTableCellElement>;
}

function TableCell({ align, numeric = false, className, ...props }: TableCellProps): ReactElement {
  return (
    <td
      className={cx("ts-table-cell", className)}
      data-align={align ?? (numeric ? "end" : "start")}
      data-numeric={flag(numeric)}
      {...props}
    />
  );
}

export interface TableRowHeaderProps extends Omit<ThHTMLAttributes<HTMLTableCellElement>, "align"> {
  align?: CellAlign;
  numeric?: boolean;
  ref?: Ref<HTMLTableCellElement>;
}

function TableRowHeader({
  align,
  numeric = false,
  className,
  ...props
}: TableRowHeaderProps): ReactElement {
  return (
    <th
      scope="row"
      className={cx("ts-table-cell", "ts-table-row-header", className)}
      data-align={align ?? (numeric ? "end" : "start")}
      data-numeric={flag(numeric)}
      {...props}
    />
  );
}

export interface TableColumn<Row> {
  id: string;
  header: ReactNode;
  /** Cell content. Defaults to `String(accessor(row))`. */
  cell?: (row: Row, index: number) => ReactNode;
  /** Value used for sorting and for the default cell. */
  accessor?: (row: Row) => unknown;
  /** Custom sort order. Defaults to comparing `accessor` values. */
  compare?: (a: Row, b: Row) => number;
  /** Defaults to `true` when the column has an accessor or `compare`. */
  sortable?: boolean;
  /** Right-aligned tabular figures, for amounts and counts. */
  numeric?: boolean;
  align?: CellAlign;
  /** Render cells as `th scope="row"`, for the column that names the row. */
  rowHeader?: boolean;
  /** Content of this column's footer cell. */
  footer?: ReactNode;
  width?: number | string;
  className?: string;
}

/** Texts of `Table`, for translation. */
export interface TableLabels {
  selectAll: string;
  selectRow: (rowLabel: string) => string;
  selected: (count: number) => string;
  clearSelection: string;
  empty: string;
  actions: string;
}

const defaultLabels: TableLabels = {
  selectAll: "Select all rows",
  selectRow: (label) => `Select ${label}`,
  selected: (count) => `${count} selected`,
  clearSelection: "Clear selection",
  empty: "No rows",
  actions: "Actions",
};

export interface TableProps<Row> extends Omit<TableRootProps, "children"> {
  columns: readonly TableColumn<Row>[];
  rows: readonly Row[];
  /** Stable row ID, used for keys and selection. */
  getRowId: (row: Row, index: number) => string;
  /** The table's name. Hidden visually unless `captionVisible`. */
  caption: ReactNode;
  captionVisible?: boolean;
  /** Controlled sort. Rows are sorted in the browser unless `manualSorting`. */
  sort?: TableSort | null;
  defaultSort?: TableSort | null;
  onSortChange?: (sort: TableSort | null) => void;
  /** Leave `rows` in the given order and only report sort changes, for sorting on a server. */
  manualSorting?: boolean;
  /** Adds a checkbox column. Shift+click selects a range. */
  selectable?: boolean;
  selectedRows?: ReadonlySet<string>;
  defaultSelectedRows?: ReadonlySet<string>;
  onSelectedRowsChange?: (selected: ReadonlySet<string>) => void;
  /** Name of a row for its checkbox, such as the invoice number. Defaults to the row ID. */
  getRowLabel?: (row: Row) => string;
  /** Actions shown in a bar above the table while rows are selected. */
  bulkActions?: (selectedIds: string[]) => ReactNode;
  /** Extra text after the selected count, such as the sum of the selected amounts. */
  selectionSummary?: (selectedIds: string[]) => ReactNode;
  /** A trailing column with per-row actions, such as a menu button. */
  rowActions?: (row: Row) => ReactNode;
  /** Shown in the body when there are no rows. The header stays. */
  emptyState?: ReactNode;
  /** Rows of the `<tfoot>`. Defaults to a row from the columns' `footer`. */
  footer?: ReactNode;
  /** Number of skeleton rows while loading without data. Defaults to 5. */
  skeletonRows?: number;
  labels?: Partial<TableLabels>;
}

function nextSort(current: TableSort | null, columnId: string): TableSort | null {
  if (current?.columnId !== columnId) return { columnId, direction: "ascending" };
  if (current.direction === "ascending") return { columnId, direction: "descending" };
  return null;
}

function TableComposed<Row>({
  columns,
  rows,
  getRowId,
  caption,
  captionVisible = false,
  sort: sortProp,
  defaultSort = null,
  onSortChange,
  manualSorting = false,
  selectable = false,
  selectedRows: selectedProp,
  defaultSelectedRows,
  onSelectedRowsChange,
  getRowLabel,
  bulkActions,
  selectionSummary,
  rowActions,
  emptyState,
  footer,
  skeletonRows = 5,
  loading = false,
  labels: labelsProp,
  ...props
}: TableProps<Row>): ReactElement {
  const labels = { ...defaultLabels, ...labelsProp };
  const [sort, setSort] = useControllableState<TableSort | null>({
    value: sortProp,
    defaultValue: defaultSort,
    onChange: onSortChange,
  });
  const [selected, setSelected] = useControllableState<ReadonlySet<string>>({
    value: selectedProp,
    defaultValue: defaultSelectedRows ?? new Set<string>(),
    onChange: onSelectedRowsChange,
  });
  const anchor = useRef<string | null>(null);

  const sortedRows = useMemo(() => {
    if (manualSorting || sort === null) return rows;
    const column = columns.find((item) => item.id === sort.columnId);
    if (column === undefined) return rows;
    const accessor = column.accessor;
    const sign = sort.direction === "ascending" ? 1 : -1;
    const compare =
      column.compare ??
      (accessor
        ? (a: Row, b: Row) => {
            const left = accessor(a);
            const right = accessor(b);
            const leftEmpty = isEmptyValue(left);
            const rightEmpty = isEmptyValue(right);
            if (leftEmpty || rightEmpty) return (Number(leftEmpty) - Number(rightEmpty)) * sign;
            return compareValues(left, right);
          }
        : null);
    if (compare === null) return rows;
    return rows
      .map((row, index) => ({ row, index }))
      .sort((a, b) => compare(a.row, b.row) * sign || a.index - b.index)
      .map((item) => item.row);
  }, [rows, columns, sort, manualSorting]);

  const ids = useMemo(() => sortedRows.map(getRowId), [sortedRows, getRowId]);
  const selectedIds = ids.filter((id) => selected.has(id));
  const allState: CheckedState =
    selectedIds.length === 0 ? false : selectedIds.length === ids.length ? true : "indeterminate";

  const toggleRow = (id: string, range: boolean) => {
    const next = new Set(selected);
    const select = !selected.has(id);
    const from = anchor.current === null ? -1 : ids.indexOf(anchor.current);
    const to = ids.indexOf(id);
    if (range && from !== -1 && to !== -1) {
      const [start, end] = from < to ? [from, to] : [to, from];
      for (const rangeId of ids.slice(start, end + 1)) {
        if (select) next.add(rangeId);
        else next.delete(rangeId);
      }
    } else if (select) next.add(id);
    else next.delete(id);
    anchor.current = id;
    setSelected(next);
  };

  const toggleAll = () => {
    const next = new Set(selected);
    if (allState === true) for (const id of ids) next.delete(id);
    else for (const id of ids) next.add(id);
    setSelected(next);
  };

  const columnCount = columns.length + (selectable ? 1 : 0) + (rowActions ? 1 : 0);
  const hasColumnFooter = columns.some((column) => column.footer !== undefined);
  const showSkeleton = loading && sortedRows.length === 0;

  return (
    <div className="ts-table-frame" data-selecting={flag(selectedIds.length > 0)}>
      {selectable && selectedIds.length > 0 && bulkActions ? (
        // biome-ignore lint/a11y/useSemanticElements: a fieldset adds form semantics the bar does not need
        <div
          className="ts-table-bulk-bar"
          role="group"
          aria-label={labels.selected(selectedIds.length)}
        >
          <span className="ts-table-bulk-count" role="status">
            {labels.selected(selectedIds.length)}
            {selectionSummary ? (
              <span className="ts-table-bulk-summary"> · {selectionSummary(selectedIds)}</span>
            ) : null}
          </span>
          <span className="ts-table-bulk-actions">{bulkActions(selectedIds)}</span>
          <button
            type="button"
            className="ts-table-bulk-clear"
            aria-label={labels.clearSelection}
            onClick={() => setSelected(new Set())}
          >
            <Icon name="x" strokeWidth={2.25} />
          </button>
        </div>
      ) : null}
      <TableRoot loading={loading && !showSkeleton} aria-busy={loading || undefined} {...props}>
        <TableCaption hidden={!captionVisible}>{caption}</TableCaption>
        <colgroup>
          {selectable ? <col className="ts-table-col-select" /> : null}
          {columns.map((column) => (
            <col key={column.id} style={{ width: column.width } as CSSProperties} />
          ))}
          {rowActions ? <col className="ts-table-col-actions" /> : null}
        </colgroup>
        <TableHeader>
          <TableRow>
            {selectable ? (
              <TableHead className="ts-table-select">
                <Checkbox
                  checked={allState}
                  onCheckedChange={toggleAll}
                  disabled={ids.length === 0}
                  inputProps={{ "aria-label": labels.selectAll }}
                />
              </TableHead>
            ) : null}
            {columns.map((column) => {
              const sortable =
                column.sortable ?? (column.accessor !== undefined || column.compare !== undefined);
              const direction =
                sort?.columnId === column.id ? sort.direction : sortable ? "none" : undefined;
              return (
                <TableHead
                  key={column.id}
                  align={column.align ?? (column.numeric ? "end" : "start")}
                  sort={direction}
                  onSort={sortable ? () => setSort(nextSort(sort, column.id)) : undefined}
                  className={column.className}
                >
                  {column.header}
                </TableHead>
              );
            })}
            {rowActions ? (
              <TableHead className="ts-table-actions">
                <VisuallyHidden>{labels.actions}</VisuallyHidden>
              </TableHead>
            ) : null}
          </TableRow>
        </TableHeader>
        <TableBody>
          {showSkeleton
            ? Array.from({ length: skeletonRows }, (_, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: placeholder rows have no identity
                <TableRow key={index} aria-hidden="true">
                  {selectable ? (
                    <TableCell className="ts-table-select">
                      <Skeleton width={16} height={16} />
                    </TableCell>
                  ) : null}
                  {columns.map((column) => (
                    <TableCell key={column.id} numeric={column.numeric} align={column.align}>
                      <Skeleton width={`${50 + ((index * 17 + column.id.length * 7) % 35)}%`} />
                    </TableCell>
                  ))}
                  {rowActions ? <TableCell /> : null}
                </TableRow>
              ))
            : null}
          {!loading && sortedRows.length === 0 ? (
            <tr className="ts-table-empty-row">
              <td colSpan={columnCount} className="ts-table-empty">
                {emptyState ?? labels.empty}
              </td>
            </tr>
          ) : null}
          {sortedRows.map((row, index) => {
            const id = ids[index] ?? String(index);
            const isSelected = selected.has(id);
            return (
              <TableRow key={id} selected={selectable ? isSelected : undefined}>
                {selectable ? (
                  <TableCell className="ts-table-select">
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => undefined}
                      inputProps={{
                        "aria-label": labels.selectRow(getRowLabel?.(row) ?? id),
                        onClick: (event) => toggleRow(id, event.shiftKey),
                      }}
                    />
                  </TableCell>
                ) : null}
                {columns.map((column) => {
                  const content = column.cell
                    ? column.cell(row, index)
                    : column.accessor
                      ? String(column.accessor(row) ?? "")
                      : null;
                  const align = column.align ?? (column.numeric ? "end" : "start");
                  return column.rowHeader ? (
                    <TableRowHeader
                      key={column.id}
                      align={align}
                      numeric={column.numeric}
                      className={column.className}
                    >
                      {content}
                    </TableRowHeader>
                  ) : (
                    <TableCell
                      key={column.id}
                      align={align}
                      numeric={column.numeric}
                      className={column.className}
                    >
                      {content}
                    </TableCell>
                  );
                })}
                {rowActions ? (
                  <TableCell className="ts-table-actions">{rowActions(row)}</TableCell>
                ) : null}
              </TableRow>
            );
          })}
        </TableBody>
        {footer !== undefined || hasColumnFooter ? (
          <TableFooter>
            {footer ?? (
              <TableRow>
                {selectable ? <TableCell /> : null}
                {columns.map((column) => (
                  <TableCell key={column.id} numeric={column.numeric} align={column.align}>
                    {column.footer}
                  </TableCell>
                ))}
                {rowActions ? <TableCell /> : null}
              </TableRow>
            )}
          </TableFooter>
        ) : null}
      </TableRoot>
    </div>
  );
}

/**
 * A semantic `<table>` for up to a few hundred rows: sortable headers with `aria-sort`, row
 * selection with Shift ranges and a bulk bar, right-aligned tabular numbers, a sticky header and
 * footer, and empty and loading states. Use the parts (`Table.Root`, `Table.Head`…) for full
 * control, or `DataGrid` for large or editable data.
 *
 * @example
 * <Table caption="Invoices" rows={invoices} getRowId={(row) => row.id} selectable
 *   columns={[
 *     { id: "id", header: "Invoice", accessor: (row) => row.id, rowHeader: true },
 *     { id: "amount", header: "Amount", accessor: (row) => row.amount, numeric: true,
 *       cell: (row) => euro.format(row.amount) },
 *   ]} />
 */
export const Table: typeof TableComposed & {
  Root: typeof TableRoot;
  Caption: typeof TableCaption;
  Header: typeof TableHeader;
  Body: typeof TableBody;
  Footer: typeof TableFooter;
  Row: typeof TableRow;
  Head: typeof TableHead;
  Cell: typeof TableCell;
  RowHeader: typeof TableRowHeader;
} = Object.assign(TableComposed, {
  Root: TableRoot,
  Caption: TableCaption,
  Header: TableHeader,
  Body: TableBody,
  Footer: TableFooter,
  Row: TableRow,
  Head: TableHead,
  Cell: TableCell,
  RowHeader: TableRowHeader,
});
