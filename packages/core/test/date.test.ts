import { afterEach, describe, expect, it, vi } from "vitest";
import {
  addDays,
  addMonths,
  addYears,
  clampDate,
  compareDates,
  compareTimes,
  createDate,
  daysBetween,
  endOfMonth,
  formatDate,
  formatDateRange,
  formatSegmentNumber,
  formatTime,
  fromDate,
  fromDateTime,
  fromEpochDay,
  getDateFieldLayout,
  getDayOfWeek,
  getDayPeriodNames,
  getDaysInMonth,
  getFirstDayOfWeek,
  getHourCycle,
  getIsoWeekNumber,
  getLocaleDirection,
  getMonthNames,
  getMonthWeeks,
  getWeekdayNames,
  isLeapYear,
  isSameDay,
  isValidDate,
  isWithinRange,
  parseDigit,
  parseISODate,
  parseISODateTime,
  parseISOTime,
  startOfWeek,
  toDate,
  today,
  toEpochDay,
  toISODate,
  toISODateTime,
  toISOTime,
} from "../src/date/index.ts";

const d = (year: number, month: number, day: number) => ({ year, month, day });

const originalTz = process.env.TZ;

afterEach(() => {
  process.env.TZ = originalTz;
  vi.useRealTimers();
});

describe("calendar arithmetic", () => {
  it("knows leap years and month lengths", () => {
    expect(isLeapYear(2024)).toBe(true);
    expect(isLeapYear(2026)).toBe(false);
    expect(isLeapYear(1900)).toBe(false);
    expect(isLeapYear(2000)).toBe(true);
    expect(getDaysInMonth(2024, 2)).toBe(29);
    expect(getDaysInMonth(2027, 2)).toBe(28);
    expect(getDaysInMonth(2026, 4)).toBe(30);
    expect(getDaysInMonth(2026, 12)).toBe(31);
    expect(isValidDate(2027, 2, 29)).toBe(false);
    expect(isValidDate(2028, 2, 29)).toBe(true);
    expect(isValidDate(2026, 13, 1)).toBe(false);
    expect(() => createDate(2027, 2, 31)).toThrow(RangeError);
  });

  it("round-trips epoch days across centuries", () => {
    expect(toEpochDay(d(1970, 1, 1))).toBe(0);
    expect(toEpochDay(d(2000, 3, 1))).toBe(11017);
    expect(fromEpochDay(-1)).toEqual(d(1969, 12, 31));
    for (const date of [d(1600, 2, 29), d(1899, 12, 31), d(2024, 2, 29), d(2400, 12, 31)]) {
      expect(fromEpochDay(toEpochDay(date))).toEqual(date);
    }
    for (let day = -800_000; day < 800_000; day += 997) {
      expect(toEpochDay(fromEpochDay(day))).toBe(day);
    }
  });

  it("crosses month and year boundaries", () => {
    expect(addDays(d(2026, 12, 31), 1)).toEqual(d(2027, 1, 1));
    expect(addDays(d(2024, 2, 28), 1)).toEqual(d(2024, 2, 29));
    expect(addDays(d(2026, 2, 28), 1)).toEqual(d(2026, 3, 1));
    expect(addDays(d(2026, 3, 1), -1)).toEqual(d(2026, 2, 28));
    expect(addMonths(d(2026, 1, 31), 1)).toEqual(d(2026, 2, 28));
    expect(addMonths(d(2024, 1, 31), 1)).toEqual(d(2024, 2, 29));
    expect(addMonths(d(2026, 12, 15), 1)).toEqual(d(2027, 1, 15));
    expect(addMonths(d(2026, 1, 15), -1)).toEqual(d(2025, 12, 15));
    expect(addMonths(d(2026, 3, 31), -13)).toEqual(d(2025, 2, 28));
    expect(addYears(d(2024, 2, 29), 1)).toEqual(d(2025, 2, 28));
    expect(daysBetween(d(2026, 11, 23), d(2026, 12, 4))).toBe(11);
    expect(endOfMonth(d(2028, 2, 3))).toEqual(d(2028, 2, 29));
  });

  it("compares, clamps and checks ranges", () => {
    expect(compareDates(d(2026, 12, 6), d(2026, 12, 7))).toBeLessThan(0);
    expect(compareDates(d(2027, 1, 1), d(2026, 12, 31))).toBeGreaterThan(0);
    expect(isSameDay(d(2026, 12, 6), { year: 2026, month: 12, day: 6 })).toBe(true);
    expect(isSameDay(null, null)).toBe(true);
    expect(isSameDay(d(2026, 12, 6), null)).toBe(false);
    expect(clampDate(d(2026, 1, 1), d(2026, 2, 1))).toEqual(d(2026, 2, 1));
    expect(clampDate(d(2026, 5, 1), undefined, d(2026, 4, 30))).toEqual(d(2026, 4, 30));
    expect(isWithinRange(d(2026, 3, 1), d(2026, 3, 1), d(2026, 3, 1))).toBe(true);
    expect(compareTimes({ hour: 9, minute: 30 }, { hour: 9, minute: 30, second: 1 })).toBeLessThan(
      0,
    );
  });

  it("finds weekdays, week starts and ISO week numbers", () => {
    expect(getDayOfWeek(d(2026, 12, 6))).toBe(0);
    expect(getDayOfWeek(d(1970, 1, 1))).toBe(4);
    expect(startOfWeek(d(2026, 12, 6))).toEqual(d(2026, 11, 30));
    expect(startOfWeek(d(2026, 12, 6), 0)).toEqual(d(2026, 12, 6));
    expect(startOfWeek(d(2026, 12, 5), 6)).toEqual(d(2026, 12, 5));
    expect(getIsoWeekNumber(d(2026, 12, 6))).toBe(49);
    expect(getIsoWeekNumber(d(2027, 1, 1))).toBe(53);
    expect(getIsoWeekNumber(d(2026, 1, 1))).toBe(1);
    expect(getIsoWeekNumber(d(2024, 12, 30))).toBe(1);
    expect(getIsoWeekNumber(d(2021, 1, 3))).toBe(53);
  });

  it("lays out month grids from any first day of the week", () => {
    const monday = getMonthWeeks(2026, 12, 1);
    expect(monday).toHaveLength(5);
    expect(monday[0]?.[0]).toEqual(d(2026, 11, 30));
    expect(monday.at(-1)?.at(-1)).toEqual(d(2027, 1, 3));
    const sunday = getMonthWeeks(2026, 2, 0);
    expect(sunday[0]?.[0]).toEqual(d(2026, 2, 1));
    expect(sunday).toHaveLength(4);
    expect(getMonthWeeks(2026, 2, 0, true)).toHaveLength(6);
    for (const week of getMonthWeeks(2024, 2, 1)) expect(week).toHaveLength(7);
  });
});

