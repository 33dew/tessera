"use client";

import type { ReferenceType } from "@floating-ui/react";
import {
  composeEventHandlers,
  DismissableLayer,
  FocusScope,
  getTypeaheadMatch,
  Portal,
  Presence,
  Slot,
  useComposedRefs,
  useControllableState,
  useId,
} from "@tesseraui/core";
import {
  type ButtonHTMLAttributes,
  type CSSProperties,
  createContext,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefObject,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { ArrowContext, FloatingArrow, type FloatingArrowProps } from "./internal/arrow.tsx";
import { cx, flag } from "./internal/cx.ts";
import { isRtl } from "./internal/direction.ts";
import { type FloatingContentProps, useFloatingContent } from "./internal/floating.ts";
import { Icon } from "./internal/icons.tsx";
import { LayerProvider, useLayerZIndex } from "./internal/layer.tsx";
import { usePresentPart } from "./internal/use-present-part.ts";

type FocusIntent = "first" | "last" | "content" | "none";
type Point = { x: number; y: number };

interface Grace {
  area: Point[];
  timer: ReturnType<typeof setTimeout>;
}

interface MenuContextValue {
  open: boolean;
  setOpen: (open: boolean) => void;
  focusIntent: RefObject<FocusIntent>;
  contentId: string;
  triggerId: string;
  anchor: ReferenceType | null;
  setAnchor: (anchor: ReferenceType | null) => void;
  trigger: HTMLElement | null;
  setTrigger: (node: HTMLElement | null) => void;
  /** Close the whole menu tree, returning focus to the root trigger. */
  closeAll: () => void;
  /** Where focus goes when the content unmounts; `null` keeps the FocusScope default. */
  returnFocus: () => HTMLElement | null;
  grace: RefObject<Grace | null>;
  typing: RefObject<boolean>;
  parent: MenuContextValue | null;
  contextMenu: boolean;
}

const MenuContext = createContext<MenuContextValue | null>(null);

function useMenu(part: string, component = "Menu"): MenuContextValue {
  const context = useContext(MenuContext);
  if (context === null)
    throw new Error(`${component}.${part} must be rendered inside ${component}.Root`);
  return context;
}

function useMenuState({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  parent,
  contextMenu = false,
}: {
  open?: boolean | undefined;
  defaultOpen?: boolean | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
  parent: MenuContextValue | null;
  contextMenu?: boolean;
}): MenuContextValue {
  const [ownOpen, setOpen] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });
  const open = ownOpen && (parent === null || parent.open);
  const contentId = useId(undefined, "ts-menu");
  const [anchor, setAnchor] = useState<ReferenceType | null>(null);
  const [trigger, setTrigger] = useState<HTMLElement | null>(null);
  const focusIntent = useRef<FocusIntent>("content");
  const grace = useRef<Grace | null>(null);
  const typing = useRef(false);
  return useMemo<MenuContextValue>(
    () => ({
      open,
      setOpen,
      focusIntent,
      contentId,
      triggerId: `${contentId}-trigger`,
      anchor: anchor ?? trigger,
      setAnchor,
      trigger,
      setTrigger,
      closeAll:
        parent?.closeAll ??
        (() => {
          if (!contextMenu) trigger?.focus({ preventScroll: true });
          setOpen(false);
        }),
      returnFocus: () => (contextMenu && parent === null ? null : trigger),
      grace,
      typing,
      parent,
      contextMenu,
    }),
    [open, setOpen, contentId, anchor, trigger, parent, contextMenu],
  );
}

export interface MenuRootProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: ReactNode;
}

function MenuRoot({ open, defaultOpen, onOpenChange, children }: MenuRootProps): ReactElement {
  const context = useMenuState({ open, defaultOpen, onOpenChange, parent: null });
  return <MenuContext.Provider value={context}>{children}</MenuContext.Provider>;
}

export interface MenuTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Render the child element (for example a `Button`) as the menu button. */
  asChild?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

/**
 * The menu button (APG). Click toggles the menu; Enter, Space and ↓ open it on the first item,
 * ↑ on the last one.
 */
function MenuTrigger({
  asChild = false,
  onClick,
  onKeyDown,
  disabled,
  ref,
  ...props
}: MenuTriggerProps): ReactElement {
  const context = useMenu("Trigger");
  const composedRef = useComposedRefs<HTMLButtonElement>(ref, context.setTrigger);
  const Component = asChild ? Slot : "button";
  return (
    <Component
      type={asChild ? undefined : "button"}
      id={context.triggerId}
      aria-haspopup="menu"
      aria-expanded={context.open}
      aria-controls={context.open ? context.contentId : undefined}
      data-state={context.open ? "open" : "closed"}
      disabled={disabled}
      {...props}
      ref={composedRef}
      onClick={composeEventHandlers(onClick, () => {
        context.focusIntent.current = "content";
        context.setOpen(!context.open);
      })}
      onKeyDown={composeEventHandlers(onKeyDown, (event: KeyboardEvent<HTMLButtonElement>) => {
        if (disabled) return;
        const intent: FocusIntent | undefined =
          event.key === "Enter" || event.key === " " || event.key === "ArrowDown"
            ? "first"
            : event.key === "ArrowUp"
              ? "last"
              : undefined;
        if (intent === undefined) return;
        event.preventDefault();
        context.focusIntent.current = intent;
        context.setOpen(true);
      })}
    />
  );
}

