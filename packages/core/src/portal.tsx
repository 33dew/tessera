"use client";

import { type ReactNode, type ReactPortal, useState } from "react";
import { createPortal } from "react-dom";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.ts";

export interface PortalProps {
  children?: ReactNode;
  /** Element to render into. Defaults to `document.body`. */
  container?: Element | DocumentFragment | null | undefined;
  /** Render in place instead of portalling. */
  disabled?: boolean;
}

/**
 * Renders children into another part of the DOM, by default `document.body`. Mounts after
 * hydration, so it is safe in SSR.
 */
export function Portal({ children, container, disabled = false }: PortalProps): ReactNode {
  const [mounted, setMounted] = useState(false);
  useIsomorphicLayoutEffect(() => {
    setMounted(true);
  }, []);
  if (disabled) return children;
  if (!mounted) return null;
  const target = container ?? document.body;
  return createPortal(children, target) as ReactPortal;
}