describe("ISO strings", () => {
  it("formats and parses dates, times and date-times", () => {
    expect(toISODate(d(2026, 3, 9))).toBe("2026-03-09");
    expect(toISODate(d(12, 1, 1))).toBe("0012-01-01");
    expect(toISODate(d(12026, 1, 1))).toBe("+012026-01-01");
    expect(parseISODate("2024-02-29")).toEqual(d(2024, 2, 29));
    expect(parseISODate("2027-02-29")).toBeNull();
    expect(parseISODate("2026-3-9")).toBeNull();
    expect(parseISODate("")).toBeNull();
    expect(toISOTime({ hour: 9, minute: 5 })).toBe("09:05");
    expect(toISOTime({ hour: 9, minute: 5, second: 7 })).toBe("09:05:07");
    expect(toISOTime({ hour: 9, minute: 5 }, true)).toBe("09:05:00");
    expect(parseISOTime("23:59:59")).toEqual({ hour: 23, minute: 59, second: 59 });
    expect(parseISOTime("24:00")).toBeNull();
    const value = { ...d(2026, 12, 18), hour: 14, minute: 30 };
    expect(toISODateTime(value)).toBe("2026-12-18T14:30");
    expect(parseISODateTime("2026-12-18T14:30")).toEqual({ ...value, second: 0 });
    expect(parseISODateTime("2026-12-18 14:30:15")).toMatchObject({ second: 15 });
    expect(parseISODateTime("2026-12-18")).toBeNull();
  });
});

