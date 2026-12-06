/**
 * A day in the proleptic Gregorian calendar with no time and no time zone, such as a birthday or
 * a delivery date. `month` is 1-based (1 is January). A `Temporal.PlainDate` fits this shape.
 */
export interface CalendarDate {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

/** A wall-clock time with no date and no time zone. A `Temporal.PlainTime` fits this shape. */
export interface TimeValue {
  readonly hour: number;
  readonly minute: number;
  /** Seconds, `0` when omitted. */
  readonly second?: number;
}

/** A local date and time with no time zone. A `Temporal.PlainDateTime` fits this shape. */
export interface DateTimeValue extends CalendarDate, TimeValue {}

/** An inclusive range of days. `start` is never after `end`. */
export interface DateRange {
  readonly start: CalendarDate;
  readonly end: CalendarDate;
}

/** Day of the week as in `Date.prototype.getDay`: `0` is Sunday, `1` Monday, `6` Saturday. */
export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** Whether `year` has a 29 February. */
export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/** Number of days in `month` (1–12) of `year`. */
export function getDaysInMonth(year: number, month: number): number {
  if (month === 2 && isLeapYear(year)) return 29;
  return MONTH_DAYS[month - 1] ?? 31;
}

/** Whether the numbers name a real day, such as `2027-02-28` but not `2027-02-31`. */
export function isValidDate(year: number, month: number, day: number): boolean {
  return (
    Number.isInteger(year) &&
    Number.isInteger(month) &&
    Number.isInteger(day) &&
    month >= 1 &&
    month <= 12 &&
    day >= 1 &&
    day <= getDaysInMonth(year, month)
  );
}

/** Whether the numbers name a real wall-clock time, `00:00:00` to `23:59:59`. */
export function isValidTime(hour: number, minute: number, second = 0): boolean {
  return (
    Number.isInteger(hour) &&
    Number.isInteger(minute) &&
    Number.isInteger(second) &&
    hour >= 0 &&
    hour <= 23 &&
    minute >= 0 &&
    minute <= 59 &&
    second >= 0 &&
    second <= 59
  );
}

/** Creates a date, or throws a `RangeError` when it does not exist. */
export function createDate(year: number, month: number, day: number): CalendarDate {
  if (!isValidDate(year, month, day)) {
    throw new RangeError(`Invalid date: ${year}-${month}-${day}`);
  }
  return { year, month, day };
}

/** Creates a time, or throws a `RangeError` when it does not exist. */
export function createTime(hour: number, minute: number, second = 0): TimeValue {
  if (!isValidTime(hour, minute, second)) {
    throw new RangeError(`Invalid time: ${hour}:${minute}:${second}`);
  }
  return { hour, minute, second };
}

/** Days since 1970-01-01, counted without time zones or daylight saving time. */
export function toEpochDay(date: CalendarDate): number {
  const y = date.month <= 2 ? date.year - 1 : date.year;
  const era = Math.floor(y / 400);
  const yearOfEra = y - era * 400;
  const shiftedMonth = (date.month + 9) % 12;
  const dayOfYear = Math.floor((153 * shiftedMonth + 2) / 5) + date.day - 1;
  const dayOfEra =
    yearOfEra * 365 + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100) + dayOfYear;
  return era * 146097 + dayOfEra - 719468;
}

/** The date `epochDay` days after 1970-01-01. */
export function fromEpochDay(epochDay: number): CalendarDate {
  const z = epochDay + 719468;
  const era = Math.floor(z / 146097);
  const dayOfEra = z - era * 146097;
  const yearOfEra = Math.floor(
    (dayOfEra -
      Math.floor(dayOfEra / 1460) +
      Math.floor(dayOfEra / 36524) -
      Math.floor(dayOfEra / 146096)) /
      365,
  );
  const dayOfYear =
    dayOfEra - (365 * yearOfEra + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100));
  const shiftedMonth = Math.floor((5 * dayOfYear + 2) / 153);
  const day = dayOfYear - Math.floor((153 * shiftedMonth + 2) / 5) + 1;
  const month = shiftedMonth < 10 ? shiftedMonth + 3 : shiftedMonth - 9;
  const year = yearOfEra + era * 400 + (month <= 2 ? 1 : 0);
  return { year, month, day };
}

/** Adds (or with a negative number subtracts) whole days. */
export function addDays(date: CalendarDate, days: number): CalendarDate {
  return fromEpochDay(toEpochDay(date) + days);
}

/**
 * Adds whole months. The day is clamped to the length of the target month, so 31 January plus one
 * month is 28 or 29 February.
 */
