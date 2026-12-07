"use client";

import { useComposedRefs, useId, useIsomorphicLayoutEffect } from "@tesseraui/core";
import {
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  useRef,
  useState,
} from "react";
import { cx, flag } from "./cx.ts";
import { Icon } from "./icons.tsx";

export interface OptionListItem {
  key: string;
  label: ReactNode;
  hint?: ReactNode;
  selected: boolean;
  disabled?: boolean;
}

export interface OptionListProps {
  items: OptionListItem[];
  label: string;
  onChoose: (key: string) => void;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

/**
 * A single-select listbox for short lists inside pickers (range presets, time slots): one Tab stop,
 * arrows, Home/End and Page Up/Down move the highlight through `aria-activedescendant`, Enter and
 * Space choose.
 */
export function OptionList({
  items,
  label,
  onChoose,
  className,
  ref,
}: OptionListProps): ReactElement {
  const id = useId(undefined, "ts-option-list");
  const optionId = (index: number) => `${id}-${index}`;
  const enabled = items.filter((item) => !item.disabled);
  const selectedKey = items.find((item) => item.selected)?.key ?? null;
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  const active = highlighted ?? selectedKey ?? enabled[0]?.key ?? null;
  const activeIndex = items.findIndex((item) => item.key === active);
  const listRef = useRef<HTMLDivElement | null>(null);
  const composedRef = useComposedRefs<HTMLDivElement>(ref, listRef);

  useIsomorphicLayoutEffect(() => {
    if (activeIndex === -1) return;
    const option = listRef.current?.children[activeIndex];
    option?.scrollIntoView?.({ block: "nearest" });
  }, [activeIndex]);

  const move = (delta: number | "first" | "last") => {
    if (enabled.length === 0) return;
    const index = enabled.findIndex((item) => item.key === active);
    let next: number;
    if (delta === "first") next = 0;
    else if (delta === "last") next = enabled.length - 1;
    else next = Math.min(enabled.length - 1, Math.max(0, (index === -1 ? 0 : index) + delta));
    setHighlighted(enabled[next]?.key ?? null);
  };

  const choose = () => {
    const item = items.find((candidate) => candidate.key === active);
    if (item === undefined || item.disabled) return;
    onChoose(item.key);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const actions: Record<string, () => void> = {
      ArrowDown: () => move(1),
      ArrowUp: () => move(-1),
      Home: () => move("first"),
      End: () => move("last"),
      PageDown: () => move(5),
      PageUp: () => move(-5),
      Enter: choose,
      " ": choose,
    };
    const action = actions[event.key];
    if (action === undefined) return;
    event.preventDefault();
    action();
  };

  return (
    <div
      ref={composedRef}
      role="listbox"
      tabIndex={0}
      aria-label={label}
      aria-activedescendant={focused && activeIndex !== -1 ? optionId(activeIndex) : undefined}
      className={cx("ts-option-list", className)}
      onKeyDown={handleKeyDown}
      onFocus={() => setFocused(true)}
      onBlur={() => {
        setFocused(false);
        setHighlighted(null);
      }}
    >
      {items.map((item, index) => (
        // biome-ignore lint/a11y/useFocusableInteractive: options stay unfocused; the listbox keeps focus and points at them through aria-activedescendant
        // biome-ignore lint/a11y/useKeyWithClickEvents: the listbox handles the keyboard for its options
        <div
          key={item.key}
          id={optionId(index)}
          role="option"
          aria-selected={item.selected}
          aria-disabled={item.disabled || undefined}
          className="ts-option-list-item"
          data-state={item.selected ? "checked" : "unchecked"}
          data-highlighted={flag(focused && item.key === active)}
          data-disabled={flag(item.disabled)}
          onPointerDown={(event) => event.preventDefault()}
          onClick={() => {
            if (item.disabled) return;
            setHighlighted(item.key);
            onChoose(item.key);
          }}
        >
          <span className="ts-option-list-text">
            <span className="ts-option-list-label">{item.label}</span>
            {item.hint === undefined ? null : (
              <span className="ts-option-list-hint">{item.hint}</span>
            )}
          </span>
          {item.selected ? (
            <span aria-hidden="true" className="ts-option-list-check">
              <Icon name="check" />
            </span>
          ) : null}
        </div>
      ))}
    </div>
  );
}
