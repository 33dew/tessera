"use client";

import {
  type CalendarDate,
  type DateRange,
  fromDate,
  parseISODate,
  toDate,
  toISODate,
} from "@tesseraui/core";
import { type FormEvent, type ReactElement, type ReactNode, useId, useMemo, useState } from "react";
import { Button } from "../button.tsx";
import { Checkbox } from "../checkbox.tsx";
import { DateRangePicker } from "../date-range-picker.tsx";
import { compareValues } from "../internal/compare.ts";
import { NumberField } from "../number-field.tsx";
import { Select } from "../select.tsx";
import { SearchField, TextField } from "../text-field.tsx";
import {
  type ColumnFilterValue,
  type DataGridColumn,
  getColumnTitle,
  isFilterEmpty,
  setColumnFilter,
} from "./model.ts";
import type { DataGridInstance } from "./use-data-grid.ts";

/** Kind of filter popover a column gets. */
export type ColumnFilterKind = "text" | "number" | "date" | "set";

export function getFilterKind<Row>(column: DataGridColumn<Row>): ColumnFilterKind {
  if (column.type === "number") return "number";
  if (column.type === "date") return "date";
  if (column.type === "enum" || column.type === "boolean" || column.options !== undefined) {
    return "set";
  }
  return "text";
}

export function isColumnFilterable<Row>(column: DataGridColumn<Row>): boolean {
  return column.filterable ?? column.accessor !== undefined;
}

type TextOperator = NonNullable<Extract<ColumnFilterValue, { type: "text" }>["operator"]>;

/** Texts of the column filter popovers, for translation. */
export interface DataGridFilterLabels {
  filterTitle: (column: string) => string;
  filterTypes: Record<ColumnFilterKind, string>;
  operator: string;
  operators: Record<TextOperator, string>;
  filterInput: (column: string, operator: string) => string;
  min: string;
  max: string;
  dateRange: string;
  findValue: string;
  selectAllValues: string;
  selectedOf: (selected: string, total: string) => string;
  emptyValue: string;
  noValues: string;
  matchCount: (count: string) => string;
  histogram: (column: string) => string;
  apply: string;
  clear: string;
}

export const defaultDataGridFilterLabels: DataGridFilterLabels = {
  filterTitle: (column) => `Filter ${column}`,
  filterTypes: { text: "text", number: "number", date: "date range", set: "multi-select" },
  operator: "Operator",
  operators: {
    contains: "contains",
    notContains: "does not contain",
    equals: "is",
    startsWith: "starts with",
    endsWith: "ends with",
  },
  filterInput: (column, operator) => `${column} ${operator}`,
  min: "Min",
  max: "Max",
  dateRange: "Date range",
  findValue: "Find a value",
  selectAllValues: "Select all",
  selectedOf: (selected, total) => `${selected} of ${total}`,
  emptyValue: "(empty)",
  noValues: "No values match",
  matchCount: (count) => `${count} rows match`,
  histogram: (column) => `Distribution of ${column}`,
  apply: "Apply",
  clear: "Clear",
};

interface Facet<Row> {
  key: number;
  value: unknown;
  label: string;
  count: number;
  row: Row | undefined;
}

function useFacets<Row>(grid: DataGridInstance<Row>, column: DataGridColumn<Row>): Facet<Row>[] {
  const { sourceRows } = grid;
  return useMemo(() => {
    const accessor = column.accessor;
    const counts = new Map<unknown, Facet<Row>>();
    if (column.options) {
      for (const option of column.options) {
        counts.set(option.value, {
          key: counts.size,
          value: option.value,
          label: option.label,
          count: 0,
          row: undefined,
        });
      }
    }
    if (accessor) {
      for (const row of sourceRows) {
        const value = accessor(row);
        const facet = counts.get(value);
        if (facet === undefined) {
          if (column.options) continue;
          counts.set(value, { key: counts.size, value, label: "", count: 1, row });
        } else {
          facet.count += 1;
          facet.row ??= row;
        }
      }
    }
    const facets = [...counts.values()];
    for (const facet of facets) {
      if (facet.label !== "") continue;
      facet.label =
        column.format && facet.row !== undefined
          ? column.format(facet.value, facet.row)
          : facet.value === null || facet.value === undefined
            ? ""
            : String(facet.value);
    }
    if (column.options === undefined) facets.sort((a, b) => compareValues(a.value, b.value));
    return facets;
  }, [column, sourceRows]);
}

