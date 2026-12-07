"use client";

import {
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  useRef,
  useState,
} from "react";
import { cx, flag } from "./internal/cx.ts";
import {
  DialogClose,
  type DialogCloseProps,
  DialogContentBase,
  type DialogContentProps,
  DialogDescription,
  type DialogDescriptionProps,
  DialogRoot,
  type DialogRootProps,
  DialogTitle,
  type DialogTitleProps,
  DialogTrigger,
  type DialogTriggerProps,
  useDialog,
} from "./internal/dialog.tsx";
import { DialogBody } from "./internal/dialog-body.tsx";
import { belowBreakpoint, useMediaQuery } from "./internal/use-media-query.ts";
import { DialogCloseButton, type ModalCloseButtonProps } from "./modal.tsx";

const NAME = "Drawer";

export type DrawerSide = "top" | "right" | "bottom" | "left";
export type DrawerSize = "sm" | "md" | "lg";
export type DrawerRootProps = DialogRootProps;
export type DrawerTriggerProps = DialogTriggerProps;
export type DrawerCloseProps = DialogCloseProps;
export type DrawerTitleProps = DialogTitleProps;
export type DrawerDescriptionProps = DialogDescriptionProps;

export interface DrawerContentProps extends DialogContentProps {
  /** Edge the drawer slides in from. Defaults to `right`. */
  side?: DrawerSide;
  /** Width of side drawers: `sm` 360px, `md` 440px, `lg` 560px. */
  size?: DrawerSize;
  /**
   * Open as a bottom sheet with a drag handle: `auto` (default) below the `md` breakpoint,
   * `always` or `never`.
   */
  sheet?: "auto" | "always" | "never";
  /** Heights the sheet snaps to, as fractions of the viewport. Defaults to `[0.5, 0.9]`. */
  snapPoints?: readonly number[];
  /** Accessible name of the sheet's drag handle. */
  handleLabel?: string;
}

function DrawerRoot(props: DrawerRootProps): ReactElement {
  return <DialogRoot component={NAME} {...props} />;
}

function DrawerTrigger(props: DrawerTriggerProps): ReactElement {
  return <DialogTrigger component={NAME} {...props} />;
}

function DrawerClose(props: DrawerCloseProps): ReactElement {
  return <DialogClose component={NAME} {...props} />;
}

interface Drag {
  pointerId: number;
  startY: number;
  startTime: number;
  height: number;
  moved: boolean;
}

function SheetHandle({
  label,
  snap,
  snapCount,
  onSnap,
  onDrag,
  onRelease,
}: {
  label: string;
  snap: number;
  snapCount: number;
  onSnap: (index: number) => void;
  onDrag: (offset: number) => void;
  onRelease: (offset: number, velocity: number) => void;
}): ReactElement {
  const drag = useRef<Drag | null>(null);
  const suppressClick = useRef(false);
  const finish = (event: PointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    if (current === null || current.pointerId !== event.pointerId) return;
    drag.current = null;
    const offset = event.clientY - current.startY;
    const elapsed = Math.max(1, performance.now() - current.startTime);
    suppressClick.current = current.moved;
    onRelease(offset, offset / elapsed);
  };
  return (
    <div
      className="ts-drawer-handle-area"
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        const panel = event.currentTarget.closest<HTMLElement>(".ts-drawer");
        event.currentTarget.setPointerCapture?.(event.pointerId);
        drag.current = {
          pointerId: event.pointerId,
          startY: event.clientY,
          startTime: performance.now(),
          height: panel?.getBoundingClientRect().height ?? 0,
          moved: false,
        };
      }}
      onPointerMove={(event) => {
        const current = drag.current;
        if (current === null || current.pointerId !== event.pointerId) return;
        const offset = event.clientY - current.startY;
        if (Math.abs(offset) > 4) current.moved = true;
        onDrag(Math.max(0, offset));
      }}
      onPointerUp={finish}
      onPointerCancel={finish}
    >
      <button
        type="button"
        className="ts-drawer-handle"
        aria-label={label}
        aria-keyshortcuts="ArrowUp ArrowDown"
        onClick={() => {
          if (suppressClick.current) {
            suppressClick.current = false;
            return;
          }
          onSnap(snap === snapCount - 1 ? 0 : snapCount - 1);
        }}
        onKeyDown={(event: KeyboardEvent<HTMLButtonElement>) => {
          if (event.key === "ArrowUp" && snap < snapCount - 1) {
            event.preventDefault();
            onSnap(snap + 1);
          } else if (event.key === "ArrowDown" && snap > 0) {
            event.preventDefault();
            onSnap(snap - 1);
          }
        }}
      >
        <span className="ts-drawer-handle-bar" aria-hidden="true" />
      </button>
    </div>
  );
}

/**
 * The drawer panel on a scrim. Side drawers slide from any edge; on narrow screens it becomes a
 * bottom sheet whose handle drags between snap points and down to close.
 */
