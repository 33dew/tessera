"use client";

import {
  composeEventHandlers,
  useCallbackRef,
  useComposedRefs,
  useControllableState,
} from "@tesseraui/core";
import {
  type CSSProperties,
  createContext,
  type HTMLAttributes,
  type KeyboardEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefObject,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import { type FormControlProps, useFieldControl } from "./field.tsx";
import { cx, flag } from "./internal/cx.ts";
import { isRtl } from "./internal/direction.ts";
import { clamp, decimalPlaces, roundTo, snapToStep } from "./internal/number.ts";
import { useFormReset } from "./internal/use-form-reset.ts";

export interface SliderMark {
  value: number;
  /** Text under the tick. Omit for a tick without a label. */
  label?: ReactNode;
}

interface SliderContextValue {
  values: readonly number[];
  min: number;
  max: number;
  step: number;
  largeStep: number;
  orientation: "horizontal" | "vertical";
  disabled: boolean;
  readOnly: boolean;
  invalid: boolean;
  activeThumb: number | null;
  trackRef: RefObject<HTMLDivElement | null>;
  thumbRefs: RefObject<(HTMLSpanElement | null)[]>;
  percent: (value: number) => number;
  valueText: (value: number, index: number) => string;
  setThumb: (index: number, value: number, commit: boolean) => void;
  labelledBy: string | undefined;
  describedBy: string | undefined;
  thumbId: string;
}

const SliderContext = createContext<SliderContextValue | null>(null);

function useSliderContext(part: string): SliderContextValue {
  const context = useContext(SliderContext);
  if (context === null) throw new Error(`Slider.${part} must be rendered inside Slider.Root`);
  return context;
}

export interface SliderRootProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "defaultValue" | "dir">,
    FormControlProps {
  /** Controlled values, one per thumb. Two values make a range slider. */
  value?: readonly number[];
  defaultValue?: readonly number[];
  /** Called on every change while dragging or pressing keys. */
  onValueChange?: (value: number[]) => void;
  /** Called once a change is finished: on pointer release and after each key press. */
  onValueCommit?: (value: number[]) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Amount moved by Page Up / Page Down and Shift with an arrow. Defaults to a tenth of the range. */
  largeStep?: number;
  orientation?: "horizontal" | "vertical";
  /** Reading direction. Read from the page when omitted; in RTL the horizontal slider is mirrored. */
  dir?: "ltr" | "rtl";
  /** Name of the hidden inputs, one per thumb, submitted with the form. */
  name?: string;
  /** BCP 47 locale used to format the value text. */
  locale?: string;
  /** `Intl.NumberFormat` options for the value text, such as `{ style: "percent" }`. */
  formatOptions?: Intl.NumberFormatOptions;
  /** Custom value text for screen readers and the tooltip. */
  getValueText?: (value: number, index: number) => string;
  ref?: Ref<HTMLDivElement>;
}

const defaultValues = (min: number) => [min];

function SliderRoot({
  value: valueProp,
  defaultValue,
  onValueChange,
  onValueCommit,
  min = 0,
  max = 100,
  step = 1,
  largeStep,
  orientation = "horizontal",
  dir,
  name,
  locale,
  formatOptions,
  getValueText,
  disabled,
  readOnly,
  invalid,
  required,
  className,
  style,
  children,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  ref,
  ...props
}: SliderRootProps): ReactElement {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const thumbRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const composedRef = useComposedRefs(ref, rootRef);
  const initial = useMemo(() => defaultValue ?? defaultValues(min), [defaultValue, min]);
  const [values, setValues] = useControllableState<readonly number[]>({
    value: valueProp,
    defaultValue: initial,
    onChange: onValueChange as ((value: readonly number[]) => void) | undefined,
  });
  const commit = useCallbackRef(onValueCommit as ((value: readonly number[]) => void) | undefined);
  const control = useFieldControl({ disabled, readOnly, invalid, required }, "ts-slider");
  const [activeThumb, setActiveThumb] = useState<number | null>(null);
  const valuesRef = useRef(values);
  valuesRef.current = values;
  useFormReset(rootRef, () => setValues(initial));
  const big = largeStep ?? Math.max(step, snapToStep((max - min) / 10, step, 0));
  const optionsKey = JSON.stringify(formatOptions ?? {});
  // biome-ignore lint/correctness/useExhaustiveDependencies: options are compared by value through optionsKey
  const formatter = useMemo(
    () => new Intl.NumberFormat(locale, formatOptions),
    [locale, optionsKey],
  );

  const context = useMemo<SliderContextValue>(() => {
    const places = Math.max(decimalPlaces(step), decimalPlaces(min));
    const setThumb = (index: number, raw: number, shouldCommit: boolean) => {
      const current = valuesRef.current;
      const lower = current[index - 1] ?? min;
      const upper = current[index + 1] ?? max;
      const next = roundTo(clamp(snapToStep(raw, step, min), lower, upper), places);
      if (current[index] !== next) {
        const updated = current.map((value, i) => (i === index ? next : value));
        valuesRef.current = updated;
        setValues(updated);
      }
      if (shouldCommit) commit([...valuesRef.current]);
    };
    return {
      values,
      min,
      max,
      step,
      largeStep: big,
      orientation,
      disabled: control.disabled,
      readOnly: control.readOnly,
      invalid: control.invalid,
      activeThumb,
      trackRef,
      thumbRefs,
      percent: (value) => (max === min ? 0 : ((clamp(value, min, max) - min) / (max - min)) * 100),
      valueText: (value, index) => getValueText?.(value, index) ?? formatter.format(value),
      setThumb,
      labelledBy: control.labelledBy,
      describedBy: control.describedBy,
      thumbId: control.id,
    };
  }, [
    values,
    min,
    max,
    step,
    big,
    orientation,
    control,
    activeThumb,
    formatter,
    getValueText,
    setValues,
    commit,
  ]);

  const interactive = !control.disabled && !control.readOnly;

  const valueFromPointer = (event: PointerEvent<HTMLDivElement>): number => {
    const element = trackRef.current ?? rootRef.current;
    if (!element) return min;
    const rect = element.getBoundingClientRect();
    let ratio: number;
    if (orientation === "vertical") {
      ratio = rect.height === 0 ? 0 : (rect.bottom - event.clientY) / rect.height;
    } else {
      const rtl = dir ? dir === "rtl" : isRtl(element);
      ratio = rect.width === 0 ? 0 : (event.clientX - rect.left) / rect.width;
      if (rtl) ratio = 1 - ratio;
    }
    return min + clamp(ratio, 0, 1) * (max - min);
  };

  const closestThumb = (value: number): number => {
    const current = valuesRef.current;
    let best = 0;
    current.forEach((thumb, index) => {
      const distance = Math.abs(thumb - value);
      const bestDistance = Math.abs((current[best] ?? 0) - value);
      if (distance < bestDistance || (distance === bestDistance && value > thumb)) best = index;
    });
    return best;
  };

  return (
    <SliderContext.Provider value={context}>
      <div
        className={cx("ts-slider", className)}
        dir={dir}
        data-orientation={orientation}
        data-disabled={flag(control.disabled)}
        data-readonly={flag(control.readOnly)}
        data-invalid={flag(control.invalid)}
        data-dragging={flag(activeThumb !== null)}
        style={style}
        {...props}
        ref={composedRef}
        onPointerDown={composeEventHandlers(onPointerDown, (event) => {
          if (!interactive || event.button !== 0) return;
          event.preventDefault();
          const value = valueFromPointer(event);
          const index = closestThumb(value);
          event.currentTarget.setPointerCapture?.(event.pointerId);
          setActiveThumb(index);
          context.setThumb(index, value, false);
          thumbRefs.current[index]?.focus();
        })}
        onPointerMove={composeEventHandlers(onPointerMove, (event) => {
          if (activeThumb === null) return;
          context.setThumb(activeThumb, valueFromPointer(event), false);
        })}
        onPointerUp={composeEventHandlers(onPointerUp, (event) => {
          if (activeThumb === null) return;
          event.currentTarget.releasePointerCapture?.(event.pointerId);
          setActiveThumb(null);
          commit([...valuesRef.current]);
        })}
        onPointerCancel={composeEventHandlers(onPointerCancel, () => setActiveThumb(null))}
      >
        {children}
        {name !== undefined
          ? values.map((value, index) => (
              <input
                // biome-ignore lint/suspicious/noArrayIndexKey: one hidden input per thumb position
                key={index}
                type="hidden"
                name={name}
                value={value}
                disabled={control.disabled}
              />
            ))
          : null}
      </div>
    </SliderContext.Provider>
  );
}

export interface SliderPartProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement>;
}