export interface ColumnFilterPanelProps<Row> {
  grid: DataGridInstance<Row>;
  column: DataGridColumn<Row>;
  labels: DataGridFilterLabels;
  locale: string | undefined;
  onDone: () => void;
}

/** The body of a column's filter popover: the editor for its type, a match count, Clear and Apply. */
export function ColumnFilterPanel<Row>({
  grid,
  column,
  labels,
  locale,
  onDone,
}: ColumnFilterPanelProps<Row>): ReactElement {
  const kind = getFilterKind(column);
  const title = getColumnTitle(column);
  const current = grid.columnFilters.find((filter) => filter.id === column.id)?.value;
  const [draft, setDraft] = useState<ColumnFilterValue>(() => current ?? emptyFilter(kind));
  const count = useMemo(
    () => grid.countMatches(setColumnFilter(grid.columnFilters, column.id, draft)),
    [grid, column.id, draft],
  );
  const format = new Intl.NumberFormat(locale);
  const titleId = useId();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    grid.setColumnFilter(column.id, isFilterEmpty(draft) ? undefined : draft);
    onDone();
  };

  let body: ReactNode;
  if (kind === "number")
    body = (
      <NumberFilter
        grid={grid}
        column={column}
        draft={draft}
        onChange={setDraft}
        labels={labels}
        locale={locale}
        title={title}
      />
    );
  else if (kind === "date")
    body = (
      <DateFilter
        grid={grid}
        column={column}
        draft={draft}
        onChange={setDraft}
        labels={labels}
        locale={locale}
      />
    );
  else if (kind === "set")
    body = (
      <SetFilter
        grid={grid}
        column={column}
        draft={draft}
        onChange={setDraft}
        labels={labels}
        locale={locale}
      />
    );
  else body = <TextFilter draft={draft} onChange={setDraft} labels={labels} title={title} />;

  return (
    <form className="ts-dg-filter" aria-labelledby={titleId} onSubmit={submit} noValidate>
      <div className="ts-dg-filter-head">
        <h2 className="ts-dg-filter-title" id={titleId}>
          {labels.filterTitle(title)}
        </h2>
        <span className="ts-dg-filter-type">{labels.filterTypes[kind]}</span>
      </div>
      <div className="ts-dg-filter-body">{body}</div>
      <div className="ts-dg-filter-foot">
        <span className="ts-dg-filter-count" role="status">
          {count === null ? null : labels.matchCount(format.format(count))}
        </span>
        <span className="ts-dg-filter-actions">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              grid.setColumnFilter(column.id, undefined);
              onDone();
            }}
          >
            {labels.clear}
          </Button>
          <Button size="sm" variant="primary" type="submit">
            {labels.apply}
          </Button>
        </span>
      </div>
    </form>
  );
}

function emptyFilter(kind: ColumnFilterKind): ColumnFilterValue {
  switch (kind) {
    case "number":
    case "date":
      return { type: "range" };
    case "set":
      return { type: "set", values: [] };
    default:
      return { type: "text", operator: "contains", value: "" };
  }
}

interface FilterEditorProps<Row> {
  grid: DataGridInstance<Row>;
  column: DataGridColumn<Row>;
  draft: ColumnFilterValue;
  onChange: (value: ColumnFilterValue) => void;
  labels: DataGridFilterLabels;
  locale: string | undefined;
}

const operatorOrder: TextOperator[] = [
  "contains",
  "notContains",
  "equals",
  "startsWith",
  "endsWith",
];