function getItems(content: HTMLElement): HTMLElement[] {
  return Array.from(content.querySelectorAll<HTMLElement>("[data-ts-menu-item]")).filter(
    (item) => item.closest("[role='menu']") === content && !item.hasAttribute("data-disabled"),
  );
}

function focusItem(item: HTMLElement | undefined): void {
  item?.focus({ preventScroll: false });
}

function pointInPolygon(point: Point, polygon: Point[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i] as Point;
    const b = polygon[j] as Point;
    const crosses =
      a.y > point.y !== b.y > point.y &&
      point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x;
    if (crosses) inside = !inside;
  }
  return inside;
}

function isMovingToSubmenu(context: MenuContextValue, event: PointerEvent<HTMLElement>): boolean {
  const grace = context.grace.current;
  return grace !== null && pointInPolygon({ x: event.clientX, y: event.clientY }, grace.area);
}

export interface MenuContentProps extends HTMLAttributes<HTMLDivElement>, FloatingContentProps {
  /** Wrap focus from the last item to the first and back. Defaults to `true`. */
  loop?: boolean;
  onCloseAutoFocus?: (event: Event) => void;
  onEscapeKeyDown?: (event: globalThis.KeyboardEvent) => void;
  container?: Element | null;
  forceMount?: boolean;
  ref?: Ref<HTMLDivElement>;
}

/** The menu: `role="menu"`, portalled and positioned under the trigger. */
function MenuContent({
  container,
  forceMount = false,
  ref,
  ...props
}: MenuContentProps): ReactElement {
  const context = useMenu("Content");
  return (
    <Portal container={container}>
      <Presence present={context.open || forceMount}>
        <MenuContentImpl side="bottom" align="start" sideOffset={4} {...props} ref={ref} />
      </Presence>
    </Portal>
  );
}

