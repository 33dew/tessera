"use client";

import {
  type HTMLAttributes,
  type ReactElement,
  type Ref,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useComposedRefs } from "./compose-refs.ts";
import { useIsPresent } from "./presence.tsx";
import { Slot } from "./slot.tsx";
import { useCallbackRef } from "./use-callback-ref.ts";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.ts";

interface Layer {
  node: HTMLElement;
  disableOutsidePointerEvents: boolean;
}

const layers: Layer[] = [];
const listeners = new Set<() => void>();
let version = 0;
let bodyPointerEvents = "";

function notify(): void {
  version += 1;
  for (const listener of listeners) listener();
}

function highestBlockingIndex(): number {
  return layers.findLastIndex((layer) => layer.disableOutsidePointerEvents);
}

function syncBodyPointerEvents(previouslyBlocked: boolean): void {
  const blocked = highestBlockingIndex() !== -1;
  if (blocked && !previouslyBlocked) {
    bodyPointerEvents = document.body.style.pointerEvents;
    document.body.style.pointerEvents = "none";
  } else if (!blocked && previouslyBlocked) {
    document.body.style.pointerEvents = bodyPointerEvents;
  }
}

function addLayer(layer: Layer): void {
  const previouslyBlocked = highestBlockingIndex() !== -1;
  layers.push(layer);
  syncBodyPointerEvents(previouslyBlocked);
  notify();
}

