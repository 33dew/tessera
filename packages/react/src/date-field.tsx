"use client";

import {
  type CalendarDate,
  compareDates,
  compareDateTimes,
  compareTimes,
  type DateTimeValue,
  formatDate,
  formatTime,
  getDaysInMonth,
  isValidDate,
  type TimeValue,
  toISODate,
  toISODateTime,
  toISOTime,
  useCallbackRef,
  useControllableState,
} from "@tesseraui/core";
import {
  createContext,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefObject,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  type FieldControlState,
  type FormControlProps,
  useFieldControl,
  useFieldError,
} from "./field.tsx";
import { cx } from "./internal/cx.ts";
import {
  type DateValidationError,
  focusFirstSegment,
  fromHour24,
  HiddenValueInput,
  type HourCycleProp,
  SegmentGroup,
  type SegmentLabels,
  type SegmentLayout,
  type SegmentValues,
  toHour24,
  useSegmentLayout,
} from "./internal/date-segments.tsx";
import { Icon } from "./internal/icons.tsx";
import { useFormReset } from "./internal/use-form-reset.ts";

export type { DateValidationError, HourCycleProp };

/** Details passed to `validationMessage`. */
export interface DateValidationDetails {
  /** The values typed so far, with `hour` in 0–23. */
  year?: number | undefined;
  month?: number | undefined;
  day?: number | undefined;
  locale: string | undefined;
  /** `min` and `max` formatted for the locale. */
  min: string | undefined;
  max: string | undefined;
}

/** Texts of a date or time field. Defaults are English. */
export interface DateFieldLabels extends SegmentLabels {}

/** Turns a validation error into the message shown in the surrounding `Field`. */
export type ValidationMessage = (
  error: DateValidationError,
  details: DateValidationDetails,
) => string;

const defaultSegmentLabels: DateFieldLabels = { empty: "Empty" };

/** English messages used when `validationMessage` is not set. */
export const defaultValidationMessage: ValidationMessage = (error, details) => {
  switch (error) {
    case "badInput": {
      if (details.month !== undefined && details.year !== undefined) {
        const month = formatDate({ year: details.year, month: details.month, day: 1 }, "en-US", {
          month: "long",
          year: "numeric",
        });
        return `${month} has ${getDaysInMonth(details.year, details.month)} days.`;
      }
      return "Enter a valid date.";
    }
    case "incomplete":
      return "Fill in every part.";
    case "rangeUnderflow":
      return `Pick ${details.min} or later.`;
    case "rangeOverflow":
      return `Pick ${details.max} or earlier.`;
    case "unavailable":
      return "This date is not available.";
  }
};

type SegmentedKind = "date" | "time" | "datetime";

interface Converter<T> {
  toValues: (value: T, layout: SegmentLayout) => SegmentValues;
  fromValues: (values: SegmentValues, layout: SegmentLayout) => T | null;
  key: (value: T, seconds: boolean) => string;
  compare: (a: T, b: T) => number;
  format: (value: T, locale: string | undefined) => string;
}

function timeValues(value: TimeValue, layout: SegmentLayout): SegmentValues {
  const { hour, dayPeriod } = fromHour24(value.hour, layout.hourCycle);
  const values: SegmentValues = { hour, minute: value.minute, second: value.second ?? 0 };
  if (layout.types.includes("dayPeriod")) values.dayPeriod = dayPeriod;
  return values;
}

function readTime(values: SegmentValues, layout: SegmentLayout): TimeValue | null {
  if (values.hour === undefined || values.minute === undefined) return null;
  return {
    hour: toHour24(values.hour, values.dayPeriod, layout.hourCycle),
    minute: values.minute,
    second: values.second ?? 0,
  };
}

function readDate(values: SegmentValues): CalendarDate | null {
  const { year, month, day } = values;
  if (year === undefined || month === undefined || day === undefined) return null;
  return isValidDate(year, month, day) ? { year, month, day } : null;
}

const converters: {
  date: Converter<CalendarDate>;
  time: Converter<TimeValue>;
  datetime: Converter<DateTimeValue>;
} = {
  date: {
    toValues: (value) => ({ year: value.year, month: value.month, day: value.day }),
    fromValues: (values) => readDate(values),
    key: (value) => toISODate(value),
    compare: compareDates,
    format: (value, locale) =>
      formatDate(value, locale, { day: "2-digit", month: "2-digit", year: "numeric" }),
  },
  time: {
    toValues: timeValues,
    fromValues: readTime,
    key: (value, seconds) => toISOTime(value, seconds),
    compare: compareTimes,
    format: (value, locale) => formatTime(value, locale, { hour: "numeric", minute: "2-digit" }),
  },
  datetime: {
    toValues: (value, layout) => ({
      year: value.year,
      month: value.month,
      day: value.day,
      ...timeValues(value, layout),
    }),
    fromValues: (values, layout) => {
      const date = readDate(values);
      const time = readTime(values, layout);
      return date === null || time === null ? null : { ...date, ...time };
    },
    key: (value, seconds) => toISODateTime(value, seconds),
    compare: compareDateTimes,
    format: (value, locale) =>
      formatDate(
        value,
        locale,
        { day: "2-digit", month: "2-digit", year: "numeric", hour: "numeric", minute: "2-digit" },
        value,
      ),
  },
};