/** The rail. Pointer positions are measured against it. */
function SliderTrack({ className, ref, ...props }: SliderPartProps): ReactElement {
  const context = useSliderContext("Track");
  const composedRef = useComposedRefs(ref, context.trackRef);
  return <div className={cx("ts-slider-track", className)} {...props} ref={composedRef} />;
}

/** The filled part of the track: from the start to the thumb, or between two thumbs. */
function SliderRange({ className, style, ...props }: SliderPartProps): ReactElement {
  const context = useSliderContext("Range");
  const percents = context.values.map(context.percent);
  const start = percents.length > 1 ? Math.min(...percents) : 0;
  const end = Math.max(...percents, 0);
  return (
    <div
      className={cx("ts-slider-range", className)}
      style={
        {
          ...style,
          "--ts-slider-range-start": `${start}%`,
          "--ts-slider-range-size": `${end - start}%`,
        } as CSSProperties
      }
      {...props}
    />
  );
}

export interface SliderThumbProps extends HTMLAttributes<HTMLSpanElement> {
  /** Which value this thumb controls. */
  index?: number;
  /** Show the value above the thumb while it is focused or dragged. */
  tooltip?: boolean;
  ref?: Ref<HTMLSpanElement>;
}

/** A `role="slider"` thumb with the full APG keyboard: arrows, Shift, Page Up/Down, Home/End. */
function SliderThumb({
  index = 0,
  tooltip = true,
  className,
  style,
  onKeyDown,
  ref,
  ...props
}: SliderThumbProps): ReactElement {
  const context = useSliderContext("Thumb");
  const value = context.values[index] ?? context.min;
  const lower = context.values[index - 1] ?? context.min;
  const upper = context.values[index + 1] ?? context.max;
  const text = context.valueText(value, index);
  const composedRef = useComposedRefs(ref, (node: HTMLSpanElement | null) => {
    context.thumbRefs.current[index] = node;
  });

  const handleKeyDown = (event: KeyboardEvent<HTMLSpanElement>) => {
    if (context.disabled || context.readOnly) return;
    const rtl =
      context.orientation === "horizontal" &&
      getComputedStyle(event.currentTarget).direction === "rtl";
    const amount = event.shiftKey ? context.largeStep : context.step;
    const forward = rtl ? "ArrowLeft" : "ArrowRight";
    const backward = rtl ? "ArrowRight" : "ArrowLeft";
    let next: number | undefined;
    if (event.key === "ArrowUp" || event.key === forward) next = value + amount;
    else if (event.key === "ArrowDown" || event.key === backward) next = value - amount;
    else if (event.key === "PageUp") next = value + context.largeStep;
    else if (event.key === "PageDown") next = value - context.largeStep;
    else if (event.key === "Home") next = lower;
    else if (event.key === "End") next = upper;
    if (next === undefined) return;
    event.preventDefault();
    context.setThumb(index, next, true);
  };

  return (
    <span
      role="slider"
      id={index === 0 ? context.thumbId : undefined}
      tabIndex={context.disabled ? undefined : 0}
      className={cx("ts-slider-thumb", className)}
      aria-valuenow={value}
      aria-valuemin={lower}
      aria-valuemax={upper}
      aria-valuetext={text}
      aria-orientation={context.orientation}
      aria-disabled={context.disabled || undefined}
      aria-readonly={context.readOnly || undefined}
      aria-labelledby={props["aria-label"] ? undefined : context.labelledBy}
      aria-describedby={context.describedBy}
      data-index={index}
      data-dragging={flag(context.activeThumb === index)}
      data-disabled={flag(context.disabled)}
      style={{ ...style, "--ts-slider-percent": `${context.percent(value)}%` } as CSSProperties}
      {...props}
      ref={composedRef}
      onKeyDown={composeEventHandlers(onKeyDown, handleKeyDown)}
    >
      {tooltip ? (
        <span className="ts-slider-tooltip" aria-hidden="true">
          {text}
        </span>
      ) : null}
    </span>
  );
}

