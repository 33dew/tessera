"use client";

import {
  addDays,
  addMonths,
  addYears,
  type CalendarDate,
  clampDate,
  compareDates,
  composeEventHandlers,
  type DateRange,
  type DayOfWeek,
  daysBetween,
  endOfWeek,
  formatDate,
  formatSegmentNumber,
  getFirstDayOfWeek,
  getIsoWeekNumber,
  getMonthNames,
  getMonthWeeks,
  today as getToday,
  getWeekdayNames,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  toISODate,
  useCallbackRef,
  useControllableState,
  useId,
  useIsomorphicLayoutEffect,
  VisuallyHidden,
} from "@tesseraui/core";
import {
  type ButtonHTMLAttributes,
  createContext,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefObject,
  type TableHTMLAttributes,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import { cx, flag } from "./internal/cx.ts";
import { isRtl } from "./internal/direction.ts";
import { Icon } from "./internal/icons.tsx";
import { useFormReset } from "./internal/use-form-reset.ts";

/** Texts read by screen readers or shown in the calendar. Defaults are English. */
export interface CalendarLabels {
  previousMonth: string;
  nextMonth: string;
  previousYear: string;
  nextYear: string;
  previousYears: string;
  nextYears: string;
  /** Name of the heading button that opens the month view. */
  chooseMonth: string;
  /** Name of the heading button that opens the year view. */
  chooseYear: string;
  /** Text of the Today button, and the prefix in today's cell name. Defaults to `Intl.RelativeTimeFormat`. */
  today: string;
  /** Full name of the week number column. */
  week: string;
  /** Visible header of the week number column. */
  weekShort: string;
  /** Added to the name of days that cannot be picked. */
  unavailable: string;
  /** Announced in a range calendar once the start is picked. */
  selectEndDate: string;
  /** Name of the month grid, given the year. */
  months: (year: string) => string;
  /** Name of the year grid. */
  years: string;
}

const defaultLabels: Omit<CalendarLabels, "today" | "week"> = {
  previousMonth: "Previous month",
  nextMonth: "Next month",
  previousYear: "Previous year",
  nextYear: "Next year",
  previousYears: "Previous 12 years",
  nextYears: "Next 12 years",
  chooseMonth: "Choose month and year",
  chooseYear: "Choose year",
  weekShort: "Wk",
  unavailable: "unavailable",
  selectEndDate: "Select end date",
  months: (year) => `Months of ${year}`,
  years: "Years",
};

function capitalize(text: string, locale: string | undefined): string {
  return text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);
}

/** Labels for `locale`: the Today text and week column name come from `Intl`, the rest from `overrides` or English. */
export function resolveCalendarLabels(
  locale: string | undefined,
  overrides?: Partial<CalendarLabels>,
): CalendarLabels {
  let todayText = "Today";
  let week = "Week";
  try {
    todayText = capitalize(
      new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(0, "day"),
      locale,
    );
    week = capitalize(
      new Intl.DisplayNames(locale, { type: "dateTimeField" }).of("weekOfYear") ?? week,
      locale,
    );
  } catch {}
  return { ...defaultLabels, today: todayText, week, ...overrides };
}

/** The visible part of the calendar: days, months of a year, or a page of 12 years. */
export type CalendarView = "day" | "month" | "year";

interface DayState {
  selected: boolean;
  rangeStart: boolean;
  rangeEnd: boolean;
  inRange: boolean;
  preview: boolean;
  previewEnd: boolean;
}

const noDayState: DayState = {
  selected: false,
  rangeStart: false,
  rangeEnd: false,
  inRange: false,
  preview: false,
  previewEnd: false,
};

interface CalendarContextValue {
  locale: string | undefined;
  labels: CalendarLabels;
  firstDayOfWeek: DayOfWeek;
  showWeekNumbers: boolean;
  showOutsideDays: boolean;
  fixedWeeks: boolean;
  months: number;
  today: CalendarDate;
  min: CalendarDate | null;
  max: CalendarDate | null;
  disabled: boolean;
  readOnly: boolean;
  range: boolean;
  view: CalendarView;
  setView: (view: CalendarView) => void;
  focusedDate: CalendarDate;
  visibleStart: CalendarDate;
  moveFocus: (date: CalendarDate, direction: number, focus?: boolean) => void;
  setVisibleStart: (date: CalendarDate) => void;
  focusRequest: RefObject<boolean>;
  isUnavailable: (date: CalendarDate) => boolean;
  isOutOfBounds: (date: CalendarDate) => boolean;
  getDayState: (date: CalendarDate) => DayState;
  selectDate: (date: CalendarDate) => void;
  hoverDate: (date: CalendarDate | null) => void;
  anchorDate: CalendarDate | null;
  startRangeAt: (date: CalendarDate) => void;
  selection: DateRange | null;
  headingId: string;
}

const CalendarContext = createContext<CalendarContextValue | null>(null);

function useCalendar(part: string): CalendarContextValue {
  const context = useContext(CalendarContext);
  if (context === null) throw new Error(`Calendar.${part} must be rendered inside Calendar.Root`);
  return context;
}

const MAX_SEARCH = 366 * 2;

