"use client";

import {
  type CalendarDate,
  fromDate,
  isSameDay,
  parseISODate,
  toDate,
  toISODate,
} from "@tesseraui/core";
import { type ReactElement, type ReactNode, useMemo, useRef, useState } from "react";
import { DatePicker } from "../date-picker.tsx";
import { createNumberFormatter } from "../number-field.tsx";
import { Select } from "../select.tsx";
import {
  type DataGridColumn,
  type DataGridEditorContext,
  getEditorKind,
  type RowId,
} from "./model.ts";

/** Whether a typed character can start editing: text and number editors take it as the new value. */
export function acceptsTypedStart(kind: ReturnType<typeof getEditorKind>): boolean {
  return kind === "text" || kind === "number";
}

function toCalendarDate(value: unknown): CalendarDate | null {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : fromDate(value);
  if (typeof value === "string") return parseISODate(value.slice(0, 10));
  if (typeof value === "object" && value !== null && "year" in value && "month" in value) {
    return value as CalendarDate;
  }
  return null;
}

function fromCalendarDate(date: CalendarDate | null, previous: unknown): unknown {
  if (date === null) return null;
  if (isSameDay(date, toCalendarDate(previous))) return previous;
  if (previous instanceof Date) {
    const next = toDate(date, {
      hour: previous.getHours(),
      minute: previous.getMinutes(),
      second: previous.getSeconds(),
    });
    next.setMilliseconds(previous.getMilliseconds());
    return next;
  }
  if (typeof previous === "string") return toISODate(date) + previous.slice(10);
  return date;
}

export interface CellEditorProps<Row> {
  row: Row;
  rowId: RowId;
  column: DataGridColumn<Row>;
  value: unknown;
  /** Text typed to start editing, which replaces the value. */
  seed: string | null;
  label: string;
  error: string | null;
  errorId: string;
  locale: string | undefined;
  invalidNumber: string;
  onCommit: (value: unknown) => void;
  onCancel: () => void;
  /** Lets the grid read the draft when Enter, Tab or a click elsewhere commits. */
  draftRef: { current: (() => { ok: true; value: unknown } | { ok: false; error: string }) | null };
}

/** Renders the editor of the edited cell: text, number, select, date or the column's own. */
export function CellEditor<Row>(props: CellEditorProps<Row>): ReactNode {
  const kind = getEditorKind(props.column);
  const inputProps = {
    "aria-label": props.label,
    "aria-invalid": props.error ? true : undefined,
    "aria-describedby": props.error ? props.errorId : undefined,
    autoFocus: true,
  };
  if (kind === "custom" && typeof props.column.editor === "function") {
    props.draftRef.current = null;
    const context: DataGridEditorContext<Row> = {
      row: props.row,
      rowId: props.rowId,
      column: props.column,
      value: props.value,
      error: props.error,
      commit: props.onCommit,
      cancel: props.onCancel,
      inputProps,
    };
    return props.column.editor(context);
  }
  if (kind === "select") return <SelectEditor {...props} inputProps={inputProps} />;
  if (kind === "date") return <DateEditor {...props} inputProps={inputProps} />;
  return <TextEditor {...props} numeric={kind === "number"} inputProps={inputProps} />;
}

type EditorInputProps = {
  "aria-label": string;
  "aria-invalid": boolean | undefined;
  "aria-describedby": string | undefined;
  autoFocus: boolean;
};

function TextEditor<Row>({
  value,
  seed,
  numeric,
  locale,
  invalidNumber,
  draftRef,
  inputProps,
}: CellEditorProps<Row> & { numeric: boolean; inputProps: EditorInputProps }): ReactElement {
  const formatter = useMemo(() => createNumberFormatter(locale), [locale]);
  const initial =
    seed ??
    (value === null || value === undefined
      ? ""
      : numeric && typeof value === "number"
        ? formatter.formatForEditing(value)
        : String(value));
  const [text, setText] = useState(initial);
  const textRef = useRef(text);
  textRef.current = text;
  draftRef.current = () => {
    if (!numeric) return { ok: true, value: textRef.current };
    if (textRef.current.trim() === "") return { ok: true, value: null };
    const parsed = formatter.parse(textRef.current);
    return parsed === null ? { ok: false, error: invalidNumber } : { ok: true, value: parsed };
  };
  return (
    <input
      {...inputProps}
      className="ts-dg-editor"
      data-type={numeric ? "number" : "text"}
      inputMode={numeric ? "decimal" : undefined}
      value={text}
      onChange={(event) => setText(event.target.value)}
      onFocus={(event) => {
        if (seed === null) event.currentTarget.select();
        else {
          const end = event.currentTarget.value.length;
          event.currentTarget.setSelectionRange(end, end);
        }
      }}
      spellCheck={false}
      autoComplete="off"
    />
  );
}

function SelectEditor<Row>({
  column,
  value,
  draftRef,
  onCommit,
  onCancel,
  inputProps,
}: CellEditorProps<Row> & { inputProps: EditorInputProps }): ReactElement {
  const options = column.options ?? [];
  const current = options.findIndex((option) => Object.is(option.value, value));
  const committed = useRef(false);
  draftRef.current = () => ({ ok: true, value });
  return (
    <Select
      className="ts-dg-editor ts-dg-select-editor"
      aria-label={inputProps["aria-label"]}
      invalid={inputProps["aria-invalid"]}
      aria-describedby={inputProps["aria-describedby"]}
      defaultOpen
      value={current === -1 ? null : String(current)}
      options={options.map((option, index) => ({ value: String(index), label: option.label }))}
      onValueChange={(next) => {
        const option = next === null ? undefined : options[Number(next)];
        if (option === undefined) return;
        committed.current = true;
        onCommit(option.value);
      }}
      onOpenChange={(open) => {
        if (!open && !committed.current) {
          requestAnimationFrame(() => {
            if (!committed.current) onCancel();
          });
        }
      }}
    />
  );
}

function DateEditor<Row>({
  value,
  locale,
  draftRef,
  inputProps,
}: CellEditorProps<Row> & { inputProps: EditorInputProps }): ReactElement {
  const [date, setDate] = useState<CalendarDate | null>(() => toCalendarDate(value));
  const dateRef = useRef(date);
  dateRef.current = date;
  draftRef.current = () => ({ ok: true, value: fromCalendarDate(dateRef.current, value) });
  return (
    <DatePicker
      className="ts-dg-editor ts-dg-date-editor"
      aria-label={inputProps["aria-label"]}
      invalid={inputProps["aria-invalid"]}
      locale={locale}
      value={date}
      onValueChange={setDate}
    />
  );
}
