"use client";

import {
  Children,
  cloneElement,
  type HTMLAttributes,
  isValidElement,
  type ReactElement,
  type ReactNode,
  type Ref,
} from "react";
import { useComposedRefs } from "./compose-refs.ts";
import { mergeProps } from "./merge-props.ts";

export interface SlotProps extends HTMLAttributes<HTMLElement> {
  children?: ReactNode;
  ref?: Ref<HTMLElement>;
}

type ChildProps = Record<string, unknown> & { ref?: Ref<HTMLElement> };

/**
 * Renders its only child element instead of its own, merging props and refs into it. This is
 * how `asChild` works: `<Button asChild><a href="/">Home</a></Button>` renders a styled link.
 */
export function Slot({ children, ref, ...props }: SlotProps): ReactElement | null {
  const child = isValidElement<ChildProps>(children) ? children : null;
  const composedRef = useComposedRefs(ref, child?.props.ref);
  if (child === null) {
    if (Children.count(children) > 1) Children.only(children);
    return null;
  }
  return cloneElement(child, {
    ...mergeProps(props as Record<string, unknown>, child.props),
    ref: composedRef,
  });
}
