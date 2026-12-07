"use client";

import {
  cloneElement,
  createContext,
  isValidElement,
  type ReactElement,
  type Ref,
  type RefCallback,
  useCallback,
  useContext,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { useComposedRefs } from "./compose-refs.ts";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.ts";

type PresenceState = "mounted" | "exiting" | "unmounted";

const PresenceContext = createContext(true);

/**
 * Whether the nearest `Presence` is present. `false` while its content runs the exit animation,
 * so parts inside can stop acting as open (a closing layer stops taking Escape). `true` outside
 * of any `Presence`.
 */
export function useIsPresent(): boolean {
  return useContext(PresenceContext);
}

function animationName(node: HTMLElement | null): string {
  if (node === null) return "none";
  return getComputedStyle(node).animationName || "none";
}

export interface UsePresenceResult {
  /** Whether the element should be in the DOM: present, or still running its exit animation. */
  isPresent: boolean;
  /** Attach to the animated element. */
  ref: RefCallback<HTMLElement>;
}

/**
 * Keeps an element mounted until its CSS exit animation finishes. When `present` turns false, the
 * element is unmounted right away unless its computed `animation-name` changed to a running exit
 * animation (typically styled through `[data-state="closed"]`).
 */
export function usePresence(present: boolean): UsePresenceResult {
  const [node, setNode] = useState<HTMLElement | null>(null);
  const [state, setState] = useState<PresenceState>(present ? "mounted" : "unmounted");
  const previousPresent = useRef(present);
  const lastAnimation = useRef("none");

  useIsomorphicLayoutEffect(() => {
    if (previousPresent.current === present) return;
    previousPresent.current = present;
    if (present) {
      setState("mounted");
      return;
    }
    const current = animationName(node);
    const hidden = node === null || getComputedStyle(node).display === "none";
    const hasExitAnimation = !hidden && current !== "none" && current !== lastAnimation.current;
    setState(hasExitAnimation ? "exiting" : "unmounted");
  }, [present, node]);

  useIsomorphicLayoutEffect(() => {
    if (node === null) return;
    if (state === "mounted") lastAnimation.current = animationName(node);
    const onStart = (event: AnimationEvent) => {
      if (event.target === node && state === "mounted") lastAnimation.current = event.animationName;
    };
    const onEnd = (event: AnimationEvent) => {
      if (event.target !== node || state !== "exiting") return;
      if (!animationName(node).split(", ").includes(event.animationName)) return;
      flushSync(() => setState("unmounted"));
    };
    node.addEventListener("animationstart", onStart);
    node.addEventListener("animationend", onEnd);
    node.addEventListener("animationcancel", onEnd);
    return () => {
      node.removeEventListener("animationstart", onStart);
      node.removeEventListener("animationend", onEnd);
      node.removeEventListener("animationcancel", onEnd);
    };
  }, [node, state]);

  const ref = useCallback((element: HTMLElement | null) => {
    setNode(element);
  }, []);

  return { isPresent: state !== "unmounted", ref };
}

export interface PresenceProps {
  /** Whether the content should be shown. */
  present: boolean;
  /**
   * A single element, or a render function that receives `present` and is always called, for
   * parts that support `forceMount`.
   */
  children:
    | ReactElement<{ ref?: Ref<HTMLElement> }>
    | ((props: { present: boolean }) => ReactElement);
  /** Keep the child mounted even when not present, e.g. to animate with a JS library. */
  forceMount?: boolean;
}

/** Mounts its child while `present` and keeps it mounted until its exit animation ends. */
export function Presence({
  present,
  children,
  forceMount = false,
}: PresenceProps): ReactElement | null {
  const presence = usePresence(present);
  const child =
    typeof children === "function" ? children({ present: presence.isPresent }) : children;
  const childRef = isValidElement<{ ref?: Ref<HTMLElement> }>(child) ? child.props.ref : undefined;
  const ref = useComposedRefs(presence.ref, childRef);
  if (!presence.isPresent && !forceMount && typeof children !== "function") return null;
  if (!isValidElement(child)) return null;
  return (
    <PresenceContext.Provider value={present}>
      {cloneElement(child as ReactElement<{ ref?: Ref<HTMLElement> }>, { ref })}
    </PresenceContext.Provider>
  );
}
