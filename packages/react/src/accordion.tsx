"use client";

import {
  composeEventHandlers,
  Presence,
  useComposedRefs,
  useControllableState,
  useId,
  useIsomorphicLayoutEffect,
} from "@tesseraui/core";
import {
  type ButtonHTMLAttributes,
  createContext,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefObject,
  useCallback,
  useContext,
  useMemo,
  useRef,
} from "react";
import { cx, flag } from "./internal/cx.ts";
import { Icon } from "./internal/icons.tsx";

interface AccordionContextValue {
  openValues: string[];
  toggle: (value: string) => void;
  /** In a single accordion that is not collapsible the open item cannot be closed. */
  locked: (value: string) => boolean;
  disabled: boolean;
  rootRef: RefObject<HTMLDivElement | null>;
}

const AccordionContext = createContext<AccordionContextValue | null>(null);

function useAccordion(part: string): AccordionContextValue {
  const context = useContext(AccordionContext);
  if (context === null) throw new Error(`Accordion.${part} must be rendered inside Accordion.Root`);
  return context;
}

interface AccordionItemContextValue {
  value: string;
  open: boolean;
  disabled: boolean;
  triggerId: string;
  contentId: string;
}

const AccordionItemContext = createContext<AccordionItemContextValue | null>(null);

function useAccordionItem(part: string): AccordionItemContextValue {
  const context = useContext(AccordionItemContext);
  if (context === null) throw new Error(`Accordion.${part} must be rendered inside Accordion.Item`);
  return context;
}

interface AccordionRootBaseProps extends Omit<HTMLAttributes<HTMLDivElement>, "defaultValue"> {
  /** Disable every item. */
  disabled?: boolean;
  ref?: Ref<HTMLDivElement>;
}

export interface AccordionSingleProps extends AccordionRootBaseProps {
  /** One item open at a time. */
  type?: "single";
  /** Controlled open item, or `null` for none. */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
  /** Allow closing the open item, leaving all closed. */
  collapsible?: boolean;
}

export interface AccordionMultipleProps extends AccordionRootBaseProps {
  /** Any number of items open. */
  type: "multiple";
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
}

export type AccordionRootProps = AccordionSingleProps | AccordionMultipleProps;

function toValues(value: string | string[] | null | undefined): string[] | undefined {
  if (value === undefined) return undefined;
  if (value === null) return [];
  return Array.isArray(value) ? value : [value];
}

function AccordionRoot(props: AccordionRootProps): ReactElement {
  const multiple = props.type === "multiple";
  const {
    type: _type,
    value,
    defaultValue,
    onValueChange,
    disabled = false,
    className,
    ref,
    ...rest
  } = props;
  const collapsible = !multiple && "collapsible" in rest ? Boolean(rest.collapsible) : false;
  const divProps = { ...rest } as HTMLAttributes<HTMLDivElement> & { collapsible?: boolean };
  delete divProps.collapsible;
  const rootRef = useRef<HTMLDivElement | null>(null);
  const composedRef = useComposedRefs<HTMLDivElement>(ref, rootRef);
  const initial = useRef(toValues(defaultValue) ?? []);
  const change = onValueChange as ((value: string | string[] | null) => void) | undefined;
  const [openValues, setOpenValues] = useControllableState<string[]>({
    value: toValues(value),
    defaultValue: initial.current,
    onChange: (next) => change?.(multiple ? next : (next[0] ?? null)),
  });

  const locked = useCallback(
    (item: string) => !multiple && !collapsible && openValues.includes(item),
    [multiple, collapsible, openValues],
  );

  const toggle = useCallback(
    (item: string) => {
      setOpenValues((current) => {
        if (current.includes(item)) {
          if (!multiple && !collapsible) return current;
          return current.filter((v) => v !== item);
        }
        return multiple ? [...current, item] : [item];
      });
    },
    [multiple, collapsible, setOpenValues],
  );

  const context = useMemo<AccordionContextValue>(
    () => ({ openValues, toggle, locked, disabled, rootRef }),
    [openValues, toggle, locked, disabled],
  );

  return (
    <AccordionContext.Provider value={context}>
      <div
        className={cx("ts-accordion", className)}
        data-type={multiple ? "multiple" : "single"}
        data-disabled={flag(disabled)}
        {...divProps}
        ref={composedRef}
      />
    </AccordionContext.Provider>
  );
}