interface CalendarBaseProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "defaultValue" | "onChange" | "onSelect"> {
  /** BCP 47 locale for month and weekday names. Defaults to the runtime locale. */
  locale?: string;
  /**
   * First day of the week, as in `Date#getDay` (`0` is Sunday). Defaults to the locale's, from
   * `Intl.Locale#getWeekInfo()`: Monday for `pl-PL` or `de-DE`, Sunday for `en-US`.
   */
  firstDayOfWeek?: DayOfWeek;
  /** Show ISO week numbers in front of each week. */
  showWeekNumbers?: boolean;
  /** Show the days of the previous and next month that fill the first and last week. */
  showOutsideDays?: boolean;
  /** Always render six weeks, so the height does not change between months. */
  fixedWeeks?: boolean;
  /** Earliest day that can be picked. */
  min?: CalendarDate | null;
  /** Latest day that can be picked. */
  max?: CalendarDate | null;
  /** Days that cannot be picked, such as weekends or holidays. They are skipped by the arrow keys. */
  isDateUnavailable?: (date: CalendarDate) => boolean;
  /** Controlled day that has keyboard focus. Also decides which month is shown. */
  focusedDate?: CalendarDate;
  /** Day focused first when uncontrolled. Defaults to the selection or today. */
  defaultFocusedDate?: CalendarDate;
  onFocusedDateChange?: (date: CalendarDate) => void;
  /** Number of months shown side by side. */
  months?: number;
  /** Controlled view. */
  view?: CalendarView;
  defaultView?: CalendarView;
  onViewChange?: (view: CalendarView) => void;
  /** IANA time zone used to find today. Defaults to the runtime's. */
  timeZone?: string;
  disabled?: boolean;
  /** Navigate without changing the selection. */
  readOnly?: boolean;
  labels?: Partial<CalendarLabels>;
  ref?: Ref<HTMLDivElement>;
}

export interface CalendarRootProps extends CalendarBaseProps {
  /** Controlled selected day. `null` for none. */
  value?: CalendarDate | null;
  defaultValue?: CalendarDate | null;
  onValueChange?: (value: CalendarDate | null) => void;
  /** Called on every pick, also when the day is already selected. */
  onSelect?: (date: CalendarDate) => void;
  /** Name of a hidden input that submits the day as `YYYY-MM-DD`. */
  name?: string;
}

export interface RangeCalendarRootProps extends CalendarBaseProps {
  /** Controlled range. `null` for none. */
  value?: DateRange | null;
  defaultValue?: DateRange | null;
  /** Called once both ends are picked. */
  onValueChange?: (value: DateRange | null) => void;
  /** Shortest allowed range in days, counting both ends. */
  minDays?: number;
  /** Longest allowed range in days, counting both ends. Days beyond it are disabled while the start is set. */
  maxDays?: number;
  /** Called when the first end is picked (with the day) and when the range is finished (with `null`). */
  onAnchorChange?: (anchor: CalendarDate | null) => void;
  /** Base name of hidden inputs that submit `name[start]` and `name[end]` as `YYYY-MM-DD`. */
  name?: string;
}

function orderRange(a: CalendarDate, b: CalendarDate): DateRange {
  return compareDates(a, b) <= 0 ? { start: a, end: b } : { start: b, end: a };
}

function findAvailable(
  from: CalendarDate,
  direction: number,
  isAvailable: (date: CalendarDate) => boolean,
): CalendarDate | null {
  let candidate = from;
  for (let step = 0; step < MAX_SEARCH; step += 1) {
    if (isAvailable(candidate)) return candidate;
    candidate = addDays(candidate, direction);
  }
  return null;
}

interface CalendarStateOptions extends CalendarBaseProps {
  range: boolean;
  getDayState: (
    date: CalendarDate,
    hovered: CalendarDate | null,
    focused: CalendarDate,
  ) => DayState;
  selectDate: (date: CalendarDate) => void;
  extraUnavailable?: ((date: CalendarDate) => boolean) | undefined;
  anchorDate: CalendarDate | null;
  startRangeAt?: ((date: CalendarDate) => void) | undefined;
  initialDate: CalendarDate | null;
  selection: DateRange | null;
}