function DrawerContent({
  side = "right",
  size = "md",
  sheet = "auto",
  snapPoints = [0.5, 0.9],
  handleLabel = "Resize sheet",
  style,
  ...props
}: DrawerContentProps): ReactElement {
  const context = useDialog("Content", NAME);
  const [query] = useState(() => belowBreakpoint("--ts-bp-md", "768px"));
  const narrow = useMediaQuery(sheet === "auto" ? query : null);
  const isSheet = sheet === "always" || (sheet === "auto" && narrow);
  const lastSnap = Math.max(0, snapPoints.length - 1);
  const [snap, setSnap] = useState(lastSnap);
  const [dragOffset, setDragOffset] = useState<number | null>(null);
  const placedSide = isSheet ? "bottom" : side;

  const release = (offset: number, velocity: number) => {
    setDragOffset(null);
    const fling = velocity > 0.6 && offset > 20;
    if (offset < -40) {
      setSnap(Math.min(snap + 1, lastSnap));
    } else if (offset > 40 || fling) {
      if (snap > 0 && !fling) setSnap(snap - 1);
      else context.setOpen(false);
    }
  };

  return (
    <DialogContentBase
      component={NAME}
      role="dialog"
      kind="drawer"
      baseClassName="ts-drawer"
      data-side={placedSide}
      data-size={size}
      data-sheet={flag(isSheet)}
      data-dragging={flag(dragOffset !== null)}
      overlayProps={{ "data-side": placedSide }}
      style={
        {
          ...style,
          "--ts-sheet-snap": String(snapPoints[snap] ?? 0.9),
          "--ts-sheet-drag": `${dragOffset ?? 0}px`,
        } as CSSProperties
      }
      before={
        isSheet ? (
          <SheetHandle
            label={handleLabel}
            snap={snap}
            snapCount={snapPoints.length}
            onSnap={setSnap}
            onDrag={setDragOffset}
            onRelease={release}
          />
        ) : null
      }
      {...props}
    />
  );
}

function DrawerTitle(props: DrawerTitleProps): ReactElement {
  return <DialogTitle component={NAME} baseClassName="ts-dialog-title" {...props} />;
}

function DrawerDescription(props: DrawerDescriptionProps): ReactElement {
  return <DialogDescription component={NAME} baseClassName="ts-dialog-description" {...props} />;
}

export interface DrawerSectionProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement>;
}

function DrawerHeader({ className, ...props }: DrawerSectionProps): ReactElement {
  return <div className={cx("ts-dialog-header", "ts-drawer-header", className)} {...props} />;
}

function DrawerBody({ className, ...props }: DrawerSectionProps): ReactElement {
  return <DialogBody className={cx("ts-dialog-body", "ts-drawer-body", className)} {...props} />;
}

function DrawerFooter({ className, ...props }: DrawerSectionProps): ReactElement {
  return <div className={cx("ts-dialog-footer", "ts-drawer-footer", className)} {...props} />;
}

function DrawerCloseButton(props: ModalCloseButtonProps): ReactElement {
  return <DialogCloseButton component={NAME} {...props} />;
}

export interface DrawerProps
  extends DrawerRootProps,
    Omit<DrawerContentProps, "title" | "children"> {
  title: ReactNode;
  description?: ReactNode;
  trigger?: ReactElement;
  children?: ReactNode;
  footer?: ReactNode;
  /** Accessible name of the × button. Pass `null` to hide it. */
  closeLabel?: string | null;
  /** Extra controls in the header, before the × button. */
  actions?: ReactNode;
}

function DrawerComposed({
  open,
  defaultOpen,
  onOpenChange,
  title,
  description,
  trigger,
  children,
  footer,
  actions,
  closeLabel = "Close",
  ...contentProps
}: DrawerProps): ReactElement {
  return (
    <DrawerRoot open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
      {trigger !== undefined ? <DrawerTrigger asChild>{trigger}</DrawerTrigger> : null}
      <DrawerContent {...contentProps}>
        <DrawerHeader>
          <div className="ts-dialog-heading">
            <DrawerTitle>{title}</DrawerTitle>
            {description !== undefined ? (
              <DrawerDescription>{description}</DrawerDescription>
            ) : null}
          </div>
          <div className="ts-dialog-actions">
            {actions}
            {closeLabel !== null ? <DrawerCloseButton label={closeLabel} /> : null}
          </div>
        </DrawerHeader>
        {children !== undefined ? <DrawerBody>{children}</DrawerBody> : null}
        {footer !== undefined ? <DrawerFooter>{footer}</DrawerFooter> : null}
      </DrawerContent>
    </DrawerRoot>
  );
}

/**
 * A panel that slides in from an edge and keeps the page in view, for details and filters. Below
 * the `md` breakpoint it opens as a bottom sheet with a handle that snaps to 50% and 90% of the
 * viewport and drags down to close.
 *
 * @example
 * <Drawer title="Order #10492" trigger={<Button>Details</Button>} footer={…}>
 *   …
 * </Drawer>
 */
export const Drawer: typeof DrawerComposed & {
  Root: typeof DrawerRoot;
  Trigger: typeof DrawerTrigger;
  Content: typeof DrawerContent;
  Header: typeof DrawerHeader;
  Title: typeof DrawerTitle;
  Description: typeof DrawerDescription;
  Body: typeof DrawerBody;
  Footer: typeof DrawerFooter;
  Close: typeof DrawerClose;
  CloseButton: typeof DrawerCloseButton;
} = Object.assign(DrawerComposed, {
  Root: DrawerRoot,
  Trigger: DrawerTrigger,
  Content: DrawerContent,
  Header: DrawerHeader,
  Title: DrawerTitle,
  Description: DrawerDescription,
  Body: DrawerBody,
  Footer: DrawerFooter,
  Close: DrawerClose,
  CloseButton: DrawerCloseButton,
});