export interface AccordionItemProps extends HTMLAttributes<HTMLDivElement> {
  /** Identifies the item in `value`. */
  value: string;
  disabled?: boolean;
  ref?: Ref<HTMLDivElement>;
}

/** One section: a heading with a trigger and its collapsible content. */
function AccordionItem({
  value,
  disabled = false,
  className,
  ...props
}: AccordionItemProps): ReactElement {
  const context = useAccordion("Item");
  const id = useId(undefined, "ts-accordion");
  const open = context.openValues.includes(value);
  const isDisabled = disabled || context.disabled;
  const item = useMemo<AccordionItemContextValue>(
    () => ({
      value,
      open,
      disabled: isDisabled,
      triggerId: `${id}-trigger`,
      contentId: `${id}-content`,
    }),
    [value, open, isDisabled, id],
  );
  return (
    <AccordionItemContext.Provider value={item}>
      <div
        className={cx("ts-accordion-item", className)}
        data-state={open ? "open" : "closed"}
        data-disabled={flag(isDisabled)}
        {...props}
      />
    </AccordionItemContext.Provider>
  );
}

export interface AccordionHeaderProps extends HTMLAttributes<HTMLHeadingElement> {
  /** Heading level that fits the page outline. Defaults to 3. */
  level?: 2 | 3 | 4 | 5 | 6;
  ref?: Ref<HTMLHeadingElement>;
}

/** The heading that wraps the trigger. */
function AccordionHeader({ level = 3, className, ...props }: AccordionHeaderProps): ReactElement {
  const item = useAccordionItem("Header");
  const Heading = `h${level}` as const;
  return (
    <Heading
      className={cx("ts-accordion-header", className)}
      data-state={item.open ? "open" : "closed"}
      {...props}
    />
  );
}

export interface AccordionTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Muted text at the end of the trigger, such as a count. */
  meta?: ReactNode;
  ref?: Ref<HTMLButtonElement>;
}

/**
 * Toggles its item. Up and Down move between triggers, Home and End jump to the first and last.
 * The open item of a non-collapsible single accordion gets `aria-disabled`.
 */
function AccordionTrigger({
  meta,
  className,
  children,
  onClick,
  onKeyDown,
  ...props
}: AccordionTriggerProps): ReactElement {
  const context = useAccordion("Trigger");
  const item = useAccordionItem("Trigger");
  const locked = context.locked(item.value);

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const root = context.rootRef.current;
    if (root === null) return;
    const triggers = Array.from(
      root.querySelectorAll<HTMLButtonElement>(".ts-accordion-trigger:not(:disabled)"),
    ).filter((element) => element.closest(".ts-accordion") === root);
    const index = triggers.indexOf(event.currentTarget);
    let target: HTMLButtonElement | undefined;
    if (event.key === "ArrowDown") target = triggers[(index + 1) % triggers.length];
    else if (event.key === "ArrowUp") target = triggers.at((index - 1) % triggers.length);
    else if (event.key === "Home") target = triggers[0];
    else if (event.key === "End") target = triggers.at(-1);
    if (target === undefined) return;
    event.preventDefault();
    target.focus();
  };

  return (
    <button
      type="button"
      id={item.triggerId}
      aria-expanded={item.open}
      aria-controls={item.contentId}
      aria-disabled={locked || undefined}
      disabled={item.disabled}
      className={cx("ts-accordion-trigger", className)}
      data-state={item.open ? "open" : "closed"}
      data-disabled={flag(item.disabled)}
      {...props}
      onClick={composeEventHandlers(onClick, () => context.toggle(item.value))}
      onKeyDown={composeEventHandlers(onKeyDown, handleKeyDown)}
    >
      <Icon name="chevronRight" className="ts-icon ts-accordion-chevron" />
      <span className="ts-accordion-label">{children}</span>
      {meta === undefined ? null : <span className="ts-accordion-meta">{meta}</span>}
    </button>
  );
}