function MenuContentImpl({
  side,
  align,
  sideOffset,
  alignOffset,
  avoidCollisions,
  collisionPadding,
  loop = true,
  onCloseAutoFocus,
  onEscapeKeyDown,
  onKeyDown,
  onPointerMove,
  className,
  style,
  ref,
  ...props
}: Omit<MenuContentProps, "container" | "forceMount">): ReactElement {
  const context = useMenu("Content");
  const isSub = context.parent !== null;
  const floating = useFloatingContent({
    open: context.open,
    anchor: context.anchor,
    side,
    align,
    sideOffset,
    alignOffset,
    avoidCollisions,
    collisionPadding,
  });
  const zIndex = useLayerZIndex("--ts-z-popover");
  const contentRef = useRef<HTMLDivElement | null>(null);
  const composedRef = useComposedRefs<HTMLDivElement>(ref, floating.setFloating, contentRef);
  const search = useRef("");
  const searchTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(searchTimer.current), []);

  const dismiss = () => {
    const target = context.returnFocus();
    if (target !== null && contentRef.current?.contains(document.activeElement)) {
      target.focus({ preventScroll: true });
    }
    context.setOpen(false);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const content = event.currentTarget;
    const target = event.target as HTMLElement;
    if (target.closest("[role='menu']") !== content) return;
    if (event.key === "Tab") {
      event.preventDefault();
      context.closeAll();
      return;
    }
    const items = getItems(content);
    const index = items.indexOf(document.activeElement as HTMLElement);
    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      if (event.key === " " && search.current === "") return;
      event.preventDefault();
      search.current += event.key;
      context.typing.current = true;
      clearTimeout(searchTimer.current);
      searchTimer.current = setTimeout(() => {
        search.current = "";
        context.typing.current = false;
      }, 500);
      const texts = items.map((item) => item.dataset.textValue ?? item.textContent ?? "");
      focusItem(items[getTypeaheadMatch(texts, search.current, index)]);
      return;
    }
    let next: HTMLElement | undefined;
    if (event.key === "ArrowDown") {
      next = index === -1 ? items[0] : (items[index + 1] ?? (loop ? items[0] : undefined));
    } else if (event.key === "ArrowUp") {
      next =
        index === -1
          ? items.at(-1)
          : index === 0
            ? loop
              ? items.at(-1)
              : undefined
            : items[index - 1];
    } else if (event.key === "Home" || event.key === "PageUp") {
      next = items[0];
    } else if (event.key === "End" || event.key === "PageDown") {
      next = items.at(-1);
    } else if (isSub && event.key === (isRtl(content) ? "ArrowRight" : "ArrowLeft")) {
      event.preventDefault();
      dismiss();
      return;
    } else {
      return;
    }
    event.preventDefault();
    focusItem(next);
  };

  return (
    <ArrowContext.Provider value={{ ref: floating.arrowRef, style: floating.arrowStyle }}>
      <LayerProvider zIndex={zIndex}>
        <FocusScope
          asChild
          onMountAutoFocus={(event) => {
            event.preventDefault();
            const content = contentRef.current;
            if (content === null) return;
            const items = getItems(content);
            const intent = context.focusIntent.current;
            if (intent === "first" && items[0]) focusItem(items[0]);
            else if (intent === "last" && items.length > 0) focusItem(items.at(-1));
            else if (intent === "content") content.focus({ preventScroll: true });
          }}
          onUnmountAutoFocus={(event) => {
            onCloseAutoFocus?.(event);
            if (event.defaultPrevented) return;
            const target = context.returnFocus();
            if (target === null) return;
            event.preventDefault();
            const active = document.activeElement;
            const content = contentRef.current;
            if (active === null || active === document.body || content?.contains(active)) {
              target.focus({ preventScroll: true });
            }
          }}
        >
          <DismissableLayer
            role="menu"
            id={context.contentId}
            aria-labelledby={context.contextMenu && !isSub ? undefined : context.triggerId}
            aria-orientation="vertical"
            className={cx("ts-menu", className)}
            data-state={context.open ? "open" : "closed"}
            data-side={floating.side}
            data-align={floating.align}
            data-sub={flag(isSub)}
            data-reference-hidden={floating.referenceHidden ? "" : undefined}
            {...floating.scope}
            {...props}
            style={{ ...floating.style, "--ts-layer-z": zIndex, ...style } as CSSProperties}
            ref={composedRef}
            onKeyDown={composeEventHandlers(onKeyDown, handleKeyDown)}
            onPointerMove={composeEventHandlers(
              onPointerMove,
              (event: PointerEvent<HTMLDivElement>) => {
                if (event.pointerType !== "mouse") return;
                const target = event.target as HTMLElement;
                if (target.closest("[data-ts-menu-item]") !== null) return;
                if (target.closest("[role='menu']") !== event.currentTarget) return;
                if (isMovingToSubmenu(context, event)) return;
                if (event.currentTarget.contains(document.activeElement)) {
                  event.currentTarget.focus({ preventScroll: true });
                }
              },
            )}
            onEscapeKeyDown={onEscapeKeyDown}
            onPointerDownOutside={(event) => {
              const target = event.detail.originalEvent.target as Node;
              if (context.trigger?.contains(target)) event.preventDefault();
            }}
            onFocusOutside={(event) => {
              const target = event.detail.originalEvent.target as Node;
              if (isSub && context.trigger?.contains(target)) event.preventDefault();
            }}
            onDismiss={dismiss}
            tabIndex={-1}
          />
        </FocusScope>
      </LayerProvider>
    </ArrowContext.Provider>
  );
}

interface ItemBaseProps extends Omit<HTMLAttributes<HTMLDivElement>, "onSelect"> {
  /** Skipped by the keyboard and ignores clicks. */
  disabled?: boolean;
  /**
   * Called when the item is chosen with a click, Enter or Space. The menu closes afterwards
   * unless the handler calls `event.preventDefault()`.
   */
  onSelect?: (event: Event) => void;
  /** Text used by typeahead when the label is not plain text. */
  textValue?: string;
  /** Icon in the leading slot. Checkbox and radio items show their indicator there. */
  icon?: ReactNode;
  /** A keyboard shortcut shown on the right, such as `⌘D`. */
  shortcut?: ReactNode;
  ref?: Ref<HTMLDivElement>;
}