function TextFilter({
  draft,
  onChange,
  labels,
  title,
}: Pick<FilterEditorProps<unknown>, "draft" | "onChange" | "labels"> & {
  title: string;
}): ReactElement {
  const text = draft.type === "text" ? draft : { type: "text" as const, value: "" };
  const operator = text.operator ?? "contains";
  return (
    <div className="ts-dg-filter-row">
      <Select
        className="ts-dg-filter-operator"
        aria-label={labels.operator}
        value={operator}
        options={operatorOrder.map((value) => ({ value, label: labels.operators[value] }))}
        onValueChange={(value) =>
          onChange({
            type: "text",
            operator: (value ?? "contains") as TextOperator,
            value: text.value,
          })
        }
      />
      <TextField
        className="ts-dg-filter-input"
        aria-label={labels.filterInput(title, labels.operators[operator])}
        value={text.value}
        onValueChange={(value) => onChange({ type: "text", operator, value })}
        clearable
        autoFocus
      />
    </div>
  );
}

function NumberFilter<Row>({
  grid,
  column,
  draft,
  onChange,
  labels,
  locale,
  title,
}: FilterEditorProps<Row> & { title: string }): ReactElement {
  const range = draft.type === "range" ? draft : { type: "range" as const };
  const min = typeof range.min === "number" ? range.min : null;
  const max = typeof range.max === "number" ? range.max : null;
  const values = useMemo(
    () =>
      grid
        .getColumnValues(column.id)
        .filter((value): value is number => typeof value === "number" && Number.isFinite(value)),
    [grid, column.id],
  );
  const set = (next: { min: number | null; max: number | null }) =>
    onChange({
      type: "range",
      min: next.min ?? undefined,
      max: next.max ?? undefined,
    });
  return (
    <>
      {values.length > 1 ? (
        <Histogram values={values} min={min} max={max} label={labels.histogram(title)} />
      ) : null}
      <div className="ts-dg-filter-row">
        <NumberField
          aria-label={labels.min}
          className="ts-dg-filter-number"
          hideSteppers
          locale={locale}
          value={min}
          onValueChange={(value) => set({ min: value, max })}
          placeholder={labels.min}
          autoFocus
        />
        <span className="ts-dg-filter-dash" aria-hidden="true">
          –
        </span>
        <NumberField
          aria-label={labels.max}
          className="ts-dg-filter-number"
          hideSteppers
          locale={locale}
          value={max}
          onValueChange={(value) => set({ min, max: value })}
          placeholder={labels.max}
        />
      </div>
    </>
  );
}

const BINS = 20;

function Histogram({
  values,
  min,
  max,
  label,
}: {
  values: number[];
  min: number | null;
  max: number | null;
  label: string;
}): ReactElement {
  const bins = useMemo(() => {
    let low = Number.POSITIVE_INFINITY;
    let high = Number.NEGATIVE_INFINITY;
    for (const value of values) {
      if (value < low) low = value;
      if (value > high) high = value;
    }
    const size = (high - low) / BINS || 1;
    const counts = Array.from({ length: BINS }, () => 0);
    for (const value of values) {
      const index = Math.min(BINS - 1, Math.floor((value - low) / size));
      counts[index] = (counts[index] ?? 0) + 1;
    }
    const peak = Math.max(...counts);
    return counts.map((count, index) => ({
      height: peak === 0 ? 0 : count / peak,
      from: low + index * size,
      to: low + (index + 1) * size,
    }));
  }, [values]);
  return (
    <div className="ts-dg-histogram" role="img" aria-label={label}>
      {bins.map((bin, index) => {
        const inside = (min === null || bin.to > min) && (max === null || bin.from <= max);
        return (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: bins are positional
            key={index}
            className="ts-dg-histogram-bar"
            data-active={inside && (min !== null || max !== null) ? "" : undefined}
            style={{ blockSize: `${Math.max(4, bin.height * 100)}%` }}
          />
        );
      })}
    </div>
  );
}

