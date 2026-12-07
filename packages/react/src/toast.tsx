"use client";

import { Portal, useCallbackRef, useIsomorphicLayoutEffect, usePresence } from "@tesseraui/core";
import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Button } from "./button.tsx";
import { cx, flag } from "./internal/cx.ts";
import { Icon } from "./internal/icons.tsx";
import { Spinner } from "./spinner.tsx";
import {
  defaultToaster,
  type Toaster,
  type ToastRecord,
  type ToastVariant,
} from "./toast-store.ts";

export type ToastPlacement = "bottom-right" | "bottom-left" | "bottom-center";

export interface ToastProviderProps {
  /** The store to render. Defaults to the one behind `toast()`. */
  toaster?: Toaster;
  /** How many toasts are visible at once; older ones wait in a queue. Defaults to 3. */
  limit?: number;
  /** Default time on screen in ms. Defaults to 5000. */
  duration?: number;
  /** Keys that move focus to the notifications region. Defaults to `["F8"]`. */
  hotkey?: readonly string[];
  /** Name of the region; the hotkey is appended, as in “Notifications (F8)”. */
  label?: string;
  placement?: ToastPlacement;
  /** Accessible name of each toast's × button. */
  dismissLabel?: string;
  /** Label of the Undo button. */
  undoLabel?: string;
  className?: string;
  /** Element to portal the region into. Defaults to `document.body`. */
  container?: Element | null;
  /** Your app. */
  children?: ReactNode;
}

const PEEK = 10;
const GAP = 8;

function defaultDuration(toast: ToastRecord, base: number): number {
  if (toast.duration !== undefined) return toast.duration;
  if (toast.variant === "error" || toast.variant === "loading") return Number.POSITIVE_INFINITY;
  if (toast.action !== undefined) return 8000;
  return base;
}

const variantIcons: Partial<Record<ToastVariant, ReactNode>> = {
  success: <Icon name="checkCircle" />,
  error: <Icon name="xCircle" />,
  warning: <Icon name="alert" />,
  info: <Icon name="info" />,
  loading: <Spinner />,
};

function useDocumentHidden(): boolean {
  return useSyncExternalStore(
    (listener) => {
      document.addEventListener("visibilitychange", listener);
      return () => document.removeEventListener("visibilitychange", listener);
    },
    () => document.visibilityState === "hidden",
    () => false,
  );
}

/**
 * Renders toasts from `toast()` in a labelled region with polite and assertive live regions,
 * newest in front, a visible limit with a queue, pause on hover, focus and hidden tab, swipe to
 * dismiss and a hotkey (F8) that moves focus into the region.
 *
 * @example
 * <ToastProvider>
 *   <App />
 * </ToastProvider>
 */