function useItemBehaviour({
  disabled,
  onSelect,
  onClick,
  onKeyDown,
  onPointerMove,
  onPointerLeave,
  onFocus,
  onBlur,
}: Pick<
  ItemBaseProps,
  | "disabled"
  | "onSelect"
  | "onClick"
  | "onKeyDown"
  | "onPointerMove"
  | "onPointerLeave"
  | "onFocus"
  | "onBlur"
>) {
  const context = useMenu("Item");
  const [highlighted, setHighlighted] = useState(false);
  const select = () => {
    if (disabled) return;
    const event = new CustomEvent("tessera.menu.select", { cancelable: true, bubbles: false });
    onSelect?.(event);
    if (!event.defaultPrevented) context.closeAll();
  };
  return {
    highlighted,
    props: {
      "data-ts-menu-item": "",
      "data-highlighted": flag(highlighted),
      "data-disabled": flag(disabled),
      "aria-disabled": disabled || undefined,
      onClick: composeEventHandlers(onClick, (event: MouseEvent<HTMLDivElement>) => {
        event.preventDefault();
        select();
      }),
      onKeyDown: composeEventHandlers(onKeyDown, (event: KeyboardEvent<HTMLDivElement>) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === "Enter" || (event.key === " " && !context.typing.current)) {
          event.preventDefault();
          select();
        }
      }),
      onPointerMove: composeEventHandlers(onPointerMove, (event: PointerEvent<HTMLDivElement>) => {
        if (event.pointerType !== "mouse") return;
        if (isMovingToSubmenu(context, event)) return;
        const content = event.currentTarget.closest<HTMLElement>("[role='menu']");
        if (disabled) {
          if (content?.contains(document.activeElement)) content.focus({ preventScroll: true });
        } else if (document.activeElement !== event.currentTarget) {
          event.currentTarget.focus({ preventScroll: true });
        }
      }),
      onPointerLeave: composeEventHandlers(
        onPointerLeave,
        (event: PointerEvent<HTMLDivElement>) => {
          if (event.pointerType !== "mouse" || isMovingToSubmenu(context, event)) return;
          if (document.activeElement === event.currentTarget) {
            event.currentTarget
              .closest<HTMLElement>("[role='menu']")
              ?.focus({ preventScroll: true });
          }
        },
      ),
      onFocus: composeEventHandlers(onFocus, () => setHighlighted(true)),
      onBlur: composeEventHandlers(onBlur, () => setHighlighted(false)),
    },
  };
}

function ItemSlots({
  icon,
  shortcut,
  children,
  end,
}: {
  icon: ReactNode;
  shortcut: ReactNode;
  children: ReactNode;
  end?: ReactNode;
}): ReactElement {
  return (
    <>
      {icon !== undefined ? (
        <span className="ts-menu-item-icon" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <span className="ts-menu-item-label">{children}</span>
      {shortcut !== undefined ? <MenuShortcut>{shortcut}</MenuShortcut> : null}
      {end}
    </>
  );
}

export interface MenuItemProps extends ItemBaseProps {
  /** `danger` marks destructive actions: red text and icon. */
  variant?: "default" | "danger";
}

/** An action: `role="menuitem"`. Highlighted on hover and keyboard focus alike. */
function MenuItem({
  disabled = false,
  onSelect,
  textValue,
  icon,
  shortcut,
  variant = "default",
  className,
  children,
  onClick,
  onKeyDown,
  onPointerMove,
  onPointerLeave,
  onFocus,
  onBlur,
  ...props
}: MenuItemProps): ReactElement {
  const behaviour = useItemBehaviour({
    disabled,
    onSelect,
    onClick,
    onKeyDown,
    onPointerMove,
    onPointerLeave,
    onFocus,
    onBlur,
  });
  return (
    <div
      role="menuitem"
      tabIndex={-1}
      className={cx("ts-menu-item", className)}
      data-variant={variant}
      data-text-value={textValue}
      {...behaviour.props}
      {...props}
    >
      <ItemSlots icon={icon} shortcut={shortcut}>
        {children}
      </ItemSlots>
    </div>
  );
}

export interface MenuCheckboxItemProps extends Omit<ItemBaseProps, "icon"> {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
}

/** A toggle: `role="menuitemcheckbox"` with a check in the leading slot. */
function MenuCheckboxItem({
  checked: checkedProp,
  defaultChecked = false,
  onCheckedChange,
  disabled = false,
  onSelect,
  textValue,
  shortcut,
  className,
  children,
  onClick,
  onKeyDown,
  onPointerMove,
  onPointerLeave,
  onFocus,
  onBlur,
  ...props
}: MenuCheckboxItemProps): ReactElement {
  const [checked, setChecked] = useControllableState({
    value: checkedProp,
    defaultValue: defaultChecked,
    onChange: onCheckedChange,
  });
  const behaviour = useItemBehaviour({
    disabled,
    onSelect: (event) => {
      setChecked(!checked);
      onSelect?.(event);
    },
    onClick,
    onKeyDown,
    onPointerMove,
    onPointerLeave,
    onFocus,
    onBlur,
  });
  return (
    <div
      role="menuitemcheckbox"
      tabIndex={-1}
      aria-checked={checked}
      className={cx("ts-menu-item", className)}
      data-state={checked ? "checked" : "unchecked"}
      data-text-value={textValue}
      {...behaviour.props}
      {...props}
    >
      <ItemSlots
        icon={
          checked ? <Icon name="check" className="ts-menu-indicator" strokeWidth={2.75} /> : null
        }
        shortcut={shortcut}
      >
        {children}
      </ItemSlots>
    </div>
  );
}

interface RadioGroupContextValue {
  value: string | null;
  setValue: (value: string) => void;
}

const RadioGroupContext = createContext<RadioGroupContextValue | null>(null);

export interface MenuRadioGroupProps extends Omit<HTMLAttributes<HTMLDivElement>, "defaultValue"> {
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string) => void;
  ref?: Ref<HTMLDivElement>;
}

/** A group of radio items, one of which is checked. */
function MenuRadioGroup({
  value: valueProp,
  defaultValue = null,
  onValueChange,
  ...props
}: MenuRadioGroupProps): ReactElement {
  const [value, setValue] = useControllableState<string | null>({
    value: valueProp,
    defaultValue,
    onChange: onValueChange as ((value: string | null) => void) | undefined,
  });
  const context = useMemo(() => ({ value, setValue }), [value, setValue]);
  return (
    <RadioGroupContext.Provider value={context}>
      <MenuGroup {...props} />
    </RadioGroupContext.Provider>
  );
}

export interface MenuRadioItemProps extends Omit<ItemBaseProps, "icon"> {
  value: string;
}

/** One option of a `Menu.RadioGroup`: `role="menuitemradio"` with a dot in the leading slot. */
function MenuRadioItem({
  value,
  disabled = false,
  onSelect,
  textValue,
  shortcut,
  className,
  children,
  onClick,
  onKeyDown,
  onPointerMove,
  onPointerLeave,
  onFocus,
  onBlur,
  ...props
}: MenuRadioItemProps): ReactElement {
  const group = useContext(RadioGroupContext);
  if (group === null) throw new Error("Menu.RadioItem must be rendered inside Menu.RadioGroup");
  const checked = group.value === value;
  const behaviour = useItemBehaviour({
    disabled,
    onSelect: (event) => {
      group.setValue(value);
      onSelect?.(event);
    },
    onClick,
    onKeyDown,
    onPointerMove,
    onPointerLeave,
    onFocus,
    onBlur,
  });
  return (
    <div
      role="menuitemradio"
      tabIndex={-1}
      aria-checked={checked}
      className={cx("ts-menu-item", className)}
      data-state={checked ? "checked" : "unchecked"}
      data-text-value={textValue}
      {...behaviour.props}
      {...props}
    >
      <ItemSlots
        icon={checked ? <span className="ts-menu-indicator ts-menu-radio-dot" /> : null}
        shortcut={shortcut}
      >
        {children}
      </ItemSlots>
    </div>
  );
}

interface GroupContextValue {
  labelId: string;
  setHasLabel: (present: boolean) => void;
}

const GroupContext = createContext<GroupContextValue | null>(null);

export interface MenuGroupProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement>;
}

