"use client";

import { createContext, type ReactElement, type ReactNode, useContext } from "react";

const LayerContext = createContext<string | null>(null);

/**
 * The z-index for a layer that uses `token` (one of the `--ts-z-*` tokens). A layer opened from
 * inside another one, such as a menu in a modal, always stacks above its parent even when its own
 * token is lower.
 */
export function useLayerZIndex(token: string): string {
  const parent = useContext(LayerContext);
  return parent === null ? `var(${token})` : `calc(max(var(${token}), ${parent}) + 1)`;
}

export function LayerProvider({
  zIndex,
  children,
}: {
  zIndex: string;
  children: ReactNode;
}): ReactElement {
  return <LayerContext.Provider value={zIndex}>{children}</LayerContext.Provider>;
}
