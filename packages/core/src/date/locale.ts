import type { CalendarDate, DateRange, DayOfWeek, TimeValue } from "./calendar-date.ts";

/** How hours are counted: `h23` is 0–23, `h12` is 1–12 with AM/PM, `h11` is 0–11 with AM/PM. */
export type HourCycle = "h11" | "h12" | "h23";

/** An editable part of a date or time field. */
export type DateSegmentType = "year" | "month" | "day" | "hour" | "minute" | "second" | "dayPeriod";

/** One piece of a field layout: an editable segment or the literal text between segments. */
export type DateFieldPart =
  | { readonly type: DateSegmentType }
  | { readonly type: "literal"; readonly value: string };

export interface DateFieldLayoutOptions {
  /** Include day, month and year. */
  date?: boolean;
  /** Include hour and minute. */
  time?: boolean;
  /** Include seconds (with `time`). */
  seconds?: boolean;
  /** Override the locale's hour cycle. */
  hourCycle?: HourCycle;
}

const formatters = new Map<string, Intl.DateTimeFormat>();

/**
 * A cached `Intl.DateTimeFormat` that formats in UTC. Dates are turned into UTC instants before
 * formatting, so the runtime's time zone and daylight saving time never shift the day.
 */
export function getDateFormatter(
  locale: string | undefined,
  options: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormat {
  const key = `${locale ?? ""}|${JSON.stringify(options)}`;
  let formatter = formatters.get(key);
  if (formatter === undefined) {
    formatter = new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" });
    formatters.set(key, formatter);
  }
  return formatter;
}

function toUtc(date: CalendarDate, time?: TimeValue): Date {
  const result = new Date(0);
  result.setUTCFullYear(date.year, date.month - 1, date.day);
  result.setUTCHours(time?.hour ?? 12, time?.minute ?? 0, time?.second ?? 0, 0);
  return result;
}

/** Formats a calendar date (and optional time) with `Intl`, independent of the runtime time zone. */
export function formatDate(
  date: CalendarDate,
  locale: string | undefined,
  options: Intl.DateTimeFormatOptions = { dateStyle: "medium" },
  time?: TimeValue,
): string {
  return getDateFormatter(locale, options).format(toUtc(date, time));
}

/** Formats a range, such as `23 lis – 6 gru 2026`, with `Intl.DateTimeFormat#formatRange`. */
export function formatDateRange(
  range: DateRange,
  locale: string | undefined,
  options: Intl.DateTimeFormatOptions = { dateStyle: "medium" },
): string {
  return getDateFormatter(locale, options).formatRange(toUtc(range.start), toUtc(range.end));
}

/** Formats a wall-clock time, such as `14:30` or `2:30 PM`. */
export function formatTime(
  time: TimeValue,
  locale: string | undefined,
  options: Intl.DateTimeFormatOptions = { timeStyle: "short" },
): string {
  return getDateFormatter(locale, options).format(toUtc({ year: 2000, month: 1, day: 1 }, time));
}

/** The locale's default hour cycle, such as `h23` for `pl-PL` and `h12` for `en-US`. */
export function getHourCycle(locale: string | undefined): HourCycle {
  const cycle = new Intl.DateTimeFormat(locale, { hour: "numeric" }).resolvedOptions().hourCycle;
  if (cycle === "h11" || cycle === "h12") return cycle;
  return "h23";
}

/** The localized names of the two day periods, such as `["AM", "PM"]` or `["午前", "午後"]`. */
export function getDayPeriodNames(locale: string | undefined): [string, string] {
  const formatter = getDateFormatter(locale, { hour: "numeric", hourCycle: "h12" });
  const name = (hour: number) =>
    formatter
      .formatToParts(toUtc({ year: 2000, month: 1, day: 1 }, { hour, minute: 0 }))
      .find((part) => part.type === "dayPeriod")?.value ?? (hour < 12 ? "AM" : "PM");
  return [name(9), name(21)];
}

const SUNDAY_REGIONS = new Set(
  "AG AS BD BR BS BT BW BZ CA CN CO DM DO ET GT GU HK HN ID IL IN JM JP KE KH KR LA MH MM MO MT MX MZ NI NP PA PE PH PK PR PT PY SA SG SV TH TT TW UM US VE VI WS YE ZA ZW".split(
    " ",
  ),
);
const SATURDAY_REGIONS = new Set("AE AF BH DJ DZ EG IQ IR JO KW LY OM QA SD SY".split(" "));
const FW_KEYWORDS: Record<string, DayOfWeek> = {
  sun: 0,
  mon: 1,
  tue: 2,
  wed: 3,
  thu: 4,
  fri: 5,
  sat: 6,
};

/**
 * The first day of the week for a locale, as in `Date#getDay` (`0` is Sunday): Monday in most of
 * Europe, Sunday in `en-US` or `ja-JP`, Saturday in `ar-EG`. Read from `Intl.Locale#getWeekInfo()`
 * (or the older `weekInfo`), with a region table where the runtime has neither. A `-u-fw-` tag,
 * such as `en-US-u-fw-mon`, wins.
 */
export function getFirstDayOfWeek(locale: string | undefined): DayOfWeek {
  let resolved: Intl.Locale;
  try {
    resolved = new Intl.Locale(locale ?? new Intl.DateTimeFormat().resolvedOptions().locale);
  } catch {
    return 1;
  }
  const info = resolved as Intl.Locale & {
    getWeekInfo?: () => { firstDay?: number };
    weekInfo?: { firstDay?: number };
  };
  let firstDay: number | undefined;
  try {
    firstDay = info.getWeekInfo?.().firstDay ?? info.weekInfo?.firstDay;
  } catch {
    firstDay = undefined;
  }
  if (firstDay !== undefined && firstDay >= 1 && firstDay <= 7) {
    return (firstDay % 7) as DayOfWeek;
  }
  const keyword = /-u(?:-[a-z0-9]{2,8})*?-fw-([a-z]{3})(?:-|$)/i.exec(resolved.toString())?.[1];
  const fromTag = keyword === undefined ? undefined : FW_KEYWORDS[keyword.toLowerCase()];
  if (fromTag !== undefined) return fromTag;
  const region = resolved.region ?? resolved.maximize().region;
  if (region !== undefined && SUNDAY_REGIONS.has(region)) return 0;
  if (region !== undefined && SATURDAY_REGIONS.has(region)) return 6;
  return 1;
}

/** Localized weekday names, starting with `firstDayOfWeek`. */
export function getWeekdayNames(
  locale: string | undefined,
  firstDayOfWeek: DayOfWeek = getFirstDayOfWeek(locale),
  width: "long" | "short" | "narrow" = "short",
): string[] {
  const formatter = getDateFormatter(locale, { weekday: width });
  return Array.from({ length: 7 }, (_, index) =>
    formatter.format(toUtc({ year: 2023, month: 1, day: 1 + ((firstDayOfWeek + index) % 7) })),
  );
}

/** Localized month names in their standalone form (`grudzień`, not `grudnia`). */
export function getMonthNames(
  locale: string | undefined,
  width: "long" | "short" | "narrow" = "long",
): string[] {
  const formatter = getDateFormatter(locale, { month: width });
  return Array.from({ length: 12 }, (_, index) =>
    formatter.format(toUtc({ year: 2023, month: index + 1, day: 1 })),
  );
}

/** The localized name of a date or time field, such as `dzień` or `Minute`. */
export function getFieldName(locale: string | undefined, field: DateSegmentType): string {
  try {
    return new Intl.DisplayNames(locale, { type: "dateTimeField" }).of(field) ?? field;
  } catch {
    return field;
  }
}

const RTL_LANGUAGES = new Set(["ar", "fa", "he", "iw", "ku", "ps", "sd", "ug", "ur", "yi", "dv"]);

/** Writing direction of a locale. */
export function getLocaleDirection(locale: string | undefined): "ltr" | "rtl" {
  const resolved = new Intl.Locale(locale ?? new Intl.DateTimeFormat().resolvedOptions().locale);
  const info = resolved as Intl.Locale & {
    getTextInfo?: () => { direction?: string };
    textInfo?: { direction?: string };
  };
  const direction = info.getTextInfo?.().direction ?? info.textInfo?.direction;
  if (direction === "rtl" || direction === "ltr") return direction;
  return RTL_LANGUAGES.has(resolved.language) ? "rtl" : "ltr";
}

/**
 * The order of segments and the text between them for a locale, taken from `Intl`:
 * `06.12.2026` in `pl-PL`, `12/06/2026` in `en-US`, `2026/12/06` in `ja-JP`, and for times
 * `14:30` or `2:30 PM` (or `午後2:30`).
 */
export function getDateFieldLayout(
  locale: string | undefined,
  { date = true, time = false, seconds = false, hourCycle }: DateFieldLayoutOptions = {},
): DateFieldPart[] {
  const options: Intl.DateTimeFormatOptions = {};
  if (date) Object.assign(options, { year: "numeric", month: "2-digit", day: "2-digit" });
  if (time) {
    Object.assign(options, { hour: "numeric", minute: "2-digit" });
    if (seconds) options.second = "2-digit";
    if (hourCycle !== undefined) options.hourCycle = hourCycle;
  }
  const parts = getDateFormatter(locale, options).formatToParts(
    toUtc({ year: 2026, month: 12, day: 6 }, { hour: 14, minute: 5, second: 9 }),
  );
  const layout: DateFieldPart[] = [];
  for (const part of parts) {
    if (part.type === "literal") {
      const previous = layout.at(-1);
      if (previous?.type === "literal") {
        layout[layout.length - 1] = { type: "literal", value: previous.value + part.value };
      } else layout.push({ type: "literal", value: part.value });
    } else if (isSegmentType(part.type)) {
      layout.push({ type: part.type });
    }
  }
  return layout;
}

function isSegmentType(type: string): type is DateSegmentType {
  return (
    type === "year" ||
    type === "month" ||
    type === "day" ||
    type === "hour" ||
    type === "minute" ||
    type === "second" ||
    type === "dayPeriod"
  );
}

const DIGIT_ZEROS = [0x30, 0x660, 0x6f0, 0x966, 0x9e6, 0xe50, 0xff10];

/** The value of a decimal digit in Latin, Arabic-Indic, Persian, Devanagari, Bengali, Thai or full-width script. */
export function parseDigit(character: string): number | null {
  const code = character.codePointAt(0);
  if (code === undefined || character.length > 2) return null;
  for (const zero of DIGIT_ZEROS) {
    if (code >= zero && code <= zero + 9) return code - zero;
  }
  return null;
}

const numberFormats = new Map<string, Intl.NumberFormat>();

/** Formats a segment number with the locale's digits, zero-padded to `minDigits`. */
export function formatSegmentNumber(
  value: number,
  locale: string | undefined,
  minDigits = 1,
): string {
  const key = `${locale ?? ""}|${minDigits}`;
  let format = numberFormats.get(key);
  if (format === undefined) {
    format = new Intl.NumberFormat(locale, {
      useGrouping: false,
      minimumIntegerDigits: minDigits,
    });
    numberFormats.set(key, format);
  }
  return format.format(value);
}
