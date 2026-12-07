"use client";

import {
  composeEventHandlers,
  DismissableLayer,
  FocusScope,
  type OutsideEvent,
  Portal,
  Presence,
  ScrollLock,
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
  useContext,
  useMemo,
  useState,
} from "react";
import { ArrowContext, FloatingArrow, type FloatingArrowProps } from "./internal/arrow.tsx";
import { cx } from "./internal/cx.ts";
import { type FloatingContentProps, useFloatingContent } from "./internal/floating.ts";
import { LayerProvider, useLayerZIndex } from "./internal/layer.tsx";
import { usePresentPart } from "./internal/use-present-part.ts";

interface PopoverContextValue {
  open: boolean;
  setOpen: (open: boolean) => void;
  modal: boolean;
  contentId: string;
  titleId: string;
  descriptionId: string;
  hasTitle: boolean;
  setHasTitle: (present: boolean) => void;
  hasDescription: boolean;
  setHasDescription: (present: boolean) => void;
  trigger: HTMLElement | null;
  setTrigger: (node: HTMLElement | null) => void;
  anchor: HTMLElement | null;
  setAnchor: (node: HTMLElement | null) => void;
}

const PopoverContext = createContext<PopoverContextValue | null>(null);

function usePopover(part: string): PopoverContextValue {
  const context = useContext(PopoverContext);
  if (context === null) throw new Error(`Popover.${part} must be rendered inside Popover.Root`);
  return context;
}

export interface PopoverRootProps {
  /** Controlled open state. */
  open?: boolean;
  /** Initial open state when uncontrolled. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /**
   * Modal popovers trap focus, lock scroll and block the page below until closed. Non-modal ones
   * (the default) close when focus or a click moves outside.
   */
  modal?: boolean;
  children?: ReactNode;
}

function PopoverRoot({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  modal = false,
  children,
}: PopoverRootProps): ReactElement {
  const [open, setOpen] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });
  const contentId = useId(undefined, "ts-popover");
  const [hasTitle, setHasTitle] = useState(false);
  const [hasDescription, setHasDescription] = useState(false);
  const [trigger, setTrigger] = useState<HTMLElement | null>(null);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const context = useMemo<PopoverContextValue>(
    () => ({
      open,
      setOpen,
      modal,
      contentId,
      titleId: `${contentId}-title`,
      descriptionId: `${contentId}-description`,
      hasTitle,
      setHasTitle,
      hasDescription,
      setHasDescription,
      trigger,
      setTrigger,
      anchor,
      setAnchor,
    }),
    [open, setOpen, modal, contentId, hasTitle, hasDescription, trigger, anchor],
  );
  return <PopoverContext.Provider value={context}>{children}</PopoverContext.Provider>;
}

export interface PopoverTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Render the child element (for example a `Button`) as the trigger. */
  asChild?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

/** Toggles the popover. Gets `aria-haspopup="dialog"`, `aria-expanded` and `data-state`. */
function PopoverTrigger({
  asChild = false,
  onClick,
  ref,
  ...props
}: PopoverTriggerProps): ReactElement {
  const context = usePopover("Trigger");
  const composedRef = useComposedRefs<HTMLButtonElement>(ref, context.setTrigger);
  const Component = asChild ? Slot : "button";
  return (
    <Component
      type={asChild ? undefined : "button"}
      aria-haspopup="dialog"
      aria-expanded={context.open}
      aria-controls={context.open ? context.contentId : undefined}
      data-state={context.open ? "open" : "closed"}
      {...props}
      ref={composedRef}
      onClick={composeEventHandlers(onClick, () => context.setOpen(!context.open))}
    />
  );
}

export interface PopoverAnchorProps extends HTMLAttributes<HTMLDivElement> {
  asChild?: boolean;
  ref?: Ref<HTMLDivElement>;
}

/** Positions the popover against this element instead of the trigger. */
function PopoverAnchor({ asChild = false, ref, ...props }: PopoverAnchorProps): ReactElement {
  const context = usePopover("Anchor");
  const composedRef = useComposedRefs<HTMLDivElement>(ref, context.setAnchor);
  const Component = asChild ? Slot : "div";
  return <Component {...props} ref={composedRef} />;
}

export interface PopoverContentProps extends HTMLAttributes<HTMLDivElement>, FloatingContentProps {
  /** Called when focus moves in on open. `preventDefault()` keeps the default from running. */
  onOpenAutoFocus?: (event: Event) => void;
  /** Called when focus returns to the trigger on close. */
  onCloseAutoFocus?: (event: Event) => void;
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  onPointerDownOutside?: (event: OutsideEvent<PointerEvent>) => void;
  onInteractOutside?: (event: OutsideEvent<PointerEvent | FocusEvent>) => void;
  /** Element to portal into. Defaults to `document.body`. */
  container?: Element | null;
  /** Keep the content mounted while closed, for example to animate it with JS. */
  forceMount?: boolean;
  ref?: Ref<HTMLDivElement>;
}

/** The floating panel: `role="dialog"`, portalled, positioned and animated through `data-state`. */
function PopoverContent({
  container,
  forceMount = false,
  ref,
  ...props
}: PopoverContentProps): ReactElement {
  const context = usePopover("Content");
  return (
    <Portal container={container}>
      <Presence present={context.open || forceMount}>
        <PopoverContentImpl {...props} ref={ref} />
      </Presence>
    </Portal>
  );
}

