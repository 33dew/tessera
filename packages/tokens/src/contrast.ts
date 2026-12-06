import { contrast } from "./color.ts";
import type {
  ColorValue,
  RoleName,
  Scale,
  StatusColors,
  StatusName,
  ThemeName,
  ThemeTokens,
} from "./tokens.ts";
import { themes } from "./tokens.ts";

export type ResolvedRoles = Record<RoleName, string>;

const SCALE_REF = /^(gray|accent)-(\d{1,2})$/;

/** Resolves a palette reference such as `gray-2` against the given scales. Raw colours pass through. */
export function resolveColor(value: ColorValue, scales: { gray: Scale; accent: Scale }): string {
  const match = SCALE_REF.exec(value);
  if (!match) {
    return value;
  }
  const scale = match[1] === "gray" ? scales.gray : scales.accent;
  const color = scale[Number(match[2]) - 1];
  if (!color) {
    throw new RangeError(`Unknown palette step "${value}"`);
  }
  return color;
}

export function resolveRoles(theme: Pick<ThemeTokens, "gray" | "accent" | "roles">): ResolvedRoles {
  const entries = Object.entries(theme.roles).map(([role, value]) => [
    role,
    resolveColor(value, theme),
  ]);
  return Object.fromEntries(entries) as ResolvedRoles;
}

export interface ContrastPair {
  /** Foreground token, e.g. `text-muted` or `success-text`. */
  foreground: string;
  /** Background token, e.g. `surface`. */
  background: string;
  /** Minimum WCAG ratio: 4.5 for text, 3 for UI boundaries and focus indicators. */
  minimum: number;
}

export interface ContrastResult extends ContrastPair {
  ratio: number;
  passes: boolean;
}

const statusNames: readonly StatusName[] = ["success", "warning", "danger", "info", "neutral"];

/** Role pairs every theme must satisfy at WCAG AA. `text-faint` is decorative and excluded. */
export const contrastPairs: readonly ContrastPair[] = [
  { foreground: "text", background: "bg", minimum: 4.5 },
  { foreground: "text", background: "surface", minimum: 4.5 },
  { foreground: "text", background: "surface-raised", minimum: 4.5 },
  { foreground: "text", background: "surface-sunken", minimum: 4.5 },
  { foreground: "text-muted", background: "bg", minimum: 4.5 },
  { foreground: "text-muted", background: "surface", minimum: 4.5 },
  { foreground: "text-muted", background: "surface-raised", minimum: 4.5 },
  { foreground: "text-muted", background: "surface-sunken", minimum: 4.5 },
  { foreground: "accent-text", background: "surface", minimum: 4.5 },
  { foreground: "accent-text", background: "bg", minimum: 4.5 },
  { foreground: "accent-text", background: "accent-soft", minimum: 4.5 },
  { foreground: "on-accent", background: "accent", minimum: 4.5 },
  { foreground: "on-accent", background: "accent-hover", minimum: 4.5 },
  { foreground: "border-control", background: "surface", minimum: 3 },
  { foreground: "focus", background: "bg", minimum: 3 },
  { foreground: "focus", background: "surface", minimum: 3 },
  ...statusNames.flatMap((status) => [
    { foreground: "white", background: status, minimum: 4.5 },
    { foreground: `${status}-text`, background: `${status}-soft`, minimum: 4.5 },
    { foreground: `${status}-text`, background: "surface", minimum: 4.5 },
  ]),
];

function colorLookup(
  roles: ResolvedRoles,
  status: Record<StatusName, StatusColors>,
): Map<string, string> {
  const lookup = new Map<string, string>(Object.entries(roles));
  lookup.set("white", "#FFFFFF");
  for (const name of statusNames) {
    lookup.set(name, status[name].solid);
    lookup.set(`${name}-soft`, status[name].soft);
    lookup.set(`${name}-text`, status[name].text);
  }
  return lookup;
}

/** Measures every pair from {@link contrastPairs} for a set of resolved role and status colours. */
export function checkContrast(
  roles: ResolvedRoles,
  status: Record<StatusName, StatusColors>,
  pairs: readonly ContrastPair[] = contrastPairs,
): ContrastResult[] {
  const lookup = colorLookup(roles, status);
  return pairs.map((pair) => {
    const fg = lookup.get(pair.foreground);
    const bg = lookup.get(pair.background);
    if (!fg || !bg) {
      throw new RangeError(`Unknown token in pair ${pair.foreground} on ${pair.background}`);
    }
    const ratio = Math.round(contrast(fg, bg) * 100) / 100;
    return { ...pair, ratio, passes: ratio >= pair.minimum };
  });
}

/** Contrast report for one of the built-in themes. */
export function checkThemeContrast(name: ThemeName): ContrastResult[] {
  const theme = themes[name];
  return checkContrast(resolveRoles(theme), theme.status);
}