export function addMonths(date: CalendarDate, months: number): CalendarDate {
  const index = date.year * 12 + (date.month - 1) + months;
  const year = Math.floor(index / 12);
  const month = index - year * 12 + 1;
  return { year, month, day: Math.min(date.day, getDaysInMonth(year, month)) };
}

/** Adds whole years. 29 February becomes 28 February in a common year. */
export function addYears(date: CalendarDate, years: number): CalendarDate {
  return addMonths(date, years * 12);
}

/** Negative when `a` is before `b`, positive when after, `0` on the same day. */
export function compareDates(a: CalendarDate, b: CalendarDate): number {
  return a.year - b.year || a.month - b.month || a.day - b.day;
}

/** Whether both are the same day. Accepts `null` on either side. */
export function isSameDay(
  a: CalendarDate | null | undefined,
  b: CalendarDate | null | undefined,
): boolean {
  if (a == null || b == null) return a == null && b == null;
  return compareDates(a, b) === 0;
}

/** Whether both fall in the same month of the same year. */
export function isSameMonth(a: CalendarDate, b: CalendarDate): boolean {
  return a.year === b.year && a.month === b.month;
}

/** Days from `a` to `b`: positive when `b` is later. */
export function daysBetween(a: CalendarDate, b: CalendarDate): number {
  return toEpochDay(b) - toEpochDay(a);
}

/** Keeps `date` within the optional bounds. */
export function clampDate(
  date: CalendarDate,
  min?: CalendarDate | null,
  max?: CalendarDate | null,
): CalendarDate {
  if (min != null && compareDates(date, min) < 0) return min;
  if (max != null && compareDates(date, max) > 0) return max;
  return date;
}

/** Whether `date` is inside the optional inclusive bounds. */
export function isWithinRange(
  date: CalendarDate,
  min?: CalendarDate | null,
  max?: CalendarDate | null,
): boolean {
  return clampDate(date, min, max) === date;
}

/** Day of the week, `0` (Sunday) to `6` (Saturday). */
export function getDayOfWeek(date: CalendarDate): DayOfWeek {
  return ((((toEpochDay(date) + 4) % 7) + 7) % 7) as DayOfWeek;
}

/** The first day of the week that contains `date`, for weeks that start on `firstDayOfWeek`. */
export function startOfWeek(date: CalendarDate, firstDayOfWeek: DayOfWeek = 1): CalendarDate {
  const offset = (getDayOfWeek(date) - firstDayOfWeek + 7) % 7;
  return addDays(date, -offset);
}

/** The last day of the week that contains `date`. */
export function endOfWeek(date: CalendarDate, firstDayOfWeek: DayOfWeek = 1): CalendarDate {
  return addDays(startOfWeek(date, firstDayOfWeek), 6);
}

/** The first day of the month. */
export function startOfMonth(date: CalendarDate): CalendarDate {
  return { year: date.year, month: date.month, day: 1 };
}

/** The last day of the month. */
export function endOfMonth(date: CalendarDate): CalendarDate {
  return { year: date.year, month: date.month, day: getDaysInMonth(date.year, date.month) };
}

/** ISO 8601 week number: weeks start on Monday and week 1 contains the year's first Thursday. */
export function getIsoWeekNumber(date: CalendarDate): number {
  const thursday = addDays(date, 3 - ((getDayOfWeek(date) + 6) % 7));
  const firstOfYear = toEpochDay({ year: thursday.year, month: 1, day: 1 });
  return Math.floor((toEpochDay(thursday) - firstOfYear) / 7) + 1;
}

/**
 * The weeks shown for a month, each with seven days, starting on `firstDayOfWeek`. Leading and
 * trailing days come from the neighbouring months. `fixedWeeks` always returns six weeks, so
 * calendars keep the same height.
 */
export function getMonthWeeks(
  year: number,
  month: number,
  firstDayOfWeek: DayOfWeek = 1,
  fixedWeeks = false,
): CalendarDate[][] {
  const first = { year, month, day: 1 };
  const start = toEpochDay(startOfWeek(first, firstDayOfWeek));
  const last = toEpochDay(endOfMonth(first));
  const count = fixedWeeks ? 6 : Math.ceil((last - start + 1) / 7);
  return Array.from({ length: count }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => fromEpochDay(start + week * 7 + day)),
  );
}

function pad(value: number, length: number): string {
  return String(Math.abs(value)).padStart(length, "0");
}

function formatYear(year: number): string {
  if (year >= 0 && year <= 9999) return pad(year, 4);
  return `${year < 0 ? "-" : "+"}${pad(year, 6)}`;
}