function useCalendarState(options: CalendarStateOptions): CalendarContextValue {
  const {
    locale,
    firstDayOfWeek: firstDayOfWeekProp,
    showWeekNumbers = false,
    showOutsideDays = true,
    fixedWeeks = false,
    min = null,
    max = null,
    isDateUnavailable,
    months = 1,
    timeZone,
    disabled = false,
    readOnly = false,
    labels: labelOverrides,
  } = options;
  const today = useMemo(() => getToday(timeZone), [timeZone]);
  const firstDayOfWeek = useMemo(
    () => firstDayOfWeekProp ?? getFirstDayOfWeek(locale),
    [firstDayOfWeekProp, locale],
  );
  const labels = useMemo(
    () => resolveCalendarLabels(locale, labelOverrides),
    [locale, labelOverrides],
  );
  const { extraUnavailable } = options;
  const isOutOfBounds = (date: CalendarDate) =>
    (min !== null && compareDates(date, min) < 0) || (max !== null && compareDates(date, max) > 0);
  const isUnavailable = (date: CalendarDate) =>
    isOutOfBounds(date) || Boolean(isDateUnavailable?.(date)) || Boolean(extraUnavailable?.(date));

  const initialFocus = useRef<CalendarDate | null>(null);
  if (initialFocus.current === null) {
    const start = clampDate(options.defaultFocusedDate ?? options.initialDate ?? today, min, max);
    initialFocus.current =
      findAvailable(start, 1, (date) => !isUnavailable(date) && !isOutOfBounds(date)) ??
      findAvailable(start, -1, (date) => !isUnavailable(date) && !isOutOfBounds(date)) ??
      start;
  }
  const [focusedDate, setFocusedDate] = useControllableState<CalendarDate>({
    value: options.focusedDate,
    defaultValue: initialFocus.current,
    onChange: options.onFocusedDateChange,
  });
  const [visibleStart, setVisibleStartState] = useState(() => startOfMonth(focusedDate));
  const [view, setView] = useControllableState<CalendarView>({
    value: options.view,
    defaultValue: options.defaultView ?? "day",
    onChange: options.onViewChange,
  });
  const [hovered, setHovered] = useState<CalendarDate | null>(null);
  const focusRequest = useRef(false);
  const headingId = useId(undefined, "ts-calendar-heading");

  const lastVisible = addMonths(visibleStart, months - 1);
  let shownStart = visibleStart;
  if (compareDates(focusedDate, visibleStart) < 0) shownStart = startOfMonth(focusedDate);
  else if (compareDates(focusedDate, { ...lastVisible, day: 31 }) > 0) {
    shownStart = addMonths(startOfMonth(focusedDate), -(months - 1));
  }
  if (shownStart !== visibleStart && !isSameDay(shownStart, visibleStart)) {
    setVisibleStartState(shownStart);
  }

  const moveFocus = (date: CalendarDate, direction: number, focus = true) => {
    let target = clampDate(date, min, max);
    if (isUnavailable(target)) {
      const step = direction >= 0 ? 1 : -1;
      const available = (candidate: CalendarDate) =>
        !isOutOfBounds(candidate) && !isUnavailable(candidate);
      const found =
        findAvailable(target, step, available) ?? findAvailable(target, -step, available);
      if (found === null) return;
      target = found;
    }
    focusRequest.current = focus;
    setFocusedDate(target);
  };

  const setVisibleStart = (date: CalendarDate) => {
    const start = startOfMonth(date);
    setVisibleStartState(start);
    const end = addMonths(start, months - 1);
    if (
      compareDates(focusedDate, start) < 0 ||
      compareDates(focusedDate, { ...end, day: 31 }) > 0
    ) {
      const offset = (date.year - visibleStart.year) * 12 + (date.month - visibleStart.month);
      const moved = clampDate(addMonths(focusedDate, offset), min, max);
      focusRequest.current = false;
      setFocusedDate(
        isSameMonth(moved, start) || months > 1
          ? moved
          : { ...start, day: Math.min(focusedDate.day, 28) },
      );
    }
  };

  return {
    locale,
    labels,
    firstDayOfWeek,
    showWeekNumbers,
    showOutsideDays,
    fixedWeeks,
    months,
    today,
    min,
    max,
    disabled,
    readOnly,
    range: options.range,
    view,
    setView,
    focusedDate,
    visibleStart: shownStart,
    moveFocus,
    setVisibleStart,
    focusRequest,
    isUnavailable,
    isOutOfBounds,
    getDayState: (date) => options.getDayState(date, hovered, focusedDate),
    selectDate: (date) => {
      if (disabled || readOnly || isUnavailable(date)) return;
      options.selectDate(date);
    },
    hoverDate: setHovered,
    anchorDate: options.anchorDate,
    startRangeAt: (date) => options.startRangeAt?.(date),
    selection: options.selection,
    headingId,
  };
}

function CalendarFrame({
  context,
  className,
  children,
  hiddenInputs,
  announcement,
  ...props
}: Omit<HTMLAttributes<HTMLDivElement>, "defaultValue"> & {
  context: CalendarContextValue;
  hiddenInputs: ReactNode;
  announcement: string;
  ref?: Ref<HTMLDivElement> | undefined;
}): ReactElement {
  return (
    <CalendarContext.Provider value={context}>
      <div
        className={cx("ts-calendar", className)}
        data-view={context.view}
        data-months={context.months}
        data-disabled={flag(context.disabled)}
        data-readonly={flag(context.readOnly)}
        {...props}
      >
        {children}
        {hiddenInputs}
        <VisuallyHidden role="status">{announcement}</VisuallyHidden>
      </div>
    </CalendarContext.Provider>
  );
}

function pickBaseProps<P extends CalendarBaseProps>(props: P) {
  const {
    locale,
    firstDayOfWeek,
    showWeekNumbers,
    showOutsideDays,
    fixedWeeks,
    min,
    max,
    isDateUnavailable,
    focusedDate,
    defaultFocusedDate,
    onFocusedDateChange,
    months,
    view,
    defaultView,
    onViewChange,
    timeZone,
    disabled,
    readOnly,
    labels,
    ...rest
  } = props;
  return {
    base: {
      locale,
      firstDayOfWeek,
      showWeekNumbers,
      showOutsideDays,
      fixedWeeks,
      min,
      max,
      isDateUnavailable,
      focusedDate,
      defaultFocusedDate,
      onFocusedDateChange,
      months,
      view,
      defaultView,
      onViewChange,
      timeZone,
      disabled,
      readOnly,
      labels,
    },
    rest,
  };
}

function CalendarRoot(props: CalendarRootProps): ReactElement {
  const { base, rest } = pickBaseProps(props);
  const {
    value: valueProp,
    defaultValue = null,
    onValueChange,
    onSelect,
    name,
    ...domProps
  } = rest;
  const [value, setValue] = useControllableState<CalendarDate | null>({
    value: valueProp,
    defaultValue,
    onChange: onValueChange,
  });
  const inputRef = useRef<HTMLInputElement | null>(null);
  useFormReset(inputRef, () => setValue(defaultValue));
  const context = useCalendarState({
    ...base,
    range: false,
    initialDate: value,
    selection: value === null ? null : { start: value, end: value },
    anchorDate: null,
    getDayState: (date) =>
      value !== null && isSameDay(date, value) ? { ...noDayState, selected: true } : noDayState,
    selectDate: (date) => {
      setValue((current) => (current !== null && isSameDay(current, date) ? current : date));
      onSelect?.(date);
    },
  });
  return (
    <CalendarFrame
      context={context}
      announcement=""
      hiddenInputs={
        name === undefined ? null : (
          <input
            ref={inputRef}
            type="hidden"
            name={name}
            value={value === null ? "" : toISODate(value)}
            disabled={context.disabled}
          />
        )
      }
      {...domProps}
    />
  );
}

