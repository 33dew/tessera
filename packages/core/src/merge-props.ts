import type { CSSProperties, SyntheticEvent } from "react";

type AnyProps = Record<string, unknown>;
type Handler = (...args: unknown[]) => unknown;

const isHandler = (key: string, value: unknown): value is Handler =>
  /^on[A-Z]/.test(key) && typeof value === "function";

/**
 * Composes an external handler with an internal one. The external handler runs first and can
 * skip the internal behaviour by calling `event.preventDefault()`.
 */
export function composeEventHandlers<E extends SyntheticEvent | Event>(
  external: ((event: E) => void) | undefined,
  internal: ((event: E) => void) | undefined,
  { checkDefaultPrevented = true }: { checkDefaultPrevented?: boolean } = {},
): (event: E) => void {
  return (event) => {
    external?.(event);
    if (!checkDefaultPrevented || !event.defaultPrevented) internal?.(event);
  };
}

/**
 * Merges props for `asChild`: `base` comes from the component, `override` from the child element.
 * Handlers are chained (child first), `className` is joined, `style` is shallow-merged and every
 * other child prop wins.
 */
export function mergeProps<A extends AnyProps, B extends AnyProps>(base: A, override: B): A & B {
  const result: AnyProps = { ...base };
  for (const [key, value] of Object.entries(override)) {
    const baseValue = base[key];
    if (isHandler(key, value) && isHandler(key, baseValue)) {
      result[key] = (...args: unknown[]) => {
        const returned = value(...args);
        baseValue(...args);
        return returned;
      };
    } else if (key === "className" && typeof baseValue === "string" && typeof value === "string") {
      result[key] = [baseValue, value].filter(Boolean).join(" ");
    } else if (key === "style" && baseValue && value) {
      result[key] = { ...(baseValue as CSSProperties), ...(value as CSSProperties) };
    } else if (value !== undefined) {
      result[key] = value;
    }
  }
  return result as A & B;
}