export function ToastProvider({
  toaster = defaultToaster,
  limit = 3,
  duration = 5000,
  hotkey = ["F8"],
  label = "Notifications",
  placement = "bottom-right",
  dismissLabel = "Dismiss notification",
  undoLabel = "Undo",
  className,
  container,
  children,
}: ToastProviderProps): ReactElement {
  const toasts = useSyncExternalStore(toaster.subscribe, toaster.getSnapshot, toaster.getSnapshot);
  const listRef = useRef<HTMLOListElement | null>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const hidden = useDocumentHidden();
  const [heights, setHeights] = useState<Record<string, number>>({});
  const returnFocus = useRef<HTMLElement | null>(null);

  const ordered = useMemo(() => [...toasts].reverse(), [toasts]);
  const visible = ordered.slice(0, limit);
  const queued = Math.max(0, ordered.filter((toast) => !toast.dismissed).length - limit);
  const expanded = hovered || focused;
  const paused = expanded || hidden;

  const hotkeyLabel = hotkey.join("+");
  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (hotkey.length === 0 || !hotkey.every((key) => event.key === key || event.code === key))
        return;
      const list = listRef.current;
      if (list === null || list.childElementCount === 0) return;
      event.preventDefault();
      if (!list.contains(document.activeElement)) {
        returnFocus.current = document.activeElement as HTMLElement | null;
      }
      list.focus();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [hotkey]);

  useEffect(() => {
    if (visible.length > 0 || !focused) return;
    returnFocus.current?.focus();
    returnFocus.current = null;
    setFocused(false);
  }, [visible.length, focused]);

  const offsets: number[] = [];
  let total = 0;
  visible.forEach((toast, index) => {
    offsets.push(expanded ? total + GAP * index : PEEK * index);
    total += heights[toast.id] ?? 0;
  });
  const frontHeight = visible[0] ? (heights[visible[0].id] ?? 0) : 0;
  const listHeight = expanded
    ? total + GAP * Math.max(0, visible.length - 1)
    : frontHeight + PEEK * Math.max(0, visible.length - 1);

  const { polite: politeToast, assertive: assertiveToast } = useAnnouncements(toasts);

  return (
    <>
      {children}
      <Portal container={container}>
        <section
          aria-label={hotkeyLabel ? `${label} (${hotkeyLabel})` : label}
          className={cx("ts-toast-region", className)}
          data-placement={placement}
          data-ts-inert-ignore=""
        >
          <ol
            ref={listRef}
            tabIndex={-1}
            className="ts-toast-list"
            data-expanded={flag(expanded)}
            style={
              {
                "--ts-toast-front-height": `${frontHeight}px`,
                blockSize: `${listHeight}px`,
              } as CSSProperties
            }
            onPointerEnter={(event) => {
              if (event.pointerType === "mouse") setHovered(true);
            }}
            onPointerLeave={(event) => {
              if (event.pointerType === "mouse") setHovered(false);
            }}
            onFocus={() => setFocused(true)}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null))
                setFocused(false);
            }}
          >
            {visible.map((toast, index) => (
              <ToastItem
                key={toast.id}
                toast={toast}
                toaster={toaster}
                index={index}
                offset={offsets[index] ?? 0}
                expanded={expanded}
                paused={paused}
                duration={defaultDuration(toast, duration)}
                queued={index === 0 && !expanded ? queued : 0}
                dismissLabel={dismissLabel}
                undoLabel={undoLabel}
                placement={placement}
                onHeight={(height) =>
                  setHeights((current) =>
                    current[toast.id] === height ? current : { ...current, [toast.id]: height },
                  )
                }
                onRemoved={() => {
                  setHeights((current) => {
                    const { [toast.id]: _removed, ...rest } = current;
                    return rest;
                  });
                }}
              />
            ))}
          </ol>
          <div className="ts-toast-announcer" role="status" aria-live="polite" aria-atomic="true">
            {politeToast ? (
              <Announcement key={announcementKey(politeToast)} toast={politeToast} />
            ) : null}
          </div>
          <div className="ts-toast-announcer" role="alert" aria-live="assertive" aria-atomic="true">
            {assertiveToast ? (
              <Announcement key={announcementKey(assertiveToast)} toast={assertiveToast} />
            ) : null}
          </div>
        </section>
      </Portal>
    </>
  );
}

interface Announcements {
  polite: ToastRecord | undefined;
  assertive: ToastRecord | undefined;
}

function useAnnouncements(toasts: readonly ToastRecord[]): Announcements {
  const seen = useRef(new Set<string>());
  const [announcements, setAnnouncements] = useState<Announcements>({
    polite: undefined,
    assertive: undefined,
  });
  useEffect(() => {
    const fresh = toasts.filter(
      (toast) => !toast.dismissed && !seen.current.has(announcementKey(toast)),
    );
    if (fresh.length === 0) return;
    for (const toast of fresh) seen.current.add(announcementKey(toast));
    const polite = fresh.filter((toast) => toast.variant !== "error").at(-1);
    const assertive = fresh.filter((toast) => toast.variant === "error").at(-1);
    setAnnouncements((current) => ({
      polite: polite ?? current.polite,
      assertive: assertive ?? current.assertive,
    }));
  }, [toasts]);
  return announcements;
}