export interface SliderMarksProps extends SliderPartProps {
  marks: readonly SliderMark[];
}

/** Ticks with optional labels under the track. Decorative: the value text carries the meaning. */
function SliderMarks({ marks, className, ...props }: SliderMarksProps): ReactElement {
  const context = useSliderContext("Marks");
  return (
    <div className={cx("ts-slider-marks", className)} aria-hidden="true" {...props}>
      {marks.map((mark) => (
        <span
          key={mark.value}
          className="ts-slider-mark"
          data-in-range={flag(
            context.values.length > 1
              ? mark.value >= Math.min(...context.values) &&
                  mark.value <= Math.max(...context.values)
              : mark.value <= (context.values[0] ?? context.min),
          )}
          style={{ "--ts-slider-percent": `${context.percent(mark.value)}%` } as CSSProperties}
        >
          <span className="ts-slider-tick" />
          {mark.label !== undefined ? (
            <span className="ts-slider-mark-label">{mark.label}</span>
          ) : null}
        </span>
      ))}
    </div>
  );
}

export interface SliderProps extends Omit<SliderRootProps, "children"> {
  /** Ticks under the track. */
  marks?: readonly SliderMark[];
  /** Accessible names of the thumbs, such as `["Minimum", "Maximum"]` for a range. */
  thumbLabels?: readonly string[];
  /** Show the value above the thumb while it is focused or dragged. */
  tooltip?: boolean;
}