export interface AccordionContentProps extends HTMLAttributes<HTMLElement> {
  /** Keep the content mounted, hidden, while closed, for example so the browser can find text in it. */
  forceMount?: boolean;
  ref?: Ref<HTMLElement>;
}

/** The collapsible `region`. Its height animates through tokens and only fades under reduced motion. */
function AccordionContent({ forceMount = false, ...props }: AccordionContentProps): ReactElement {
  const item = useAccordionItem("Content");
  return (
    <Presence present={item.open || forceMount}>
      <AccordionContentImpl {...props} hiddenWhenClosed={forceMount} />
    </Presence>
  );
}

function AccordionContentImpl({
  hiddenWhenClosed,
  className,
  children,
  ref,
  ...props
}: Omit<AccordionContentProps, "forceMount"> & { hiddenWhenClosed: boolean }): ReactElement {
  const item = useAccordionItem("Content");
  const elementRef = useRef<HTMLElement | null>(null);
  const composedRef = useComposedRefs<HTMLElement>(ref, elementRef);
  useIsomorphicLayoutEffect(() => {
    const element = elementRef.current;
    if (element === null) return;
    element.style.setProperty("--ts-accordion-content-height", `${element.scrollHeight}px`);
  }, [item.open]);
  return (
    <section
      id={item.contentId}
      aria-labelledby={item.triggerId}
      hidden={hiddenWhenClosed && !item.open}
      className={cx("ts-accordion-content", className)}
      data-state={item.open ? "open" : "closed"}
      {...props}
      ref={composedRef}
    >
      <div className="ts-accordion-content-inner">{children}</div>
    </section>
  );
}

/** One section of the composed `Accordion`. */
export interface AccordionItemData {
  value: string;
  title: ReactNode;
  meta?: ReactNode;
  content: ReactNode;
  disabled?: boolean;
}

export type AccordionProps = (
  | Omit<AccordionSingleProps, "children">
  | Omit<AccordionMultipleProps, "children">
) & {
  items: AccordionItemData[];
  /** Heading level of the item titles. */
  headingLevel?: AccordionHeaderProps["level"];
};

function AccordionComposed({ items, headingLevel, ...props }: AccordionProps): ReactElement {
  return (
    <AccordionRoot {...(props as AccordionRootProps)}>
      {items.map((item) => (
        <AccordionItem key={item.value} value={item.value} disabled={item.disabled}>
          <AccordionHeader level={headingLevel}>
            <AccordionTrigger meta={item.meta}>{item.title}</AccordionTrigger>
          </AccordionHeader>
          <AccordionContent>{item.content}</AccordionContent>
        </AccordionItem>
      ))}
    </AccordionRoot>
  );
}

/**
 * Stacked sections that expand and collapse (APG accordion): one open at a time, optionally
 * collapsible, or any number open.
 *
 * @example
 * <Accordion
 *   collapsible
 *   defaultValue="shipping"
 *   items={[{ value: "shipping", title: "Shipping rules", meta: "4 rules", content: "…" }]}
 * />
 */
export const Accordion: typeof AccordionComposed & {
  Root: typeof AccordionRoot;
  Item: typeof AccordionItem;
  Header: typeof AccordionHeader;
  Trigger: typeof AccordionTrigger;
  Content: typeof AccordionContent;
} = Object.assign(AccordionComposed, {
  Root: AccordionRoot,
  Item: AccordionItem,
  Header: AccordionHeader,
  Trigger: AccordionTrigger,
  Content: AccordionContent,
});
