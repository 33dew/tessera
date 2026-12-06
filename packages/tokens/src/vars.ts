import type {
  breakpoint,
  DensityTokenName,
  fontWeight,
  icon,
  motion,
  RoleName,
  radius,
  ScaleRef,
  ShadowName,
  StatusName,
  TextStyleName,
  zIndex,
} from "./tokens.ts";

type DataIndex = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
type SequentialIndex = DataIndex | 9;
type DivergingIndex = 1 | 2 | 3 | 4 | 5 | 6 | 7;
type SpaceName = "0-5" | "1" | "1-5" | "2" | "3" | "4" | "5" | "6" | "8" | "10" | "12" | "16";
type IconName = keyof typeof icon;

/** Name of any Tessera token, without the `--ts-` prefix. */
export type TokenName =
  | ScaleRef
  | RoleName
  | StatusName
  | `${StatusName}-soft`
  | `${StatusName}-text`
  | `shadow-${ShadowName}`
  | `data-${DataIndex}`
  | `data-seq-${SequentialIndex}`
  | `data-div-${DivergingIndex}`
  | "font-ui"
  | "font-mono"
  | `font-weight-${keyof typeof fontWeight}`
  | `text-${TextStyleName}`
  | `text-${TextStyleName}-${"line-height" | "weight" | "tracking" | "transform"}`
  | `space-${SpaceName}`
  | `radius-${keyof typeof radius}`
  | `z-${keyof typeof zIndex}`
  | `bp-${keyof typeof breakpoint}`
  | `duration-${keyof typeof motion.duration}`
  | "duration-loop"
  | "ease"
  | "motion-factor"
  | "focus-ring-width"
  | "focus-ring-offset"
  | "focus-ring-inset-offset"
  | `icon-${IconName}`
  | `icon-${IconName}-stroke`
  | DensityTokenName;

/**
 * Returns a `var()` reference to a token, for inline styles and CSS-in-JS.
 *
 * @example cssVar("text-muted") // "var(--ts-text-muted)"
 */
export function cssVar(name: TokenName, fallback?: string): string {
  return fallback === undefined ? `var(--ts-${name})` : `var(--ts-${name}, ${fallback})`;
}
