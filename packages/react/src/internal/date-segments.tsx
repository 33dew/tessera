"use client";

import {
  type CalendarDate,
  type DateFieldPart,
  type DateSegmentType,
  formatSegmentNumber,
  getDateFieldLayout,
  getDayPeriodNames,
  getDaysInMonth,
  getFieldName,
  getHourCycle,
  today as getToday,
  type HourCycle,
  parseDigit,
  useId,
  visuallyHiddenStyle,
} from "@tesseraui/core";
import {
  type FormEvent,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefObject,
  useMemo,
  useRef,
} from "react";
import { cx, flag } from "./cx.ts";
import { isRtl } from "./direction.ts";

/** Values typed into the segments so far. `hour` is in the field's hour cycle, `dayPeriod` is `0` (AM) or `1` (PM). */
export type SegmentValues = Partial<Record<DateSegmentType, number>>;

/** Why a date or time field holds no valid value. */
export type DateValidationError =
  | "badInput"
  | "incomplete"
  | "rangeUnderflow"
  | "rangeOverflow"
  | "unavailable";

/** The hour cycle prop of time fields: `12` adds an AM/PM segment, `24` counts 0–23. */
export type HourCycleProp = 12 | 24;

export function resolveHourCycle(locale: string | undefined, prop?: HourCycleProp): HourCycle {
  const localeCycle = getHourCycle(locale);
  if (prop === 24) return "h23";
  if (prop === 12) return localeCycle === "h11" ? "h11" : "h12";
  return localeCycle;
}

export interface SegmentLayout {
  parts: DateFieldPart[];
  types: DateSegmentType[];
  hourCycle: HourCycle;
  dayPeriodNames: [string, string];
}

export function useSegmentLayout(
  locale: string | undefined,
  options: {
    date: boolean;
    time: boolean;
    seconds: boolean;
    hourCycle?: HourCycleProp | undefined;
  },
): SegmentLayout {
  const { date, time, seconds, hourCycle: cycleProp } = options;
  return useMemo(() => {
    const hourCycle = resolveHourCycle(locale, cycleProp);
    const parts = getDateFieldLayout(locale, { date, time, seconds, hourCycle });
    return {
      parts,
      types: parts.flatMap((part) => (part.type === "literal" ? [] : [part.type])),
      hourCycle,
      dayPeriodNames: getDayPeriodNames(locale),
    };
  }, [locale, date, time, seconds, cycleProp]);
}

/** Converts an hour typed in `cycle` (with its day period) to 0–23. */
export function toHour24(hour: number, dayPeriod: number | undefined, cycle: HourCycle): number {
  if (cycle === "h23") return hour;
  const base = cycle === "h12" ? hour % 12 : hour;
  return base + (dayPeriod === 1 ? 12 : 0);
}

/** Splits a 0–23 hour into the hour shown in `cycle` and its day period. */
export function fromHour24(hour: number, cycle: HourCycle): { hour: number; dayPeriod?: number } {
  if (cycle === "h23") return { hour };
  const dayPeriod = hour >= 12 ? 1 : 0;
  const base = hour % 12;
  return { hour: cycle === "h12" && base === 0 ? 12 : base, dayPeriod };
}

interface SegmentSpec {
  min: number;
  max: number;
  digits: number;
  pad: number;
  step: number;
  bigStep: number;
}

function segmentSpec(
  type: DateSegmentType,
  values: SegmentValues,
  cycle: HourCycle,
  minuteStep: number,
): SegmentSpec {
  switch (type) {
    case "year":
      return { min: 1, max: 9999, digits: 4, pad: 4, step: 1, bigStep: 10 };
    case "month":
      return { min: 1, max: 12, digits: 2, pad: 2, step: 1, bigStep: 3 };
    case "day": {
      const max =
        values.month === undefined ? 31 : getDaysInMonth(values.year ?? 2024, values.month);
      return { min: 1, max, digits: 2, pad: 2, step: 1, bigStep: 7 };
    }
    case "hour":
      if (cycle === "h23") return { min: 0, max: 23, digits: 2, pad: 2, step: 1, bigStep: 6 };
      if (cycle === "h11") return { min: 0, max: 11, digits: 2, pad: 1, step: 1, bigStep: 3 };
      return { min: 1, max: 12, digits: 2, pad: 1, step: 1, bigStep: 3 };
    case "minute":
      return { min: 0, max: 59, digits: 2, pad: 2, step: minuteStep, bigStep: 15 };
    case "second":
      return { min: 0, max: 59, digits: 2, pad: 2, step: 1, bigStep: 15 };
    case "dayPeriod":
      return { min: 0, max: 1, digits: 1, pad: 1, step: 1, bigStep: 1 };
  }
}

