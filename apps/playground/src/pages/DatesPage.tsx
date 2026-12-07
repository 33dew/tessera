import {
  Calendar,
  type CalendarDate,
  DatePicker,
  type DateRange,
  DateRangePicker,
  DateTimePicker,
  type DayOfWeek,
  Field,
  Kbd,
  RangeCalendar,
  TimeField,
  type TimeValue,
} from "@tesseraui/react";
import { type ReactElement, type ReactNode, useState } from "react";
import { Segmented } from "../components/Segmented.tsx";
import {
  type DemoLocale,
  type DemoText,
  demoLocales,
  demoText,
  isSunday,
  RANGE,
  SELECTED,
} from "./dates-data.ts";
import "./navigation.css";
import "./dates.css";

const sections = [
  "Calendar",
  "DatePicker",
  "DateRangePicker",
  "TimeField and DateTimePicker",
] as const;
const pad = (n: number) => String(n).padStart(2, "0");

function Section({
  index,
  description,
  children,
}: {
  index: number;
  description: ReactNode;
  children: ReactNode;
}): ReactElement {
  const id = `dt-section-${index}`;
  return (
    <section className="pg-section" aria-labelledby={id}>
      <div className="pg-section-head">
        <h2 id={id}>
          <span className="pg-section-index">{pad(index + 2)}</span>
          {sections[index - 1]}
        </h2>
        <p>{description}</p>
      </div>
      {children}
    </section>
  );
}

function Cap({ children }: { children: ReactNode }): ReactElement {
  return <span className="nv-cap">{children}</span>;
}

interface DemoProps {
  locale: DemoLocale;
  text: DemoText;
  firstDayOfWeek: DayOfWeek | undefined;
}

type WeekStart = "locale" | "monday" | "sunday";

const weekStarts: readonly { value: WeekStart; label: string }[] = [
  { value: "locale", label: "From locale" },
  { value: "monday", label: "Monday" },
  { value: "sunday", label: "Sunday" },
];

const weekStartDays: Record<WeekStart, DayOfWeek | undefined> = {
  locale: undefined,
  monday: 1,
  sunday: 0,
};

const min: CalendarDate = { year: 2026, month: 12, day: 7 };
const pickupMax: TimeValue = { hour: 17, minute: 0 };
const pickupMin: TimeValue = { hour: 7, minute: 0 };

