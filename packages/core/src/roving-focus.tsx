"use client";

import {
  createContext,
  type FocusEvent,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactElement,
  type Ref,
  useContext,
  useMemo,
  useRef,
} from "react";
import {
  CollectionProvider,
  createCollection,
  useCollectionItem,
  useCollectionItems,
  useCollectionStore,
} from "./collection.tsx";
import { useComposedRefs } from "./compose-refs.ts";
import { composeEventHandlers } from "./merge-props.ts";
import { Slot } from "./slot.tsx";
import { useControllableState } from "./use-controllable-state.ts";
import { useId } from "./use-id.ts";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.ts";

export type Orientation = "horizontal" | "vertical";
export type Direction = "ltr" | "rtl";

interface ItemData {
  id: string;
  focusable: boolean;
}

const RovingCollection = createCollection<ItemData>("RovingFocus");

interface RovingContextValue {
  orientation: Orientation | undefined;
  dir: Direction;
  loop: boolean;
  currentId: string | null;
  setCurrentId: (id: string) => void;
}

const RovingContext = createContext<RovingContextValue | null>(null);

type Navigation = "first" | "last" | "previous" | "next";

function navigationFor(
  key: string,
  orientation: Orientation | undefined,
  dir: Direction,
): Navigation | undefined {
  const horizontal = orientation !== "vertical";
  const vertical = orientation !== "horizontal";
  const forward = dir === "rtl" ? "ArrowLeft" : "ArrowRight";
  const backward = dir === "rtl" ? "ArrowRight" : "ArrowLeft";
  if (key === "Home" || key === "PageUp") return "first";
  if (key === "End" || key === "PageDown") return "last";
  if ((horizontal && key === forward) || (vertical && key === "ArrowDown")) return "next";
  if ((horizontal && key === backward) || (vertical && key === "ArrowUp")) return "previous";
  return undefined;
}

export interface RovingFocusRootProps extends HTMLAttributes<HTMLDivElement> {
  /** Which arrow keys move focus. Both pairs work when omitted. */
  orientation?: Orientation;
  /** Reading direction; swaps Left and Right in `rtl`. Inherited from the page when omitted. */
  dir?: Direction;
  /** Wrap from the last item to the first and vice versa. */
  loop?: boolean;
  /** Controlled id of the item that is the group's Tab stop. */
  currentTabStopId?: string | null;
  /** Initial Tab stop when uncontrolled. Defaults to the first focusable item. */
  defaultCurrentTabStopId?: string | null;
  onCurrentTabStopIdChange?: (id: string | null) => void;
  /** Render the child element instead of a `div`. */
  asChild?: boolean;
  ref?: Ref<HTMLDivElement>;
}

function RovingFocusRoot(props: RovingFocusRootProps): ReactElement {
  return (
    <CollectionProvider collection={RovingCollection}>
      <RovingFocusGroup {...props} />
    </CollectionProvider>
  );
}

function RovingFocusGroup({
  orientation,
  dir,
  loop = false,
  currentTabStopId,
  defaultCurrentTabStopId = null,
  onCurrentTabStopIdChange,
  asChild,
  ref,
  ...props
}: RovingFocusRootProps): ReactElement {
  const [currentId, setCurrentId] = useControllableState<string | null>({
    value: currentTabStopId,
    defaultValue: defaultCurrentTabStopId,
    onChange: onCurrentTabStopIdChange,
  });
  const items = useCollectionItems(RovingCollection);

  useIsomorphicLayoutEffect(() => {
    const focusable = items.filter((item) => item.data.focusable);
    if (focusable.some((item) => item.data.id === currentId)) return;
    const first = focusable[0];
    if (first !== undefined) setCurrentId(first.data.id);
  }, [items, currentId, setCurrentId]);

  const context = useMemo<RovingContextValue>(
    () => ({ orientation, dir: dir ?? "ltr", loop, currentId, setCurrentId }),
    [orientation, dir, loop, currentId, setCurrentId],
  );

  const Component = asChild ? Slot : "div";
  return (
    <RovingContext.Provider value={context}>
      <Component dir={dir} aria-orientation={orientation} {...props} ref={ref} />
    </RovingContext.Provider>
  );
}

export interface RovingFocusItemProps extends HTMLAttributes<HTMLElement> {
  /** Stable id of the item. Generated when omitted. */
  tabStopId?: string;
  /** Set to `false` for disabled items: they are skipped by arrow keys. */
  focusable?: boolean;
  /** Render the child element instead of a `span`. */
  asChild?: boolean;
  ref?: Ref<HTMLElement>;
}

function RovingFocusItem({
  tabStopId,
  focusable = true,
  asChild,
  onFocus,
  onKeyDown,
  onMouseDown,
  ref,
  ...props
}: RovingFocusItemProps): ReactElement {
  const context = useContext(RovingContext);
  if (context === null)
    throw new Error("RovingFocus.Item must be rendered inside RovingFocus.Root");
  const id = useId(tabStopId, "ts-roving");
  const elementRef = useRef<HTMLElement | null>(null);
  const composedRef = useComposedRefs(ref, elementRef);
  const store = useCollectionStore(RovingCollection);
  const data = useMemo(() => ({ id, focusable }), [id, focusable]);
  useCollectionItem(RovingCollection, elementRef, data);

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.target !== event.currentTarget) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const navigation = navigationFor(event.key, context.orientation, context.dir);
    if (navigation === undefined) return;
    event.preventDefault();
    const candidates = store
      .getItems()
      .filter((item) => item.data.focusable)
      .map((item) => item.element);
    const index = candidates.indexOf(event.currentTarget);
    let target: HTMLElement | undefined;
    if (navigation === "first") target = candidates[0];
    else if (navigation === "last") target = candidates.at(-1);
    else {
      const step = navigation === "next" ? 1 : -1;
      const nextIndex = index + step;
      target = context.loop
        ? candidates[(nextIndex + candidates.length) % candidates.length]
        : candidates[nextIndex];
    }
    target?.focus();
  };

  const Component = asChild ? Slot : "span";
  return (
    <Component
      tabIndex={context.currentId === id ? 0 : -1}
      data-orientation={context.orientation}
      {...props}
      ref={composedRef}
      onMouseDown={composeEventHandlers(onMouseDown, (event) => {
        if (!focusable) event.preventDefault();
      })}
      onFocus={composeEventHandlers(onFocus, (_event: FocusEvent<HTMLElement>) => {
        if (focusable) context.setCurrentId(id);
      })}
      onKeyDown={composeEventHandlers(onKeyDown, handleKeyDown)}
    />
  );
}

/**
 * Roving tabindex (WAI-ARIA APG): the group is a single Tab stop and arrow keys, Home and End move
 * focus between items. The base of toolbars, radio groups, tabs and menus.
 *
 * @example
 * <RovingFocus.Root orientation="horizontal" loop aria-label="Formatting" role="toolbar">
 *   <RovingFocus.Item asChild><button>Bold</button></RovingFocus.Item>
 *   <RovingFocus.Item asChild><button>Italic</button></RovingFocus.Item>
 * </RovingFocus.Root>
 */
export const RovingFocus: {
  Root: typeof RovingFocusRoot;
  Item: typeof RovingFocusItem;
} = { Root: RovingFocusRoot, Item: RovingFocusItem };