/** Groups related items; a `Menu.Label` inside names the group. */
function MenuGroup({ className, ...props }: MenuGroupProps): ReactElement {
  const labelId = useId(undefined, "ts-menu-group");
  const [hasLabel, setHasLabel] = useState(false);
  const context = useMemo(() => ({ labelId, setHasLabel }), [labelId]);
  return (
    <GroupContext.Provider value={context}>
      {/* biome-ignore lint/a11y/useSemanticElements: role="group" is the APG grouping for menu items; a fieldset is not allowed in a menu */}
      <div
        role="group"
        aria-labelledby={hasLabel ? labelId : undefined}
        className={cx("ts-menu-group", className)}
        {...props}
      />
    </GroupContext.Provider>
  );
}

export interface MenuLabelProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement>;
}

/** A non-interactive heading for a group of items. */
function MenuLabel({ className, ...props }: MenuLabelProps): ReactElement {
  const group = useContext(GroupContext);
  const noop = useRef((_present: boolean) => {}).current;
  usePresentPart(group?.setHasLabel ?? noop);
  return <div id={group?.labelId} className={cx("ts-menu-label", className)} {...props} />;
}

export interface MenuSeparatorProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement>;
}

function MenuSeparator({ className, ...props }: MenuSeparatorProps): ReactElement {
  return (
    // biome-ignore lint/a11y/useSemanticElements: an hr is not allowed as a child of role="menu"
    <div role="separator" className={cx("ts-menu-separator", className)} {...props} />
  );
}

export interface MenuShortcutProps extends HTMLAttributes<HTMLSpanElement> {
  ref?: Ref<HTMLSpanElement>;
}

/** A right-aligned shortcut hint in mono. */
function MenuShortcut({ className, ...props }: MenuShortcutProps): ReactElement {
  return <span className={cx("ts-menu-shortcut", className)} {...props} />;
}

export interface MenuSubProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: ReactNode;
}