interface SegmentedContextValue {
  layout: SegmentLayout;
  values: SegmentValues;
  setValues: (values: SegmentValues) => void;
  control: FieldControlState;
  invalid: boolean;
  locale: string | undefined;
  minuteStep: number;
  placeholderDate: CalendarDate | undefined;
  labels: DateFieldLabels;
  segmentsRef: RefObject<(HTMLElement | null)[]>;
  ariaLabel: string | undefined;
  markTouched: () => void;
}

const SegmentedContext = createContext<SegmentedContextValue | null>(null);

function useSegmented(part: string): SegmentedContextValue {
  const context = useContext(SegmentedContext);
  if (context === null) throw new Error(`${part} must be rendered inside its Root`);
  return context;
}

interface SegmentedRootBaseProps<T>
  extends Omit<HTMLAttributes<HTMLDivElement>, "defaultValue" | "onChange">,
    FormControlProps {
  value?: T | null;
  defaultValue?: T | null;
  onValueChange?: (value: T | null) => void;
  /** Earliest valid value. Earlier values are kept but marked invalid. */
  min?: T | null;
  /** Latest valid value. */
  max?: T | null;
  /** BCP 47 locale for the segment order, separators and digits. Defaults to the runtime locale. */
  locale?: string;
  /** Name of the hidden input that submits the value in ISO 8601. */
  name?: string;
  /** Id of the `<form>` the hidden input belongs to. */
  form?: string;
  /** Id of the field group. Taken from the surrounding `Field` when omitted. */
  id?: string;
  /** Message for each validation error, shown in the surrounding `Field` and used by the browser's form validation. */
  validationMessage?: ValidationMessage;
  /** Called when the validation error changes. */
  onValidationChange?: (error: DateValidationError | null) => void;
  labels?: Partial<DateFieldLabels>;
  "aria-label"?: string;
  ref?: Ref<HTMLDivElement>;
}

interface SegmentedRootProps<T> extends SegmentedRootBaseProps<T> {
  kind: SegmentedKind;
  converter: Converter<T>;
  isUnavailable?: ((value: T) => boolean) | undefined;
  hourCycle?: HourCycleProp | undefined;
  seconds: boolean;
  minuteStep: number;
  placeholderDate?: CalendarDate | undefined;
  idPrefix: string;
}