describe("conversion to and from Date", () => {
  it("keeps the calendar day across daylight saving time changes", () => {
    process.env.TZ = "Europe/Warsaw";
    const spring = d(2026, 3, 29);
    const autumn = d(2026, 10, 25);
    expect(fromDate(toDate(spring))).toEqual(spring);
    expect(fromDate(toDate(autumn))).toEqual(autumn);
    expect(addDays(d(2026, 3, 28), 1)).toEqual(spring);
    expect(daysBetween(d(2026, 3, 28), d(2026, 3, 30))).toBe(2);
    const skipped = toDate(spring, { hour: 2, minute: 30 });
    expect(fromDate(skipped)).toEqual(spring);
    expect(fromDateTime(toDate(autumn, { hour: 14, minute: 30 }))).toEqual({
      ...autumn,
      hour: 14,
      minute: 30,
      second: 0,
    });
  });

  it("survives a midnight that does not exist", () => {
    process.env.TZ = "America/Sao_Paulo";
    const date = d(2018, 11, 4);
    expect(fromDate(toDate(date))).toEqual(date);
    expect(formatDate(date, "en-US", { dateStyle: "long" })).toBe("November 4, 2018");
  });

  it("handles years before 100", () => {
    expect(fromDate(toDate(d(45, 6, 15)))).toEqual(d(45, 6, 15));
  });

  it("reads today in a time zone", () => {
    vi.useFakeTimers({ now: new Date("2026-12-06T23:30:00Z") });
    expect(today("Europe/Warsaw")).toEqual(d(2026, 12, 7));
    expect(today("America/New_York")).toEqual(d(2026, 12, 6));
  });
});

describe("locales", () => {
  it("formats independently of the runtime time zone", () => {
    for (const tz of ["Pacific/Kiritimati", "Pacific/Pago_Pago", "UTC"]) {
      process.env.TZ = tz;
      expect(formatDate(d(2026, 12, 6), "pl-PL", { dateStyle: "long" })).toBe("6 grudnia 2026");
    }
  });

  it("orders date segments by locale", () => {
    const order = (locale: string) =>
      getDateFieldLayout(locale)
        .filter((part) => part.type !== "literal")
        .map((part) => part.type);
    const separators = (locale: string) =>
      getDateFieldLayout(locale)
        .flatMap((part) => (part.type === "literal" ? [part.value] : []))
        .join("|");
    expect(order("pl-PL")).toEqual(["day", "month", "year"]);
    expect(separators("pl-PL")).toBe(".|.");
    expect(order("en-US")).toEqual(["month", "day", "year"]);
    expect(separators("en-US")).toBe("/|/");
    expect(order("de-DE")).toEqual(["day", "month", "year"]);
    expect(order("ja-JP")).toEqual(["year", "month", "day"]);
    expect(order("ar-EG")).toEqual(["day", "month", "year"]);
    expect(separators("ar-EG")).toContain("/");
  });

  it("lays out times with the locale's hour cycle", () => {
    const types = (locale: string, options = {}) =>
      getDateFieldLayout(locale, { date: false, time: true, ...options })
        .filter((part) => part.type !== "literal")
        .map((part) => part.type);
    expect(getHourCycle("pl-PL")).toBe("h23");
    expect(getHourCycle("de-DE")).toBe("h23");
    expect(getHourCycle("en-US")).toBe("h12");
    expect(getHourCycle("ar-EG")).toBe("h12");
    expect(types("pl-PL")).toEqual(["hour", "minute"]);
    expect(types("en-US")).toEqual(["hour", "minute", "dayPeriod"]);
    expect(types("en-US", { hourCycle: "h23" })).toEqual(["hour", "minute"]);
    expect(types("pl-PL", { seconds: true })).toEqual(["hour", "minute", "second"]);
    expect(types("ja-JP", { hourCycle: "h12" })).toEqual(["dayPeriod", "hour", "minute"]);
    expect(getDayPeriodNames("en-US")).toEqual(["AM", "PM"]);
    expect(getDayPeriodNames("ja-JP")).toEqual(["午前", "午後"]);
    expect(getDayPeriodNames("ar-EG")).toEqual(["ص", "م"]);
  });

  it("names months and weekdays", () => {
    expect(getMonthNames("pl-PL")[11]).toBe("grudzień");
    expect(getMonthNames("de-DE")[2]).toBe("März");
    expect(getMonthNames("ja-JP")[0]).toBe("1月");
    expect(getWeekdayNames("en-US", undefined, "long")[0]).toBe("Sunday");
    expect(getWeekdayNames("en-US", 1, "long")[0]).toBe("Monday");
    expect(getWeekdayNames("en-US", 0, "short")[0]).toBe("Sun");
    expect(getWeekdayNames("de-DE", 1)).toEqual(["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"]);
    expect(getWeekdayNames("ar-EG", 6, "long")[0]).toBe("السبت");
  });

  it("formats ranges, times and digits", () => {
    expect(formatDateRange({ start: d(2026, 11, 23), end: d(2026, 12, 4) }, "en-US")).toMatch(
      /^Nov 23\s–\sDec 4, 2026$/,
    );
    expect(formatTime({ hour: 14, minute: 30 }, "en-US")).toBe("2:30 PM");
    expect(formatTime({ hour: 14, minute: 30 }, "pl-PL")).toBe("14:30");
    expect(formatSegmentNumber(6, "ar-EG", 2)).toBe("٠٦");
    expect(formatSegmentNumber(6, "pl-PL", 2)).toBe("06");
    expect(parseDigit("٧")).toBe(7);
    expect(parseDigit("۳")).toBe(3);
    expect(parseDigit("５")).toBe(5);
    expect(parseDigit("x")).toBeNull();
  });

  it("knows the writing direction", () => {
    expect(getLocaleDirection("ar-EG")).toBe("rtl");
    expect(getLocaleDirection("pl-PL")).toBe("ltr");
    expect(getLocaleDirection("he")).toBe("rtl");
  });
});

