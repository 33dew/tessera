"use client";

import {
  composeEventHandlers,
  DismissableLayer,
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
  type ReactElement,
  type ReactNode,
  type Ref,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { ArrowContext, FloatingArrow, type FloatingArrowProps } from "./internal/arrow.tsx";
import { cx } from "./internal/cx.ts";
import { type FloatingContentProps, useFloatingContent } from "./internal/floating.ts";
import { LayerProvider, useLayerZIndex } from "./internal/layer.tsx";

interface TooltipProviderValue {
  delayDuration: number;
  skipDelayDuration: number;
  /** Whether a tooltip closed recently enough that the next one opens without a delay. */
  isSkipping: () => boolean;
  /** Registers the open tooltip, closing the previous one. */
  onOpen: (close: () => void) => void;
  onClose: (close: () => void) => void;
}

function createProviderValue(delayDuration: number, skipDelayDuration: number) {
  let closedAt = Number.NEGATIVE_INFINITY;
  let current: (() => void) | null = null;
  return {
    delayDuration,
    skipDelayDuration,
    isSkipping: () => current !== null || performance.now() - closedAt < skipDelayDuration,
    onOpen: (close: () => void) => {
      if (current !== null && current !== close) current();
      current = close;
    },
    onClose: (close: () => void) => {
      if (current !== close) return;
      current = null;
      closedAt = performance.now();
    },
  } satisfies TooltipProviderValue;
}

const defaultProvider = createProviderValue(500, 300);
const TooltipProviderContext = createContext<TooltipProviderValue>(defaultProvider);

export interface TooltipProviderProps {
  /** Hover time before a tooltip opens, in ms. Focus opens it at once. Defaults to 500. */
  delayDuration?: number;
  /**
   * After a tooltip closes, others open without a delay for this long, so moving between
   * neighbouring triggers feels instant. Defaults to 300.
   */
  skipDelayDuration?: number;
  children?: ReactNode;
}

/** Shares the open delay and the skip delay between all tooltips inside it. */
function TooltipProvider({
  delayDuration = 500,
  skipDelayDuration = 300,
  children,
}: TooltipProviderProps): ReactElement {
  const value = useMemo(
    () => createProviderValue(delayDuration, skipDelayDuration),
    [delayDuration, skipDelayDuration],
  );
  return (
    <TooltipProviderContext.Provider value={value}>{children}</TooltipProviderContext.Provider>
  );
}

interface TooltipContextValue {
  open: boolean;
  contentId: string;
  trigger: HTMLElement | null;
  setTrigger: (node: HTMLElement | null) => void;
  describe: boolean;
  openNow: () => void;
  openDelayed: () => void;
  close: () => void;
  closeSoon: () => void;
  cancelClose: () => void;
}

const TooltipContext = createContext<TooltipContextValue | null>(null);

function useTooltip(part: string): TooltipContextValue {
  const context = useContext(TooltipContext);
  if (context === null) throw new Error(`Tooltip.${part} must be rendered inside Tooltip.Root`);
  return context;
}

export interface TooltipRootProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Overrides the provider's hover delay for this tooltip. */
  delayDuration?: number;
  /**
   * Link the tooltip to its trigger with `aria-describedby`. Turn off when the tooltip repeats the
   * trigger's accessible name, as on icon buttons. Defaults to `true`.
   */
  describe?: boolean;
  /** Never open, for example while the trigger's own state makes the tooltip redundant. */
  disabled?: boolean;
  children?: ReactNode;
}

