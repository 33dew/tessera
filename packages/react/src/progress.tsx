"use client";

import { useId } from "@tesseraui/core";
import type { CSSProperties, HTMLAttributes, ReactElement, ReactNode, Ref } from "react";
import { cx, flag } from "./internal/cx.ts";
import { Icon, type IconName } from "./internal/icons.tsx";

export type MeterZone = "normal" | "warning" | "danger";

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const percentOf = (value: number, min: number, max: number) =>
  max === min ? 0 : ((clamp(value, min, max) - min) / (max - min)) * 100;

/** The zone of a meter value: `danger` at or above `dangerAt`, `warning` at or above `warningAt`. */
export function getMeterZone(
  value: number,
  warningAt: number | undefined,
  dangerAt: number | undefined,
): MeterZone {
  if (dangerAt !== undefined && value >= dangerAt) return "danger";
  if (warningAt !== undefined && value >= warningAt) return "warning";
  return "normal";
}

const zoneIcons: Record<MeterZone, IconName> = {
  normal: "check",
  warning: "alert",
  danger: "xCircle",
};

export interface MeterProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  value: number;
  /** Defaults to 0. */
  min?: number;
  /** Defaults to 100. */
  max?: number;
  /** Value from which the meter turns warning, in the same units as `value`. */
  warningAt?: number;
  /** Value from which the meter turns danger. */
  dangerAt?: number;
  /** Visible name of the measurement, such as “Storage”. */
  label: ReactNode;
  /** The value as shown, such as “43 GB of 50 GB”. Defaults to the percentage. */
  valueLabel?: ReactNode;
  /** The value in words for screen readers (`aria-valuetext`), such as “43 of 50 gigabytes, warning”. */
  valueText?: string;
  /** A line under the bar that repeats the zone in words, such as “Above 80% · exports pause at 100%”. */
  status?: ReactNode;
  /** Draw tick marks at the thresholds. Defaults to `true`. */
  showThresholds?: boolean;
  /** Locale for the percentage. */
  locale?: string;
  ref?: Ref<HTMLDivElement>;
}

/**
 * A measurement within a known range (`role="meter"`), such as quota use. Thresholds turn the fill
 * warning and danger and draw tick marks; the status line says the same in words.
 *
 * @example
 * <Meter label="Storage" value={43} max={50} warningAt={40} dangerAt={47.5}
 *   valueLabel="43 GB of 50 GB" status="Above 80% · exports pause at 100%" />
 */
export function Meter({
  value,
  min = 0,
  max = 100,
  warningAt,
  dangerAt,
  label,
  valueLabel,
  valueText,
  status,
  showThresholds = true,
  locale,
  className,
  ...props
}: MeterProps): ReactElement {
  const labelId = useId(undefined, "ts-meter");
  const percent = percentOf(value, min, max);
  const zone = getMeterZone(value, warningAt, dangerAt);
  const percentText = new Intl.NumberFormat(locale, {
    style: "percent",
    maximumFractionDigits: 0,
  }).format(percent / 100);
  const ticks = [warningAt, dangerAt].filter((tick): tick is number => tick !== undefined);
  return (
    <div className={cx("ts-meter", className)} data-zone={zone} {...props}>
      <div className="ts-meter-header">
        <span id={labelId} className="ts-meter-label">
          {label}
        </span>
        <span className="ts-meter-value">{valueLabel ?? percentText}</span>
      </div>
      {/* biome-ignore lint/a11y/useSemanticElements: the native meter cannot draw threshold ticks or token colours across browsers */}
      <div
        role="meter"
        aria-labelledby={labelId}
        aria-valuenow={value}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuetext={valueText}
        className="ts-meter-track"
      >
        <span className="ts-meter-fill" style={{ inlineSize: `${percent}%` }} />
        {showThresholds
          ? ticks.map((tick) => (
              <span
                key={tick}
                aria-hidden="true"
                className="ts-meter-tick"
                style={{ insetInlineStart: `${percentOf(tick, min, max)}%` }}
              />
            ))
          : null}
      </div>
      {status === undefined ? null : (
        <div className="ts-meter-footer">
          <span className="ts-meter-status">
            <Icon name={zoneIcons[zone]} strokeWidth={2.5} />
            {status}
          </span>
          <span className="ts-meter-percent">{percentText}</span>
        </div>
      )}
    </div>
  );
}

export type ProgressTone = "accent" | "success" | "danger";

export interface ProgressProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  /** Progress from `0` to `max`. `null` (the default) is indeterminate. */
  value?: number | null;
  /** Defaults to 100, or to `steps`. */
  max?: number;
  /** Split the bar into this many segments; `value` is then the current step, 1-based. */
  steps?: number;
  /** Visible name of the task, such as “Uploading receipts-q3.zip”. */
  label?: ReactNode;
  /** Text on the right of the label, such as “64% · 11.8 of 18.4 MB · 9s left”. */
  valueLabel?: ReactNode;
  /** The value in words for screen readers. Segmented bars default to “Step 3 of 5”. */
  valueText?: string;
  /** Accent while running; `success` or `danger` only once the task has ended. */
  tone?: ProgressTone;
  size?: "sm" | "md";
  /** Format for the default segmented `valueText`. */
  formatStep?: (step: number, steps: number) => string;
  ref?: Ref<HTMLDivElement>;
}