function DateFilter<Row>({
  grid,
  column,
  draft,
  onChange,
  labels,
  locale,
}: FilterEditorProps<Row>): ReactElement {
  const sample = useMemo(
    () => grid.getColumnValues(column.id).find((value) => value !== null && value !== undefined),
    [grid, column.id],
  );
  const range = draft.type === "range" ? draft : { type: "range" as const };
  const toCalendar = (value: unknown): CalendarDate | null =>
    value instanceof Date
      ? fromDate(value)
      : typeof value === "string"
        ? parseISODate(value.slice(0, 10))
        : null;
  const start = toCalendar(range.min);
  const end = toCalendar(range.max);
  const value: DateRange | null = start && end ? { start, end } : null;
  return (
    <DateRangePicker
      aria-label={labels.dateRange}
      className="ts-dg-filter-dates"
      locale={locale}
      value={value}
      closeOnSelect
      onValueChange={(next) => {
        if (next === null) {
          onChange({ type: "range" });
          return;
        }
        if (typeof sample === "string") {
          onChange({ type: "range", min: toISODate(next.start), max: `${toISODate(next.end)}￿` });
          return;
        }
        onChange({
          type: "range",
          min: toDate(next.start),
          max: toDate(next.end, { hour: 23, minute: 59, second: 59 }),
        });
      }}
    />
  );
}

function SetFilter<Row>({
  grid,
  column,
  draft,
  onChange,
  labels,
  locale,
}: FilterEditorProps<Row>): ReactElement {
  const facets = useFacets(grid, column);
  const [query, setQuery] = useState("");
  const set = draft.type === "set" ? draft : { type: "set" as const, values: [] };
  const values = set.exclude
    ? facets
        .map((facet) => facet.value)
        .filter((value) => !set.values.some((item) => Object.is(item, value)))
    : set.values;
  const selected = new Set(values);
  const needle = query.trim().toLocaleLowerCase();
  const shown =
    needle === ""
      ? facets
      : facets.filter((facet) => facet.label.toLocaleLowerCase().includes(needle));
  const format = new Intl.NumberFormat(locale);
  const shownSelected = shown.filter((facet) => selected.has(facet.value)).length;
  const all = shown.length > 0 && shownSelected === shown.length;
  const toggle = (value: unknown, on: boolean) => {
    const next = on ? [...values, value] : values.filter((item) => !Object.is(item, value));
    onChange({ type: "set", values: next });
  };
  return (
    <>
      {facets.length > 8 ? (
        <SearchField
          aria-label={labels.findValue}
          placeholder={labels.findValue}
          value={query}
          onValueChange={setQuery}
          autoFocus
        />
      ) : null}
      <Checkbox
        className="ts-dg-filter-all"
        checked={all ? true : shownSelected > 0 ? "indeterminate" : false}
        disabled={shown.length === 0}
        onCheckedChange={(checked) => {
          const others = values.filter(
            (value) => !shown.some((facet) => Object.is(facet.value, value)),
          );
          onChange({
            type: "set",
            values: checked === true ? [...others, ...shown.map((facet) => facet.value)] : others,
          });
        }}
        label={
          <span className="ts-dg-filter-option">
            <span>{labels.selectAllValues}</span>
            <span className="ts-dg-filter-option-count">
              {labels.selectedOf(format.format(selected.size), format.format(facets.length))}
            </span>
          </span>
        }
      />
      <div className="ts-dg-filter-options">
        {shown.length === 0 ? (
          <p className="ts-dg-filter-none">{labels.noValues}</p>
        ) : (
          shown.map((facet) => (
            <Checkbox
              key={facet.key}
              checked={selected.has(facet.value)}
              onCheckedChange={(checked) => toggle(facet.value, checked === true)}
              label={
                <span className="ts-dg-filter-option">
                  <span>{facet.label === "" ? labels.emptyValue : facet.label}</span>
                  {grid.sourceRows.length > 0 ? (
                    <span className="ts-dg-filter-option-count">{format.format(facet.count)}</span>
                  ) : null}
                </span>
              }
            />
          ))
        )}
      </div>
    </>
  );
}
