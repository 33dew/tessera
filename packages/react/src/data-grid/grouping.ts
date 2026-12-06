import { compareValues, isEmptyValue } from "../internal/compare.ts";
import {
  compareByType,
  type DataGridAggregation,
  type DataGridColumn,
  type DataGridSort,
  type RowId,
} from "./model.ts";

/**
 * Which groups are expanded. `exclude` means every group except the listed keys, so new groups
 * start open; `include` lists the open ones.
 */
export interface ExpandedState {
  mode: "include" | "exclude";
  ids: ReadonlySet<string>;
}

export const allExpanded: ExpandedState = { mode: "exclude", ids: new Set() };

export function isGroupExpanded(state: ExpandedState, key: string): boolean {
  return state.mode === "exclude" ? !state.ids.has(key) : state.ids.has(key);
}

/** Expands or collapses one group, keeping the state's mode. */
export function setGroupExpanded(
  state: ExpandedState,
  key: string,
  expanded: boolean,
): ExpandedState {
  const ids = new Set(state.ids);
  const add = state.mode === "include" ? expanded : !expanded;
  if (add) ids.add(key);
  else ids.delete(key);
  return { mode: state.mode, ids };
}

/** A group header in the displayed rows. */
export interface DataGridGroupRow<Row> {
  kind: "group";
  /** Path of the group, such as `status:overdue` or `status:overdue/country:PL`. */
  key: string;
  columnId: string;
  value: unknown;
  /** 0 for top-level groups. */
  depth: number;
  /** Rows in the group, in every nested group, collapsed or not. */
  rows: readonly Row[];
  expanded: boolean;
  aggregates: Readonly<Record<string, unknown>>;
}

/** A data row in the displayed rows. */
export interface DataGridLeafRow<Row> {
  kind: "row";
  row: Row;
  rowId: RowId;
  /** Number of groups around the row. */
  depth: number;
}

export type DataGridDisplayRow<Row> = DataGridGroupRow<Row> | DataGridLeafRow<Row>;

function toNumbers(values: readonly unknown[]): number[] {
  const result: number[] = [];
  for (const value of values)
    if (typeof value === "number" && Number.isFinite(value)) result.push(value);
  return result;
}

/** Applies a built-in aggregation to the values of one column; `count` counts every row. */
export function aggregateValues(
  aggregation: DataGridAggregation,
  values: readonly unknown[],
): unknown {
  switch (aggregation) {
    case "count":
      return values.length;
    case "distinct": {
      const seen = new Set<unknown>();
      for (const value of values) {
        if (!isEmptyValue(value)) seen.add(value instanceof Date ? value.getTime() : value);
      }
      return seen.size;
    }
    case "sum":
      return toNumbers(values).reduce((sum, value) => sum + value, 0);
    case "avg": {
      const numbers = toNumbers(values);
      return numbers.length === 0
        ? null
        : numbers.reduce((sum, value) => sum + value, 0) / numbers.length;
    }
    default: {
      let result: unknown = null;
      for (const value of values) {
        if (isEmptyValue(value)) continue;
        if (result === null) result = value;
        else {
          const order = compareValues(value, result);
          if (aggregation === "min" ? order < 0 : order > 0) result = value;
        }
      }
      return result;
    }
  }
}

/** Aggregates of every column that has `aggregate`, by column ID. */
export function computeAggregates<Row>(
  rows: readonly Row[],
  columns: readonly DataGridColumn<Row>[],
): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const column of columns) {
    const aggregate = column.aggregate;
    if (aggregate === undefined) continue;
    const accessor = column.accessor;
    const values = accessor ? rows.map((row) => accessor(row)) : [];
    result[column.id] =
      typeof aggregate === "function"
        ? aggregate(values, rows)
        : aggregateValues(aggregate, values);
  }
  return result;
}

