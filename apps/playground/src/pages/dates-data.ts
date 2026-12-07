import {
  type CalendarDate,
  type CalendarLabels,
  type DateRangePickerLabels,
  type DateRangePreset,
  type DateTimePickerLabels,
  defaultDateRangePresets,
  getDayOfWeek,
  type ValidationMessage,
} from "@tesseraui/react";

export type DemoLocale = "pl-PL" | "en-US" | "de-DE";

export const demoLocales: readonly { value: DemoLocale; label: string }[] = [
  { value: "pl-PL", label: "pl-PL" },
  { value: "en-US", label: "en-US" },
  { value: "de-DE", label: "de-DE" },
];

export interface DemoText {
  calendar: Partial<CalendarLabels>;
  picker: Partial<DateTimePickerLabels>;
  range: Partial<DateRangePickerLabels>;
  presets: DateRangePreset[];
  noSundays: string;
  deliveryDate: string;
  shippedOn: string;
  period: string;
  pickupTime: string;
  loggedAt: string;
  pickupAt: string;
  openHours: string;
  arrowsHint: string;
  scanner: string;
  dayPeriodHint: string;
  cutOff: string;
  validation: ValidationMessage | undefined;
}

const presetLabels: Record<DemoLocale, Record<string, string>> = {
  "pl-PL": {
    today: "Dziś",
    "last-7-days": "Ostatnie 7 dni",
    "last-30-days": "Ostatnie 30 dni",
    "this-month": "Ten miesiąc",
    "last-quarter": "Ostatni kwartał",
  },
  "en-US": {},
  "de-DE": {
    today: "Heute",
    "last-7-days": "Letzte 7 Tage",
    "last-30-days": "Letzte 30 Tage",
    "this-month": "Dieser Monat",
    "last-quarter": "Letztes Quartal",
  },
};

function presetsFor(locale: DemoLocale): DateRangePreset[] {
  return defaultDateRangePresets.map((preset) => ({
    ...preset,
    label: presetLabels[locale][preset.id] ?? preset.label,
  }));
}

const english: DemoText = {
  calendar: {},
  picker: {},
  range: {},
  presets: presetsFor("en-US"),
  noSundays: "No Sunday deliveries",
  deliveryDate: "Delivery date",
  shippedOn: "Shipped on",
  period: "Reporting period",
  pickupTime: "Pickup time",
  loggedAt: "Logged at",
  pickupAt: "Pickup",
  openHours: "Warehouse open 07:00–17:00",
  arrowsHint: "↑ ↓ change the focused part, ← → move between parts",
  scanner: "Recorded by the scanner",
  dayPeriodHint: "Type A or P to switch day period",
  cutOff: "After the 17:00 cut-off. Choose an earlier time.",
  validation: undefined,
};

const polish: DemoText = {
  calendar: {
    previousMonth: "Poprzedni miesiąc",
    nextMonth: "Następny miesiąc",
    previousYear: "Poprzedni rok",
    nextYear: "Następny rok",
    previousYears: "Poprzednie 12 lat",
    nextYears: "Następne 12 lat",
    chooseMonth: "Wybierz miesiąc i rok",
    chooseYear: "Wybierz rok",
    weekShort: "T",
    unavailable: "niedostępny",
    selectEndDate: "Wybierz datę końcową",
    months: (year) => `Miesiące ${year}`,
    years: "Lata",
  },
  picker: {
    openCalendar: "Otwórz kalendarz",
    closeCalendar: "Zamknij kalendarz",
    dialog: "Wybierz datę",
    time: "Godzina",
    apply: "Zastosuj",
    cancel: "Anuluj",
    empty: "pusty",
  },
  range: {
    openCalendar: "Otwórz kalendarz",
    closeCalendar: "Zamknij kalendarz",
    dialog: "Wybierz daty",
    start: "Data początkowa",
    end: "Data końcowa",
    presets: "Gotowe zakresy",
    custom: "Niestandardowy",
    apply: "Zastosuj",
    cancel: "Anuluj",
    maxDays: (days) => `Najwyżej ${days}.`,
    minDays: (days) => `Co najmniej ${days}.`,
    reversed: "Data końcowa jest przed początkową.",
    empty: "pusty",
  },
  presets: presetsFor("pl-PL"),
  noSundays: "Bez dostaw w niedziele",
  deliveryDate: "Data dostawy",
  shippedOn: "Data wysyłki",
  period: "Okres raportu",
  pickupTime: "Godzina odbioru",
  loggedAt: "Zarejestrowano",
  pickupAt: "Odbiór",
  openHours: "Magazyn czynny 07:00–17:00",
  arrowsHint: "↑ ↓ zmieniają część, ← → przechodzą między częściami",
  scanner: "Zapisane przez skaner",
  dayPeriodHint: "Wpisz A lub P, by zmienić porę dnia",
  cutOff: "Po godzinie granicznej 17:00. Wybierz wcześniejszą.",
  validation: (error, { min, max, year, month }) => {
    if (error === "incomplete") return "Uzupełnij wszystkie części.";
    if (error === "rangeUnderflow") return `Wybierz ${min} lub później.`;
    if (error === "rangeOverflow") return `Wybierz ${max} lub wcześniej.`;
    if (error === "unavailable") return "Ten dzień jest niedostępny.";
    if (year === undefined || month === undefined) return "Taka data nie istnieje.";
    const name = new Intl.DateTimeFormat("pl-PL", {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(Date.UTC(year, month - 1, 1)));
    return `${name} ma ${new Date(Date.UTC(year, month, 0)).getUTCDate()} dni.`;
  },
};

const german: DemoText = {
  ...english,
  calendar: {
    previousMonth: "Vorheriger Monat",
    nextMonth: "Nächster Monat",
    chooseMonth: "Monat und Jahr wählen",
    chooseYear: "Jahr wählen",
    weekShort: "KW",
  },
  presets: presetsFor("de-DE"),
  noSundays: "Keine Lieferung sonntags",
  deliveryDate: "Liefertermin",
  shippedOn: "Versanddatum",
  period: "Berichtszeitraum",
  pickupTime: "Abholzeit",
  loggedAt: "Erfasst um",
  pickupAt: "Abholung",
};

export const demoText: Record<DemoLocale, DemoText> = {
  "pl-PL": polish,
  "en-US": english,
  "de-DE": german,
};

export const isSunday = (date: CalendarDate): boolean => getDayOfWeek(date) === 0;

export const TODAY: CalendarDate = { year: 2026, month: 12, day: 6 };
export const SELECTED: CalendarDate = { year: 2026, month: 12, day: 18 };
export const RANGE = {
  start: { year: 2026, month: 11, day: 23 },
  end: { year: 2026, month: 12, day: 4 },
};
