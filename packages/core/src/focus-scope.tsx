"use client";

import {
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactElement,
  type Ref,
  useRef,
  useState,
} from "react";
import { useComposedRefs } from "./compose-refs.ts";
import { composeEventHandlers } from "./merge-props.ts";
import { Slot } from "./slot.tsx";
import { focusElement, focusFirst, getTabbables } from "./tabbable.ts";
import { useCallbackRef } from "./use-callback-ref.ts";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.ts";

interface ScopeHandle {
  paused: boolean;
}

const scopeStack: ScopeHandle[] = [];

function pushScope(scope: ScopeHandle): void {
  const active = scopeStack.at(-1);
  if (active !== undefined && active !== scope) active.paused = true;
  const index = scopeStack.indexOf(scope);
  if (index !== -1) scopeStack.splice(index, 1);
  scopeStack.push(scope);
}

function removeScope(scope: ScopeHandle): void {
  const index = scopeStack.indexOf(scope);
  if (index !== -1) scopeStack.splice(index, 1);
  const active = scopeStack.at(-1);
  if (active !== undefined) active.paused = false;
}

const AUTOFOCUS_ON_MOUNT = "tessera.focusScope.autoFocusOnMount";
const AUTOFOCUS_ON_UNMOUNT = "tessera.focusScope.autoFocusOnUnmount";

export interface FocusScopeProps extends HTMLAttributes<HTMLDivElement> {
  /** Keep focus inside the scope: Tab wraps and focus moved outside is pulled back. */
  trapped?: boolean;
  /** Tab from the last tabbable element goes to the first one and vice versa. */
  loop?: boolean;
  /**
   * Called before focus moves into the scope on mount. Call `event.preventDefault()` to skip it
   * and focus something else yourself.
   */
  onMountAutoFocus?: (event: Event) => void;
  /**
   * Called before focus returns to the previously focused element on unmount. Call
   * `event.preventDefault()` to keep focus where it is or move it yourself. Focus is not restored
   * when it has already moved to an element outside the scope, such as a control the user clicked.
   */
  onUnmountAutoFocus?: (event: Event) => void;
  /** Render the child element instead of a `div`. */
  asChild?: boolean;
  ref?: Ref<HTMLDivElement>;
}

/**
 * Manages focus for dialogs and other modal content: moves focus in on mount, optionally traps
 * and loops Tab inside, and restores focus to the previously focused element on unmount. Nested
 * scopes pause the outer one while they are mounted.
 */
export function FocusScope({
  trapped = false,
  loop = false,
  onMountAutoFocus,
  onUnmountAutoFocus,
  asChild,
  onKeyDown,
  ref,
  ...props
}: FocusScopeProps): ReactElement {
  const [container, setContainer] = useState<HTMLElement | null>(null);
  const composedRef = useComposedRefs<HTMLDivElement>(ref, setContainer);
  const lastFocused = useRef<HTMLElement | null>(null);
  const scope = useRef<ScopeHandle>({ paused: false }).current;
  const handleMount = useCallbackRef(onMountAutoFocus);
  const handleUnmount = useCallbackRef(onUnmountAutoFocus);

  useIsomorphicLayoutEffect(() => {
    if (container === null || !trapped) return;
    const onFocusIn = (event: FocusEvent) => {
      if (scope.paused) return;
      const target = event.target as HTMLElement | null;
      if (target !== null && container.contains(target)) lastFocused.current = target;
      else focusElement(lastFocused.current ?? container, { select: true });
    };
    const onFocusOut = (event: FocusEvent) => {
      if (scope.paused) return;
      const related = event.relatedTarget as HTMLElement | null;
      if (related !== null && !container.contains(related)) {
        focusElement(lastFocused.current ?? container, { select: true });
      }
    };
    const observer = new MutationObserver(() => {
      if (document.activeElement === document.body && !scope.paused) focusElement(container);
    });
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    observer.observe(container, { childList: true, subtree: true });
    return () => {
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
      observer.disconnect();
    };
  }, [container, trapped, scope]);

  useIsomorphicLayoutEffect(() => {
    if (container === null) return;
    pushScope(scope);
    const previouslyFocused = document.activeElement as HTMLElement | null;
    if (!container.contains(previouslyFocused)) {
      const event = new CustomEvent(AUTOFOCUS_ON_MOUNT, { bubbles: false, cancelable: true });
      container.addEventListener(AUTOFOCUS_ON_MOUNT, handleMount);
      container.dispatchEvent(event);
      container.removeEventListener(AUTOFOCUS_ON_MOUNT, handleMount);
      if (!event.defaultPrevented) {
        if (!focusFirst(getTabbables(container), { select: true })) focusElement(container);
      }
    }
    return () => {
      const event = new CustomEvent(AUTOFOCUS_ON_UNMOUNT, { bubbles: false, cancelable: true });
      container.addEventListener(AUTOFOCUS_ON_UNMOUNT, handleUnmount);
      container.dispatchEvent(event);
      container.removeEventListener(AUTOFOCUS_ON_UNMOUNT, handleUnmount);
      const active = document.activeElement;
      const focusMovedAway =
        active !== null && active !== document.body && !container.contains(active);
      if (!event.defaultPrevented && !focusMovedAway) {
        const target = previouslyFocused?.isConnected ? previouslyFocused : document.body;
        focusElement(target, { select: true });
      }
      removeScope(scope);
    };
  }, [container, scope, handleMount, handleUnmount]);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if ((!loop && !trapped) || scope.paused) return;
    if (event.key !== "Tab" || event.altKey || event.ctrlKey || event.metaKey) return;
    const tabbables = getTabbables(event.currentTarget);
    const first = tabbables[0];
    const last = tabbables.at(-1);
    const active = document.activeElement;
    if (first === undefined || last === undefined) {
      if (active === event.currentTarget) event.preventDefault();
      return;
    }
    if (!event.shiftKey && active === last) {
      event.preventDefault();
      if (loop) focusElement(first, { select: true });
    } else if (event.shiftKey && (active === first || active === event.currentTarget)) {
      event.preventDefault();
      if (loop) focusElement(last, { select: true });
    }
  };

  const Component = asChild ? Slot : "div";
  return (
    <Component
      tabIndex={-1}
      {...props}
      ref={composedRef}
      onKeyDown={composeEventHandlers(onKeyDown, handleKeyDown)}
    />
  );
}