/** Text of an aggregate for display. */
export function formatAggregate<Row>(
  column: DataGridColumn<Row>,
  value: unknown,
  rows: readonly Row[],
  locale?: string,
): string {
  const aggregation = typeof column.aggregate === "string" ? column.aggregate : "custom";
  if (column.formatAggregate) return column.formatAggregate(value, aggregation);
  if (value === null || value === undefined) return "—";
  if (aggregation === "count" || aggregation === "distinct") {
    return new Intl.NumberFormat(locale).format(value as number);
  }
  if (aggregation === "avg" && typeof value === "number" && column.format === undefined) {
    return new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value);
  }
  const first = rows[0];
  if (column.format && first !== undefined) return column.format(value, first);
  if (typeof value === "number") return new Intl.NumberFormat(locale).format(value);
  if (value instanceof Date) return value.toLocaleDateString(locale);
  return String(value);
}

const groupKeyPart = (value: unknown): string => {
  if (value instanceof Date) return String(value.getTime());
  if (value === null || value === undefined) return "";
  return typeof value === "object" ? JSON.stringify(value) : String(value);
};

interface GroupOptions<Row> {
  rows: readonly Row[];
  rowIds: readonly RowId[];
  columns: readonly DataGridColumn<Row>[];
  grouping: readonly string[];
  sort: DataGridSort;
  expanded: ExpandedState;
}

/**
 * Turns sorted rows into group rows and data rows, nested by each column in `grouping`. Groups
 * follow the grouping column's sort direction (ascending when it is not sorted); rows inside a
 * group keep their order. Collapsed groups hide their rows but still count and aggregate them.
 */
export function groupRows<Row>({
  rows,
  rowIds,
  columns,
  grouping,
  sort,
  expanded,
}: GroupOptions<Row>): DataGridDisplayRow<Row>[] {
  const groupColumns = grouping.flatMap((id) => {
    const column = columns.find((candidate) => candidate.id === id);
    return column?.accessor ? [column] : [];
  });
  const indices = rows.map((_, index) => index);
  if (groupColumns.length === 0) {
    return indices.map((index) => ({
      kind: "row",
      row: rows[index] as Row,
      rowId: rowIds[index] as RowId,
      depth: 0,
    }));
  }
  const result: DataGridDisplayRow<Row>[] = [];
  const visit = (members: readonly number[], level: number, path: string) => {
    const column = groupColumns[level];
    if (column === undefined) {
      for (const index of members) {
        result.push({
          kind: "row",
          row: rows[index] as Row,
          rowId: rowIds[index] as RowId,
          depth: level,
        });
      }
      return;
    }
    const accessor = column.accessor as (row: Row) => unknown;
    const buckets = new Map<string, { value: unknown; members: number[] }>();
    for (const index of members) {
      const value = accessor(rows[index] as Row);
      const key = groupKeyPart(value);
      const bucket = buckets.get(key);
      if (bucket === undefined) buckets.set(key, { value, members: [index] });
      else bucket.members.push(index);
    }
    const direction = sort.find((item) => item.columnId === column.id)?.direction;
    const sign = direction === "descending" ? -1 : 1;
    const ordered = [...buckets.entries()];
    ordered.sort(([, a], [, b]) => {
      const leftEmpty = isEmptyValue(a.value);
      const rightEmpty = isEmptyValue(b.value);
      if (leftEmpty || rightEmpty) return Number(leftEmpty) - Number(rightEmpty);
      if (column.compare) {
        return (
          column.compare(rows[a.members[0] as number] as Row, rows[b.members[0] as number] as Row) *
          sign
        );
      }
      return compareByType(column.type, a.value, b.value) * sign;
    });
    for (const [part, bucket] of ordered) {
      const key = `${path}${path === "" ? "" : "/"}${column.id}:${part}`;
      const groupRowsList = bucket.members.map((index) => rows[index] as Row);
      const open = isGroupExpanded(expanded, key);
      result.push({
        kind: "group",
        key,
        columnId: column.id,
        value: bucket.value,
        depth: level,
        rows: groupRowsList,
        expanded: open,
        aggregates: computeAggregates(groupRowsList, columns),
      });
      if (open) visit(bucket.members, level + 1, key);
    }
  };
  visit(indices, 0, "");
  return result;
}
