"use client";

import {
  composeEventHandlers,
  DismissableLayer,
  FocusScope,
  getTabbables,
  hideOthers,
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
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { cx } from "./cx.ts";
import { LayerProvider, useLayerZIndex } from "./layer.tsx";
import { usePresentPart } from "./use-present-part.ts";

interface DialogContextValue {
  component: string;
  open: boolean;
  setOpen: (open: boolean) => void;
  contentId: string;
  titleId: string;
  descriptionId: string;
  hasDescription: boolean;
  setHasDescription: (present: boolean) => void;
}

const DialogContext = createContext<DialogContextValue | null>(null);

export function useDialog(part: string, component: string): DialogContextValue {
  const context = useContext(DialogContext);
  if (context === null)
    throw new Error(`${component}.${part} must be rendered inside ${component}.Root`);
  return context;
}

export interface DialogRootProps {
  /** Controlled open state. */
  open?: boolean;
  /** Initial open state when uncontrolled. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: ReactNode;
}

export function DialogRoot({
  component,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  children,
}: DialogRootProps & { component: string }): ReactElement {
  const [open, setOpen] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });
  const contentId = useId(undefined, "ts-dialog");
  const [hasDescription, setHasDescription] = useState(false);
  const context = useMemo<DialogContextValue>(
    () => ({
      component,
      open,
      setOpen,
      contentId,
      titleId: `${contentId}-title`,
      descriptionId: `${contentId}-description`,
      hasDescription,
      setHasDescription,
    }),
    [component, open, setOpen, contentId, hasDescription],
  );
  return <DialogContext.Provider value={context}>{children}</DialogContext.Provider>;
}

export interface DialogTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Render the child element (for example a `Button`) as the trigger. */
  asChild?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

export function DialogTrigger({
  component,
  asChild = false,
  onClick,
  ...props
}: DialogTriggerProps & { component: string }): ReactElement {
  const context = useDialog("Trigger", component);
  const Component = asChild ? Slot : "button";
  return (
    <Component
      type={asChild ? undefined : "button"}
      aria-haspopup="dialog"
      aria-expanded={context.open}
      aria-controls={context.open ? context.contentId : undefined}
      data-state={context.open ? "open" : "closed"}
      {...props}
      onClick={composeEventHandlers(onClick, () => context.setOpen(true))}
    />
  );
}

export interface DialogCloseProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

export function DialogClose({
  component,
  asChild = false,
  onClick,
  ...props
}: DialogCloseProps & { component: string }): ReactElement {
  const context = useDialog("Close", component);
  const Component = asChild ? Slot : "button";
  return (
    <Component
      type={asChild ? undefined : "button"}
      {...props}
      onClick={composeEventHandlers(onClick, () => context.setOpen(false))}
    />
  );
}

export interface DialogTitleProps extends HTMLAttributes<HTMLHeadingElement> {
  ref?: Ref<HTMLHeadingElement>;
}

export function DialogTitle({
  component,
  baseClassName,
  className,
  ...props
}: DialogTitleProps & { component: string; baseClassName: string }): ReactElement {
  const context = useDialog("Title", component);
  return <h2 id={context.titleId} className={cx(baseClassName, className)} {...props} />;
}

export interface DialogDescriptionProps extends HTMLAttributes<HTMLParagraphElement> {
  ref?: Ref<HTMLParagraphElement>;
}

export function DialogDescription({
  component,
  baseClassName,
  className,
  ...props
}: DialogDescriptionProps & { component: string; baseClassName: string }): ReactElement {
  const context = useDialog("Description", component);
  usePresentPart(context.setHasDescription);
  return <p id={context.descriptionId} className={cx(baseClassName, className)} {...props} />;
}

export interface DialogContentProps extends Omit<HTMLAttributes<HTMLDivElement>, "role"> {
  /** Called when focus moves in on open. `preventDefault()` to focus something else yourself. */
  onOpenAutoFocus?: (event: Event) => void;
  /** Called when focus returns to the trigger on close. */
  onCloseAutoFocus?: (event: Event) => void;
  /** Called on Escape. `preventDefault()` keeps the dialog open. */
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  /** Called on a pointer down outside, such as on the scrim. `preventDefault()` keeps it open. */
  onPointerDownOutside?: (event: OutsideEvent<PointerEvent>) => void;
  /** Element to portal into. Defaults to `document.body`. */
  container?: Element | null;
  /** Keep the dialog mounted while closed, for example to animate it with JS. */
  forceMount?: boolean;
  /** Class of the fixed layer that holds the scrim and the panel. */
  overlayClassName?: string;
  ref?: Ref<HTMLDivElement>;
}

function firstTabbableOutsideHeader(panel: HTMLElement): HTMLElement | null {
  return (
    getTabbables(panel).find((element) => element.closest(".ts-dialog-header") === null) ?? null
  );
}

interface DialogContentBaseProps extends DialogContentProps {
  component: string;
  role: "dialog" | "alertdialog";
  baseClassName: string;
  kind: string;
  dismissOnOutside?: boolean;
  initialFocus?: (content: HTMLElement) => HTMLElement | null;
  before?: ReactNode;
  overlayProps?: Record<string, string | undefined>;
}

/** Portal, scrim, scroll lock, focus trap and dismissal shared by Modal, AlertDialog and Drawer. */
export function DialogContentBase({
  container,
  forceMount = false,
  ref,
  ...props
}: DialogContentBaseProps): ReactElement {
  const context = useDialog("Content", props.component);
  return (
    <Portal container={container}>
      <Presence present={context.open || forceMount}>
        <DialogLayer {...props} contentRef={ref} />
      </Presence>
    </Portal>
  );
}

function DialogLayer({
  component,
  role,
  baseClassName,
  kind,
  dismissOnOutside = true,
  initialFocus = firstTabbableOutsideHeader,
  before,
  overlayProps,
  overlayClassName,
  onOpenAutoFocus,
  onCloseAutoFocus,
  onEscapeKeyDown,
  onPointerDownOutside,
  className,
  children,
  contentRef,
  ref,
  ...props
}: Omit<DialogContentBaseProps, "container" | "forceMount"> & {
  contentRef?: Ref<HTMLDivElement> | undefined;
}): ReactElement {
  const context = useDialog("Content", component);
  const zIndex = useLayerZIndex("--ts-z-overlay");
  const panelRef = useRef<HTMLDivElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const composedOverlayRef = useComposedRefs<HTMLDivElement>(overlayRef, ref);
  const composedPanelRef = useComposedRefs<HTMLDivElement>(panelRef, contentRef);
  const state = context.open ? "open" : "closed";
  useEffect(() => {
    if (!context.open || overlayRef.current === null) return;
    return hideOthers(overlayRef.current);
  }, [context.open]);
  return (
    <div
      ref={composedOverlayRef}
      className={cx("ts-dialog-overlay", overlayClassName)}
      data-kind={kind}
      data-state={state}
      style={{ "--ts-layer-z": zIndex } as CSSProperties}
      {...overlayProps}
    >
      <ScrollLock enabled={context.open} />
      <div className="ts-dialog-scrim" data-state={state} aria-hidden="true" />
      <LayerProvider zIndex={zIndex}>
        <FocusScope
          asChild
          trapped={context.open}
          loop
          onMountAutoFocus={(event) => {
            onOpenAutoFocus?.(event);
            if (event.defaultPrevented || panelRef.current === null) return;
            const target = initialFocus?.(panelRef.current);
            if (target) {
              event.preventDefault();
              target.focus({ preventScroll: true });
            }
          }}
          onUnmountAutoFocus={onCloseAutoFocus}
        >
          <DismissableLayer
            role={role}
            id={context.contentId}
            aria-modal="true"
            aria-labelledby={context.titleId}
            aria-describedby={context.hasDescription ? context.descriptionId : undefined}
            className={cx(baseClassName, className)}
            data-state={state}
            disableOutsidePointerEvents={context.open}
            {...props}
            ref={composedPanelRef}
            onEscapeKeyDown={onEscapeKeyDown}
            onPointerDownOutside={(event) => {
              onPointerDownOutside?.(event);
              if (!dismissOnOutside) event.preventDefault();
            }}
            onFocusOutside={(event) => event.preventDefault()}
            onDismiss={() => context.setOpen(false)}
          >
            {before}
            {children}
          </DismissableLayer>
        </FocusScope>
      </LayerProvider>
    </div>
  );
}