function RangeCalendarRoot(props: RangeCalendarRootProps): ReactElement {
  const { base, rest } = pickBaseProps(props);
  const {
    value: valueProp,
    defaultValue = null,
    onValueChange,
    minDays,
    maxDays,
    onAnchorChange,
    name,
    ...domProps
  } = rest;
  const [value, setValue] = useControllableState<DateRange | null>({
    value: valueProp,
    defaultValue,
    onChange: onValueChange,
  });
  const [anchor, setAnchorState] = useState<CalendarDate | null>(null);
  const handleAnchorChange = useCallbackRef(onAnchorChange);
  const setAnchor = (next: CalendarDate | null) => {
    setAnchorState(next);
    handleAnchorChange(next);
  };
  const inputRef = useRef<HTMLInputElement | null>(null);
  useFormReset(inputRef, () => {
    setValue(defaultValue);
    setAnchor(null);
  });
  const lengthUnavailable = (date: CalendarDate) => {
    if (anchor === null) return false;
    const length = Math.abs(daysBetween(anchor, date)) + 1;
    if (maxDays !== undefined && length > maxDays) return true;
    if (minDays !== undefined && length < minDays && !isSameDay(date, anchor)) return true;
    return false;
  };
  const context = useCalendarState({
    ...base,
    range: true,
    initialDate: value?.start ?? null,
    selection: value,
    anchorDate: anchor,
    extraUnavailable: lengthUnavailable,
    getDayState: (date, hovered, focused) => {
      let current: DateRange | null = value;
      let preview = false;
      if (anchor !== null) {
        const target = hovered ?? focused;
        current = orderRange(anchor, lengthUnavailable(target) ? anchor : target);
        preview = true;
      }
      if (current === null) return noDayState;
      const afterStart = compareDates(date, current.start) >= 0;
      const beforeEnd = compareDates(date, current.end) <= 0;
      if (!afterStart || !beforeEnd) return noDayState;
      const rangeStart = isSameDay(date, current.start);
      const rangeEnd = isSameDay(date, current.end);
      return {
        selected: true,
        rangeStart,
        rangeEnd,
        inRange: !rangeStart && !rangeEnd,
        preview,
        previewEnd:
          preview && (rangeStart || rangeEnd) && anchor !== null && !isSameDay(date, anchor),
      };
    },
    selectDate: (date) => {
      if (anchor === null) {
        setAnchor(date);
        return;
      }
      setAnchor(null);
      if (minDays !== undefined && minDays > 1 && isSameDay(date, anchor)) return;
      setValue(orderRange(anchor, date));
    },
    startRangeAt: (date) => {
      if (anchor === null) setAnchor(date);
    },
  });
  const startName = name === undefined ? undefined : `${name}[start]`;
  const endName = name === undefined ? undefined : `${name}[end]`;
  return (
    <CalendarFrame
      context={context}
      announcement={anchor === null ? "" : context.labels.selectEndDate}
      hiddenInputs={
        name === undefined ? null : (
          <>
            <input
              ref={inputRef}
              type="hidden"
              name={startName}
              value={value === null ? "" : toISODate(value.start)}
              disabled={context.disabled}
            />
            <input
              type="hidden"
              name={endName}
              value={value === null ? "" : toISODate(value.end)}
              disabled={context.disabled}
            />
          </>
        )
      }
      {...domProps}
    />
  );
}

export interface CalendarHeaderProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement>;
}

/** The row with the navigation buttons and the heading. */
function CalendarHeader({ className, ...props }: CalendarHeaderProps): ReactElement {
  return <div className={cx("ts-calendar-header", className)} {...props} />;
}

function yearPageStart(year: number): number {
  return year - ((((year - 2020) % 12) + 12) % 12);
}

export interface CalendarNavButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  ref?: Ref<HTMLButtonElement>;
}

function NavButton({
  direction,
  className,
  onClick,
  children,
  ...props
}: CalendarNavButtonProps & { direction: -1 | 1 }): ReactElement {
  const context = useCalendar(direction < 0 ? "PrevButton" : "NextButton");
  const { view, visibleStart, focusedDate, labels, min, max, months } = context;
  let label: string;
  let target: CalendarDate;
  let blocked: boolean;
  if (view === "day") {
    label = direction < 0 ? labels.previousMonth : labels.nextMonth;
    target = addMonths(visibleStart, direction);
    blocked =
      direction < 0
        ? min !== null && compareDates({ ...target, day: 31 }, min) < 0
        : max !== null && compareDates(addMonths(visibleStart, months), max) > 0;
  } else if (view === "month") {
    label = direction < 0 ? labels.previousYear : labels.nextYear;
    target = addYears(focusedDate, direction);
    blocked =
      direction < 0
        ? min !== null && target.year < min.year
        : max !== null && target.year > max.year;
  } else {
    label = direction < 0 ? labels.previousYears : labels.nextYears;
    target = addYears(focusedDate, direction * 12);
    const page = yearPageStart(focusedDate.year);
    blocked =
      direction < 0 ? min !== null && page - 1 < min.year : max !== null && page + 12 > max.year;
  }
  const disabled = context.disabled || blocked;
  return (
    <button
      type="button"
      aria-label={label}
      className={cx("ts-calendar-nav", className)}
      data-direction={direction < 0 ? "previous" : "next"}
      disabled={disabled}
      {...props}
      onClick={composeEventHandlers(onClick, () => {
        if (view === "day") context.setVisibleStart(target);
        else context.moveFocus(target, direction, false);
      })}
    >
      {children ?? (
        <Icon name={direction < 0 ? "chevronLeft" : "chevronRight"} strokeWidth={2.25} />
      )}
    </button>
  );
}

