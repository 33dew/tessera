"use client";

import {
  addDays,
  addMonths,
  type CalendarDate,
  compareDates,
  type DateRange,
  daysBetween,
  endOfMonth,
  formatDate,
  formatDateRange,
  today as getToday,
  isSameDay,
  startOfMonth,
  toISODate,
  useControllableState,
} from "@tesseraui/core";
import { type CSSProperties, type ReactElement, type ReactNode, useRef, useState } from "react";
import { Button } from "./button.tsx";
import { type CalendarLabels, RangeCalendar } from "./calendar.tsx";
import { DateField, type DateFieldLabels, type ValidationMessage } from "./date-field.tsx";
import {
  focusCalendarDay,
  keepOpenInside,
  type PickerCalendarProps,
  PickerTrigger,
} from "./date-picker.tsx";
import { type FormControlProps, useFieldControl, useFieldError } from "./field.tsx";
import { cx, flag } from "./internal/cx.ts";
import { Icon } from "./internal/icons.tsx";
import { OptionList } from "./internal/option-list.tsx";
import { belowBreakpoint, useMediaQuery } from "./internal/use-media-query.ts";
import { Popover } from "./popover.tsx";

const CUSTOM_KEY = "custom";

/** A named range offered next to the calendars. */
export interface DateRangePreset {
  /** Stable id, also used to match a range back to its preset. */
  id: string;
  label: ReactNode;
  /** The range for a given today. */
  range: (today: CalendarDate) => DateRange;
}

function lastQuarter(today: CalendarDate): DateRange {
  const quarterStart = {
    year: today.year,
    month: Math.floor((today.month - 1) / 3) * 3 + 1,
    day: 1,
  };
  const start = addMonths(quarterStart, -3);
  return { start, end: endOfMonth(addMonths(start, 2)) };
}

/** Today, Last 7 days, Last 30 days, This month and Last quarter, with English labels. */
export const defaultDateRangePresets: DateRangePreset[] = [
  { id: "today", label: "Today", range: (today) => ({ start: today, end: today }) },
  {
    id: "last-7-days",
    label: "Last 7 days",
    range: (today) => ({ start: addDays(today, -6), end: today }),
  },
  {
    id: "last-30-days",
    label: "Last 30 days",
    range: (today) => ({ start: addDays(today, -29), end: today }),
  },
  {
    id: "this-month",
    label: "This month",
    range: (today) => ({ start: startOfMonth(today), end: endOfMonth(today) }),
  },
  { id: "last-quarter", label: "Last quarter", range: lastQuarter },
];

/** Texts of `DateRangePicker`. Defaults are English, except Today, which comes from `Intl`. */
export interface DateRangePickerLabels extends CalendarLabels, DateFieldLabels {
  openCalendar: string;
  closeCalendar: string;
  dialog: string;
  /** Names of the two segment groups in the field. */
  start: string;
  end: string;
  presets: string;
  /** The preset shown as selected when the range matches no other preset. */
  custom: string;
  apply: string;
  cancel: string;
  /** Footer text while a range is longer than allowed or being picked with a limit. */
  maxDays: (days: string) => string;
  minDays: (days: string) => string;
  /** Message when the typed end is before the start. */
  reversed: string;
}

const rangeLabels: Omit<DateRangePickerLabels, keyof CalendarLabels | keyof DateFieldLabels> = {
  openCalendar: "Open calendar",
  closeCalendar: "Close calendar",
  dialog: "Choose dates",
  start: "Start date",
  end: "End date",
  presets: "Presets",
  custom: "Custom",
  apply: "Apply",
  cancel: "Cancel",
  maxDays: (days) => `Up to ${days}.`,
  minDays: (days) => `At least ${days}.`,
  reversed: "The end date is before the start date.",
};

