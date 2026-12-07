"use client";

import {
  composeEventHandlers,
  type Direction,
  RovingFocus,
  useCallbackRef,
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
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import { cx, flag } from "./internal/cx.ts";
import { isRtl } from "./internal/direction.ts";
import { Icon } from "./internal/icons.tsx";

export type TabsOrientation = "horizontal" | "vertical";
export type TabsActivationMode = "automatic" | "manual";
export type TabsVariant = "underline" | "segmented";

interface TabsContextValue {
  baseId: string;
  panels: ReadonlySet<string>;
  registerPanel: (value: string) => () => void;
  value: string | null;
  setValue: (value: string) => void;
  orientation: TabsOrientation;
  activationMode: TabsActivationMode;
  dir: Direction | undefined;
}

const TabsContext = createContext<TabsContextValue | null>(null);

function useTabs(part: string): TabsContextValue {
  const context = useContext(TabsContext);
  if (context === null) throw new Error(`Tabs.${part} must be rendered inside Tabs.Root`);
  return context;
}

function idFor(baseId: string, kind: "tab" | "panel", value: string): string {
  return `${baseId}-${kind}-${value.replace(/\s+/g, "-")}`;
}

export interface TabsRootProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "defaultValue" | "dir"> {
  /** Controlled value: the `value` of the selected tab. */
  value?: string | null;
  /** Initial value when uncontrolled. */
  defaultValue?: string | null;
  onValueChange?: (value: string) => void;
  /** Layout of the tab list. Vertical lists use the Up and Down arrows. */
  orientation?: TabsOrientation;
  /**
   * `automatic` (the default) selects a tab as soon as it gets focus; `manual` moves focus with
   * the arrows and selects on Enter or Space, for panels that are slow to render.
   */
  activationMode?: TabsActivationMode;
  /** Look of the list: an underline under the selected tab, or a segmented control. */
  variant?: TabsVariant;
  /** Reading direction. Detected from the page when omitted. */
  dir?: Direction;
  ref?: Ref<HTMLDivElement>;
}

function TabsRoot({
  value: valueProp,
  defaultValue = null,
  onValueChange,
  orientation = "horizontal",
  activationMode = "automatic",
  variant = "underline",
  dir,
  className,
  ...props
}: TabsRootProps): ReactElement {
  const baseId = useId(undefined, "ts-tabs");
  const [value, setValue] = useControllableState<string | null>({
    value: valueProp,
    defaultValue,
    onChange: (next) => {
      if (next !== null) onValueChange?.(next);
    },
  });
  const [panels, setPanels] = useState<ReadonlySet<string>>(() => new Set());
  const registerPanel = useCallback((panel: string) => {
    setPanels((current) => new Set(current).add(panel));
    return () =>
      setPanels((current) => {
        const next = new Set(current);
        next.delete(panel);
        return next;
      });
  }, []);
  const context = useMemo<TabsContextValue>(
    () => ({ baseId, panels, registerPanel, value, setValue, orientation, activationMode, dir }),
    [baseId, panels, registerPanel, value, setValue, orientation, activationMode, dir],
  );
  return (
    <TabsContext.Provider value={context}>
      <div
        dir={dir}
        className={cx("ts-tabs", className)}
        data-orientation={orientation}
        data-variant={variant}
        {...props}
      />
    </TabsContext.Provider>
  );
}

export interface TabsListProps extends Omit<HTMLAttributes<HTMLDivElement>, "dir"> {
  /** Wrap from the last tab to the first with the arrow keys. Defaults to `true`. */
  loop?: boolean;
  /** Labels of the scroll buttons shown when tabs overflow. */
  scrollLabels?: { start: string; end: string };
  ref?: Ref<HTMLDivElement>;
}

/**
 * The `tablist`. When horizontal tabs do not fit it scrolls, fades its edges and shows buttons
 * that scroll it; the selected tab is always scrolled into view.
 */
function revealInList(trigger: HTMLElement): void {
  const list = trigger.closest<HTMLElement>('[role="tablist"]');
  if (list === null) return;
  const outer = list.getBoundingClientRect();
  const inner = trigger.getBoundingClientRect();
  if (list.scrollWidth > list.clientWidth) {
    if (inner.left < outer.left) list.scrollLeft -= outer.left - inner.left;
    else if (inner.right > outer.right) list.scrollLeft += inner.right - outer.right;
  }
  if (list.scrollHeight > list.clientHeight) {
    if (inner.top < outer.top) list.scrollTop -= outer.top - inner.top;
    else if (inner.bottom > outer.bottom) list.scrollTop += inner.bottom - outer.bottom;
  }
}

function TabsList({
  loop = true,
  scrollLabels = { start: "Scroll tabs back", end: "Scroll tabs forward" },
  className,
  children,
  ref,
  ...props
}: TabsListProps): ReactElement {
  const context = useTabs("List");
  const listRef = useRef<HTMLDivElement | null>(null);
  const composedRef = useComposedRefs<HTMLDivElement>(ref, listRef);
  const [dir, setDir] = useState<Direction>(context.dir ?? "ltr");
  const [overflow, setOverflow] = useState({ start: false, end: false });
  const horizontal = context.orientation === "horizontal";

  const measure = useCallbackRef(() => {
    const element = listRef.current;
    if (element === null) return;
    if (!horizontal) {
      setOverflow((current) =>
        current.start || current.end ? { start: false, end: false } : current,
      );
      return;
    }
    const offset = Math.abs(element.scrollLeft);
    const start = offset > 1;
    const end = offset + element.clientWidth < element.scrollWidth - 1;
    setOverflow((current) =>
      current.start === start && current.end === end ? current : { start, end },
    );
  });

  useIsomorphicLayoutEffect(() => {
    const element = listRef.current;
    if (element === null) return;
    if (context.dir === undefined) setDir(isRtl(element) ? "rtl" : "ltr");
    else setDir(context.dir);
    if (!horizontal) return;
    element.addEventListener("scroll", measure, { passive: true });
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(element);
    return () => {
      element.removeEventListener("scroll", measure);
      observer?.disconnect();
    };
  }, [context.dir, horizontal, measure]);

  useIsomorphicLayoutEffect(() => {
    measure();
  });

  const scroll = (towards: "start" | "end") => {
    const element = listRef.current;
    if (element === null) return;
    const amount = element.clientWidth * 0.8 * (towards === "end" ? 1 : -1);
    element.scrollBy({ left: dir === "rtl" ? -amount : amount, behavior: "smooth" });
  };

  const scrollButton = (towards: "start" | "end") =>
    horizontal && overflow[towards] ? (
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        className="ts-tabs-scroll"
        data-direction={towards}
        title={scrollLabels[towards]}
        onClick={() => scroll(towards)}
      >
        <Icon name={(towards === "start") === (dir === "rtl") ? "chevronRight" : "chevronLeft"} />
      </button>
    ) : null;

  const selectedTabId = context.value === null ? null : idFor(context.baseId, "tab", context.value);

  return (
    <div
      className="ts-tabs-list-frame"
      data-orientation={context.orientation}
      data-overflow-start={flag(overflow.start)}
      data-overflow-end={flag(overflow.end)}
    >
      {scrollButton("start")}
      <RovingFocus.Root
        role="tablist"
        orientation={context.orientation}
        dir={dir}
        loop={loop}
        currentTabStopId={selectedTabId ?? undefined}
        className={cx("ts-tabs-list", className)}
        data-orientation={context.orientation}
        {...props}
        ref={composedRef}
      >
        {children}
      </RovingFocus.Root>
      {scrollButton("end")}
    </div>
  );
}

export interface TabsTriggerProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "value"> {
  /** Value selected by this tab; links it to the `Tabs.Content` with the same value. */
  value: string;
  /** A count after the label, such as the number of open orders. */
  count?: ReactNode;
  /** A leading icon. */
  icon?: ReactNode;
  ref?: Ref<HTMLButtonElement>;
}

/** One tab. Disabled tabs are skipped by the arrow keys and cannot be selected. */
function TabsTrigger({
  value,
  count,
  icon,
  disabled = false,
  className,
  children,
  onFocus,
  onKeyDown,
  onMouseDown,
  onClick,
  ref,
  ...props
}: TabsTriggerProps): ReactElement {
  const context = useTabs("Trigger");
  const selected = context.value === value;
  const tabId = idFor(context.baseId, "tab", value);
  const elementRef = useRef<HTMLButtonElement | null>(null);
  const composedRef = useComposedRefs<HTMLButtonElement>(ref, elementRef);

  useIsomorphicLayoutEffect(() => {
    const element = elementRef.current;
    if (selected && element) revealInList(element);
  }, [selected]);

  const select = () => {
    if (!disabled) context.setValue(value);
  };

  return (
    <RovingFocus.Item asChild tabStopId={tabId} focusable={!disabled}>
      <button
        type="button"
        role="tab"
        id={tabId}
        aria-selected={selected}
        aria-controls={
          selected && context.panels.has(value) ? idFor(context.baseId, "panel", value) : undefined
        }
        aria-disabled={disabled || undefined}
        className={cx("ts-tabs-trigger", className)}
        data-state={selected ? "active" : "inactive"}
        data-disabled={flag(disabled)}
        data-orientation={context.orientation}
        {...props}
        ref={composedRef}
        onMouseDown={composeEventHandlers(onMouseDown, (event) => {
          if (event.button === 0 && !event.ctrlKey) select();
        })}
        onClick={composeEventHandlers(onClick, select)}
        onKeyDown={composeEventHandlers(onKeyDown, (event: KeyboardEvent<HTMLButtonElement>) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            select();
          }
        })}
        onFocus={composeEventHandlers(onFocus, () => {
          if (context.activationMode === "automatic" && !selected) select();
        })}
      >
        {icon === undefined ? null : (
          <span aria-hidden="true" className="ts-tabs-icon">
            {icon}
          </span>
        )}
        <span className="ts-tabs-label">{children}</span>
        {count === undefined ? null : <span className="ts-tabs-count">{count}</span>}
      </button>
    </RovingFocus.Item>
  );
}