function SegmentedRoot<T>({
  kind,
  converter,
  value: valueProp,
  defaultValue = null,
  onValueChange,
  min = null,
  max = null,
  isUnavailable,
  locale,
  name,
  form,
  id,
  disabled,
  readOnly,
  invalid: invalidProp,
  required,
  validationMessage = defaultValidationMessage,
  onValidationChange,
  labels: labelOverrides,
  hourCycle,
  seconds,
  minuteStep,
  placeholderDate,
  idPrefix,
  "aria-label": ariaLabel,
  className,
  children,
  ...props
}: SegmentedRootProps<T>): ReactElement {
  const layout = useSegmentLayout(locale, {
    date: kind !== "time",
    time: kind !== "date",
    seconds,
    hourCycle,
  });
  const control = useFieldControl(
    { id, disabled, readOnly, invalid: invalidProp, required },
    idPrefix,
  );
  const [value, setValue] = useControllableState<T | null>({
    value: valueProp,
    defaultValue,
    onChange: onValueChange,
  });
  const keyOf = (candidate: T | null) =>
    candidate === null ? "" : converter.key(candidate, seconds);
  const [values, setValuesState] = useState<SegmentValues>(() =>
    value === null ? {} : converter.toValues(value, layout),
  );
  const [touched, setTouched] = useState(false);
  const syncedKey = useRef(keyOf(value));
  const syncedLayout = useRef(layout);
  const valueKey = keyOf(value);
  if (syncedLayout.current !== layout) {
    syncedLayout.current = layout;
    syncedKey.current = valueKey;
    if (value !== null) setValuesState(converter.toValues(value, layout));
  } else if (syncedKey.current !== valueKey) {
    syncedKey.current = valueKey;
    if (keyOf(converter.fromValues(values, layout)) !== valueKey) {
      setValuesState(value === null ? {} : converter.toValues(value, layout));
    }
  }

  const setValues = (next: SegmentValues) => {
    setValuesState(next);
    const parsed = converter.fromValues(next, layout);
    if (keyOf(parsed) !== keyOf(value)) {
      syncedKey.current = keyOf(parsed);
      setValue(parsed);
    }
  };

  const inputRef = useRef<HTMLInputElement | null>(null);
  const segmentsRef = useRef<(HTMLElement | null)[]>([]);
  useFormReset(inputRef, () => {
    setValuesState(defaultValue === null ? {} : converter.toValues(defaultValue, layout));
    syncedKey.current = keyOf(defaultValue);
    setValue(defaultValue);
    setTouched(false);
  });

  const filled = layout.types.filter((type) => values[type] !== undefined).length;
  const complete = filled === layout.types.length;
  let error: DateValidationError | null = null;
  if (complete && value === null) error = "badInput";
  else if (filled > 0 && !complete && touched) error = "incomplete";
  else if (value !== null) {
    if (min !== null && converter.compare(value, min) < 0) error = "rangeUnderflow";
    else if (max !== null && converter.compare(value, max) > 0) error = "rangeOverflow";
    else if (isUnavailable?.(value)) error = "unavailable";
  }
  const handleValidationChange = useCallbackRef(onValidationChange);
  const reportedError = useRef<DateValidationError | null>(null);
  useEffect(() => {
    if (reportedError.current === error) return;
    reportedError.current = error;
    handleValidationChange(error);
  }, [error, handleValidationChange]);
  const message =
    error === null
      ? null
      : validationMessage(error, {
          year: values.year,
          month: values.month,
          day: values.day,
          locale,
          min: min === null ? undefined : converter.format(min, locale),
          max: max === null ? undefined : converter.format(max, locale),
        });
  useFieldError(message);
  const invalid = control.invalid || error !== null;

  const context: SegmentedContextValue = {
    layout,
    values,
    setValues,
    control,
    invalid,
    locale,
    minuteStep,
    placeholderDate,
    labels: { ...defaultSegmentLabels, ...labelOverrides },
    segmentsRef,
    ariaLabel,
    markTouched: () => setTouched(true),
  };

  return (
    <SegmentedContext.Provider value={context}>
      <div className={cx("ts-date-field-root", className)} {...props}>
        {children}
        <HiddenValueInput
          name={name}
          form={form}
          value={valueKey}
          required={control.required}
          disabled={control.disabled}
          validationMessage={message ?? ""}
          inputRef={inputRef}
          onFocus={() => focusFirstSegment(segmentsRef.current)}
        />
      </div>
    </SegmentedContext.Provider>
  );
}

export interface DateFieldInputProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  /** Content before the segments, such as an icon. */
  leading?: ReactNode;
  /** Content after the segments, such as a button. */
  children?: ReactNode;
  /** Leave out the field box, to put several fields in one box as `DateRangePicker` does. */
  bare?: boolean;
  ref?: Ref<HTMLDivElement>;
}

/** The field box with one spin button per segment. Children are placed after the segments. */
function SegmentedInput({
  leading,
  children,
  onBlur,
  ...props
}: DateFieldInputProps): ReactElement {
  const context = useSegmented("DateField.Input");
  const { control } = context;
  return (
    <SegmentGroup
      id={control.id}
      layout={context.layout}
      values={context.values}
      onValuesChange={context.setValues}
      locale={context.locale}
      minuteStep={context.minuteStep}
      placeholderDate={context.placeholderDate}
      disabled={control.disabled}
      readOnly={control.readOnly}
      invalid={context.invalid}
      required={control.required}
      labelledBy={control.labelledBy}
      describedBy={control.describedBy}
      labels={context.labels}
      segmentsRef={context.segmentsRef}
      aria-label={context.ariaLabel}
      leading={leading}
      trailing={children}
      {...props}
      onBlur={(event) => {
        onBlur?.(event);
        if (!event.currentTarget.contains(event.relatedTarget as Node | null))
          context.markTouched();
      }}
    />
  );
}

/** The resolved state of the surrounding date or time field, for buttons placed inside it. */
export function useSegmentedControl(): FieldControlState {
  const context = useSegmented("useSegmentedControl");
  return { ...context.control, invalid: context.invalid };
}

export interface DateFieldRootProps extends SegmentedRootBaseProps<CalendarDate> {
  /** Dates that are valid but cannot be picked. Typing one marks the field invalid. */
  isDateUnavailable?: (date: CalendarDate) => boolean;
  /** Date used to fill a segment from the arrow keys while it is empty. Defaults to today. */
  placeholderValue?: CalendarDate;
}

