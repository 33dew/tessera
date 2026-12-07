import {
  Calendar,
  type CalendarDate,
  type CalendarLabels,
  DateField,
  DatePicker,
  type DateRange,
  DateRangePicker,
  type DateRangePickerLabels,
  DateTimePicker,
  type DateTimePickerLabels,
  defaultDateRangePresets,
  Field,
  getDayOfWeek,
  RangeCalendar,
  TimeField,
  toISODate,
  type ValidationMessage,
} from "@tesseraui/react";
import { type ReactElement, type ReactNode, useState } from "react";

function Demo({
  children,
  column = false,
}: {
  children: ReactNode;
  column?: boolean;
}): ReactElement {
  return (
    <div className="ts-demo not-content" data-column={column ? "" : undefined}>
      {children}
    </div>
  );
}

const locale = "pl-PL";

const calendarLabels: Partial<CalendarLabels> = {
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
};

const pickerLabels: Partial<DateTimePickerLabels> = {
  ...calendarLabels,
  openCalendar: "Otwórz kalendarz",
  closeCalendar: "Zamknij kalendarz",
  dialog: "Wybierz datę",
  time: "Godzina",
  apply: "Zastosuj",
  cancel: "Anuluj",
  empty: "pusty",
};

const rangeLabels: Partial<DateRangePickerLabels> = {
  ...calendarLabels,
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
};

const presetNames: Record<string, string> = {
  today: "Dziś",
  "last-7-days": "Ostatnie 7 dni",
  "last-30-days": "Ostatnie 30 dni",
  "this-month": "Ten miesiąc",
  "last-quarter": "Ostatni kwartał",
};

const presets = defaultDateRangePresets.map((preset) => ({
  ...preset,
  label: presetNames[preset.id] ?? preset.label,
}));

const validationMessage: ValidationMessage = (error, { min, max }) => {
  if (error === "incomplete") return "Uzupełnij wszystkie części.";
  if (error === "rangeUnderflow") return `Wybierz ${min} lub później.`;
  if (error === "rangeOverflow") return `Wybierz ${max} lub wcześniej.`;
  if (error === "unavailable") return "Ten dzień jest niedostępny.";
  return "Taka data nie istnieje.";
};

const isSunday = (date: CalendarDate): boolean => getDayOfWeek(date) === 0;

export function CalendarExample(): ReactElement {
  const [value, setValue] = useState<CalendarDate | null>(null);
  return (
    <Demo column>
      <Calendar
        locale={locale}
        labels={calendarLabels}
        value={value}
        onValueChange={setValue}
        isDateUnavailable={isSunday}
        showWeekNumbers
        showTodayButton
      />
      <span>Wartość: {value === null ? "—" : toISODate(value)}</span>
    </Demo>
  );
}

export function RangeCalendarExample(): ReactElement {
  const [value, setValue] = useState<DateRange | null>(null);
  return (
    <Demo column>
      <RangeCalendar
        locale={locale}
        labels={calendarLabels}
        months={2}
        value={value}
        onValueChange={setValue}
        maxDays={31}
      />
      <span>
        Zakres: {value === null ? "—" : `${toISODate(value.start)} – ${toISODate(value.end)}`}
      </span>
    </Demo>
  );
}

export function DateFieldExample(): ReactElement {
  return (
    <Demo column>
      <Field label="Data urodzenia" description="Wpisz cyframi albo użyj strzałek.">
        <DateField locale={locale} name="born" validationMessage={validationMessage} />
      </Field>
      <Field label="Godzina odbioru" description="Magazyn czynny 07:00–17:00">
        <TimeField
          locale={locale}
          name="pickup"
          minuteStep={15}
          min={{ hour: 7, minute: 0 }}
          max={{ hour: 17, minute: 0 }}
          validationMessage={validationMessage}
        />
      </Field>
      <Field label="Pickup time">
        <TimeField locale="en-US" defaultValue={{ hour: 14, minute: 30 }} />
      </Field>
    </Demo>
  );
}

export function DatePickerExample(): ReactElement {
  return (
    <Demo column>
      <Field label="Data dostawy" description="Bez dostaw w niedziele">
        <DatePicker
          locale={locale}
          name="delivery"
          labels={pickerLabels}
          validationMessage={validationMessage}
          isDateUnavailable={isSunday}
          showTodayButton
        />
      </Field>
    </Demo>
  );
}

export function DateRangePickerExample(): ReactElement {
  return (
    <Demo column>
      <Field label="Okres raportu">
        <DateRangePicker
          locale={locale}
          name="period"
          labels={rangeLabels}
          presets={presets}
          validationMessage={validationMessage}
          maxDays={366}
        />
      </Field>
    </Demo>
  );
}

export function DateTimePickerExample(): ReactElement {
  return (
    <Demo column>
      <Field label="Odbiór">
        <DateTimePicker
          locale={locale}
          name="pickup-at"
          labels={pickerLabels}
          validationMessage={validationMessage}
          isTimeUnavailable={(time) => time.hour * 60 + time.minute > 17 * 60}
        />
      </Field>
    </Demo>
  );
}
