import { clamp } from "../internal/number.ts";
import type { ColumnPin, DataGridColumn } from "./model.ts";

/** IDs of the columns pinned to each edge, in display order. */
export interface ColumnPinning {
  start: readonly string[];
  end: readonly string[];
}

/** Widths in px set by resizing, by column ID. */
export type ColumnWidths = Readonly<Record<string, number>>;

/** Which columns are shown, by column ID. Missing IDs are shown. */
export type ColumnVisibility = Readonly<Record<string, boolean>>;

export const DEFAULT_COLUMN_WIDTH = 160;
export const DEFAULT_MIN_WIDTH = 56;
export const DEFAULT_MAX_WIDTH = 800;

export const noPinning: ColumnPinning = { start: [], end: [] };

/** Pinning taken from the columns' `pinned` props. */
export function getDefaultPinning<Row>(columns: readonly DataGridColumn<Row>[]): ColumnPinning {
  return {
    start: columns.filter((column) => column.pinned === "start").map((column) => column.id),
    end: columns.filter((column) => column.pinned === "end").map((column) => column.id),
  };
}

/** Visibility taken from the columns' `hidden` props. */
export function getDefaultVisibility<Row>(
  columns: readonly DataGridColumn<Row>[],
): ColumnVisibility {
  const result: Record<string, boolean> = {};
  for (const column of columns) if (column.hidden) result[column.id] = false;
  return result;
}

export function getColumnPin(pinning: ColumnPinning, id: string): ColumnPin | null {
  if (pinning.start.includes(id)) return "start";
  if (pinning.end.includes(id)) return "end";
  return null;
}

/** Pins a column to an edge, or unpins it with `null`. Within a zone, columns keep the column order. */
export function setColumnPin(
  pinning: ColumnPinning,
  id: string,
  pin: ColumnPin | null,
): ColumnPinning {
  const start = pinning.start.filter((item) => item !== id);
  const end = pinning.end.filter((item) => item !== id);
  if (pin === "start") start.push(id);
  if (pin === "end") end.unshift(id);
  return { start, end };
}

/** The width of a column after resizing, clamped to its limits. */
export function getColumnWidth<Row>(column: DataGridColumn<Row>, widths: ColumnWidths): number {
  return clamp(
    widths[column.id] ?? column.width ?? DEFAULT_COLUMN_WIDTH,
    column.minWidth ?? DEFAULT_MIN_WIDTH,
    column.maxWidth ?? DEFAULT_MAX_WIDTH,
  );
}

/** Columns in the user's order: IDs from `order` first, then the rest as defined. */
export function orderColumns<Row>(
  columns: readonly DataGridColumn<Row>[],
  order: readonly string[],
): DataGridColumn<Row>[] {
  if (order.length === 0) return [...columns];
  const byId = new Map(columns.map((column) => [column.id, column]));
  const result: DataGridColumn<Row>[] = [];
  const seen = new Set<string>();
  for (const id of order) {
    const column = byId.get(id);
    if (column !== undefined && !seen.has(id)) {
      result.push(column);
      seen.add(id);
    }
  }
  for (const column of columns) if (!seen.has(column.id)) result.push(column);
  return result;
}

/**
 * Moves column `id` next to `targetId` in the column order. `order` may be empty or partial;
 * the result lists every column.
 */
export function moveColumn<Row>(
  columns: readonly DataGridColumn<Row>[],
  order: readonly string[],
  id: string,
  targetId: string,
  place: "before" | "after",
): string[] {
  const ids = orderColumns(columns, order).map((column) => column.id);
  if (id === targetId || !ids.includes(id) || !ids.includes(targetId)) return ids;
  const rest = ids.filter((item) => item !== id);
  const target = rest.indexOf(targetId);
  rest.splice(place === "before" ? target : target + 1, 0, id);
  return rest;
}

/** One pin zone of the laid-out columns. */
export interface ColumnZone<Row> {
  columns: DataGridColumn<Row>[];
  widths: number[];
  /** Start of each column inside the zone, in px. */
  offsets: number[];
  width: number;
}

export interface ColumnLayout<Row> {
  start: ColumnZone<Row>;
  center: ColumnZone<Row>;
  end: ColumnZone<Row>;
  /** Visible columns in display order: start, center, end. */
  columns: DataGridColumn<Row>[];
}

function zone<Row>(columns: DataGridColumn<Row>[], widths: ColumnWidths): ColumnZone<Row> {
  const sizes = columns.map((column) => getColumnWidth(column, widths));
  const offsets: number[] = [];
  let total = 0;
  for (const size of sizes) {
    offsets.push(total);
    total += size;
  }
  return { columns, widths: sizes, offsets, width: total };
}

/** Splits the ordered, visible columns into the start, center and end pin zones. */
export function getColumnLayout<Row>(
  columns: readonly DataGridColumn<Row>[],
  pinning: ColumnPinning,
  widths: ColumnWidths,
): ColumnLayout<Row> {
  const byId = new Map(columns.map((column) => [column.id, column]));
  const pick = (ids: readonly string[]) =>
    ids.flatMap((id) => {
      const column = byId.get(id);
      return column === undefined ? [] : [column];
    });
  const startIds = new Set(pinning.start);
  const endIds = new Set(pinning.end);
  const start = pick(columns.map((column) => column.id).filter((id) => startIds.has(id)));
  const end = pick(columns.map((column) => column.id).filter((id) => endIds.has(id)));
  const center = columns.filter((column) => !startIds.has(column.id) && !endIds.has(column.id));
  return {
    start: zone(start, widths),
    center: zone(center, widths),
    end: zone(end, widths),
    columns: [...start, ...center, ...end],
  };
}
