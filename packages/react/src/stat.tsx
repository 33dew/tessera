"use client";

import { useId, VisuallyHidden } from "@tesseraui/core";
import type { HTMLAttributes, ReactElement, ReactNode, Ref, SVGAttributes } from "react";
import { cx, flag } from "./internal/cx.ts";
import { Icon } from "./internal/icons.tsx";
import { Skeleton } from "./skeleton.tsx";

export interface SparklineProps extends Omit<SVGAttributes<SVGSVGElement>, "values"> {
  /** The values, oldest first. Needs at least two to draw a line. */
  data: readonly number[];
  /**
   * What the line shows, in words, such as “Revenue per day in November, rising from 12k to 21k
   * euros”. Read instead of the drawing. Omit only when the same text is next to the chart.
   */
  label?: string;
  /** Stroke colour. Defaults to `--ts-data-1`. */
  color?: string;
  /** Fill the area under the line with a 12% tint of the colour. */
  area?: boolean;
  /** Height in px; the width follows the container. Defaults to 44. */
  height?: number;
  ref?: Ref<SVGSVGElement>;
}

const VIEW_WIDTH = 200;

/** The SVG path of a sparkline in a `200 × height` box, or `null` with fewer than two values. */
export function getSparklinePath(
  data: readonly number[],
  height: number,
): { line: string; area: string } | null {
  if (data.length < 2) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  const inset = 2;
  const points = data.map((value, index) => {
    const x = (index * VIEW_WIDTH) / (data.length - 1);
    const y = height - inset - ((value - min) / span) * (height - inset * 2);
    return `${Number(x.toFixed(1))} ${Number(y.toFixed(1))}`;
  });
  const line = `M${points.join(" L")}`;
  return { line, area: `${line} L${VIEW_WIDTH} ${height} L0 ${height} Z` };
}

/**
 * A small line chart drawn as plain SVG, without a chart library. It is one image for assistive
 * technology, described by `label`.
 *
 * @example
 * <Sparkline data={[12, 13, 15, 21]} label="Revenue rising from 12k to 21k euros" area />
 */
export function Sparkline({
  data,
  label,
  color = "var(--ts-data-1)",
  area = true,
  height = 44,
  className,
  style,
  ...props
}: SparklineProps): ReactElement {
  const path = getSparklinePath(data, height);
  return (
    <svg
      className={cx("ts-sparkline", className)}
      viewBox={`0 0 ${VIEW_WIDTH} ${height}`}
      preserveAspectRatio="none"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      style={{ blockSize: height, ...style }}
      {...props}
    >
      {path === null ? null : (
        <>
          {area ? <path d={path.area} fill={color} className="ts-sparkline-area" /> : null}
          <path
            d={path.line}
            fill="none"
            stroke={color}
            className="ts-sparkline-line"
            vectorEffect="non-scaling-stroke"
          />
        </>
      )}
    </svg>
  );
}

export type TrendDirection = "up" | "down" | "flat";
export type TrendSentiment = "positive" | "negative" | "warning" | "neutral";

export interface StatTrend {
  direction: TrendDirection;
  /** The change with its sign and unit, such as `+12.4%` or `−0.4 d`. */
  value: ReactNode;
  /**
   * Whether the change is good. Defaults to `positive` for up and `negative` for down; set it for
   * metrics where lower is better, such as fulfilment time.
   */
  sentiment?: TrendSentiment;
  /** Context after the badge, such as “vs October” or “faster is better”. */
  note?: ReactNode;
}

/** Texts of `Stat`, for translation. */
export interface StatLabels {
  direction: Record<TrendDirection, string>;
  sentiment: Record<TrendSentiment, string>;
  loading: string;
}

const defaultLabels: StatLabels = {
  direction: { up: "Up", down: "Down", flat: "No change" },
  sentiment: { positive: "good", negative: "bad", warning: "needs attention", neutral: "" },
  loading: "Loading",
};

const sentimentTone = {
  positive: "success",
  negative: "danger",
  warning: "warning",
  neutral: "neutral",
} as const;

export interface StatProps extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  /** What is measured, such as “Revenue”. */
  label: ReactNode;
  /** The formatted value, such as `€ 482,910`. Shows “—” when `null`. */
  value?: ReactNode;
  /** The period, such as “Nov 2026”, in small mono text next to the label. */
  period?: ReactNode;
  /** The change, told with an arrow, its sign and words as well as colour. */
  trend?: StatTrend;
  /** A sparkline under the value, or any other chart. */
  chart?: ReactNode;
  /** Start and end labels under the chart. */
  range?: [ReactNode, ReactNode];
  /** Text under the value when there is no trend, such as why the value is missing. */
  description?: ReactNode;
  /** Shows skeletons and sets `aria-busy`. */
  loading?: boolean;
  /** An error message and its actions, shown instead of the value. */
  error?: ReactNode;
  /** `card` (default) has the card chrome; `inline` is a dense key–value row; `plain` has neither. */
  variant?: "card" | "inline" | "plain";
  labels?: Partial<StatLabels>;
  ref?: Ref<HTMLDivElement>;
}