function CalendarViews({ locale, text, firstDayOfWeek }: DemoProps): ReactElement {
  return (
    <div className="dt-calendars">
      <div className="pg-card pg-stack-sm">
        <Cap>day view · week numbers</Cap>
        <Calendar
          aria-label="Delivery calendar"
          locale={locale}
          firstDayOfWeek={firstDayOfWeek}
          labels={text.calendar}
          defaultValue={SELECTED}
          showWeekNumbers
          showTodayButton
          isDateUnavailable={isSunday}
          footer={<span className="ts-calendar-footer-text">{text.noSundays}</span>}
        />
      </div>
      <div className="pg-card pg-stack-sm">
        <Cap>month view</Cap>
        <Calendar
          aria-label="Month view"
          locale={locale}
          firstDayOfWeek={firstDayOfWeek}
          labels={text.calendar}
          defaultValue={SELECTED}
          defaultView="month"
        />
      </div>
      <div className="pg-card pg-stack-sm">
        <Cap>year view · min 2020</Cap>
        <Calendar
          aria-label="Year view"
          locale={locale}
          firstDayOfWeek={firstDayOfWeek}
          labels={text.calendar}
          defaultValue={SELECTED}
          defaultView="year"
          min={{ year: 2020, month: 1, day: 1 }}
        />
      </div>
      <div className="pg-card pg-stack-md">
        <strong className="pg-text-sm">Day states</strong>
        <ul className="nv-rules">
          <li>Today has a ring and aria-current="date".</li>
          <li>The selected day is a solid accent fill with aria-selected.</li>
          <li>Unavailable days are struck through and skipped by the arrow keys.</li>
          <li>Days outside min/max are struck through and cannot be focused.</li>
          <li>Outside days of the previous and next month are muted.</li>
        </ul>
        <strong className="pg-text-sm">Keyboard</strong>
        <div className="dt-keys">
          {[
            ["← → ↑ ↓", "day / week"],
            ["PgUp PgDn", "month"],
            ["⇧ PgUp PgDn", "year"],
            ["Home End", "week start / end"],
            ["↵ Space", "select"],
          ].map(([keys, description]) => (
            <span key={keys} className="pg-inline">
              <Kbd>{keys}</Kbd>
              <span className="pg-muted pg-text-xs">{description}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function DatePickerStates({ locale, text, firstDayOfWeek }: DemoProps): ReactElement {
  const common = {
    locale,
    firstDayOfWeek,
    labels: { ...text.calendar, ...text.picker },
    validationMessage: text.validation,
    isDateUnavailable: isSunday,
  };
  return (
    <div className="pg-card nv-states">
      <div className="pg-stack-sm">
        <Cap>empty</Cap>
        <Field label={text.deliveryDate} description={text.noSundays}>
          <DatePicker {...common} name="delivery-empty" showTodayButton />
        </Field>
      </div>
      <div className="pg-stack-sm">
        <Cap>filled</Cap>
        <Field label={text.deliveryDate} description={text.noSundays}>
          <DatePicker {...common} name="delivery-filled" defaultValue={SELECTED} showTodayButton />
        </Field>
      </div>
      <div className="pg-stack-sm">
        <Cap>invalid typed date · type 31 02 2027</Cap>
        <Field label={text.shippedOn}>
          <DatePicker {...common} name="shipped" />
        </Field>
      </div>
      <div className="pg-stack-sm">
        <Cap>out of range · min 7 Dec</Cap>
        <Field label={text.deliveryDate}>
          <DatePicker
            {...common}
            name="delivery-range"
            min={min}
            defaultValue={{ year: 2026, month: 12, day: 1 }}
          />
        </Field>
      </div>
      <div className="pg-stack-sm">
        <Cap>disabled</Cap>
        <Field label={text.deliveryDate} disabled>
          <DatePicker {...common} defaultValue={SELECTED} />
        </Field>
      </div>
      <div className="pg-stack-sm">
        <Cap>read-only</Cap>
        <Field label={text.deliveryDate} readOnly>
          <DatePicker {...common} defaultValue={SELECTED} />
        </Field>
      </div>
    </div>
  );
}

function RangeDemos({ locale, text, firstDayOfWeek }: DemoProps): ReactElement {
  const [range, setRange] = useState<DateRange | null>(RANGE);
  const [inline, setInline] = useState<DateRange | null>(null);
  const labels = { ...text.calendar, ...text.range };
  return (
    <div className="pg-stack">
      <div className="pg-split">
        <div className="pg-card nv-sunken pg-stack-sm">
          <Cap>presets · two months · Apply commits</Cap>
          <Field label={text.period}>
            <DateRangePicker
              name="period"
              locale={locale}
              firstDayOfWeek={firstDayOfWeek}
              labels={labels}
              presets={text.presets}
              validationMessage={text.validation}
              value={range}
              onValueChange={setRange}
              maxDays={366}
            />
          </Field>
          <span className="pg-muted pg-text-xs">
            Submits period[start] and period[end]. Up to 366 days.
          </span>
        </div>
        <div className="pg-card nv-sunken pg-stack-sm">
          <Cap>no presets · min 3 days · disabled · read-only</Cap>
          <Field label={text.period}>
            <DateRangePicker
              name="period-short"
              locale={locale}
              firstDayOfWeek={firstDayOfWeek}
              labels={labels}
              presets={false}
              validationMessage={text.validation}
              minDays={3}
              defaultValue={{ start: SELECTED, end: { year: 2026, month: 12, day: 19 } }}
            />
          </Field>
          <Field label={text.period} disabled>
            <DateRangePicker
              locale={locale}
              firstDayOfWeek={firstDayOfWeek}
              labels={labels}
              defaultValue={RANGE}
            />
          </Field>
          <Field label={text.period} readOnly>
            <DateRangePicker
              locale={locale}
              firstDayOfWeek={firstDayOfWeek}
              labels={labels}
              defaultValue={RANGE}
            />
          </Field>
        </div>
      </div>
      <div className="pg-card pg-stack-sm">
        <Cap>inline range calendar · hover previews the end</Cap>
        <RangeCalendar
          aria-label="Inline range"
          locale={locale}
          firstDayOfWeek={firstDayOfWeek}
          labels={text.calendar}
          months={2}
          value={inline}
          onValueChange={setInline}
          defaultFocusedDate={SELECTED}
          isDateUnavailable={isSunday}
          maxDays={31}
        />
      </div>
    </div>
  );
}

function TimeDemos({ locale, text, firstDayOfWeek }: DemoProps): ReactElement {
  const common = { locale, labels: text.picker, validationMessage: text.validation };
  return (
    <div className="pg-stack">
      <div className="pg-card nv-states">
        <div className="pg-stack-sm">
          <Cap>24h · empty</Cap>
          <Field label={text.pickupTime} description={text.openHours}>
            <TimeField {...common} name="pickup-empty" hourCycle={24} />
          </Field>
        </div>
        <div className="pg-stack-sm">
          <Cap>24h · step 15</Cap>
          <Field label={text.pickupTime} description={text.arrowsHint}>
            <TimeField
              {...common}
              name="pickup"
              hourCycle={24}
              minuteStep={15}
              defaultValue={{ hour: 14, minute: 30 }}
            />
          </Field>
        </div>
        <div className="pg-stack-sm">
          <Cap>24h with seconds · read-only</Cap>
          <Field label={text.loggedAt} description={text.scanner} readOnly>
            <TimeField
              {...common}
              hourCycle={24}
              granularity="second"
              defaultValue={{ hour: 14, minute: 30, second: 5 }}
            />
          </Field>
        </div>
        <div className="pg-stack-sm">
          <Cap>12h · en-US</Cap>
          <Field label="Pickup time" description="Type A or P to switch day period">
            <TimeField locale="en-US" hourCycle={12} defaultValue={{ hour: 14, minute: 30 }} />
          </Field>
        </div>
        <div className="pg-stack-sm">
          <Cap>invalid · max 17:00</Cap>
          <Field label={text.pickupTime}>
            <TimeField
              {...common}
              hourCycle={24}
              min={pickupMin}
              max={pickupMax}
              defaultValue={{ hour: 18, minute: 45 }}
              validationMessage={(error, details) =>
                error === "rangeOverflow"
                  ? text.cutOff
                  : (text.validation?.(error, details) ?? "Invalid time.")
              }
            />
          </Field>
        </div>
        <div className="pg-stack-sm">
          <Cap>disabled</Cap>
          <Field label={text.pickupTime} disabled>
            <TimeField {...common} defaultValue={{ hour: 14, minute: 30 }} />
          </Field>
        </div>
      </div>
      <div className="pg-split">
        <div className="pg-card nv-sunken pg-stack-sm">
          <Cap>DateTimePicker · 24h · slots every 30 min · cut-off 17:00</Cap>
          <Field label={text.pickupAt}>
            <DateTimePicker
              {...common}
              firstDayOfWeek={firstDayOfWeek}
              labels={{ ...text.calendar, ...text.picker }}
              name="pickup-at"
              hourCycle={24}
              defaultValue={{ ...SELECTED, hour: 14, minute: 30 }}
              isDateUnavailable={isSunday}
              isTimeUnavailable={(time) => time.hour * 60 + time.minute > 17 * 60}
            />
          </Field>
        </div>
        <div className="pg-card nv-sunken pg-stack-sm">
          <Cap>DateTimePicker · 12h · en-US</Cap>
          <Field label="Pickup">
            <DateTimePicker
              locale="en-US"
              hourCycle={12}
              name="pickup-at-us"
              defaultValue={{ ...SELECTED, hour: 14, minute: 30 }}
            />
          </Field>
        </div>
      </div>
    </div>
  );
}

export function DatesPage(): ReactElement {
  const [locale, setLocale] = useState<DemoLocale>("pl-PL");
  const [weekStart, setWeekStart] = useState<WeekStart>("locale");
  const text = demoText[locale];
  const props = { locale, text, firstDayOfWeek: weekStartDays[weekStart] };
  return (
    <div className="pg-page">
      <header className="pg-hero">
        <h1>Dates</h1>
        <p className="pg-text-md pg-muted">
          Calendar, DatePicker, DateRangePicker, TimeField and DateTimePicker. Order, separators,
          names and the first day of the week come from Intl for the chosen locale (Monday for pl-PL
          and de-DE, Sunday for en-US); “Week starts” overrides it.
        </p>
        <div className="dt-locale">
          <Segmented
            label="Locale"
            value={locale}
            options={demoLocales}
            onValueChange={setLocale}
          />
          <Segmented
            label="Week starts"
            value={weekStart}
            options={weekStarts}
            onValueChange={setWeekStart}
          />
        </div>
      </header>
      <div key={`${locale}-${weekStart}`} className="pg-stack">
        <Section
          index={1}
          description="Day, month and year views. ISO week numbers on the left. Today has a ring, selection a solid fill, unavailable days a strike."
        >
          <CalendarViews {...props} />
        </Section>
        <Section
          index={2}
          description="Type the date or pick it. Segments follow the locale order; the popover moves focus to the selected day or today."
        >
          <DatePickerStates {...props} />
        </Section>
        <Section
          index={3}
          description="Presets and two months (one under 768px). The first click sets the start, hovering previews the range, the second sets the end."
        >
          <RangeDemos {...props} />
        </Section>
        <Section
          index={4}
          description="Segmented time entry: each part is its own spin button. 12-hour adds a day-period segment."
        >
          <TimeDemos {...props} />
        </Section>
      </div>
    </div>
  );
}