export interface TabsContentProps extends HTMLAttributes<HTMLDivElement> {
  value: string;
  /** Keep the panel mounted, hidden, while its tab is not selected. */
  forceMount?: boolean;
  ref?: Ref<HTMLDivElement>;
}

/** The `tabpanel` shown while its tab is selected. Focusable, so its content is reachable with Tab. */
function TabsContent({
  value,
  forceMount = false,
  className,
  ...props
}: TabsContentProps): ReactElement | null {
  const context = useTabs("Content");
  const selected = context.value === value;
  const { registerPanel } = context;
  useIsomorphicLayoutEffect(() => {
    if (selected || forceMount) return registerPanel(value);
  }, [registerPanel, value, selected, forceMount]);
  if (!selected && !forceMount) return null;
  return (
    <div
      role="tabpanel"
      id={idFor(context.baseId, "panel", value)}
      aria-labelledby={idFor(context.baseId, "tab", value)}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: APG tabs make the panel a tab stop so its content is reachable right after the tab list
      tabIndex={0}
      hidden={!selected}
      className={cx("ts-tabs-content", className)}
      data-state={selected ? "active" : "inactive"}
      data-orientation={context.orientation}
      {...props}
    />
  );
}

/** One tab of the composed `Tabs`. */
export interface TabsItem {
  value: string;
  label: ReactNode;
  count?: ReactNode;
  icon?: ReactNode;
  disabled?: boolean;
  /** The panel. Tabs without content render only the list, for tabs that drive routing. */
  content?: ReactNode;
}