/** Goes to the previous month, year or page of years, depending on the view. */
function CalendarPrevButton(props: CalendarNavButtonProps): ReactElement {
  return <NavButton direction={-1} {...props} />;
}

/** Goes to the next month, year or page of years, depending on the view. */
function CalendarNextButton(props: CalendarNavButtonProps): ReactElement {
  return <NavButton direction={1} {...props} />;
}

function monthTitle(date: CalendarDate, locale: string | undefined): string {
  return formatDate(date, locale, { month: "long", year: "numeric" });
}

function yearText(year: number, locale: string | undefined): string {
  return formatDate({ year, month: 6, day: 1 }, locale, { year: "numeric" });
}

export interface CalendarHeadingProps extends HTMLAttributes<HTMLElement> {
  /** Which of the visible months this heading names, from `0`. */
  offset?: number;
  ref?: Ref<HTMLElement>;
}

/**
 * The title of the view: the month and year, the year, or the range of years. In a one-month
 * calendar it is a button that opens the month view, then the year view.
 */
function CalendarHeading({
  offset = 0,
  className,
  ref,
  ...props
}: CalendarHeadingProps): ReactElement {
  const context = useCalendar("Heading");
  const { view, locale, focusedDate } = context;
  const id = offset === 0 ? context.headingId : `${context.headingId}-${offset}`;
  if (view === "year") {
    const start = yearPageStart(focusedDate.year);
    return (
      <span
        id={id}
        className={cx("ts-calendar-heading", className)}
        {...props}
        ref={ref as Ref<HTMLSpanElement>}
      >
        {`${yearText(start, locale)} – ${yearText(start + 11, locale)}`}
      </span>
    );
  }
  const text =
    view === "month"
      ? yearText(focusedDate.year, locale)
      : monthTitle(addMonths(context.visibleStart, offset), locale);
  if (context.months > 1) {
    return (
      <span
        id={`${id}-title`}
        className={cx("ts-calendar-heading", className)}
        {...props}
        ref={ref as Ref<HTMLSpanElement>}
      >
        {text}
      </span>
    );
  }
  return (
    <button
      type="button"
      className={cx("ts-calendar-heading", className)}
      aria-label={`${text}, ${view === "day" ? context.labels.chooseMonth : context.labels.chooseYear}`}
      disabled={context.disabled}
      {...props}
      ref={ref as Ref<HTMLButtonElement>}
      onClick={() => {
        context.focusRequest.current = true;
        context.setView(view === "day" ? "month" : "year");
      }}
    >
      <span id={`${id}-title`}>{text}</span>
      <Icon name="chevronDown" strokeWidth={2.25} className="ts-calendar-heading-icon" />
    </button>
  );
}

function useFocusRequest(
  ref: RefObject<HTMLElement | null>,
  active: boolean,
  focusRequest: RefObject<boolean>,
): void {
  useIsomorphicLayoutEffect(() => {
    if (!active || !focusRequest.current) return;
    focusRequest.current = false;
    ref.current?.focus();
  });
}

export interface CalendarGridProps extends Omit<TableHTMLAttributes<HTMLTableElement>, "children"> {
  /** Which of the visible months this grid shows, from `0`. */
  offset?: number;
  ref?: Ref<HTMLTableElement>;
}

/** The grid of the current view: days of a month, months of a year, or 12 years. */
function CalendarGrid(props: CalendarGridProps): ReactElement | null {
  const context = useCalendar("Grid");
  if (context.view === "month") return props.offset ? null : <MonthGrid {...props} />;
  if (context.view === "year") return props.offset ? null : <YearGrid {...props} />;
  return <DayGrid {...props} />;
}

