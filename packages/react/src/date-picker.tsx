"use client";

import {
  type CalendarDate,
  compareDateTimes,
  type DateTimeValue,
  type DayOfWeek,
  type TimeValue,
  toISODate,
  useControllableState,
} from "@tesseraui/core";
import { type ReactElement, type ReactNode, type RefObject, useRef, useState } from "react";
import { Button } from "./button.tsx";
import { Calendar, type CalendarLabels } from "./calendar.tsx";
import {
  DateField,
  type DateFieldLabels,
  type DateFieldRootProps,
  DateTimeFieldInput,
  DateTimeFieldRoot,
  type DateTimeFieldRootProps,
  useSegmentedControl,
} from "./date-field.tsx";
import { cx } from "./internal/cx.ts";
import { Icon } from "./internal/icons.tsx";
import { OptionList } from "./internal/option-list.tsx";
import { Popover } from "./popover.tsx";

/** Calendar options shared by the pickers. */
export interface PickerCalendarProps {
  /** First day of the week, as in `Date#getDay` (`0` is Sunday). Defaults to the locale's. */
  firstDayOfWeek?: DayOfWeek;
  /** Show ISO week numbers in the calendar. */
  showWeekNumbers?: boolean;
  /** IANA time zone used to find today. */
  timeZone?: string;
}

/** Texts of the pickers. Defaults are English, except Today, which comes from `Intl`. */
export interface DatePickerLabels extends CalendarLabels, DateFieldLabels {
  openCalendar: string;
  closeCalendar: string;
  /** Name of the popover dialog. */
  dialog: string;
}

const datePickerLabels = {
  openCalendar: "Open calendar",
  closeCalendar: "Close calendar",
  dialog: "Choose date",
};

/** Moves focus to the calendar's focused day when a picker opens. */
export function focusCalendarDay(event: Event): void {
  const container = event.currentTarget;
  if (!(container instanceof HTMLElement)) return;
  const day = container.querySelector<HTMLElement>('.ts-calendar-day[tabindex="0"]');
  if (day === null) return;
  event.preventDefault();
  day.focus();
}

/** Keeps the picker open while the user types into its own field. */
export function keepOpenInside(
  anchor: RefObject<HTMLElement | null>,
): (event: CustomEvent<{ originalEvent: Event }>) => void {
  return (event: CustomEvent<{ originalEvent: Event }>) => {
    const target = event.detail.originalEvent.target;
    if (target instanceof Node && anchor.current?.contains(target)) event.preventDefault();
  };
}

export function PickerTrigger({
  open,
  openLabel,
  closeLabel,
  icon = "calendar",
}: {
  open: boolean;
  openLabel: string;
  closeLabel: string;
  icon?: "calendar" | "clock";
}): ReactElement {
  const control = useSegmentedControl();
  return (
    <Popover.Trigger asChild>
      <button
        type="button"
        className="ts-input-button ts-date-picker-trigger"
        aria-label={open ? closeLabel : openLabel}
        disabled={control.disabled || control.readOnly}
      >
        <Icon name={icon} />
      </button>
    </Popover.Trigger>
  );
}

export interface DatePickerProps
  extends Omit<DateFieldRootProps, "children" | "labels">,
    PickerCalendarProps {
  /** Controlled open state of the calendar. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Show the Today button under the calendar. */
  showTodayButton?: boolean;
  /** Text in the calendar footer, such as why some days are unavailable. */
  calendarFooter?: ReactNode;
  labels?: Partial<DatePickerLabels>;
}

function DatePickerComposed({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  value: valueProp,
  defaultValue = null,
  onValueChange,
  firstDayOfWeek,
  showWeekNumbers,
  timeZone,
  showTodayButton = true,
  calendarFooter,
  labels: labelOverrides,
  className,
  style,
  ...fieldProps
}: DatePickerProps): ReactElement {
  const [open, setOpen] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });
  const [value, setValue] = useControllableState<CalendarDate | null>({
    value: valueProp,
    defaultValue,
    onChange: onValueChange,
  });
  const labels = { ...datePickerLabels, ...labelOverrides };
  const anchor = useRef<HTMLDivElement | null>(null);
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <DateField.Root
        {...fieldProps}
        labels={labelOverrides}
        value={value}
        defaultValue={defaultValue}
        onValueChange={setValue}
      >
        <Popover.Anchor asChild>
          <DateField.Input ref={anchor} className={cx("ts-date-picker", className)} style={style}>
            <PickerTrigger
              open={open}
              openLabel={labels.openCalendar}
              closeLabel={labels.closeCalendar}
            />
          </DateField.Input>
        </Popover.Anchor>
      </DateField.Root>
      <Popover.Content
        className="ts-date-picker-content"
        aria-label={labels.dialog}
        side="bottom"
        align="start"
        sideOffset={4}
        onOpenAutoFocus={focusCalendarDay}
        onInteractOutside={keepOpenInside(anchor)}
      >
        <Calendar
          key={value === null ? "" : toISODate(value)}
          locale={fieldProps.locale}
          min={fieldProps.min}
          max={fieldProps.max}
          isDateUnavailable={fieldProps.isDateUnavailable}
          firstDayOfWeek={firstDayOfWeek}
          showWeekNumbers={showWeekNumbers}
          timeZone={timeZone}
          labels={labelOverrides}
          value={value}
          readOnly={fieldProps.readOnly}
          showTodayButton={showTodayButton}
          footer={calendarFooter}
          onValueChange={setValue}
          onSelect={() => setOpen(false)}
        />
      </Popover.Content>
    </Popover.Root>
  );
}