export interface DateRangePickerProps extends FormControlProps, PickerCalendarProps {
  value?: DateRange | null;
  defaultValue?: DateRange | null;
  onValueChange?: (value: DateRange | null) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  locale?: string;
  /** Earliest day that can be picked. */
  min?: CalendarDate | null;
  /** Latest day that can be picked. */
  max?: CalendarDate | null;
  isDateUnavailable?: (date: CalendarDate) => boolean;
  /** Shortest allowed range in days, counting both ends. */
  minDays?: number;
  /** Longest allowed range in days, counting both ends. */
  maxDays?: number;
  /** Presets beside the calendars, or `false` to hide them. A Custom entry is added at the end. */
  presets?: DateRangePreset[] | false;
  /** Commit as soon as the end is picked, without Apply and Cancel, as in filter bars. */
  closeOnSelect?: boolean;
  /** Number of months shown. Defaults to two, and one on narrow screens. */
  months?: number;
  /** Base name of the hidden inputs, which submit `name[start]` and `name[end]` as `YYYY-MM-DD`. */
  name?: string;
  form?: string;
  /** Id of the field. Taken from the surrounding `Field` when omitted. */
  id?: string;
  validationMessage?: ValidationMessage;
  labels?: Partial<DateRangePickerLabels>;
  "aria-label"?: string;
  className?: string;
  style?: CSSProperties;
}

function rangeKey(range: DateRange | null): string {
  return range === null ? "" : `${toISODate(range.start)}/${toISODate(range.end)}`;
}

function sameRange(a: DateRange | null, b: DateRange | null): boolean {
  return rangeKey(a) === rangeKey(b);
}