/**
 * How far a task has got (`role="progressbar"`): determinate, indeterminate (a sliding bar that
 * stops under reduced motion) or segmented into steps.
 *
 * @example
 * <Progress label="Uploading receipts-q3.zip" value={64} valueLabel="64% · 9s left" />
 * <Progress label="Workspace setup" steps={5} value={3} valueLabel="Step 3 of 5 · Warehouses" />
 */
export function Progress({
  value = null,
  max: maxProp,
  steps,
  label,
  valueLabel,
  valueText,
  tone = "accent",
  size = "sm",
  formatStep = (step, count) => `Step ${step} of ${count}`,
  className,
  "aria-label": ariaLabel,
  ...props
}: ProgressProps): ReactElement {
  const labelId = useId(undefined, "ts-progress");
  const max = maxProp ?? steps ?? 100;
  const indeterminate = value === null;
  const current = indeterminate ? 0 : clamp(value, 0, max);
  const segmented = steps !== undefined && steps > 0;
  const step = segmented ? Math.round((current / max) * steps) : current;
  const hasLabel = label !== undefined && label !== null;
  return (
    <div
      className={cx("ts-progress", className)}
      data-tone={tone}
      data-size={size}
      data-state={indeterminate ? "indeterminate" : current >= max ? "complete" : "loading"}
      data-segmented={flag(segmented)}
      {...props}
    >
      {hasLabel || valueLabel !== undefined ? (
        <div className="ts-progress-header">
          {hasLabel ? (
            <span id={labelId} className="ts-progress-label">
              {label}
            </span>
          ) : null}
          {valueLabel === undefined ? null : (
            <span className="ts-progress-value">{valueLabel}</span>
          )}
        </div>
      ) : null}
      <div
        role="progressbar"
        aria-labelledby={hasLabel ? labelId : undefined}
        aria-label={ariaLabel}
        aria-valuemin={indeterminate ? undefined : 0}
        aria-valuemax={indeterminate ? undefined : max}
        aria-valuenow={indeterminate ? undefined : current}
        aria-valuetext={
          valueText ?? (segmented && !indeterminate ? formatStep(step, steps) : undefined)
        }
        aria-busy={indeterminate || undefined}
        className="ts-progress-track"
        style={segmented ? ({ "--ts-progress-steps": steps } as CSSProperties) : undefined}
      >
        {segmented ? (
          Array.from({ length: steps }, (_, index) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: segments have no identity besides their position
              key={index}
              className="ts-progress-segment"
              data-state={
                index + 1 < step ? "complete" : index + 1 === step ? "current" : "upcoming"
              }
            />
          ))
        ) : (
          <span
            className="ts-progress-fill"
            style={indeterminate ? undefined : { inlineSize: `${(current / max) * 100}%` }}
          />
        )}
      </div>
    </div>
  );
}

export interface ProgressCircleProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  /** Progress from 0 to 100. */
  value: number;
  /** Accessible name, such as “Profile complete”. Shown next to the ring with `label`. */
  "aria-label"?: string;
  /** Visible text next to the ring: the value on top, the label under it. */
  valueLabel?: ReactNode;
  label?: ReactNode;
  tone?: ProgressTone;
  /** Diameter in px. Defaults to 36. */
  size?: number;
  ref?: Ref<HTMLDivElement>;
}

/** A ring-shaped determinate progress indicator with optional text beside it. */
export function ProgressCircle({
  value,
  valueLabel,
  label,
  tone = "accent",
  size = 36,
  className,
  "aria-label": ariaLabel,
  ...props
}: ProgressCircleProps): ReactElement {
  const labelId = useId(undefined, "ts-progress-circle");
  const radius = 15;
  const circumference = 2 * Math.PI * radius;
  const current = clamp(value, 0, 100);
  return (
    <div className={cx("ts-progress-circle", className)} data-tone={tone} {...props}>
      <svg
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={current}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabel === undefined && label !== undefined ? labelId : undefined}
        viewBox="0 0 36 36"
        width={size}
        height={size}
        focusable="false"
      >
        <circle className="ts-progress-circle-track" cx="18" cy="18" r={radius} />
        <circle
          className="ts-progress-circle-fill"
          cx="18"
          cy="18"
          r={radius}
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - current / 100)}
        />
      </svg>
      {valueLabel === undefined && label === undefined ? null : (
        <span className="ts-progress-circle-text">
          {valueLabel === undefined ? null : (
            <span className="ts-progress-circle-value">{valueLabel}</span>
          )}
          {label === undefined ? null : (
            <span id={labelId} className="ts-progress-circle-label">
              {label}
            </span>
          )}
        </span>
      )}
    </div>
  );
}
