"use client";

import {
  composeEventHandlers,
  DismissableLayer,
  Portal,
  Presence,
  Slot,
  useComposedRefs,
  useControllableState,
} from "@tesseraui/core";
import {
  type AnchorHTMLAttributes,
  type CSSProperties,
  createContext,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
  type Ref,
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

interface HoverCardContextValue {
  open: boolean;
  trigger: HTMLElement | null;
  setTrigger: (node: HTMLElement | null) => void;
  scheduleOpen: () => void;
  scheduleClose: () => void;
  cancel: () => void;
  close: () => void;
}

const HoverCardContext = createContext<HoverCardContextValue | null>(null);

function useHoverCard(part: string): HoverCardContextValue {
  const context = useContext(HoverCardContext);
  if (context === null) throw new Error(`HoverCard.${part} must be rendered inside HoverCard.Root`);
  return context;
}

export interface HoverCardRootProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Hover or focus time before the card opens, in ms. Defaults to 700. */
  openDelay?: number;
  /** Time before the card closes after the pointer leaves the trigger and the card. Defaults to 300. */
  closeDelay?: number;
  children?: ReactNode;
}

function HoverCardRoot({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  openDelay = 700,
  closeDelay = 300,
  children,
}: HoverCardRootProps): ReactElement {
  const [open, setOpen] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });
  const [trigger, setTrigger] = useState<HTMLElement | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const context = useMemo<HoverCardContextValue>(
    () => ({
      open,
      trigger,
      setTrigger,
      scheduleOpen: () => {
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setOpen(true), openDelay);
      },
      scheduleClose: () => {
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setOpen(false), closeDelay);
      },
      cancel: () => clearTimeout(timer.current),
      close: () => {
        clearTimeout(timer.current);
        setOpen(false);
      },
    }),
    [open, trigger, setOpen, openDelay, closeDelay],
  );
  return <HoverCardContext.Provider value={context}>{children}</HoverCardContext.Provider>;
}

export interface HoverCardTriggerProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  /** Render the child element as the trigger instead of a link. */
  asChild?: boolean;
  ref?: Ref<HTMLAnchorElement>;
}

/** Usually a link to the previewed object. It keeps working on click. */
function HoverCardTrigger({
  asChild = false,
  onPointerEnter,
  onPointerLeave,
  onFocus,
  onBlur,
  onTouchStart,
  ref,
  ...props
}: HoverCardTriggerProps): ReactElement {
  const context = useHoverCard("Trigger");
  const composedRef = useComposedRefs<HTMLAnchorElement>(ref, context.setTrigger);
  const Component = asChild ? Slot : "a";
  return (
    <Component
      data-state={context.open ? "open" : "closed"}
      {...props}
      ref={composedRef}
      onPointerEnter={composeEventHandlers(onPointerEnter, (event) => {
        if (event.pointerType !== "touch") context.scheduleOpen();
      })}
      onPointerLeave={composeEventHandlers(onPointerLeave, (event) => {
        if (event.pointerType !== "touch") context.scheduleClose();
      })}
      onFocus={composeEventHandlers(onFocus, context.scheduleOpen)}
      onBlur={composeEventHandlers(onBlur, context.scheduleClose)}
      onTouchStart={composeEventHandlers(onTouchStart, context.cancel)}
    />
  );
}

export interface HoverCardContentProps
  extends HTMLAttributes<HTMLDivElement>,
    FloatingContentProps {
  container?: Element | null;
  forceMount?: boolean;
  ref?: Ref<HTMLDivElement>;
}

/** The preview card. Stays open while the pointer is over it; Escape closes it. */
function HoverCardContent({
  container,
  forceMount = false,
  ref,
  ...props
}: HoverCardContentProps): ReactElement {
  const context = useHoverCard("Content");
  return (
    <Portal container={container}>
      <Presence present={context.open || forceMount}>
        <HoverCardContentImpl {...props} ref={ref} />
      </Presence>
    </Portal>
  );
}

function HoverCardContentImpl({
  side = "bottom",
  align = "start",
  sideOffset,
  alignOffset,
  avoidCollisions,
  collisionPadding,
  className,
  style,
  onPointerEnter,
  onPointerLeave,
  onFocus,
  ref,
  ...props
}: Omit<HoverCardContentProps, "container" | "forceMount">): ReactElement {
  const context = useHoverCard("Content");
  const floating = useFloatingContent({
    open: context.open,
    anchor: context.trigger,
    side,
    align,
    sideOffset,
    alignOffset,
    avoidCollisions,
    collisionPadding,
  });
  const zIndex = useLayerZIndex("--ts-z-popover");
  const composedRef = useComposedRefs<HTMLDivElement>(ref, floating.setFloating);
  return (
    <ArrowContext.Provider value={{ ref: floating.arrowRef, style: floating.arrowStyle }}>
      <LayerProvider zIndex={zIndex}>
        <DismissableLayer
          className={cx("ts-hover-card", className)}
          data-state={context.open ? "open" : "closed"}
          data-side={floating.side}
          data-align={floating.align}
          data-reference-hidden={floating.referenceHidden ? "" : undefined}
          {...floating.scope}
          {...props}
          style={{ ...floating.style, "--ts-layer-z": zIndex, ...style } as CSSProperties}
          ref={composedRef}
          onPointerEnter={composeEventHandlers(onPointerEnter, (event) => {
            if (event.pointerType !== "touch") context.cancel();
          })}
          onPointerLeave={composeEventHandlers(onPointerLeave, (event) => {
            if (event.pointerType !== "touch") context.scheduleClose();
          })}
          onFocus={composeEventHandlers(onFocus, context.cancel)}
          onFocusOutside={(event) => event.preventDefault()}
          onDismiss={context.close}
        />
      </LayerProvider>
    </ArrowContext.Provider>
  );
}

export interface HoverCardArrowProps extends FloatingArrowProps {}

function HoverCardArrow(props: HoverCardArrowProps): ReactElement {
  return <FloatingArrow baseClassName="ts-hover-card-arrow" {...props} />;
}

/**
 * A preview of a linked object (a user, an invoice) for sighted pointer users, opened after a
 * hover delay and kept open while the pointer moves into it. Keep everything in it reachable
 * another way too: the trigger link still works on click.
 *
 * @example
 * <HoverCard.Root>
 *   <HoverCard.Trigger href="/users/ola">Ola Nowak</HoverCard.Trigger>
 *   <HoverCard.Content>…</HoverCard.Content>
 * </HoverCard.Root>
 */
export const HoverCard: {
  Root: typeof HoverCardRoot;
  Trigger: typeof HoverCardTrigger;
  Content: typeof HoverCardContent;
  Arrow: typeof HoverCardArrow;
} = {
  Root: HoverCardRoot,
  Trigger: HoverCardTrigger,
  Content: HoverCardContent,
  Arrow: HoverCardArrow,
};