/** A nested menu: holds a `Menu.SubTrigger` and a `Menu.SubContent`. */
function MenuSub({ open, defaultOpen, onOpenChange, children }: MenuSubProps): ReactElement {
  const parent = useMenu("Sub");
  const context = useMenuState({ open, defaultOpen, onOpenChange, parent });
  return <MenuContext.Provider value={context}>{children}</MenuContext.Provider>;
}

export interface MenuSubTriggerProps extends Omit<ItemBaseProps, "onSelect" | "shortcut"> {
  /** Hover time before the submenu opens, in ms. Defaults to 150. */
  openDelay?: number;
}

/**
 * The item that opens a submenu: → (← in RTL), Enter, Space or a short hover. While the pointer
 * moves toward the open submenu across other items, a safe triangle keeps it open.
 */
function MenuSubTrigger({
  disabled = false,
  textValue,
  icon,
  openDelay = 150,
  className,
  children,
  onClick,
  onKeyDown,
  onPointerMove,
  onPointerLeave,
  onFocus,
  onBlur,
  ref,
  ...props
}: MenuSubTriggerProps): ReactElement {
  const sub = useMenu("SubTrigger");
  const parent = sub.parent as MenuContextValue;
  const composedRef = useComposedRefs<HTMLDivElement>(ref, sub.setTrigger);
  const [highlighted, setHighlighted] = useState(false);
  const openTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(
    () => () => {
      clearTimeout(openTimer.current);
      if (parent.grace.current) clearTimeout(parent.grace.current.timer);
    },
    [parent],
  );
  const openSub = (intent: FocusIntent) => {
    if (disabled) return;
    clearTimeout(openTimer.current);
    sub.focusIntent.current = intent;
    sub.setOpen(true);
  };
  const enterKey = (element: HTMLElement) => (isRtl(element) ? "ArrowLeft" : "ArrowRight");
  return (
    <div
      role="menuitem"
      aria-haspopup="menu"
      aria-expanded={sub.open}
      aria-controls={sub.open ? sub.contentId : undefined}
      id={sub.triggerId}
      tabIndex={-1}
      className={cx("ts-menu-item", "ts-menu-sub-trigger", className)}
      data-ts-menu-item=""
      data-state={sub.open ? "open" : "closed"}
      data-highlighted={flag(highlighted)}
      data-disabled={flag(disabled)}
      aria-disabled={disabled || undefined}
      data-text-value={textValue}
      {...props}
      ref={composedRef}
      onClick={composeEventHandlers(onClick, (event: MouseEvent<HTMLDivElement>) => {
        event.preventDefault();
        openSub("content");
      })}
      onKeyDown={composeEventHandlers(onKeyDown, (event: KeyboardEvent<HTMLDivElement>) => {
        if (event.target !== event.currentTarget) return;
        const key = event.key;
        if (
          key === "Enter" ||
          key === enterKey(event.currentTarget) ||
          (key === " " && !parent.typing.current)
        ) {
          event.preventDefault();
          if (sub.open) {
            const content = document.getElementById(sub.contentId);
            if (content) focusItem(getItems(content)[0]);
          } else openSub("first");
        }
      })}
      onPointerMove={composeEventHandlers(onPointerMove, (event: PointerEvent<HTMLDivElement>) => {
        if (event.pointerType !== "mouse" || disabled) return;
        if (isMovingToSubmenu(parent, event)) return;
        if (document.activeElement !== event.currentTarget) {
          event.currentTarget.focus({ preventScroll: true });
        }
        if (!sub.open && openTimer.current === undefined) {
          openTimer.current = setTimeout(() => {
            openTimer.current = undefined;
            openSub("none");
          }, openDelay);
        }
      })}
      onPointerLeave={composeEventHandlers(
        onPointerLeave,
        (event: PointerEvent<HTMLDivElement>) => {
          if (event.pointerType !== "mouse") return;
          clearTimeout(openTimer.current);
          openTimer.current = undefined;
          const content = document.getElementById(sub.contentId);
          if (!sub.open || content === null) return;
          const rect = content.getBoundingClientRect();
          const toRight = rect.left >= event.currentTarget.getBoundingClientRect().left;
          const near = toRight ? rect.left : rect.right;
          const far = toRight ? rect.right : rect.left;
          const bleed = toRight ? -5 : 5;
          if (parent.grace.current) clearTimeout(parent.grace.current.timer);
          parent.grace.current = {
            area: [
              { x: event.clientX + bleed, y: event.clientY },
              { x: near, y: rect.top },
              { x: far, y: rect.top },
              { x: far, y: rect.bottom },
              { x: near, y: rect.bottom },
            ],
            timer: setTimeout(() => {
              parent.grace.current = null;
            }, 300),
          };
        },
      )}
      onFocus={composeEventHandlers(onFocus, () => setHighlighted(true))}
      onBlur={composeEventHandlers(onBlur, () => setHighlighted(false))}
    >
      <ItemSlots
        icon={icon}
        shortcut={undefined}
        end={<Icon name="chevronRight" className="ts-menu-sub-chevron" />}
      >
        {children}
      </ItemSlots>
    </div>
  );
}