function DateRangePickerComposed({
  value: valueProp,
  defaultValue = null,
  onValueChange,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  locale,
  min = null,
  max = null,
  isDateUnavailable,
  minDays,
  maxDays,
  presets = defaultDateRangePresets,
  closeOnSelect = false,
  months: monthsProp,
  firstDayOfWeek,
  showWeekNumbers,
  timeZone,
  name,
  form,
  id,
  disabled,
  readOnly,
  invalid,
  required,
  validationMessage,
  labels: labelOverrides,
  "aria-label": ariaLabel,
  className,
  style,
}: DateRangePickerProps): ReactElement {
  const labels = { ...rangeLabels, ...labelOverrides };
  const control = useFieldControl({ id, disabled, readOnly, invalid, required }, "ts-date-range");
  const [open, setOpenState] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });
  const [value, setValue] = useControllableState<DateRange | null>({
    value: valueProp,
    defaultValue,
    onChange: onValueChange,
  });
  const [start, setStart] = useState<CalendarDate | null>(value?.start ?? null);
  const [end, setEnd] = useState<CalendarDate | null>(value?.end ?? null);
  const synced = useRef(rangeKey(value));
  if (synced.current !== rangeKey(value)) {
    synced.current = rangeKey(value);
    if (value !== null || (start !== null && end !== null)) {
      setStart(value?.start ?? null);
      setEnd(value?.end ?? null);
    }
  }
  const fields = useRef({ start, end });
  fields.current = { start, end };
  const updateFields = (nextStart: CalendarDate | null, nextEnd: CalendarDate | null) => {
    fields.current = { start: nextStart, end: nextEnd };
    setStart(nextStart);
    setEnd(nextEnd);
    const next =
      nextStart !== null && nextEnd !== null && compareDates(nextStart, nextEnd) <= 0
        ? { start: nextStart, end: nextEnd }
        : null;
    if (!sameRange(next, value)) {
      synced.current = rangeKey(next);
      setValue(next);
    }
  };

  const [draft, setDraft] = useState<DateRange | null>(value);
  const [anchor, setAnchor] = useState<CalendarDate | null>(null);
  const [calendarKey, setCalendarKey] = useState(0);
  const wasOpen = useRef(open);
  if (wasOpen.current !== open) {
    wasOpen.current = open;
    if (open) {
      setDraft(value);
      setAnchor(null);
    }
  }
  const narrow = useMediaQuery(belowBreakpoint("--ts-bp-md", "768px"));
  const months = monthsProp ?? (narrow ? 1 : 2);
  const today = getToday(timeZone);
  const fieldRef = useRef<HTMLDivElement | null>(null);

  const commit = (range: DateRange | null) => {
    updateFields(range?.start ?? null, range?.end ?? null);
    setOpenState(false);
  };

  const dayCount = (range: DateRange) =>
    new Intl.NumberFormat(locale, { style: "unit", unit: "day", unitDisplay: "long" }).format(
      daysBetween(range.start, range.end) + 1,
    );
  const daysText = (days: number) =>
    new Intl.NumberFormat(locale, { style: "unit", unit: "day", unitDisplay: "long" }).format(days);

  let rangeError: string | null = null;
  if (start !== null && end !== null && compareDates(start, end) > 0) rangeError = labels.reversed;
  else if (
    value !== null &&
    maxDays !== undefined &&
    daysBetween(value.start, value.end) + 1 > maxDays
  ) {
    rangeError = labels.maxDays(daysText(maxDays));
  } else if (
    value !== null &&
    minDays !== undefined &&
    daysBetween(value.start, value.end) + 1 < minDays
  ) {
    rangeError = labels.minDays(daysText(minDays));
  }
  useFieldError(rangeError);
  const fieldInvalid = control.invalid || rangeError !== null;

  const presetItems =
    presets === false ? [] : presets.map((preset) => ({ preset, range: preset.range(today) }));
  const matched = presetItems.find((item) => sameRange(item.range, draft));
  const hint = (range: DateRange) => {
    const options: Intl.DateTimeFormatOptions = { day: "2-digit", month: "2-digit" };
    if (isSameDay(range.start, range.end)) return formatDate(range.start, locale, options);
    return `${formatDate(range.start, locale, options)} – ${formatDate(range.end, locale, options)}`;
  };

  let summary: ReactNode = null;
  if (anchor !== null) {
    summary = (
      <>
        <strong>{labels.selectEndDate}</strong>
        {maxDays === undefined ? null : (
          <span className="ts-picker-footer-muted"> · {labels.maxDays(daysText(maxDays))}</span>
        )}
      </>
    );
  } else if (draft !== null) {
    summary = (
      <>
        <strong>
          {formatDateRange(draft, locale, { day: "numeric", month: "short", year: "numeric" })}
        </strong>
        <span className="ts-picker-footer-muted"> · {dayCount(draft)}</span>
      </>
    );
  }

  const fieldProps = {
    locale,
    min,
    max,
    isDateUnavailable,
    form,
    disabled: control.disabled,
    readOnly: control.readOnly,
    required: control.required,
    invalid: fieldInvalid,
    validationMessage,
    labels: labelOverrides,
  };

  return (
    <Popover.Root open={open} onOpenChange={setOpenState}>
      <Popover.Anchor asChild>
        {/* biome-ignore lint/a11y/useSemanticElements: the two date fields form one control; a fieldset would add form semantics and default styles */}
        <div
          ref={fieldRef}
          role="group"
          id={control.id}
          aria-labelledby={control.labelledBy}
          aria-label={control.labelledBy ? undefined : ariaLabel}
          aria-describedby={control.describedBy}
          aria-disabled={control.disabled || undefined}
          className={cx("ts-input", "ts-date-picker", "ts-date-range-field", className)}
          style={style}
          data-invalid={flag(fieldInvalid)}
          data-readonly={flag(control.readOnly)}
          data-disabled={flag(control.disabled)}
        >
          <DateField.Root
            {...fieldProps}
            id={`${control.id}-start`}
            name={name === undefined ? undefined : `${name}[start]`}
            aria-label={labels.start}
            value={start}
            defaultValue={defaultValue?.start ?? null}
            onValueChange={(date) => updateFields(date, fields.current.end)}
          >
            <DateField.Input bare />
          </DateField.Root>
          <span aria-hidden="true" className="ts-date-range-separator">
            –
          </span>
          <DateField.Root
            {...fieldProps}
            id={`${control.id}-end`}
            name={name === undefined ? undefined : `${name}[end]`}
            aria-label={labels.end}
            value={end}
            defaultValue={defaultValue?.end ?? null}
            onValueChange={(date) => updateFields(fields.current.start, date)}
          >
            <DateField.Input bare />
            <span className="ts-date-range-trigger">
              <PickerTrigger
                open={open}
                openLabel={labels.openCalendar}
                closeLabel={labels.closeCalendar}
              />
            </span>
          </DateField.Root>
        </div>
      </Popover.Anchor>
      <Popover.Content
        className="ts-date-picker-content ts-date-range-content"
        data-narrow={flag(narrow)}
        aria-label={labels.dialog}
        side="bottom"
        align="start"
        sideOffset={4}
        onOpenAutoFocus={focusCalendarDay}
        onInteractOutside={keepOpenInside(fieldRef)}
      >
        <div className="ts-date-range-body">
          {presets === false ? null : (
            <OptionList
              className="ts-date-range-presets"
              label={labels.presets}
              items={[
                ...presetItems.map(({ preset, range }) => ({
                  key: `preset:${preset.id}`,
                  label: preset.label,
                  hint: hint(range),
                  selected: matched?.preset.id === preset.id,
                })),
                {
                  key: CUSTOM_KEY,
                  label: labels.custom,
                  hint: draft !== null && matched === undefined ? hint(draft) : undefined,
                  selected: draft !== null && matched === undefined,
                },
              ]}
              onChoose={(key) => {
                const item = presetItems.find((entry) => `preset:${entry.preset.id}` === key);
                if (item === undefined || control.readOnly) return;
                setAnchor(null);
                setDraft(item.range);
                setCalendarKey((count) => count + 1);
                if (closeOnSelect) commit(item.range);
              }}
            />
          )}
          <RangeCalendar
            key={calendarKey}
            locale={locale}
            months={months}
            showOutsideDays={false}
            min={min}
            max={max}
            isDateUnavailable={isDateUnavailable}
            minDays={minDays}
            maxDays={maxDays}
            firstDayOfWeek={firstDayOfWeek}
            showWeekNumbers={showWeekNumbers}
            timeZone={timeZone}
            labels={labelOverrides}
            readOnly={control.readOnly}
            defaultFocusedDate={draft?.start}
            value={draft}
            onAnchorChange={setAnchor}
            onValueChange={(range) => {
              setDraft(range);
              if (closeOnSelect) commit(range);
            }}
          />
        </div>
        <div className="ts-picker-footer">
          <span className="ts-picker-footer-text">
            <Icon name="calendar" />
            <span>{summary}</span>
          </span>
          {closeOnSelect ? null : (
            <span className="ts-picker-actions">
              <Button size="sm" variant="outline" onClick={() => setOpenState(false)}>
                {labels.cancel}
              </Button>
              <Button
                size="sm"
                disabled={control.readOnly || anchor !== null}
                onClick={() => commit(draft)}
              >
                {labels.apply}
              </Button>
            </span>
          )}
        </div>
      </Popover.Content>
    </Popover.Root>
  );
}

/**
 * A range of days typed into two segmented fields or picked from two months side by side (one on
 * narrow screens) with a column of presets. The first pick sets the start, hovering or moving
 * focus previews the range, the second pick sets the end, and Apply commits. `minDays` and
 * `maxDays` limit the length. Submits `name[start]` and `name[end]`.
 *
 * @example
 * <Field label="Report period">
 *   <DateRangePicker name="period" maxDays={366} />
 * </Field>
 */
export const DateRangePicker: typeof DateRangePickerComposed = DateRangePickerComposed;