function DayGrid({
  offset = 0,
  className,
  onKeyDown,
  onPointerLeave,
  ...props
}: CalendarGridProps): ReactElement {
  const context = useCalendar("Grid");
  const { locale, firstDayOfWeek, focusedDate, labels } = context;
  const month = addMonths(context.visibleStart, offset);
  const weeks = getMonthWeeks(month.year, month.month, firstDayOfWeek, context.fixedWeeks);
  const shortNames = getWeekdayNames(locale, firstDayOfWeek, "short");
  const longNames = getWeekdayNames(locale, firstDayOfWeek, "long");
  const headingId = offset === 0 ? context.headingId : `${context.headingId}-${offset}`;

  const handleKeyDown = (event: KeyboardEvent<HTMLTableElement>) => {
    if (context.disabled) return;
    const rtl = isRtl(event.currentTarget);
    const move = (date: CalendarDate, direction: number) => {
      event.preventDefault();
      context.hoverDate(null);
      if (event.shiftKey && context.range && event.key.startsWith("Arrow")) {
        context.startRangeAt(focusedDate);
      }
      context.moveFocus(date, direction);
    };
    switch (event.key) {
      case "ArrowLeft":
        move(addDays(focusedDate, rtl ? 1 : -1), rtl ? 1 : -1);
        break;
      case "ArrowRight":
        move(addDays(focusedDate, rtl ? -1 : 1), rtl ? -1 : 1);
        break;
      case "ArrowUp":
        move(addDays(focusedDate, -7), -1);
        break;
      case "ArrowDown":
        move(addDays(focusedDate, 7), 1);
        break;
      case "Home":
        move(startOfWeek(focusedDate, firstDayOfWeek), -1);
        break;
      case "End":
        move(endOfWeek(focusedDate, firstDayOfWeek), 1);
        break;
      case "PageUp":
        move(event.shiftKey ? addYears(focusedDate, -1) : addMonths(focusedDate, -1), -1);
        break;
      case "PageDown":
        move(event.shiftKey ? addYears(focusedDate, 1) : addMonths(focusedDate, 1), 1);
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        context.selectDate(focusedDate);
        break;
    }
  };

  return (
    <table
      // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: the APG date picker grid is a table with role="grid"; focus moves between the buttons in its cells
      role="grid"
      aria-labelledby={`${headingId}-title`}
      aria-multiselectable={context.range || undefined}
      aria-readonly={context.readOnly || undefined}
      aria-disabled={context.disabled || undefined}
      className={cx("ts-calendar-grid", className)}
      data-week-numbers={flag(context.showWeekNumbers)}
      {...props}
      onKeyDown={composeEventHandlers(onKeyDown, handleKeyDown)}
      onPointerLeave={composeEventHandlers(onPointerLeave, () => context.hoverDate(null))}
    >
      <thead>
        <tr>
          {context.showWeekNumbers ? (
            <th scope="col" className="ts-calendar-weekday ts-calendar-week" abbr={labels.week}>
              <span aria-hidden="true">{labels.weekShort}</span>
              <VisuallyHidden>{labels.week}</VisuallyHidden>
            </th>
          ) : null}
          {shortNames.map((name, index) => (
            <th
              key={longNames[index]}
              scope="col"
              abbr={longNames[index]}
              className="ts-calendar-weekday"
            >
              <span aria-hidden="true">{name.replace(/\.$/, "")}</span>
              <VisuallyHidden>{longNames[index]}</VisuallyHidden>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {weeks.map((week) => {
          const first = week[0] as CalendarDate;
          return (
            <tr key={toISODate(first)}>
              {context.showWeekNumbers ? (
                <th scope="row" className="ts-calendar-week">
                  {formatSegmentNumber(getIsoWeekNumber(first), locale)}
                </th>
              ) : null}
              {week.map((date) => (
                <CalendarDay key={toISODate(date)} date={date} month={month} />
              ))}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function CalendarDay({ date, month }: { date: CalendarDate; month: CalendarDate }): ReactElement {
  const context = useCalendar("Grid");
  const ref = useRef<HTMLButtonElement | null>(null);
  const outside = !isSameMonth(date, month);
  const focusable = !outside && isSameDay(date, context.focusedDate);
  useFocusRequest(ref, focusable, context.focusRequest);
  if (outside && !context.showOutsideDays) {
    return (
      // biome-ignore lint/a11y/useFocusableInteractive: the button inside the cell takes focus through a roving tabindex, not the cell
      <td
        // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: cells of the APG date grid are table cells with role="gridcell"
        role="gridcell"
        className="ts-calendar-cell"
        data-empty=""
      />
    );
  }
  const state = context.getDayState(date);
  const unavailable = context.isUnavailable(date);
  const isToday = isSameDay(date, context.today);
  const long = formatDate(date, context.locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const name = [
    isToday ? context.labels.today : null,
    long,
    unavailable ? context.labels.unavailable : null,
  ]
    .filter(Boolean)
    .join(", ");
  const dataAttributes = {
    "data-selected": flag(state.selected),
    "data-range-start": flag(state.rangeStart),
    "data-range-end": flag(state.rangeEnd),
    "data-in-range": flag(state.inRange),
    "data-preview": flag(state.preview),
    "data-preview-end": flag(state.previewEnd),
    "data-outside-month": flag(outside),
    "data-unavailable": flag(unavailable),
    "data-today": flag(isToday),
  };
  return (
    // biome-ignore lint/a11y/useFocusableInteractive: the button inside the cell takes focus through a roving tabindex, not the cell
    <td
      // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: cells of the APG date grid are table cells with role="gridcell"
      role="gridcell"
      className="ts-calendar-cell"
      aria-selected={state.selected}
      aria-disabled={unavailable || context.disabled || undefined}
      {...dataAttributes}
    >
      <button
        ref={ref}
        type="button"
        tabIndex={focusable && !context.disabled ? 0 : -1}
        className="ts-calendar-day"
        aria-label={name}
        aria-current={isToday ? "date" : undefined}
        aria-disabled={unavailable || undefined}
        disabled={context.disabled}
        {...dataAttributes}
        onClick={() => {
          if (unavailable) return;
          context.moveFocus(date, 0, true);
          context.selectDate(date);
        }}
        onPointerEnter={() => {
          if (context.anchorDate !== null && !unavailable) context.hoverDate(date);
        }}
        onFocus={() => {
          if (!isSameDay(date, context.focusedDate)) context.moveFocus(date, 0, false);
        }}
      >
        {formatSegmentNumber(date.day, context.locale)}
      </button>
    </td>
  );
}

function chunk<T>(items: T[], size: number): T[][] {
  return Array.from({ length: Math.ceil(items.length / size) }, (_, index) =>
    items.slice(index * size, index * size + size),
  );
}

interface PickerCell {
  key: string;
  label: string;
  name: string;
  selected: boolean;
  current: boolean;
  focused: boolean;
  disabled: boolean;
  onChoose: () => void;
}

function PickerGrid({
  cells,
  label,
  onMove,
  className,
  onKeyDown,
  ...props
}: CalendarGridProps & {
  cells: PickerCell[];
  label: string;
  onMove: (delta: number) => void;
}): ReactElement {
  const context = useCalendar("Grid");
  const handleKeyDown = (event: KeyboardEvent<HTMLTableElement>) => {
    if (context.disabled) return;
    const rtl = isRtl(event.currentTarget);
    const focused = cells.findIndex((cell) => cell.focused);
    const column = focused % 3;
    const deltas: Record<string, number> = {
      ArrowLeft: rtl ? 1 : -1,
      ArrowRight: rtl ? -1 : 1,
      ArrowUp: -3,
      ArrowDown: 3,
      Home: -column,
      End: 2 - column,
      PageUp: -12,
      PageDown: 12,
    };
    const delta = deltas[event.key];
    if (delta !== undefined) {
      event.preventDefault();
      onMove(delta);
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      cells[focused]?.onChoose();
    } else if (event.key === "Escape") {
      event.preventDefault();
      context.focusRequest.current = true;
      context.setView("day");
    }
  };
  return (
    <table
      // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: the APG date picker grid is a table with role="grid"; focus moves between the buttons in its cells
      role="grid"
      aria-label={label}
      aria-readonly={context.readOnly || undefined}
      className={cx("ts-calendar-grid", "ts-calendar-picker-grid", className)}
      {...props}
      onKeyDown={composeEventHandlers(onKeyDown, handleKeyDown)}
    >
      <tbody>
        {chunk(cells, 3).map((row) => (
          <tr key={row[0]?.key}>
            {row.map((cell) => (
              <PickerGridCell key={cell.key} cell={cell} />
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function PickerGridCell({ cell }: { cell: PickerCell }): ReactElement {
  const context = useCalendar("Grid");
  const ref = useRef<HTMLButtonElement | null>(null);
  useFocusRequest(ref, cell.focused, context.focusRequest);
  return (
    // biome-ignore lint/a11y/useFocusableInteractive: the button inside the cell takes focus through a roving tabindex, not the cell
    <td
      // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: cells of the APG date grid are table cells with role="gridcell"
      role="gridcell"
      className="ts-calendar-cell"
      aria-selected={cell.selected}
      aria-disabled={cell.disabled || undefined}
    >
      <button
        ref={ref}
        type="button"
        tabIndex={cell.focused && !context.disabled ? 0 : -1}
        className="ts-calendar-day ts-calendar-picker-cell"
        aria-label={cell.name}
        aria-current={cell.current ? "date" : undefined}
        aria-disabled={cell.disabled || undefined}
        disabled={context.disabled}
        data-selected={flag(cell.selected)}
        data-today={flag(cell.current)}
        data-unavailable={flag(cell.disabled)}
        onClick={() => {
          if (!cell.disabled) cell.onChoose();
        }}
      >
        {cell.label}
      </button>
    </td>
  );
}

function MonthGrid(props: CalendarGridProps): ReactElement {
  const context = useCalendar("Grid");
  const { focusedDate, locale, min, max, today } = context;
  const names = getMonthNames(locale, "long");
  const selected = context.selection?.start ?? null;
  const year = focusedDate.year;
  const monthBlocked = (month: number) =>
    (min !== null && (year < min.year || (year === min.year && month < min.month))) ||
    (max !== null && (year > max.year || (year === max.year && month > max.month)));
  const cells: PickerCell[] = names.map((name, index) => {
    const month = index + 1;
    return {
      key: String(month),
      label: name,
      name: `${name} ${yearText(year, locale)}`,
      selected: selected !== null && selected.month === month && selected.year === year,
      current: today.year === year && today.month === month,
      focused: focusedDate.month === month,
      disabled: monthBlocked(month),
      onChoose: () => {
        context.moveFocus(addMonths(focusedDate, month - focusedDate.month), 1, true);
        context.setView("day");
      },
    };
  });
  return (
    <PickerGrid
      {...props}
      cells={cells}
      label={context.labels.months(yearText(year, locale))}
      onMove={(delta) => context.moveFocus(addMonths(focusedDate, delta), delta)}
    />
  );
}

function YearGrid(props: CalendarGridProps): ReactElement {
  const context = useCalendar("Grid");
  const { focusedDate, locale, min, max, today } = context;
  const selected = context.selection?.start ?? null;
  const start = yearPageStart(focusedDate.year);
  const cells: PickerCell[] = Array.from({ length: 12 }, (_, index) => {
    const year = start + index;
    const label = yearText(year, locale);
    return {
      key: String(year),
      label,
      name: label,
      selected: selected !== null && selected.year === year,
      current: today.year === year,
      focused: focusedDate.year === year,
      disabled: (min !== null && year < min.year) || (max !== null && year > max.year),
      onChoose: () => {
        context.moveFocus(clampDate(addYears(focusedDate, year - focusedDate.year), min, max), 1);
        context.setView("month");
      },
    };
  });
  return (
    <PickerGrid
      {...props}
      cells={cells}
      label={context.labels.years}
      onMove={(delta) => {
        const target = addYears(focusedDate, delta);
        if (min !== null && target.year < min.year) return;
        if (max !== null && target.year > max.year) return;
        context.moveFocus(clampDate(target, min, max), delta);
      }}
    />
  );
}

export interface CalendarTodayButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  ref?: Ref<HTMLButtonElement>;
}

/** Selects today and shows its month. Disabled when today cannot be picked. */
function CalendarTodayButton({
  className,
  onClick,
  children,
  ...props
}: CalendarTodayButtonProps): ReactElement {
  const context = useCalendar("TodayButton");
  const unavailable = context.isUnavailable(context.today);
  return (
    <button
      type="button"
      className={cx("ts-calendar-today", className)}
      disabled={context.disabled || context.readOnly || unavailable}
      {...props}
      onClick={composeEventHandlers(onClick, () => {
        context.setView("day");
        context.moveFocus(context.today, 0, false);
        context.selectDate(context.today);
      })}
    >
      {children ?? context.labels.today}
    </button>
  );
}

interface CalendarComposedOwnProps {
  /** Show a footer with the Today button. */
  showTodayButton?: boolean;
  /** Text at the end of the footer, such as the reason some days are unavailable. */
  footer?: ReactNode;
}

export type CalendarProps = CalendarRootProps & CalendarComposedOwnProps;

function CalendarBody({
  months,
  showTodayButton,
  footer,
  selectedText,
}: {
  months: number;
  showTodayButton: boolean;
  footer: ReactNode;
  selectedText: ReactNode;
}): ReactElement {
  const hasFooter = showTodayButton || footer !== undefined || selectedText !== null;
  return (
    <>
      <div className="ts-calendar-months">
        {Array.from({ length: months }, (_, offset) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: months are positions in the view
          <div key={offset} className="ts-calendar-month">
            <CalendarHeader>
              {offset === 0 ? <CalendarPrevButton /> : <span className="ts-calendar-nav-spacer" />}
              <CalendarHeading offset={offset} />
              {offset === months - 1 ? (
                <CalendarNextButton />
              ) : (
                <span className="ts-calendar-nav-spacer" />
              )}
            </CalendarHeader>
            <CalendarGrid offset={offset} />
          </div>
        ))}
      </div>
      {hasFooter ? (
        <div className="ts-calendar-footer">
          {showTodayButton ? <CalendarTodayButton /> : null}
          {footer ?? selectedText}
        </div>
      ) : null}
    </>
  );
}

function SelectedText(): ReactElement | null {
  const context = useCalendar("Root");
  const value = context.selection?.start;
  if (value === undefined) return null;
  return (
    <span className="ts-calendar-footer-text">
      {formatDate(value, context.locale, { day: "numeric", month: "long", year: "numeric" })}
    </span>
  );
}

function CalendarComposed({
  showTodayButton = false,
  footer,
  ...props
}: CalendarProps): ReactElement {
  return (
    <CalendarRoot {...props}>
      <CalendarBody
        months={props.months ?? 1}
        showTodayButton={showTodayButton}
        footer={footer}
        selectedText={showTodayButton ? <SelectedText /> : null}
      />
    </CalendarRoot>
  );
}

export type RangeCalendarProps = RangeCalendarRootProps & CalendarComposedOwnProps;

function RangeCalendarComposed({
  showTodayButton = false,
  footer,
  ...props
}: RangeCalendarProps): ReactElement {
  return (
    <RangeCalendarRoot {...props}>
      <CalendarBody
        months={props.months ?? 1}
        showTodayButton={showTodayButton}
        footer={footer}
        selectedText={null}
      />
    </RangeCalendarRoot>
  );
}

/**
 * A month grid for picking one day, following the APG date picker grid: arrows move by day and
 * week, Home/End to the week's edges, Page Up/Down by month, with Shift by year. The heading opens
 * month and year views. Names come from `Intl` for `locale`, weeks start on the locale's first
 * day (Monday for `pl-PL`, Sunday for `en-US`) unless `firstDayOfWeek` says otherwise, and ISO week numbers are optional.
 *
 * @example
 * <Calendar locale="pl-PL" defaultValue={{ year: 2026, month: 12, day: 18 }}
 *   isDateUnavailable={(date) => getDayOfWeek(date) === 0} showWeekNumbers />
 */
export const Calendar: typeof CalendarComposed & {
  Root: typeof CalendarRoot;
  Header: typeof CalendarHeader;
  PrevButton: typeof CalendarPrevButton;
  NextButton: typeof CalendarNextButton;
  Heading: typeof CalendarHeading;
  Grid: typeof CalendarGrid;
  TodayButton: typeof CalendarTodayButton;
} = Object.assign(CalendarComposed, {
  Root: CalendarRoot,
  Header: CalendarHeader,
  PrevButton: CalendarPrevButton,
  NextButton: CalendarNextButton,
  Heading: CalendarHeading,
  Grid: CalendarGrid,
  TodayButton: CalendarTodayButton,
});

/**
 * A calendar for picking a range: the first pick sets the start, hovering or moving focus previews
 * the range and the second pick sets the end. `minDays` and `maxDays` limit the length. Use
 * `months={2}` for two months side by side. Shares its parts with `Calendar`.
 *
 * @example
 * <RangeCalendar months={2} maxDays={366} onValueChange={(range) => setPeriod(range)} />
 */
export const RangeCalendar: typeof RangeCalendarComposed & {
  Root: typeof RangeCalendarRoot;
  Header: typeof CalendarHeader;
  PrevButton: typeof CalendarPrevButton;
  NextButton: typeof CalendarNextButton;
  Heading: typeof CalendarHeading;
  Grid: typeof CalendarGrid;
  TodayButton: typeof CalendarTodayButton;
} = Object.assign(RangeCalendarComposed, {
  Root: RangeCalendarRoot,
  Header: CalendarHeader,
  PrevButton: CalendarPrevButton,
  NextButton: CalendarNextButton,
  Heading: CalendarHeading,
  Grid: CalendarGrid,
  TodayButton: CalendarTodayButton,
});
