import { type DataGridColumn, formatCellValue, getColumnTitle } from "./model.ts";

export interface CsvOptions {
  /** Field separator. Defaults to `,`; use `;` for spreadsheets in locales with a decimal comma. */
  delimiter?: string;
  /** Write a header row with the column titles. Defaults to `true`. */
  header?: boolean;
  /** Line ending. Defaults to `\r\n` (RFC 4180). */
  newline?: string;
}

const pad = (value: number) => String(value).padStart(2, "0");

function isCalendarDate(value: unknown): value is { year: number; month: number; day: number } {
  return (
    typeof value === "object" &&
    value !== null &&
    "year" in value &&
    "month" in value &&
    "day" in value &&
    !("hour" in value)
  );
}

function dateText(value: Date): string {
  const date = `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
  if (value.getHours() === 0 && value.getMinutes() === 0 && value.getSeconds() === 0) return date;
  return `${date} ${pad(value.getHours())}:${pad(value.getMinutes())}`;
}

/** The text written to CSV for one cell. Numbers stay raw so spreadsheets can sum them. */
export function getExportValue<Row>(column: DataGridColumn<Row>, row: Row): string {
  const value = column.exportValue ? column.exportValue(row) : column.accessor?.(row);
  if (value === null || value === undefined) return "";
  if (!column.exportValue) {
    const option = column.options?.find((candidate) => Object.is(candidate.value, value));
    if (option !== undefined) return option.label;
  }
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "";
  if (typeof value === "boolean") return value ? "true" : "false";
  if (value instanceof Date) return dateText(value);
  if (isCalendarDate(value)) return `${value.year}-${pad(value.month)}-${pad(value.day)}`;
  if (column.exportValue) return String(value);
  return formatCellValue(column, row);
}

/**
 * Quotes a CSV field when needed (RFC 4180) and defuses text that a spreadsheet would run as a
 * formula, such as `=HYPERLINK(…)`, by prefixing it with an apostrophe.
 */
export function escapeCsvField(text: string, delimiter = ","): string {
  const safe = /^[=+\-@\t\r]/.test(text) && !/^-?\d+(\.\d+)?$/.test(text) ? `'${text}` : text;
  return safe.includes(delimiter) || /["\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** Turns rows into CSV with one column per entry of `columns`, in that order. */
export function toCsv<Row>(
  rows: readonly Row[],
  columns: readonly DataGridColumn<Row>[],
  { delimiter = ",", header = true, newline = "\r\n" }: CsvOptions = {},
): string {
  const exported = columns.filter(
    (column) => column.accessor !== undefined || column.exportValue !== undefined,
  );
  const lines: string[] = [];
  if (header) {
    lines.push(
      exported.map((column) => escapeCsvField(getColumnTitle(column), delimiter)).join(delimiter),
    );
  }
  for (const row of rows) {
    lines.push(
      exported
        .map((column) => escapeCsvField(getExportValue(column, row), delimiter))
        .join(delimiter),
    );
  }
  return lines.join(newline);
}

/**
 * Saves CSV as a file through a temporary link. Adds a byte order mark so Excel reads UTF-8
 * names such as “Malmö” correctly.
 */
export function downloadCsv(csv: string, filename: string): void {
  if (typeof document === "undefined") return;
  const blob = new Blob([`﻿${csv}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  link.style.display = "none";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
