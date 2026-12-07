"use client";

import {
  arrow,
  autoUpdate,
  flip,
  hide,
  limitShift,
  offset,
  type Placement,
  type ReferenceType,
  shift,
  size,
  useFloating,
} from "@floating-ui/react";
import { useIsomorphicLayoutEffect } from "@tesseraui/core";
import { type CSSProperties, useState } from "react";

export type Side = "top" | "right" | "bottom" | "left";
export type Align = "start" | "center" | "end";

/** Placement options shared by every floating part: Popover, Tooltip, HoverCard and Menu. */
export interface FloatingContentProps {
  /** Preferred side of the anchor. Flips to the opposite side when there is no room. */
  side?: Side;
  /** Alignment along the side. Together with `side` this gives 12 placements. */
  align?: Align;
  /** Distance from the anchor in px. */
  sideOffset?: number;
  /** Shift along the side in px. */
  alignOffset?: number;
  /** Flip and shift to stay inside the viewport. Defaults to `true`. */
  avoidCollisions?: boolean;
  /** Minimum distance from the viewport edges in px. */
  collisionPadding?: number;
}

interface UseFloatingContentOptions extends FloatingContentProps {
  open: boolean;
  anchor: ReferenceType | null;
  arrowPadding?: number;
}

export interface FloatingContentState {
  setFloating: (node: HTMLElement | null) => void;
  style: CSSProperties;
  side: Side;
  align: Align;
  arrowRef: (node: HTMLElement | null) => void;
  arrowStyle: CSSProperties;
  referenceHidden: boolean;
}

export function toPlacement(side: Side, align: Align): Placement {
  return align === "center" ? side : `${side}-${align}`;
}

function fromPlacement(placement: Placement): [Side, Align] {
  const [side, align] = placement.split("-") as [Side, "start" | "end" | undefined];
  return [side, align ?? "center"];
}

/** Positions floating content next to an anchor with Floating UI and reports the final placement. */
export function useFloatingContent({
  open,
  anchor,
  side = "bottom",
  align = "center",
  sideOffset = 8,
  alignOffset = 0,
  avoidCollisions = true,
  collisionPadding = 8,
  arrowPadding = 8,
}: UseFloatingContentOptions): FloatingContentState {
  const [arrowElement, setArrowElement] = useState<HTMLElement | null>(null);
  const { refs, floatingStyles, placement, middlewareData } = useFloating({
    open,
    placement: toPlacement(side, align),
    strategy: "fixed",
    transform: false,
    whileElementsMounted: autoUpdate,
    elements: { reference: anchor instanceof Element ? anchor : null },
    middleware: [
      offset({ mainAxis: sideOffset, alignmentAxis: alignOffset }),
      avoidCollisions && flip({ padding: collisionPadding }),
      avoidCollisions &&
        shift({ padding: collisionPadding, crossAxis: false, limiter: limitShift() }),
      size({
        padding: collisionPadding,
        apply({ availableWidth, availableHeight, rects, elements }) {
          const style = elements.floating.style;
          style.setProperty("--ts-available-width", `${Math.max(0, availableWidth)}px`);
          style.setProperty("--ts-available-height", `${Math.max(0, availableHeight)}px`);
          style.setProperty("--ts-anchor-width", `${rects.reference.width}px`);
        },
      }),
      arrowElement !== null && arrow({ element: arrowElement, padding: arrowPadding }),
      hide({ strategy: "referenceHidden" }),
    ],
  });
  const { setPositionReference } = refs;
  useIsomorphicLayoutEffect(() => {
    if (anchor !== null && !(anchor instanceof Element)) setPositionReference(anchor);
  }, [anchor, setPositionReference]);
  const [placedSide, placedAlign] = fromPlacement(placement);
  const arrowData = middlewareData.arrow;
  return {
    setFloating: refs.setFloating,
    style: floatingStyles,
    side: placedSide,
    align: placedAlign,
    arrowRef: setArrowElement,
    arrowStyle: {
      left: arrowData?.x === undefined ? undefined : `${arrowData.x}px`,
      top: arrowData?.y === undefined ? undefined : `${arrowData.y}px`,
    },
    referenceHidden: Boolean(middlewareData.hide?.referenceHidden),
  };
}