function TooltipRoot({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  delayDuration,
  describe = true,
  disabled = false,
  children,
}: TooltipRootProps): ReactElement {
  const provider = useContext(TooltipProviderContext);
  const [open, setOpen] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });
  const contentId = useId(undefined, "ts-tooltip");
  const [trigger, setTrigger] = useState<HTMLElement | null>(null);
  const openTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const close = useCallback(() => {
    clearTimeout(openTimer.current);
    clearTimeout(closeTimer.current);
    setOpen(false);
  }, [setOpen]);

  useEffect(() => {
    if (open) provider.onOpen(close);
    else provider.onClose(close);
  }, [open, provider, close]);

  useEffect(
    () => () => {
      clearTimeout(openTimer.current);
      clearTimeout(closeTimer.current);
      provider.onClose(close);
    },
    [provider, close],
  );

  const context = useMemo<TooltipContextValue>(() => {
    const openNow = () => {
      if (disabled) return;
      clearTimeout(openTimer.current);
      clearTimeout(closeTimer.current);
      setOpen(true);
    };
    return {
      open: open && !disabled,
      contentId,
      trigger,
      setTrigger,
      describe,
      openNow,
      openDelayed: () => {
        if (disabled) return;
        clearTimeout(closeTimer.current);
        if (provider.isSkipping()) {
          openNow();
          return;
        }
        clearTimeout(openTimer.current);
        openTimer.current = setTimeout(openNow, delayDuration ?? provider.delayDuration);
      },
      close,
      closeSoon: () => {
        clearTimeout(openTimer.current);
        clearTimeout(closeTimer.current);
        closeTimer.current = setTimeout(close, 100);
      },
      cancelClose: () => clearTimeout(closeTimer.current),
    };
  }, [open, disabled, contentId, trigger, describe, setOpen, provider, delayDuration, close]);

  return <TooltipContext.Provider value={context}>{children}</TooltipContext.Provider>;
}

function isFocusVisible(element: Element): boolean {
  try {
    return element.matches(":focus-visible");
  } catch {
    return true;
  }
}

export interface TooltipTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Render the child element as the trigger. It must be focusable. */
  asChild?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

/**
 * Opens the tooltip after the hover delay, or at once on keyboard focus. A click or Escape closes
 * it. While open the trigger is described by the tooltip.
 */
function TooltipTrigger({
  asChild = false,
  onPointerEnter,
  onPointerLeave,
  onPointerDown,
  onFocus,
  onBlur,
  ref,
  ...props
}: TooltipTriggerProps): ReactElement {
  const context = useTooltip("Trigger");
  const composedRef = useComposedRefs<HTMLButtonElement>(ref, context.setTrigger);
  const pressed = useRef(false);
  const Component = asChild ? Slot : "button";
  return (
    <Component
      type={asChild ? undefined : "button"}
      aria-describedby={context.open && context.describe ? context.contentId : undefined}
      data-state={context.open ? "open" : "closed"}
      {...props}
      ref={composedRef}
      onPointerEnter={composeEventHandlers(onPointerEnter, (event) => {
        if (event.pointerType === "touch" || pressed.current) return;
        context.openDelayed();
      })}
      onPointerLeave={composeEventHandlers(onPointerLeave, () => {
        pressed.current = false;
        context.closeSoon();
      })}
      onPointerDown={composeEventHandlers(onPointerDown, () => {
        pressed.current = true;
        context.close();
      })}
      onFocus={composeEventHandlers(onFocus, (event) => {
        if (!pressed.current && isFocusVisible(event.currentTarget)) context.openNow();
      })}
      onBlur={composeEventHandlers(onBlur, () => {
        pressed.current = false;
        context.close();
      })}
    />
  );
}

export interface TooltipContentProps extends HTMLAttributes<HTMLDivElement>, FloatingContentProps {
  container?: Element | null;
  forceMount?: boolean;
  ref?: Ref<HTMLDivElement>;
}

/** The tooltip bubble: `role="tooltip"`, never focusable, closes on Escape. */
function TooltipContent({
  container,
  forceMount = false,
  ref,
  ...props
}: TooltipContentProps): ReactElement {
  const context = useTooltip("Content");
  return (
    <Portal container={container}>
      <Presence present={context.open || forceMount}>
        <TooltipContentImpl {...props} ref={ref} />
      </Presence>
    </Portal>
  );
}