function DateFieldRoot({
  isDateUnavailable,
  placeholderValue,
  ...props
}: DateFieldRootProps): ReactElement {
  return (
    <SegmentedRoot
      kind="date"
      converter={converters.date}
      isUnavailable={isDateUnavailable}
      placeholderDate={placeholderValue}
      seconds={false}
      minuteStep={1}
      idPrefix="ts-date-field"
      {...props}
    />
  );
}

export interface DateFieldProps extends Omit<DateFieldRootProps, "children"> {}

function DateFieldComposed({ className, style, ...props }: DateFieldProps): ReactElement {
  return (
    <DateFieldRoot {...props}>
      <SegmentedInput className={className} style={style} />
    </DateFieldRoot>
  );
}

/**
 * A date typed into day, month and year spin buttons, in the order and with the separators of the
 * locale (`DD.MM.YYYY` for `pl-PL`, `MM/DD/YYYY` for `en-US`). Arrows step a segment, digits fill
 * it and move on. Invalid dates and dates outside `min`/`max` mark the field invalid and put a
 * message into the surrounding `Field`. Submits `YYYY-MM-DD`.
 *
 * @example
 * <Field label="Delivery date"><DateField name="delivery" locale="pl-PL" min={today()} /></Field>
 */
export const DateField: typeof DateFieldComposed & {
  Root: typeof DateFieldRoot;
  Input: typeof SegmentedInput;
} = Object.assign(DateFieldComposed, { Root: DateFieldRoot, Input: SegmentedInput });

export interface TimeFieldRootProps extends SegmentedRootBaseProps<TimeValue> {
  /** `12` shows an AM/PM segment, `24` counts hours 0–23. Defaults to the locale. */
  hourCycle?: HourCycleProp;
  /** Show a seconds segment. */
  granularity?: "minute" | "second";
  /** Minutes added by the arrow keys. */
  minuteStep?: number;
}

function TimeFieldRoot({
  hourCycle,
  granularity = "minute",
  minuteStep = 1,
  ...props
}: TimeFieldRootProps): ReactElement {
  return (
    <SegmentedRoot
      kind="time"
      converter={converters.time}
      hourCycle={hourCycle}
      seconds={granularity === "second"}
      minuteStep={minuteStep}
      idPrefix="ts-time-field"
      {...props}
    />
  );
}

export interface TimeFieldProps extends Omit<TimeFieldRootProps, "children"> {
  /** Hide the clock icon. */
  hideIcon?: boolean;
}

function TimeFieldComposed({
  className,
  style,
  hideIcon = false,
  ...props
}: TimeFieldProps): ReactElement {
  return (
    <TimeFieldRoot {...props}>
      <SegmentedInput className={cx("ts-time-field", className)} style={style}>
        {hideIcon ? null : (
          <span aria-hidden="true" className="ts-input-slot ts-date-field-icon">
            <Icon name="clock" />
          </span>
        )}
      </SegmentedInput>
    </TimeFieldRoot>
  );
}

/**
 * A time typed into hour, minute and optional second spin buttons. 24-hour or 12-hour with a
 * day-period segment (type A or P), following the locale unless `hourCycle` is set. `minuteStep`
 * sets the arrow step. Submits `HH:mm` or `HH:mm:ss`.
 *
 * @example
 * <Field label="Pickup time"><TimeField name="pickup" max={{ hour: 17, minute: 0 }} /></Field>
 */
export const TimeField: typeof TimeFieldComposed & {
  Root: typeof TimeFieldRoot;
  Input: typeof SegmentedInput;
} = Object.assign(TimeFieldComposed, { Root: TimeFieldRoot, Input: SegmentedInput });

export interface DateTimeFieldRootProps extends SegmentedRootBaseProps<DateTimeValue> {
  hourCycle?: HourCycleProp;
  granularity?: "minute" | "second";
  minuteStep?: number;
  isDateUnavailable?: (date: CalendarDate) => boolean;
}

/** Date and time segments in one field, used by `DateTimePicker`. */
export function DateTimeFieldRoot({
  hourCycle,
  granularity = "minute",
  minuteStep = 1,
  isDateUnavailable,
  ...props
}: DateTimeFieldRootProps): ReactElement {
  return (
    <SegmentedRoot
      kind="datetime"
      converter={converters.datetime}
      hourCycle={hourCycle}
      seconds={granularity === "second"}
      minuteStep={minuteStep}
      isUnavailable={isDateUnavailable}
      idPrefix="ts-date-time-field"
      {...props}
    />
  );
}

export { SegmentedInput as DateTimeFieldInput };