/**
 * A date typed into a segmented field or picked from a calendar in a popover, following the APG
 * date picker dialog: the button opens the calendar with focus on the selected day (or today),
 * choosing a day closes it and Escape cancels. Typing keeps the calendar in sync. Invalid and
 * out-of-range dates put a message into the surrounding `Field`. Submits `YYYY-MM-DD`.
 *
 * @example
 * <Field label="Delivery date">
 *   <DatePicker name="delivery" locale="pl-PL" min={today()}
 *     isDateUnavailable={(date) => getDayOfWeek(date) === 0} />
 * </Field>
 */
export const DatePicker: typeof DatePickerComposed = DatePickerComposed;

/** Texts of `DateTimePicker`. */
export interface DateTimePickerLabels extends DatePickerLabels {
  /** Name of the time list. */
  time: string;
  apply: string;
  cancel: string;
}

const dateTimePickerLabels = {
  openCalendar: "Open date and time picker",
  closeCalendar: "Close date and time picker",
  dialog: "Choose date and time",
  time: "Time",
  apply: "Apply",
  cancel: "Cancel",
};

export interface DateTimePickerProps
  extends Omit<DateTimeFieldRootProps, "children" | "labels">,
    PickerCalendarProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Minutes between the times offered in the popover. */
  timeStep?: number;
  /** Times that cannot be picked on a day, such as those after a cut-off. */
  isTimeUnavailable?: (time: TimeValue, date: CalendarDate) => boolean;
  /** Text in the popover footer. Defaults to the runtime time zone, since the value has none. */
  footer?: ReactNode;
  labels?: Partial<DateTimePickerLabels>;
}

function timeZoneText(locale: string | undefined): string {
  const formatter = new Intl.DateTimeFormat(locale, { timeZoneName: "longOffset" });
  const zone = formatter.resolvedOptions().timeZone;
  const offset = formatter.formatToParts(new Date()).find((part) => part.type === "timeZoneName");
  return offset === undefined ? zone : `${zone} · ${offset.value}`;
}

function dateOf(value: DateTimeValue | null): CalendarDate | null {
  return value === null ? null : { year: value.year, month: value.month, day: value.day };
}

function timeOf(value: DateTimeValue | null): TimeValue | null {
  if (value === null) return null;
  return value.second === undefined
    ? { hour: value.hour, minute: value.minute }
    : { hour: value.hour, minute: value.minute, second: value.second };
}