function TooltipContentImpl({
  side = "top",
  align,
  sideOffset = 6,
  alignOffset,
  avoidCollisions,
  collisionPadding,
  className,
  style,
  onPointerEnter,
  onPointerLeave,
  ref,
  ...props
}: Omit<TooltipContentProps, "container" | "forceMount">): ReactElement {
  const context = useTooltip("Content");
  const floating = useFloatingContent({
    open: context.open,
    anchor: context.trigger,
    side,
    align,
    sideOffset,
    alignOffset,
    avoidCollisions,
    collisionPadding,
    arrowPadding: 6,
  });
  const zIndex = useLayerZIndex("--ts-z-tooltip");
  const composedRef = useComposedRefs<HTMLDivElement>(ref, floating.setFloating);
  return (
    <ArrowContext.Provider value={{ ref: floating.arrowRef, style: floating.arrowStyle }}>
      <LayerProvider zIndex={zIndex}>
        <DismissableLayer
          role="tooltip"
          id={context.contentId}
          className={cx("ts-tooltip", className)}
          data-state={context.open ? "open" : "closed"}
          data-side={floating.side}
          data-align={floating.align}
          data-reference-hidden={floating.referenceHidden ? "" : undefined}
          {...floating.scope}
          {...props}
          style={{ ...floating.style, "--ts-layer-z": zIndex, ...style } as CSSProperties}
          ref={composedRef}
          onPointerEnter={composeEventHandlers(onPointerEnter, context.cancelClose)}
          onPointerLeave={composeEventHandlers(onPointerLeave, context.closeSoon)}
          onPointerDownOutside={(event) => {
            if (context.trigger?.contains(event.detail.originalEvent.target as Node)) {
              event.preventDefault();
            }
          }}
          onFocusOutside={(event) => event.preventDefault()}
          onDismiss={context.close}
        />
      </LayerProvider>
    </ArrowContext.Provider>
  );
}

export interface TooltipArrowProps extends FloatingArrowProps {}

function TooltipArrow(props: TooltipArrowProps): ReactElement {
  return <FloatingArrow baseClassName="ts-tooltip-arrow" {...props} />;
}

export interface TooltipProps
  extends Omit<TooltipRootProps, "children">,
    Pick<FloatingContentProps, "side" | "align" | "sideOffset"> {
  /** The tooltip text. Keep it short; tooltips never hold interactive content. */
  content: ReactNode;
  /** A keyboard shortcut shown after the text, such as `⌘D`. */
  shortcut?: ReactNode;
  /** The trigger. It must be a single focusable element that accepts a ref. */
  children: ReactElement;
  className?: string;
}

function TooltipComposed({
  content,
  shortcut,
  side,
  align,
  sideOffset,
  className,
  children,
  ...rootProps
}: TooltipProps): ReactElement {
  return (
    <TooltipRoot {...rootProps}>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side={side} align={align} sideOffset={sideOffset} className={className}>
        <span className="ts-tooltip-text">{content}</span>
        {shortcut !== undefined ? <kbd className="ts-tooltip-kbd">{shortcut}</kbd> : null}
        <TooltipArrow />
      </TooltipContent>
    </TooltipRoot>
  );
}

/**
 * A short label for a control, shown on hover after a delay and at once on keyboard focus. It is
 * never interactive and never the only way to get the information. `Tooltip.Provider` shares the
 * delay, so moving between neighbouring triggers opens the next tooltip instantly.
 *
 * @example
 * <Tooltip content="Duplicate order" shortcut="⌘D">
 *   <IconButton aria-label="Duplicate order"><CopyIcon /></IconButton>
 * </Tooltip>
 */
export const Tooltip: typeof TooltipComposed & {
  Provider: typeof TooltipProvider;
  Root: typeof TooltipRoot;
  Trigger: typeof TooltipTrigger;
  Content: typeof TooltipContent;
  Arrow: typeof TooltipArrow;
} = Object.assign(TooltipComposed, {
  Provider: TooltipProvider,
  Root: TooltipRoot,
  Trigger: TooltipTrigger,
  Content: TooltipContent,
  Arrow: TooltipArrow,
});