/**
 * A KPI: label, value, a trend that says whether the change is good (arrow, sign and word, then
 * colour), an optional sparkline and loading, empty and error states.
 *
 * @example
 * <Stat label="Orders" period="Nov 2026" value="1,284"
 *   trend={{ direction: "down", value: "−3.1%", note: "vs October" }}
 *   chart={<Sparkline data={orders} label="Orders per day, slightly falling" />} />
 */
export function Stat({
  label,
  value,
  period,
  trend,
  chart,
  range,
  description,
  loading = false,
  error,
  variant = "card",
  labels: labelsProp,
  className,
  ...props
}: StatProps): ReactElement {
  const labels = { ...defaultLabels, ...labelsProp };
  const labelId = useId(undefined, "ts-stat");
  const hasValue = value !== undefined && value !== null;
  const sentiment: TrendSentiment =
    trend?.sentiment ??
    (trend?.direction === "up" ? "positive" : trend?.direction === "down" ? "negative" : "neutral");
  const trendNode =
    trend === undefined ? null : (
      <span className="ts-stat-trend">
        <span className="ts-stat-delta" data-tone={sentimentTone[sentiment]}>
          {trend.direction === "flat" ? (
            <Icon name="minus" strokeWidth={2.5} />
          ) : (
            <Icon name={trend.direction === "up" ? "trendUp" : "trendDown"} strokeWidth={2.5} />
          )}
          <VisuallyHidden>{labels.direction[trend.direction]} </VisuallyHidden>
          <span className="ts-stat-delta-value">{trend.value}</span>
          {labels.sentiment[sentiment] ? (
            <VisuallyHidden>, {labels.sentiment[sentiment]}</VisuallyHidden>
          ) : null}
        </span>
        {trend.note === undefined ? null : <span className="ts-stat-note">{trend.note}</span>}
      </span>
    );

  if (variant === "inline") {
    return (
      // biome-ignore lint/a11y/useSemanticElements: a fieldset adds form semantics a KPI does not have
      <div
        role="group"
        aria-labelledby={labelId}
        aria-busy={loading || undefined}
        className={cx("ts-stat", className)}
        data-variant="inline"
        {...props}
      >
        <span id={labelId} className="ts-stat-label">
          {label}
        </span>
        <span className="ts-stat-inline-value">
          {loading ? (
            <Skeleton width="4rem" />
          ) : (
            <span className="ts-stat-value">{hasValue ? value : "—"}</span>
          )}
          {trend === undefined || loading ? null : (
            <span className="ts-stat-inline-delta" data-tone={sentimentTone[sentiment]}>
              <VisuallyHidden>{labels.direction[trend.direction]} </VisuallyHidden>
              {trend.value}
            </span>
          )}
        </span>
      </div>
    );
  }

  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset adds form semantics a KPI does not have
    <div
      role="group"
      aria-labelledby={labelId}
      aria-busy={loading || undefined}
      className={cx("ts-stat", className)}
      data-variant={variant}
      data-empty={flag(!loading && error === undefined && !hasValue)}
      {...props}
    >
      <div className="ts-stat-header">
        <span id={labelId} className="ts-stat-label">
          {label}
        </span>
        {period === undefined ? null : <span className="ts-stat-period">{period}</span>}
      </div>
      {loading ? (
        <>
          <VisuallyHidden>{labels.loading}</VisuallyHidden>
          <Skeleton className="ts-stat-skeleton-value" width="70%" />
          {chart === undefined ? null : <Skeleton height={44} radius="md" />}
        </>
      ) : error !== undefined ? (
        <div className="ts-stat-error">{error}</div>
      ) : (
        <>
          <span className="ts-stat-value">{hasValue ? value : "—"}</span>
          {trendNode}
          {description === undefined ? null : (
            <span className="ts-stat-description">{description}</span>
          )}
          {chart === undefined ? null : <div className="ts-stat-chart">{chart}</div>}
          {range === undefined ? null : (
            <div className="ts-stat-range">
              <span>{range[0]}</span>
              <span>{range[1]}</span>
            </div>
          )}
        </>
      )}
    </div>
  );
}
