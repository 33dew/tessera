"use client";

import { useId, useIsomorphicLayoutEffect } from "@tesseraui/core";
import {
  createContext,
  type HTMLAttributes,
  type LabelHTMLAttributes,
  type ReactElement,
  type ReactNode,
  type Ref,
  useContext,
  useMemo,
  useState,
} from "react";
import { cx } from "./cx.ts";
import { Icon } from "./icons.tsx";

export interface ChoiceContextValue {
  kind: string;
  inputId: string;
  labelId: string;
  descriptionId: string;
  hasDescription: boolean;
  setHasDescription: (present: boolean) => void;
}

const ChoiceContext = createContext<ChoiceContextValue | null>(null);

export function useChoice(part: string, component: string): ChoiceContextValue {
  const context = useContext(ChoiceContext);
  if (context === null)
    throw new Error(`${component}.${part} must be rendered inside ${component}.Root`);
  return context;
}

export function useOptionalChoice(): ChoiceContextValue | null {
  return useContext(ChoiceContext);
}

export function ChoiceProvider({
  kind,
  id,
  children,
}: {
  kind: string;
  id: string | undefined;
  children: ReactNode;
}): ReactElement {
  const inputId = useId(id, `ts-${kind}`);
  const [hasDescription, setHasDescription] = useState(false);
  const value = useMemo<ChoiceContextValue>(
    () => ({
      kind,
      inputId,
      labelId: `${inputId}-label`,
      descriptionId: `${inputId}-description`,
      hasDescription,
      setHasDescription,
    }),
    [kind, inputId, hasDescription],
  );
  return <ChoiceContext.Provider value={value}>{children}</ChoiceContext.Provider>;
}

export interface ChoiceLabelProps extends LabelHTMLAttributes<HTMLLabelElement> {
  ref?: Ref<HTMLLabelElement>;
}

export function ChoiceLabel({
  component,
  className,
  ...props
}: ChoiceLabelProps & { component: string }): ReactElement {
  const choice = useChoice("Label", component);
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: linked with htmlFor to the input rendered by the Control part
    <label
      id={choice.labelId}
      htmlFor={choice.inputId}
      className={cx("ts-choice-label", className)}
      {...props}
    />
  );
}

export interface ChoiceDescriptionProps extends HTMLAttributes<HTMLSpanElement> {
  ref?: Ref<HTMLSpanElement>;
}

export function ChoiceDescription({
  component,
  className,
  ...props
}: ChoiceDescriptionProps & { component: string }): ReactElement {
  const choice = useChoice("Description", component);
  const { setHasDescription } = choice;
  useIsomorphicLayoutEffect(() => {
    setHasDescription(true);
    return () => setHasDescription(false);
  }, [setHasDescription]);
  return (
    <span id={choice.descriptionId} className={cx("ts-choice-description", className)} {...props} />
  );
}

export function ChoiceText({
  label,
  description,
  component,
}: {
  label: ReactNode;
  description: ReactNode;
  component: string;
}): ReactElement | null {
  if (label === undefined && description === undefined) return null;
  return (
    <span className="ts-choice-text">
      {label !== undefined ? <ChoiceLabel component={component}>{label}</ChoiceLabel> : null}
      {description !== undefined ? (
        <ChoiceDescription component={component}>{description}</ChoiceDescription>
      ) : null}
    </span>
  );
}

/** Icon after the control for the read-only (lock) and invalid (alert) states. */
export function ChoiceStatus({
  readOnly,
  invalid,
}: {
  readOnly: boolean;
  invalid: boolean;
}): ReactElement | null {
  if (readOnly) return <Icon name="lock" className="ts-choice-status" />;
  if (invalid) return <Icon name="alert" className="ts-choice-status ts-choice-status-invalid" />;
  return null;
}