function SliderComposed({
  marks,
  thumbLabels,
  tooltip = true,
  "aria-label": ariaLabel,
  ...props
}: SliderProps): ReactElement {
  const count = (props.value ?? props.defaultValue ?? [0]).length;
  const range = count > 1;
  return (
    <SliderRoot {...props} data-has-marks={flag(marks !== undefined && marks.length > 0)}>
      <SliderTrack>
        <SliderRange />
      </SliderTrack>
      {Array.from({ length: count }, (_, index) => (
        <SliderThumb
          // biome-ignore lint/suspicious/noArrayIndexKey: thumbs are identified by position
          key={index}
          index={index}
          tooltip={tooltip}
          aria-label={
            thumbLabels?.[index] ?? (range ? (index === 0 ? "Minimum" : "Maximum") : ariaLabel)
          }
        />
      ))}
      {marks !== undefined && marks.length > 0 ? <SliderMarks marks={marks} /> : null}
    </SliderRoot>
  );
}

/**
 * A slider for one value or a range, horizontal or vertical, with marks, a value tooltip, RTL
 * support and the APG keyboard model. Inside `Field`, the field label names the thumb.
 *
 * @example
 * <Field label="Volume discount">
 *   <Slider name="discount" max={50} defaultValue={[25]} formatOptions={{ style: "unit", unit: "percent" }} />
 * </Field>
 */
export const Slider: typeof SliderComposed & {
  Root: typeof SliderRoot;
  Track: typeof SliderTrack;
  Range: typeof SliderRange;
  Thumb: typeof SliderThumb;
  Marks: typeof SliderMarks;
} = Object.assign(SliderComposed, {
  Root: SliderRoot,
  Track: SliderTrack,
  Range: SliderRange,
  Thumb: SliderThumb,
  Marks: SliderMarks,
});