export interface TabsProps extends Omit<TabsRootProps, "children"> {
  items: TabsItem[];
  /** Accessible name of the tab list. */
  "aria-label"?: string;
  /** Class of the tab list. */
  listClassName?: string;
}

function TabsComposed({
  items,
  "aria-label": ariaLabel,
  listClassName,
  defaultValue,
  ...props
}: TabsProps): ReactElement {
  const initial = defaultValue ?? items.find((item) => !item.disabled)?.value ?? null;
  return (
    <TabsRoot defaultValue={initial} {...props}>
      <TabsList aria-label={ariaLabel} className={listClassName}>
        {items.map((item) => (
          <TabsTrigger
            key={item.value}
            value={item.value}
            count={item.count}
            icon={item.icon}
            disabled={item.disabled}
          >
            {item.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {items.map((item) =>
        item.content === undefined ? null : (
          <TabsContent key={item.value} value={item.value}>
            {item.content}
          </TabsContent>
        ),
      )}
    </TabsRoot>
  );
}

/**
 * Switches between views of one page (APG tabs): underline or segmented, horizontal or vertical,
 * with counts, scrolling when the tabs overflow, automatic or manual activation and RTL.
 *
 * @example
 * <Tabs
 *   aria-label="Customer"
 *   items={[
 *     { value: "overview", label: "Overview", content: <Overview /> },
 *     { value: "orders", label: "Orders", count: "1,284", content: <Orders /> },
 *   ]}
 * />
 */
export const Tabs: typeof TabsComposed & {
  Root: typeof TabsRoot;
  List: typeof TabsList;
  Trigger: typeof TabsTrigger;
  Content: typeof TabsContent;
} = Object.assign(TabsComposed, {
  Root: TabsRoot,
  List: TabsList,
  Trigger: TabsTrigger,
  Content: TabsContent,
});