export interface MenuSubContentProps extends Omit<MenuContentProps, "side" | "align"> {}

/** The submenu, placed beside its trigger and flipped at the viewport edge. */
function MenuSubContent({
  container,
  forceMount = false,
  sideOffset = 8,
  alignOffset = -5,
  ref,
  ...props
}: MenuSubContentProps): ReactElement {
  const context = useMenu("SubContent");
  const rtl = context.trigger !== null && isRtl(context.trigger);
  return (
    <Portal container={container}>
      <Presence present={context.open || forceMount}>
        <MenuContentImpl
          side={rtl ? "left" : "right"}
          align="start"
          sideOffset={sideOffset}
          alignOffset={alignOffset}
          {...props}
          ref={ref}
        />
      </Presence>
    </Portal>
  );
}

export interface MenuArrowProps extends FloatingArrowProps {}

function MenuArrow(props: MenuArrowProps): ReactElement {
  return <FloatingArrow baseClassName="ts-menu-arrow" {...props} />;
}

/**
 * An APG menu button with groups and labels, icons, right-aligned shortcuts, separators, checkbox
 * and radio items, submenus, destructive and disabled items, typeahead and looping focus.
 *
 * @example
 * <Menu.Root>
 *   <Menu.Trigger asChild><Button>Actions</Button></Menu.Trigger>
 *   <Menu.Content>
 *     <Menu.Item icon={<EditIcon />} shortcut="⌘E" onSelect={edit}>Edit details</Menu.Item>
 *     <Menu.Separator />
 *     <Menu.Item variant="danger" onSelect={remove}>Delete order</Menu.Item>
 *   </Menu.Content>
 * </Menu.Root>
 */
export const Menu: {
  Root: typeof MenuRoot;
  Trigger: typeof MenuTrigger;
  Content: typeof MenuContent;
  Item: typeof MenuItem;
  CheckboxItem: typeof MenuCheckboxItem;
  RadioGroup: typeof MenuRadioGroup;
  RadioItem: typeof MenuRadioItem;
  Group: typeof MenuGroup;
  Label: typeof MenuLabel;
  Separator: typeof MenuSeparator;
  Shortcut: typeof MenuShortcut;
  Sub: typeof MenuSub;
  SubTrigger: typeof MenuSubTrigger;
  SubContent: typeof MenuSubContent;
  Arrow: typeof MenuArrow;
} = {
  Root: MenuRoot,
  Trigger: MenuTrigger,
  Content: MenuContent,
  Item: MenuItem,
  CheckboxItem: MenuCheckboxItem,
  RadioGroup: MenuRadioGroup,
  RadioItem: MenuRadioItem,
  Group: MenuGroup,
  Label: MenuLabel,
  Separator: MenuSeparator,
  Shortcut: MenuShortcut,
  Sub: MenuSub,
  SubTrigger: MenuSubTrigger,
  SubContent: MenuSubContent,
  Arrow: MenuArrow,
};

export interface ContextMenuRootProps extends MenuRootProps {}

function ContextMenuRoot({
  open,
  defaultOpen,
  onOpenChange,
  children,
}: ContextMenuRootProps): ReactElement {
  const context = useMenuState({
    open,
    defaultOpen,
    onOpenChange,
    parent: null,
    contextMenu: true,
  });
  return <MenuContext.Provider value={context}>{children}</MenuContext.Provider>;
}

function pointReference(x: number, y: number, contextElement: Element): ReferenceType {
  return {
    contextElement,
    getBoundingClientRect: () => ({
      x,
      y,
      left: x,
      top: y,
      right: x,
      bottom: y,
      width: 0,
      height: 0,
    }),
  };
}

export interface ContextMenuTriggerProps extends HTMLAttributes<HTMLElement> {
  /** Ignore right-clicks, keyboard and long presses: the browser menu shows instead. */
  disabled?: boolean;
  /** Long-press time on touch screens, in ms. Defaults to 600. */
  longPressDelay?: number;
  /** Render the child element (for example a table row) as the trigger. */
  asChild?: boolean;
  ref?: Ref<HTMLElement>;
}

/**
 * The area that opens the menu on right-click, Shift+F10, the Menu key or a long press on touch.
 * Gets `data-state="open"` while its menu is open, for a selected tint.
 */
