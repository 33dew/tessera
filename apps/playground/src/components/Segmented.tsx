import { useId } from "@tesseraui/core";
import type { ReactElement } from "react";

export interface SegmentedProps<T extends string> {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onValueChange: (value: T) => void;
}

export function Segmented<T extends string>({
  label,
  value,
  options,
  onValueChange,
}: SegmentedProps<T>): ReactElement {
  const name = useId(undefined, "segmented");
  return (
    <fieldset className="pg-segmented">
      <legend className="pg-segmented-label">{label}</legend>
      <div className="pg-segmented-options">
        {options.map((option) => (
          <label key={option.value} className="pg-segmented-option">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onValueChange(option.value)}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