function placeholderFor(
  type: DateSegmentType,
  placeholderDate: CalendarDate,
  cycle: HourCycle,
): number {
  if (type === "year") return placeholderDate.year;
  if (type === "month") return placeholderDate.month;
  if (type === "day") return placeholderDate.day;
  if (type === "hour") return cycle === "h12" ? 12 : 0;
  return 0;
}

function wrap(value: number, min: number, max: number): number {
  const size = max - min + 1;
  return ((((value - min) % size) + size) % size) + min;
}

function stepValue(current: number, delta: number, spec: SegmentSpec): number {
  if (spec.step > 1 && Math.abs(delta) === spec.step) {
    const snapped =
      delta > 0
        ? Math.floor(current / spec.step) * spec.step + spec.step
        : Math.ceil(current / spec.step) * spec.step - spec.step;
    return wrap(snapped, spec.min, spec.max);
  }
  return wrap(current + delta, spec.min, spec.max);
}

export interface SegmentLabels {
  /** Read for a segment with no value. */
  empty: string;
  /** Names of the segments. Default to `Intl.DisplayNames` for the locale. */
  segments?: Partial<Record<DateSegmentType, string>>;
}

export interface SegmentGroupProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "onChange" | "children"> {
  layout: SegmentLayout;
  values: SegmentValues;
  onValuesChange: (values: SegmentValues) => void;
  locale: string | undefined;
  minuteStep: number;
  placeholderDate?: CalendarDate | undefined;
  disabled: boolean;
  readOnly: boolean;
  invalid: boolean;
  required: boolean;
  labelledBy: string | undefined;
  describedBy: string | undefined;
  labels: SegmentLabels;
  segmentsRef: RefObject<(HTMLElement | null)[]>;
  /** Rendered at the end of the field, such as the button that opens a calendar. */
  trailing?: ReactNode;
  /** Rendered at the start of the field, such as an icon. */
  leading?: ReactNode;
  /** Leave out the field box, to put several groups in one box. */
  bare?: boolean | undefined;
  ref?: Ref<HTMLDivElement> | undefined;
}

/** Focuses the first empty segment, or the first segment when all are filled. */
export function focusFirstSegment(segments: (HTMLElement | null)[]): void {
  const list = segments.filter((segment): segment is HTMLElement => segment !== null);
  const empty = list.find((segment) => segment.hasAttribute("data-placeholder"));
  (empty ?? list[0])?.focus();
}

/**
 * The segmented field shared by DateField, TimeField and the pickers: one spin button per part,
 * in the locale's order, with typing, arrows, Home/End, Page Up/Down and Backspace.
 */