function ContextMenuTrigger({
  disabled = false,
  longPressDelay = 600,
  asChild = false,
  onContextMenu,
  onKeyDown,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  ref,
  ...props
}: ContextMenuTriggerProps): ReactElement {
  const context = useMenu("Trigger", "ContextMenu");
  const press = useRef<{ x: number; y: number; timer: ReturnType<typeof setTimeout> } | null>(null);
  useEffect(() => () => clearTimeout(press.current?.timer), []);
  const openAt = (anchor: ReferenceType, intent: FocusIntent) => {
    context.focusIntent.current = intent;
    context.setAnchor(anchor);
    context.setOpen(true);
  };
  const cancelPress = () => {
    clearTimeout(press.current?.timer);
    press.current = null;
  };
  const Component = asChild ? Slot : "div";
  return (
    <Component
      data-state={context.open ? "open" : "closed"}
      data-disabled={flag(disabled)}
      {...props}
      ref={ref as Ref<HTMLDivElement>}
      onContextMenu={composeEventHandlers(onContextMenu, (event: MouseEvent<HTMLElement>) => {
        if (disabled) return;
        event.preventDefault();
        cancelPress();
        openAt(pointReference(event.clientX, event.clientY, event.currentTarget), "content");
      })}
      onKeyDown={composeEventHandlers(onKeyDown, (event: KeyboardEvent<HTMLElement>) => {
        if (disabled) return;
        if (!((event.shiftKey && event.key === "F10") || event.key === "ContextMenu")) return;
        event.preventDefault();
        const rect = (event.target as HTMLElement).getBoundingClientRect();
        const rtl = isRtl(event.target as HTMLElement);
        openAt(
          pointReference(rtl ? rect.right - 16 : rect.left + 16, rect.bottom, event.currentTarget),
          "first",
        );
      })}
      onPointerDown={composeEventHandlers(onPointerDown, (event: PointerEvent<HTMLElement>) => {
        if (disabled || event.pointerType !== "touch") return;
        cancelPress();
        const { clientX, clientY, currentTarget } = event;
        press.current = {
          x: clientX,
          y: clientY,
          timer: setTimeout(() => {
            press.current = null;
            openAt(pointReference(clientX, clientY, currentTarget), "content");
          }, longPressDelay),
        };
      })}
      onPointerMove={composeEventHandlers(onPointerMove, (event: PointerEvent<HTMLElement>) => {
        const current = press.current;
        if (current && Math.hypot(event.clientX - current.x, event.clientY - current.y) > 10) {
          cancelPress();
        }
      })}
      onPointerUp={composeEventHandlers(onPointerUp, cancelPress)}
      onPointerCancel={composeEventHandlers(onPointerCancel, cancelPress)}
    />
  );
}

export interface ContextMenuContentProps extends Omit<MenuContentProps, "side" | "align"> {}

/** The context menu, placed at the pointer (or under the focused element) and kept in view. */
function ContextMenuContent({
  container,
  forceMount = false,
  ref,
  ...props
}: ContextMenuContentProps): ReactElement {
  const context = useMenu("Content", "ContextMenu");
  return (
    <Portal container={container}>
      <Presence present={context.open || forceMount}>
        <MenuContentImpl side="right" align="start" sideOffset={2} {...props} ref={ref} />
      </Presence>
    </Portal>
  );
}

/**
 * A menu opened on an area: right-click, Shift+F10 or the Menu key from the keyboard, or a long
 * press on touch. Uses the same items as `Menu`.
 *
 * @example
 * <ContextMenu.Root>
 *   <ContextMenu.Trigger asChild><tr tabIndex={0}>…</tr></ContextMenu.Trigger>
 *   <ContextMenu.Content aria-label="invoice.pdf">
 *     <ContextMenu.Item shortcut="↵">Open</ContextMenu.Item>
 *   </ContextMenu.Content>
 * </ContextMenu.Root>
 */
export const ContextMenu: {
  Root: typeof ContextMenuRoot;
  Trigger: typeof ContextMenuTrigger;
  Content: typeof ContextMenuContent;
  Item: typeof MenuItem;
  CheckboxItem: typeof MenuCheckboxItem;
  RadioGroup: typeof MenuRadioGroup;
  RadioItem: typeof MenuRadioItem;
  Group: typeof MenuGroup;
  Label: typeof MenuLabel;
  Separator: typeof MenuSeparator;
  Shortcut: typeof MenuShortcut;
  Sub: typeof MenuSub;
  SubTrigger: typeof MenuSubTrigger;
  SubContent: typeof MenuSubContent;
} = {
  Root: ContextMenuRoot,
  Trigger: ContextMenuTrigger,
  Content: ContextMenuContent,
  Item: MenuItem,
  CheckboxItem: MenuCheckboxItem,
  RadioGroup: MenuRadioGroup,
  RadioItem: MenuRadioItem,
  Group: MenuGroup,
  Label: MenuLabel,
  Separator: MenuSeparator,
  Shortcut: MenuShortcut,
  Sub: MenuSub,
  SubTrigger: MenuSubTrigger,
  SubContent: MenuSubContent,
};