function DateTimePickerComposed({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  value: valueProp,
  defaultValue = null,
  onValueChange,
  firstDayOfWeek,
  showWeekNumbers,
  timeZone,
  timeStep = 30,
  isTimeUnavailable,
  footer,
  labels: labelOverrides,
  className,
  style,
  ...fieldProps
}: DateTimePickerProps): ReactElement {
  const [open, setOpenState] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });
  const [value, setValue] = useControllableState<DateTimeValue | null>({
    value: valueProp,
    defaultValue,
    onChange: onValueChange,
  });
  const labels = { ...dateTimePickerLabels, ...labelOverrides };
  const anchor = useRef<HTMLDivElement | null>(null);
  const [draftDate, setDraftDate] = useState<CalendarDate | null>(() => dateOf(value));
  const [draftTime, setDraftTime] = useState<TimeValue | null>(() => timeOf(value));
  const wasOpen = useRef(open);
  if (wasOpen.current !== open) {
    wasOpen.current = open;
    if (open) {
      setDraftDate(dateOf(value));
      setDraftTime(timeOf(value));
    }
  }
  const { locale, min = null, max = null } = fieldProps;

  const slotUnavailable = (time: TimeValue) => {
    if (draftDate === null) return false;
    const candidate = { ...draftDate, ...time };
    if (min !== null && compareDateTimes(candidate, min) < 0) return true;
    if (max !== null && compareDateTimes(candidate, max) > 0) return true;
    return Boolean(isTimeUnavailable?.(time, draftDate));
  };
  const slots: TimeValue[] = [];
  for (let minutes = 0; minutes < 24 * 60; minutes += Math.max(1, timeStep)) {
    slots.push({ hour: Math.floor(minutes / 60), minute: minutes % 60 });
  }
  const timeFormat: Intl.DateTimeFormatOptions = { hour: "numeric", minute: "2-digit" };
  if (fieldProps.hourCycle !== undefined) timeFormat.hour12 = fieldProps.hourCycle === 12;
  const formatSlot = new Intl.DateTimeFormat(locale, { ...timeFormat, timeZone: "UTC" });
  const slotKey = (time: TimeValue) => `${time.hour}:${time.minute}`;

  const appliedTime = draftTime ?? { hour: 0, minute: 0 };
  const canApply = draftDate !== null && !slotUnavailable(appliedTime);
  const apply = () => {
    if (draftDate === null || !canApply) return;
    const time = appliedTime;
    setValue({ ...draftDate, hour: time.hour, minute: time.minute, second: time.second ?? 0 });
    setOpenState(false);
  };

  return (
    <Popover.Root open={open} onOpenChange={setOpenState}>
      <DateTimeFieldRoot
        {...fieldProps}
        labels={labelOverrides}
        value={value}
        defaultValue={defaultValue}
        onValueChange={setValue}
      >
        <Popover.Anchor asChild>
          <DateTimeFieldInput
            ref={anchor}
            className={cx("ts-date-picker", "ts-date-time-picker", className)}
            style={style}
          >
            <PickerTrigger
              open={open}
              openLabel={labels.openCalendar}
              closeLabel={labels.closeCalendar}
            />
          </DateTimeFieldInput>
        </Popover.Anchor>
      </DateTimeFieldRoot>
      <Popover.Content
        className="ts-date-picker-content ts-date-time-content"
        aria-label={labels.dialog}
        side="bottom"
        align="start"
        sideOffset={4}
        onOpenAutoFocus={focusCalendarDay}
        onInteractOutside={keepOpenInside(anchor)}
      >
        <div className="ts-date-time-body">
          <Calendar
            locale={locale}
            min={min}
            max={max}
            isDateUnavailable={fieldProps.isDateUnavailable}
            firstDayOfWeek={firstDayOfWeek}
            showWeekNumbers={showWeekNumbers}
            timeZone={timeZone}
            labels={labelOverrides}
            readOnly={fieldProps.readOnly}
            value={draftDate}
            onValueChange={setDraftDate}
          />
          <div className="ts-date-time-slots">
            <span aria-hidden="true" className="ts-date-time-slots-title">
              {labels.time}
            </span>
            <OptionList
              label={labels.time}
              items={slots.map((time) => ({
                key: slotKey(time),
                label: formatSlot.format(new Date(Date.UTC(2000, 0, 1, time.hour, time.minute))),
                selected:
                  draftTime !== null &&
                  draftTime.hour === time.hour &&
                  draftTime.minute === time.minute,
                disabled: slotUnavailable(time),
              }))}
              onChoose={(key) => {
                const time = slots.find((slot) => slotKey(slot) === key);
                if (time !== undefined) setDraftTime(time);
              }}
            />
          </div>
        </div>
        <div className="ts-picker-footer">
          <span className="ts-picker-footer-text">
            <Icon name="globe" />
            {footer ?? timeZoneText(locale)}
          </span>
          <span className="ts-picker-actions">
            <Button size="sm" variant="outline" onClick={() => setOpenState(false)}>
              {labels.cancel}
            </Button>
            <Button size="sm" disabled={!canApply} onClick={apply}>
              {labels.apply}
            </Button>
          </span>
        </div>
      </Popover.Content>
    </Popover.Root>
  );
}

/**
 * A local date and time (no time zone) typed into one segmented field or picked from a calendar
 * and a list of times in a popover. Apply commits, Cancel and Escape keep the previous value.
 * Submits `YYYY-MM-DDTHH:mm`, like `<input type="datetime-local">`.
 *
 * @example
 * <Field label="Publish at">
 *   <DateTimePicker name="publishAt" timeStep={30}
 *     isTimeUnavailable={(time) => time.hour >= 17} />
 * </Field>
 */
export const DateTimePicker: typeof DateTimePickerComposed = DateTimePickerComposed;