function announcementKey(toast: ToastRecord): string {
  return `${toast.id}-${toast.version}`;
}

function Announcement({ toast }: { toast: ToastRecord }): ReactElement {
  return (
    <>
      {toast.title}
      {toast.title !== undefined && toast.description !== undefined ? ". " : null}
      {toast.description}
    </>
  );
}

interface ToastItemProps {
  toast: ToastRecord;
  toaster: Toaster;
  index: number;
  offset: number;
  expanded: boolean;
  paused: boolean;
  duration: number;
  queued: number;
  dismissLabel: string;
  undoLabel: string;
  placement: ToastPlacement;
  onHeight: (height: number) => void;
  onRemoved: () => void;
}

function ToastItem({
  toast,
  toaster,
  index,
  offset,
  expanded,
  paused,
  duration,
  queued,
  dismissLabel,
  undoLabel,
  placement,
  onHeight,
  onRemoved,
}: ToastItemProps): ReactElement | null {
  const presence = usePresence(!toast.dismissed);
  const elementRef = useRef<HTMLLIElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const finite = Number.isFinite(duration);
  const running = finite && !paused && !toast.dismissed;
  const remaining = useRef(duration);
  const [left, setLeft] = useState(duration);
  const [swipe, setSwipe] = useState<{ start: number; offset: number; time: number } | null>(null);
  const [swipedOut, setSwipedOut] = useState(false);
  const handleHeight = useCallbackRef(onHeight);
  const handleRemoved = useCallbackRef(onRemoved);
  const swipeSign = placement === "bottom-left" ? -1 : 1;

  useIsomorphicLayoutEffect(() => {
    remaining.current = duration;
    setLeft(duration);
  }, [toast.version, duration]);

  useEffect(() => {
    if (!running) return;
    const start = performance.now();
    const budget = remaining.current;
    const timer = setTimeout(() => {
      remaining.current = 0;
      toast.onAutoClose?.(toast.id);
      toaster.dismiss(toast.id);
    }, budget);
    const tick = setInterval(() => setLeft(budget - (performance.now() - start)), 250);
    return () => {
      clearTimeout(timer);
      clearInterval(tick);
      remaining.current = Math.max(0, budget - (performance.now() - start));
      setLeft(remaining.current);
    };
  }, [running, toast, toaster]);

  useIsomorphicLayoutEffect(() => {
    const element = elementRef.current;
    const content = contentRef.current;
    if (element === null || content === null) return;
    const measure = () =>
      handleHeight(content.offsetHeight + element.offsetHeight - element.clientHeight);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(content);
    return () => observer.disconnect();
  }, [presence.isPresent, handleHeight]);

  useEffect(() => {
    if (presence.isPresent) return;
    toaster.remove(toast.id);
    handleRemoved();
  }, [presence.isPresent, toaster, toast.id, handleRemoved]);

  const setRefs = (node: HTMLLIElement | null) => {
    elementRef.current = node;
    presence.ref(node);
  };

  if (!presence.isPresent) return null;

  const dismiss = () => {
    const element = elementRef.current;
    if (element?.contains(document.activeElement)) element.closest("ol")?.focus();
    toaster.dismiss(toast.id);
  };
  const icon = toast.icon ?? variantIcons[toast.variant];
  const front = index === 0;
  const swipeOffset = swipe?.offset ?? 0;
  const seconds = Math.max(0, Math.ceil(left / 1000));

  return (
    <li
      ref={setRefs}
      className="ts-toast"
      data-variant={toast.variant}
      data-state={toast.dismissed ? "closed" : "open"}
      data-front={flag(front)}
      data-index={index}
      data-paused={flag(!running)}
      data-swiping={flag(swipe !== null)}
      data-swiped={flag(swipedOut)}
      aria-hidden={!front && !expanded ? true : undefined}
      inert={!front && !expanded ? true : undefined}
      style={
        {
          "--ts-toast-offset": `${offset}px`,
          "--ts-toast-scale": expanded ? 1 : 1 - index * 0.05,
          "--ts-toast-swipe": `${swipeOffset}px`,
          "--ts-toast-duration": `${finite ? duration : 0}ms`,
          zIndex: 100 - index,
        } as CSSProperties
      }
      onKeyDown={(event: KeyboardEvent<HTMLLIElement>) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        dismiss();
      }}
      onPointerDown={(event: PointerEvent<HTMLLIElement>) => {
        if (event.button !== 0 || (event.target as HTMLElement).closest("button, a, input")) return;
        event.currentTarget.setPointerCapture?.(event.pointerId);
        setSwipe({ start: event.clientX, offset: 0, time: performance.now() });
      }}
      onPointerMove={(event: PointerEvent<HTMLLIElement>) => {
        if (swipe === null) return;
        const delta = (event.clientX - swipe.start) * swipeSign;
        setSwipe({ ...swipe, offset: Math.max(0, delta) * swipeSign });
      }}
      onPointerUp={(event: PointerEvent<HTMLLIElement>) => {
        if (swipe === null) return;
        const distance = Math.abs(swipe.offset);
        const velocity = distance / Math.max(1, performance.now() - swipe.time);
        const width = event.currentTarget.getBoundingClientRect().width;
        if (distance > Math.min(80, width / 3) || (velocity > 0.5 && distance > 16)) {
          setSwipedOut(true);
          setSwipe({ ...swipe });
          dismiss();
        } else {
          setSwipe(null);
        }
      }}
      onPointerCancel={() => setSwipe(null)}
    >
      <div ref={contentRef} className="ts-toast-content">
        {icon !== undefined ? (
          <span className="ts-toast-icon" aria-hidden="true">
            {icon}
          </span>
        ) : null}
        <div className="ts-toast-text">
          {toast.title !== undefined ? <div className="ts-toast-title">{toast.title}</div> : null}
          {toast.description !== undefined ? (
            <div className="ts-toast-description">{toast.description}</div>
          ) : null}
          {toast.action !== undefined || toast.secondaryAction !== undefined ? (
            <div className="ts-toast-actions">
              {toast.action !== undefined ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={(event) => {
                    toast.action?.onClick(event);
                    if (!event.defaultPrevented) dismiss();
                  }}
                >
                  {toast.action.label}
                </Button>
              ) : null}
              {toast.secondaryAction !== undefined ? (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={(event) => {
                    toast.secondaryAction?.onClick(event);
                    if (!event.defaultPrevented) dismiss();
                  }}
                >
                  {toast.secondaryAction.label}
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
        {queued > 0 ? (
          <span className="ts-toast-more" aria-hidden="true">
            +{queued} more
          </span>
        ) : null}
        {toast.undo !== undefined ? (
          <button
            type="button"
            className="ts-toast-undo"
            onClick={() => {
              toast.undo?.onUndo();
              dismiss();
            }}
          >
            {toast.undo.label ?? undoLabel}
            {finite ? (
              <span className="ts-toast-countdown" aria-hidden="true">
                <svg viewBox="0 0 24 24" className="ts-toast-ring" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" className="ts-toast-ring-track" />
                  <circle
                    key={toast.version}
                    cx="12"
                    cy="12"
                    r="10"
                    pathLength={100}
                    className="ts-toast-ring-value"
                  />
                </svg>
                <span className="ts-toast-seconds">{seconds}</span>
              </span>
            ) : null}
          </button>
        ) : null}
        <button
          type="button"
          className="ts-toast-close"
          aria-label={dismissLabel}
          onClick={dismiss}
        >
          <Icon name="x" />
        </button>
      </div>
      {finite && toast.undo === undefined ? (
        <span key={toast.version} className="ts-toast-progress" aria-hidden="true" />
      ) : null}
    </li>
  );
}