/** `YYYY-MM-DD`, the format of `<input type="date">` and ISO 8601. */
export function toISODate(date: CalendarDate): string {
  return `${formatYear(date.year)}-${pad(date.month, 2)}-${pad(date.day, 2)}`;
}

/** `HH:mm`, or `HH:mm:ss` when `withSeconds` is set or the seconds are not zero. */
export function toISOTime(time: TimeValue, withSeconds = false): string {
  const second = time.second ?? 0;
  const base = `${pad(time.hour, 2)}:${pad(time.minute, 2)}`;
  return withSeconds || second !== 0 ? `${base}:${pad(second, 2)}` : base;
}

/** `YYYY-MM-DDTHH:mm[:ss]`, the format of `<input type="datetime-local">`. */
export function toISODateTime(value: DateTimeValue, withSeconds = false): string {
  return `${toISODate(value)}T${toISOTime(value, withSeconds)}`;
}

const ISO_DATE = /^([+-]\d{6}|\d{4})-(\d{2})-(\d{2})$/;
const ISO_TIME = /^(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?$/;

/** Parses `YYYY-MM-DD`. Returns `null` for anything else or for a day that does not exist. */
export function parseISODate(text: string): CalendarDate | null {
  const match = ISO_DATE.exec(text.trim());
  if (match === null) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return isValidDate(year, month, day) ? { year, month, day } : null;
}

/** Parses `HH:mm` or `HH:mm:ss`. Returns `null` for anything else. */
export function parseISOTime(text: string): TimeValue | null {
  const match = ISO_TIME.exec(text.trim());
  if (match === null) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  const second = match[3] === undefined ? 0 : Number(match[3]);
  return isValidTime(hour, minute, second) ? { hour, minute, second } : null;
}

/** Parses `YYYY-MM-DDTHH:mm[:ss]` (a space instead of `T` works too). */
export function parseISODateTime(text: string): DateTimeValue | null {
  const [datePart, timePart, ...rest] = text.trim().split(/[T ]/);
  if (datePart === undefined || timePart === undefined || rest.length > 0) return null;
  const date = parseISODate(datePart);
  const time = parseISOTime(timePart);
  return date === null || time === null ? null : { ...date, ...time };
}

/** Negative when `a` is earlier in the day than `b`. */
export function compareTimes(a: TimeValue, b: TimeValue): number {
  return a.hour - b.hour || a.minute - b.minute || (a.second ?? 0) - (b.second ?? 0);
}

/** Negative when `a` is before `b`. */
export function compareDateTimes(a: DateTimeValue, b: DateTimeValue): number {
  return compareDates(a, b) || compareTimes(a, b);
}

/** The local calendar day of a `Date`, in the runtime's time zone. */
export function fromDate(date: Date): CalendarDate {
  return { year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate() };
}

/** The local date and time of a `Date`, in the runtime's time zone. */
export function fromDateTime(date: Date): DateTimeValue {
  return {
    ...fromDate(date),
    hour: date.getHours(),
    minute: date.getMinutes(),
    second: date.getSeconds(),
  };
}

/**
 * A `Date` at local `time` (midnight by default) on `date`. When daylight saving time skips that
 * hour, the `Date` lands on the first moment after the gap, still on the same day.
 */
export function toDate(date: CalendarDate, time: TimeValue = { hour: 0, minute: 0 }): Date {
  const result = new Date(2000, 0, 1, time.hour, time.minute, time.second ?? 0);
  result.setFullYear(date.year, date.month - 1, date.day);
  result.setHours(time.hour, time.minute, time.second ?? 0, 0);
  return result;
}

interface TemporalNow {
  plainDateISO: (timeZone?: string) => CalendarDate;
}

function temporalNow(): TemporalNow | undefined {
  const temporal = (globalThis as { Temporal?: { Now?: TemporalNow } }).Temporal;
  return temporal?.Now;
}

/**
 * Today's date, in the runtime's time zone or in `timeZone` (an IANA name such as
 * `"Europe/Warsaw"`). Uses `Temporal.Now` when the runtime has it and `Intl` otherwise.
 */
export function today(timeZone?: string): CalendarDate {
  const now = temporalNow();
  if (now !== undefined) {
    const plain = now.plainDateISO(timeZone);
    return { year: plain.year, month: plain.month, day: plain.day };
  }
  if (timeZone === undefined) return fromDate(new Date());
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    era: "short",
  }).formatToParts(new Date());
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  const era = parts.find((part) => part.type === "era")?.value;
  const year = get("year");
  return { year: era === "BC" ? 1 - year : year, month: get("month"), day: get("day") };
}