function removeLayer(layer: Layer): void {
  const previouslyBlocked = highestBlockingIndex() !== -1;
  const index = layers.indexOf(layer);
  if (index !== -1) layers.splice(index, 1);
  syncBodyPointerEvents(previouslyBlocked);
  notify();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const getVersion = () => version;

function isInsideLayerOrAbove(layer: Layer, target: Node): boolean {
  const index = layers.indexOf(layer);
  return layers.slice(index).some((candidate) => candidate.node.contains(target));
}

/** Event passed to outside-interaction handlers. `detail.originalEvent` is the DOM event. */
export type OutsideEvent<E extends Event> = CustomEvent<{ originalEvent: E }>;

const POINTER_DOWN_OUTSIDE = "tessera.dismissableLayer.pointerDownOutside";
const FOCUS_OUTSIDE = "tessera.dismissableLayer.focusOutside";

export interface DismissableLayerProps extends HTMLAttributes<HTMLDivElement> {
  /** Block pointer interaction with everything below this layer, as modal content does. */
  disableOutsidePointerEvents?: boolean;
  /**
   * Called on Escape while this is the top layer and nothing has handled the key yet (an Escape
   * whose default was prevented, for example by a field clearing its value, is ignored).
   * `preventDefault()` keeps it open.
   */
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  /** Called on pointer down outside this layer and the layers above it. */
  onPointerDownOutside?: (event: OutsideEvent<PointerEvent>) => void;
  /** Called when focus moves outside this layer and the layers above it. */
  onFocusOutside?: (event: OutsideEvent<FocusEvent>) => void;
  /** Called for both outside pointer down and outside focus. */
  onInteractOutside?: (event: OutsideEvent<PointerEvent | FocusEvent>) => void;
  /** Called when the layer should close, unless a handler above called `preventDefault()`. */
  onDismiss?: () => void;
  /** Render the child element instead of a `div`. */
  asChild?: boolean;
  ref?: Ref<HTMLDivElement>;
}

function dispatchOutside<E extends Event>(
  node: HTMLElement,
  name: string,
  originalEvent: E,
  handler: (event: OutsideEvent<E>) => void,
): OutsideEvent<E> {
  const event = new CustomEvent(name, { cancelable: true, detail: { originalEvent } });
  const listener = (dispatched: Event) => handler(dispatched as OutsideEvent<E>);
  node.addEventListener(name, listener, { once: true });
  node.dispatchEvent(event);
  node.removeEventListener(name, listener);
  return event;
}

/**
 * A layer that can be dismissed with Escape, a pointer down outside or focus moving outside.
 * Layers stack: Escape closes only the top one, and interacting inside a nested layer (even one
 * rendered in a portal) does not dismiss the layers below it. Inside a `Presence` that is running
 * its exit animation the layer leaves the stack right away, so Escape reaches the layer below.
 */
export function DismissableLayer({
  disableOutsidePointerEvents = false,
  onEscapeKeyDown,
  onPointerDownOutside,
  onFocusOutside,
  onInteractOutside,
  onDismiss,
  asChild,
  style,
  ref,
  ...props
}: DismissableLayerProps): ReactElement {
  const [node, setNode] = useState<HTMLElement | null>(null);
  const composedRef = useComposedRefs<HTMLDivElement>(ref, setNode);
  const layerRef = useRef<Layer | null>(null);
  const present = useIsPresent();
  useSyncExternalStore(subscribe, getVersion, getVersion);
  const handleEscape = useCallbackRef(onEscapeKeyDown);
  const handlePointerDownOutside = useCallbackRef(onPointerDownOutside);
  const handleFocusOutside = useCallbackRef(onFocusOutside);
  const handleInteractOutside = useCallbackRef(onInteractOutside);
  const handleDismiss = useCallbackRef(onDismiss);

  useIsomorphicLayoutEffect(() => {
    if (node === null || !present) return;
    const layer: Layer = { node, disableOutsidePointerEvents };
    layerRef.current = layer;
    addLayer(layer);
    return () => {
      removeLayer(layer);
      layerRef.current = null;
    };
  }, [node, disableOutsidePointerEvents, present]);

  useIsomorphicLayoutEffect(() => {
    if (node === null) return;
    const ownerDocument = node.ownerDocument;
    let dismissedByPointer = false;
    let resetTimer: ReturnType<typeof setTimeout> | undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      const layer = layerRef.current;
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (layer === null || layers.at(-1) !== layer) return;
      handleEscape(event);
      if (event.defaultPrevented) return;
      event.preventDefault();
      handleDismiss();
    };
    const onPointerDown = (event: PointerEvent) => {
      const layer = layerRef.current;
      const target = event.target as Node | null;
      if (layer === null || target === null) return;
      if (isInsideLayerOrAbove(layer, target)) return;
      if (layers.indexOf(layer) < highestBlockingIndex()) return;
      const outside = dispatchOutside(node, POINTER_DOWN_OUTSIDE, event, (dispatched) => {
        handlePointerDownOutside(dispatched);
        handleInteractOutside(dispatched);
      });
      if (outside.defaultPrevented) return;
      dismissedByPointer = true;
      clearTimeout(resetTimer);
      resetTimer = setTimeout(() => {
        dismissedByPointer = false;
      }, 0);
      handleDismiss();
    };
    const onFocusIn = (event: FocusEvent) => {
      const layer = layerRef.current;
      const target = event.target as Node | null;
      if (layer === null || target === null || dismissedByPointer) return;
      if (isInsideLayerOrAbove(layer, target)) return;
      const outside = dispatchOutside(node, FOCUS_OUTSIDE, event, (dispatched) => {
        handleFocusOutside(dispatched);
        handleInteractOutside(dispatched);
      });
      if (!outside.defaultPrevented) handleDismiss();
    };
    ownerDocument.addEventListener("keydown", onKeyDown);
    ownerDocument.addEventListener("focusin", onFocusIn);
    ownerDocument.addEventListener("pointerdown", onPointerDown, true);
    return () => {
      clearTimeout(resetTimer);
      ownerDocument.removeEventListener("keydown", onKeyDown);
      ownerDocument.removeEventListener("focusin", onFocusIn);
      ownerDocument.removeEventListener("pointerdown", onPointerDown, true);
    };
  }, [
    node,
    handleEscape,
    handleDismiss,
    handlePointerDownOutside,
    handleFocusOutside,
    handleInteractOutside,
  ]);

  const layer = layerRef.current;
  const blockingIndex = highestBlockingIndex();
  const index = layer === null ? -1 : layers.indexOf(layer);
  const receivesPointer = blockingIndex !== -1 && index >= blockingIndex;
  const Component = asChild ? Slot : "div";
  return (
    <Component
      {...props}
      data-dismissable-layer=""
      ref={composedRef}
      style={receivesPointer ? { pointerEvents: "auto", ...style } : style}
    />
  );
}
