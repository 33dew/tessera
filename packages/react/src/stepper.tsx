import { VisuallyHidden } from "@tesseraui/core";
import type { OlHTMLAttributes, ReactElement, ReactNode, Ref } from "react";
import { cx, flag } from "./internal/cx.ts";
import { Icon } from "./internal/icons.tsx";

export type StepStatus = "complete" | "current" | "error" | "upcoming";

/** One step of a `Stepper`. */
export interface StepperStep {
  label: ReactNode;
  /** A muted line under the label, such as “Step 3 of 4” or the reason of an error. */
  description?: ReactNode;
  /** Overrides the status derived from `value`, for example to mark an error. */
  status?: StepStatus;
  /** Cannot be clicked. */
  disabled?: boolean;
  /** Extra content under a vertical step, such as an action button. */
  content?: ReactNode;
}

/** Texts read by screen readers after each step's label. */
export interface StepperLabels {
  complete: string;
  current: string;
  error: string;
  upcoming: string;
}

const defaultLabels: StepperLabels = {
  complete: "completed",
  current: "current step",
  error: "has an error",
  upcoming: "not started",
};

export interface StepperProps
  extends Omit<OlHTMLAttributes<HTMLOListElement>, "children" | "onChange"> {
  steps: StepperStep[];
  /** Index of the current step. Earlier steps are complete, later ones upcoming. */
  value: number;
  /** Makes steps clickable: called with the index of the chosen step. Upcoming steps stay inert. */
  onValueChange?: (index: number) => void;
  /** Allow jumping ahead to upcoming steps when clickable. */
  nonLinear?: boolean;
  orientation?: "horizontal" | "vertical";
  /** Name of the list, such as “Workspace setup”. */
  "aria-label"?: string;
  /** Texts for translation. */
  labels?: Partial<StepperLabels>;
  ref?: Ref<HTMLOListElement>;
}

function statusOf(step: StepperStep, index: number, value: number): StepStatus {
  if (step.status !== undefined) return step.status;
  if (index < value) return "complete";
  if (index === value) return "current";
  return "upcoming";
}

/**
 * Progress through a multi-step task: horizontal or vertical, with completed, current, error and
 * disabled steps, optionally clickable. The current step gets `aria-current="step"` and every
 * step announces its status.
 *
 * @example
 * <Stepper aria-label="Workspace setup" value={2} steps={[{ label: "Account" }, { label: "Billing" }, { label: "Warehouses" }]} />
 */
export function Stepper({
  steps,
  value,
  onValueChange,
  nonLinear = false,
  orientation = "horizontal",
  labels: labelsProp,
  className,
  ...props
}: StepperProps): ReactElement {
  const labels = { ...defaultLabels, ...labelsProp };
  return (
    <ol className={cx("ts-stepper", className)} data-orientation={orientation} {...props}>
      {steps.map((step, index) => {
        const status = statusOf(step, index, value);
        const clickable =
          onValueChange !== undefined &&
          !step.disabled &&
          (nonLinear || status !== "upcoming" || index <= value);
        const indicator = (
          <span aria-hidden="true" className="ts-stepper-indicator" data-status={status}>
            {status === "complete" ? (
              <Icon name="check" />
            ) : status === "error" ? (
              <Icon name="alert" />
            ) : (
              index + 1
            )}
          </span>
        );
        const text = (
          <span className="ts-stepper-text">
            <span className="ts-stepper-label">
              {step.label}
              <VisuallyHidden>, {labels[status]}</VisuallyHidden>
            </span>
            {step.description === undefined ? null : (
              <span className="ts-stepper-description">{step.description}</span>
            )}
          </span>
        );
        return (
          <li
            // biome-ignore lint/suspicious/noArrayIndexKey: steps are identified by their position
            key={index}
            className="ts-stepper-step"
            aria-current={status === "current" ? "step" : undefined}
            data-status={status}
            data-disabled={flag(step.disabled)}
            data-last={flag(index === steps.length - 1)}
          >
            {clickable ? (
              <button
                type="button"
                className="ts-stepper-head"
                onClick={() => onValueChange?.(index)}
              >
                {indicator}
                <span aria-hidden="true" className="ts-stepper-connector" />
                {text}
              </button>
            ) : (
              <div className="ts-stepper-head">
                {indicator}
                <span aria-hidden="true" className="ts-stepper-connector" />
                {text}
              </div>
            )}
            {step.content === undefined ? null : (
              <div className="ts-stepper-content">{step.content}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