function PopoverContentImpl({
  side,
  align,
  sideOffset,
  alignOffset,
  avoidCollisions,
  collisionPadding,
  onOpenAutoFocus,
  onCloseAutoFocus,
  onEscapeKeyDown,
  onPointerDownOutside,
  onInteractOutside,
  className,
  style,
  ref,
  ...props
}: Omit<PopoverContentProps, "container" | "forceMount">): ReactElement {
  const context = usePopover("Content");
  const floating = useFloatingContent({
    open: context.open,
    anchor: context.anchor ?? context.trigger,
    side,
    align,
    sideOffset,
    alignOffset,
    avoidCollisions,
    collisionPadding,
  });
  const zIndex = useLayerZIndex("--ts-z-popover");
  const composedRef = useComposedRefs<HTMLDivElement>(ref, floating.setFloating);
  const isTrigger = (event: OutsideEvent<PointerEvent | FocusEvent>) =>
    context.trigger?.contains(event.detail.originalEvent.target as Node) ?? false;
  return (
    <ArrowContext.Provider value={{ ref: floating.arrowRef, style: floating.arrowStyle }}>
      <LayerProvider zIndex={zIndex}>
        {context.modal && context.open ? <ScrollLock /> : null}
        <FocusScope
          asChild
          trapped={context.modal && context.open}
          loop={context.modal}
          onMountAutoFocus={onOpenAutoFocus}
          onUnmountAutoFocus={onCloseAutoFocus}
        >
          <DismissableLayer
            role="dialog"
            id={context.contentId}
            aria-labelledby={context.hasTitle ? context.titleId : undefined}
            aria-describedby={context.hasDescription ? context.descriptionId : undefined}
            aria-modal={context.modal || undefined}
            className={cx("ts-popover", className)}
            data-state={context.open ? "open" : "closed"}
            data-side={floating.side}
            data-align={floating.align}
            data-reference-hidden={floating.referenceHidden ? "" : undefined}
            {...floating.scope}
            disableOutsidePointerEvents={context.modal && context.open}
            {...props}
            style={{ ...floating.style, "--ts-layer-z": zIndex, ...style } as CSSProperties}
            ref={composedRef}
            onEscapeKeyDown={onEscapeKeyDown}
            onPointerDownOutside={(event) => {
              onPointerDownOutside?.(event);
              if (isTrigger(event)) event.preventDefault();
            }}
            onInteractOutside={(event) => {
              onInteractOutside?.(event);
              if (event.type.endsWith("focusOutside") && (context.modal || isTrigger(event))) {
                event.preventDefault();
              }
            }}
            onDismiss={() => context.setOpen(false)}
          />
        </FocusScope>
      </LayerProvider>
    </ArrowContext.Provider>
  );
}

export interface PopoverArrowProps extends FloatingArrowProps {}

/** A small arrow pointing at the anchor. Follows the placement after flips and shifts. */
function PopoverArrow(props: PopoverArrowProps): ReactElement {
  return <FloatingArrow baseClassName="ts-popover-arrow" {...props} />;
}

export interface PopoverCloseProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

/** Closes the popover. */
function PopoverClose({ asChild = false, onClick, ...props }: PopoverCloseProps): ReactElement {
  const context = usePopover("Close");
  const Component = asChild ? Slot : "button";
  return (
    <Component
      type={asChild ? undefined : "button"}
      {...props}
      onClick={composeEventHandlers(onClick, () => context.setOpen(false))}
    />
  );
}

export interface PopoverTitleProps extends HTMLAttributes<HTMLHeadingElement> {
  ref?: Ref<HTMLHeadingElement>;
}

/** Names the popover dialog through `aria-labelledby`. */
function PopoverTitle({ className, ...props }: PopoverTitleProps): ReactElement {
  const context = usePopover("Title");
  usePresentPart(context.setHasTitle);
  return <h2 id={context.titleId} className={cx("ts-popover-title", className)} {...props} />;
}

export interface PopoverDescriptionProps extends HTMLAttributes<HTMLParagraphElement> {
  ref?: Ref<HTMLParagraphElement>;
}

/** Describes the popover dialog through `aria-describedby`. */
function PopoverDescription({ className, ...props }: PopoverDescriptionProps): ReactElement {
  const context = usePopover("Description");
  usePresentPart(context.setHasDescription);
  return (
    <p id={context.descriptionId} className={cx("ts-popover-description", className)} {...props} />
  );
}

/**
 * Interactive content in a floating panel opened by a click: 12 placements that flip and shift at
 * the viewport edges, an optional arrow, modal or non-modal behaviour and focus that moves in on
 * open and back to the trigger on close.
 *
 * @example
 * <Popover.Root>
 *   <Popover.Trigger asChild><Button>Share</Button></Popover.Trigger>
 *   <Popover.Content side="bottom">
 *     <Popover.Title>Share invoice</Popover.Title>
 *     <Popover.Arrow />
 *   </Popover.Content>
 * </Popover.Root>
 */
export const Popover: {
  Root: typeof PopoverRoot;
  Trigger: typeof PopoverTrigger;
  Anchor: typeof PopoverAnchor;
  Content: typeof PopoverContent;
  Arrow: typeof PopoverArrow;
  Close: typeof PopoverClose;
  Title: typeof PopoverTitle;
  Description: typeof PopoverDescription;
} = {
  Root: PopoverRoot,
  Trigger: PopoverTrigger,
  Anchor: PopoverAnchor,
  Content: PopoverContent,
  Arrow: PopoverArrow,
  Close: PopoverClose,
  Title: PopoverTitle,
  Description: PopoverDescription,
};