describe("getFirstDayOfWeek", () => {
  it("reads the locale's week info", () => {
    expect(getFirstDayOfWeek("pl-PL")).toBe(1);
    expect(getFirstDayOfWeek("de-DE")).toBe(1);
    expect(getFirstDayOfWeek("en-GB")).toBe(1);
    expect(getFirstDayOfWeek("en-US")).toBe(0);
    expect(getFirstDayOfWeek("ja-JP")).toBe(0);
    expect(getFirstDayOfWeek("ar-EG")).toBe(6);
    expect(getFirstDayOfWeek("en-US-u-fw-mon")).toBe(1);
  });

  it("falls back to a region table when Intl has no week info", () => {
    const proto = Intl.Locale.prototype as unknown as Record<string, unknown>;
    const getWeekInfo = Object.getOwnPropertyDescriptor(proto, "getWeekInfo");
    const weekInfo = Object.getOwnPropertyDescriptor(proto, "weekInfo");
    Object.defineProperty(proto, "getWeekInfo", { value: undefined, configurable: true });
    Object.defineProperty(proto, "weekInfo", { get: () => undefined, configurable: true });
    try {
      expect(getFirstDayOfWeek("pl-PL")).toBe(1);
      expect(getFirstDayOfWeek("en-US")).toBe(0);
      expect(getFirstDayOfWeek("en")).toBe(0);
      expect(getFirstDayOfWeek("pt-BR")).toBe(0);
      expect(getFirstDayOfWeek("fa-IR")).toBe(6);
      expect(getFirstDayOfWeek("fr")).toBe(1);
      expect(getFirstDayOfWeek("en-US-u-fw-mon")).toBe(1);
      expect(getFirstDayOfWeek("pl-PL-u-ca-gregory-fw-sun")).toBe(0);
    } finally {
      if (getWeekInfo) Object.defineProperty(proto, "getWeekInfo", getWeekInfo);
      else delete proto.getWeekInfo;
      if (weekInfo) Object.defineProperty(proto, "weekInfo", weekInfo);
      else delete proto.weekInfo;
    }
  });

  it("returns Monday for an invalid locale", () => {
    expect(getFirstDayOfWeek("not a locale")).toBe(1);
  });
});
