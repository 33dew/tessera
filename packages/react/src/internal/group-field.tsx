"use client";

import { useId } from "@tesseraui/core";
import type { HTMLAttributes, ReactElement, ReactNode, Ref } from "react";
import { cx, flag, joinIds } from "./cx.ts";
import { Icon } from "./icons.tsx";

export interface GroupFieldProps extends Omit<HTMLAttributes<HTMLDivElement>, "role"> {
  role: "group" | "radiogroup";
  className: string;
  label: ReactNode;
  description: ReactNode;
  error: ReactNode;
  invalid: boolean;
  required: boolean;
  disabled: boolean;
  readOnly: boolean;
  orientation: "horizontal" | "vertical";
  ref?: Ref<HTMLDivElement> | undefined;
  children: ReactNode;
}

const present = (node: ReactNode) =>
  node !== undefined && node !== null && node !== false && node !== "";

/** Shared layout of CheckboxGroup and RadioGroup: a labelled group with description and error. */
export function GroupField({
  role,
  className,
  label,
  description,
  error,
  invalid,
  required,
  disabled,
  readOnly,
  orientation,
  children,
  "aria-describedby": describedBy,
  ...props
}: GroupFieldProps): ReactElement {
  const id = useId(props.id, "ts-group");
  const labelId = `${id}-label`;
  const descriptionId = `${id}-description`;
  const errorId = `${id}-error`;
  const showError = invalid && present(error);
  const radio = role === "radiogroup";
  return (
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: required, readonly and orientation are only set for role="radiogroup"
    <div
      role={role}
      className={cx("ts-group", className)}
      aria-labelledby={present(label) ? labelId : undefined}
      aria-describedby={joinIds(
        present(description) && descriptionId,
        showError && errorId,
        describedBy,
      )}
      aria-invalid={invalid || undefined}
      aria-required={radio && required ? true : undefined}
      aria-readonly={radio && readOnly ? true : undefined}
      aria-disabled={disabled || undefined}
      aria-orientation={radio ? orientation : undefined}
      data-orientation={orientation}
      data-invalid={flag(invalid)}
      data-disabled={flag(disabled)}
      data-readonly={flag(readOnly)}
      {...props}
      id={props.id}
    >
      {present(label) ? (
        <span id={labelId} className="ts-group-label">
          {label}
          {required ? (
            <span className="ts-field-required" aria-hidden="true">
              *
            </span>
          ) : null}
        </span>
      ) : null}
      {present(description) ? (
        <span id={descriptionId} className="ts-group-description">
          {description}
        </span>
      ) : null}
      <div className="ts-group-items">{children}</div>
      {showError ? (
        <span id={errorId} className="ts-field-error">
          <Icon name="xCircle" />
          <span>{error}</span>
        </span>
      ) : null}
    </div>
  );
}