export function SegmentGroup({
  layout,
  values,
  onValuesChange,
  locale,
  minuteStep,
  placeholderDate,
  disabled,
  readOnly,
  invalid,
  required,
  labelledBy,
  describedBy,
  labels,
  segmentsRef,
  trailing,
  leading,
  bare = false,
  className,
  id,
  "aria-label": ariaLabel,
  ...props
}: SegmentGroupProps): ReactElement {
  const groupId = useId(id, "ts-date-field");
  const typed = useRef<{ type: DateSegmentType | null; text: string }>({ type: null, text: "" });
  const interactive = !disabled && !readOnly;
  const cycle = layout.hourCycle;
  const nameOf = (type: DateSegmentType) => labels.segments?.[type] ?? getFieldName(locale, type);

  const segmentIndex = (type: DateSegmentType) => layout.types.indexOf(type);
  const focusSegment = (index: number) => segmentsRef.current[index]?.focus();

  const update = (type: DateSegmentType, value: number | undefined) => {
    const next: SegmentValues = { ...values, [type]: value };
    if (value === undefined) delete next[type];
    if (
      type === "hour" &&
      value !== undefined &&
      layout.types.includes("dayPeriod") &&
      next.dayPeriod === undefined
    ) {
      next.dayPeriod = 0;
    }
    onValuesChange(next);
  };

  const handleKeyDown = (type: DateSegmentType, event: KeyboardEvent<HTMLElement>) => {
    const index = segmentIndex(type);
    const rtl = isRtl(event.currentTarget);
    const key = event.key;
    if (key === "ArrowLeft" || key === "ArrowRight") {
      event.preventDefault();
      const forward = (key === "ArrowRight") !== rtl;
      focusSegment(index + (forward ? 1 : -1));
      return;
    }
    if (event.metaKey || event.ctrlKey || event.altKey || key === "Tab") return;
    if (!interactive) {
      if (key.length === 1 || key === "Backspace" || key === "Delete") event.preventDefault();
      return;
    }
    const spec = segmentSpec(type, values, cycle, minuteStep);
    const current = values[type];
    const start = () => current ?? placeholderFor(type, placeholderDate ?? getToday(), cycle);
    const set = (value: number) => {
      event.preventDefault();
      typed.current = { type: null, text: "" };
      update(type, value);
    };
    switch (key) {
      case "ArrowUp":
        return set(current === undefined ? start() : stepValue(current, spec.step, spec));
      case "ArrowDown":
        return set(current === undefined ? start() : stepValue(current, -spec.step, spec));
      case "PageUp":
        return set(current === undefined ? start() : stepValue(current, spec.bigStep, spec));
      case "PageDown":
        return set(current === undefined ? start() : stepValue(current, -spec.bigStep, spec));
      case "Home":
        return set(spec.min);
      case "End":
        return set(spec.max);
      case "Backspace":
      case "Delete": {
        event.preventDefault();
        const buffer = typed.current.type === type ? typed.current.text : "";
        if (buffer.length > 1 && type !== "dayPeriod") {
          const shorter = buffer.slice(0, -1);
          typed.current = { type, text: shorter };
          update(type, Number(shorter) >= spec.min ? Number(shorter) : undefined);
          return;
        }
        typed.current = { type: null, text: "" };
        if (current !== undefined) update(type, undefined);
        else if (key === "Backspace") focusSegment(index - 1);
        return;
      }
    }
    if (key.length > 2) return;
    event.preventDefault();
    handleText(type, key);
  };

  const handleText = (type: DateSegmentType, text: string) => {
    if (!interactive) return;
    const index = segmentIndex(type);
    if (type === "dayPeriod") {
      const lower = text.toLocaleLowerCase(locale);
      const [am, pm] = layout.dayPeriodNames.map((name) => name.toLocaleLowerCase(locale));
      if (am?.startsWith(lower) || lower === "a") update(type, 0);
      else if (pm?.startsWith(lower) || lower === "p") update(type, 1);
      return;
    }
    const digit = parseDigit(text);
    if (digit === null) {
      if (values[type] !== undefined && /[\p{P}\p{Zs}]/u.test(text)) focusSegment(index + 1);
      return;
    }
    const spec = segmentSpec(type, values, cycle, minuteStep);
    const previous = typed.current.type === type ? typed.current.text : "";
    let buffer = `${previous}${digit}`;
    if (Number(buffer) > spec.max || buffer.length > spec.digits) buffer = String(digit);
    const number = Number(buffer);
    typed.current = { type, text: buffer };
    if (number >= spec.min) update(type, number);
    const done = buffer.length >= spec.digits || number * 10 > spec.max;
    if (done) {
      typed.current = { type: null, text: "" };
      focusSegment(index + 1);
    }
  };

  const display = (type: DateSegmentType): string => {
    const value = values[type];
    if (value === undefined) return type === "year" ? "––––" : "––";
    if (type === "dayPeriod") return layout.dayPeriodNames[value] ?? "";
    const spec = segmentSpec(type, values, cycle, minuteStep);
    return formatSegmentNumber(value, locale, spec.pad);
  };

  const valueText = (type: DateSegmentType): string => {
    const value = values[type];
    if (value === undefined) return labels.empty;
    if (type === "dayPeriod") return layout.dayPeriodNames[value] ?? "";
    if (type === "month") {
      const name = new Intl.DateTimeFormat(locale, { month: "long", timeZone: "UTC" }).format(
        new Date(Date.UTC(2023, value - 1, 1)),
      );
      return `${formatSegmentNumber(value, locale)} – ${name}`;
    }
    return formatSegmentNumber(value, locale);
  };

  const nameIds = [labelledBy, ariaLabel === undefined ? undefined : groupId].filter(Boolean);
  if (nameIds.length === 0) nameIds.push(groupId);
  let segmentPosition = -1;
  return (
    // biome-ignore lint/a11y/useSemanticElements: the segments form one control; a fieldset would add form semantics and default styles
    <div
      role="group"
      id={groupId}
      aria-labelledby={
        labelledBy !== undefined && ariaLabel !== undefined
          ? `${labelledBy} ${groupId}`
          : labelledBy
      }
      aria-label={ariaLabel}
      aria-describedby={describedBy}
      aria-disabled={disabled || undefined}
      className={cx(!bare && "ts-input", "ts-date-field", className)}
      data-invalid={flag(invalid)}
      data-readonly={flag(readOnly)}
      data-disabled={flag(disabled)}
      {...props}
      onPointerDown={(event) => {
        if (event.target !== event.currentTarget || disabled) return;
        event.preventDefault();
        focusFirstSegment(segmentsRef.current);
      }}
    >
      {leading}
      <span className="ts-date-field-segments">
        {layout.parts.map((part, partIndex) => {
          if (part.type === "literal") {
            return (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: literals keep their position in the locale pattern
                key={`literal-${partIndex}`}
                aria-hidden="true"
                className="ts-date-field-literal"
              >
                {part.value}
              </span>
            );
          }
          segmentPosition += 1;
          const position = segmentPosition;
          const type = part.type;
          const spec = segmentSpec(type, values, cycle, minuteStep);
          const value = values[type];
          const segmentId = `${groupId}-${type}`;
          return (
            <span
              key={type}
              ref={(node) => {
                segmentsRef.current[position] = node;
              }}
              id={segmentId}
              role="spinbutton"
              tabIndex={disabled ? -1 : 0}
              aria-label={nameOf(type)}
              aria-labelledby={[...nameIds, segmentId].join(" ")}
              aria-describedby={describedBy}
              aria-valuenow={value}
              aria-valuemin={spec.min}
              aria-valuemax={spec.max}
              aria-valuetext={valueText(type)}
              aria-invalid={invalid || undefined}
              aria-required={required || undefined}
              aria-readonly={readOnly || undefined}
              aria-disabled={disabled || undefined}
              contentEditable={interactive}
              suppressContentEditableWarning
              spellCheck={false}
              autoCorrect="off"
              autoCapitalize="off"
              inputMode={type === "dayPeriod" ? "text" : "numeric"}
              enterKeyHint="next"
              className="ts-date-segment"
              data-type={type}
              data-placeholder={flag(value === undefined)}
              onKeyDown={(event) => handleKeyDown(type, event)}
              onBeforeInput={(event: FormEvent<HTMLSpanElement>) => {
                event.preventDefault();
                const data = (event.nativeEvent as InputEvent).data;
                if (data) for (const character of data) handleText(type, character);
              }}
              onFocus={() => {
                typed.current = { type: null, text: "" };
              }}
              onPaste={(event) => event.preventDefault()}
            >
              {display(type)}
            </span>
          );
        })}
      </span>
      {trailing}
    </div>
  );
}

export interface HiddenValueInputProps {
  name: string | undefined;
  form?: string | undefined;
  value: string;
  required: boolean;
  disabled: boolean;
  validationMessage: string;
  inputRef: RefObject<HTMLInputElement | null>;
  onFocus: () => void;
}

/**
 * A hidden text input that submits the value and takes part in native form validation: `required`
 * and the field's own error block submitting, and the browser's message points at the field.
 */
export function HiddenValueInput({
  name,
  form,
  value,
  required,
  disabled,
  validationMessage,
  inputRef,
  onFocus,
}: HiddenValueInputProps): ReactElement {
  const ref = (node: HTMLInputElement | null) => {
    inputRef.current = node;
    node?.setCustomValidity(validationMessage);
  };
  return (
    <input
      ref={ref}
      type="text"
      aria-hidden="true"
      tabIndex={-1}
      name={name}
      form={form}
      value={value}
      required={required}
      disabled={disabled}
      style={visuallyHiddenStyle}
      data-ts-date-value=""
      onChange={() => {}}
      onFocus={onFocus}
    />
  );
}
