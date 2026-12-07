import { contrast, hexToOklch, type Oklch, oklchToHex, parseHex, toHex } from "./color.ts";
import {
  type ContrastResult,
  checkContrast,
  type ResolvedRoles,
  resolveRoles,
} from "./contrast.ts";
import type { DensityName, Scale, StatusColors, StatusName, ThemeName } from "./tokens.ts";
import { density, themes } from "./tokens.ts";

export interface ThemeInput {
  /** Brand accent. Used as-is for step 9, the solid fill of primary actions. */
  accent: string;
  /** Any gray to take hue and tint from. Defaults to the built-in cool gray. */
  gray?: string;
  appearance: ThemeName;
}

export interface GeneratedTheme {
  appearance: ThemeName;
  gray: Scale;
  accent: Scale;
  roles: ResolvedRoles;
  status: Record<StatusName, StatusColors>;
  contrast: ContrastResult[];
  /** True when every pair in `contrast` meets WCAG AA. */
  passesAA: boolean;
}

const LIGHTNESS_FOLLOW = [0, 0, 0.1, 0.15, 0.2, 0.3, 0.4, 0.6, 1, 1, 0.5, 0.2];

const DARK_TEXT = "#1B1F24";

function toScale(values: readonly string[]): Scale {
  if (values.length !== 12) {
    throw new RangeError(`A scale has 12 steps, got ${values.length}`);
  }
  return values as unknown as Scale;
}

function deriveScale(seed: string, reference: Scale, exactStep9: boolean): string[] {
  const input = hexToOklch(seed);
  const ref = reference.map(hexToOklch);
  const anchor = ref[8] as Oklch;
  const chromaRatio = anchor.c > 1e-4 ? input.c / anchor.c : 0;
  const scale = ref.map((step, index) => {
    const follow = LIGHTNESS_FOLLOW[index] ?? 0;
    return oklchToHex({
      l: step.l + (input.l - anchor.l) * follow,
      c: Math.min(0.37, step.c * chromaRatio),
      h: (input.h + (step.h - anchor.h) + 360) % 360,
    });
  });
  if (exactStep9) {
    scale[8] = toHex(parseHex(seed));
  }
  return scale;
}

function adjustLightness(
  color: string,
  against: readonly string[],
  minimum: number,
  direction: 1 | -1,
): string {
  let current = hexToOklch(color);
  let hex = color;
  for (let i = 0; i < 100; i++) {
    if (against.every((bg) => contrast(hex, bg) >= minimum)) {
      return hex;
    }
    current = { ...current, l: current.l + 0.01 * direction };
    if (current.l < 0 || current.l > 1) {
      break;
    }
    hex = oklchToHex(current);
  }
  return hex;
}

/**
 * Builds a full theme from one accent and one gray: two 12-step scales tuned against the
 * Tessera reference scales, the role mapping of the chosen appearance and a WCAG AA report.
 * Text steps (11, 12) and the control border step (9 of gray) are nudged until they meet AA;
 * the accent itself is kept exactly, and `on-accent` flips to dark text when white fails.
 */
export function generateTheme(input: ThemeInput): GeneratedTheme {
  const base = themes[input.appearance];
  const direction = input.appearance === "light" ? -1 : 1;
  const gray = deriveScale(input.gray ?? (base.gray[8] as string), base.gray, false);
  const accent = deriveScale(input.accent, base.accent, true);

  const surfaces = (): string[] => {
    const resolved = resolveRoles({ ...base, gray: toScale(gray), accent: toScale(accent) });
    return [resolved.bg, resolved.surface, resolved["surface-raised"], resolved["surface-sunken"]];
  };

  const graySurfaces = surfaces();
  gray[11] = adjustLightness(gray[11] as string, graySurfaces, 7, direction);
  gray[10] = adjustLightness(gray[10] as string, graySurfaces, 4.5, direction);
  gray[8] = adjustLightness(gray[8] as string, graySurfaces.slice(1, 2), 3, direction);

  const accentSurfaces = [...surfaces(), accent[2] as string];
  accent[10] = adjustLightness(accent[10] as string, accentSurfaces, 4.5, direction);

  const grayScale = toScale(gray);
  const accentScale = toScale(accent);
  const roles = resolveRoles({ ...base, gray: grayScale, accent: accentScale });
  const minContrast = (fg: string): number =>
    Math.min(contrast(fg, roles.accent), contrast(fg, roles["accent-hover"]));
  if (minContrast(DARK_TEXT) > minContrast(roles["on-accent"])) {
    roles["on-accent"] = DARK_TEXT;
  }
  const report = checkContrast(roles, base.status);

  return {
    appearance: input.appearance,
    gray: grayScale,
    accent: accentScale,
    roles,
    status: base.status,
    contrast: report,
    passesAA: report.every((result) => result.passes),
  };
}

/** Serialises a generated theme as CSS custom properties under the given selector. */
export function themeToCss(
  theme: GeneratedTheme,
  selector = `[data-theme="${theme.appearance}"]`,
): string {
  const lines = [
    ...theme.gray.map((value, i) => `  --ts-gray-${i + 1}: ${value};`),
    ...theme.accent.map((value, i) => `  --ts-accent-${i + 1}: ${value};`),
    ...Object.entries(theme.roles).map(([role, value]) => `  --ts-${role}: ${value};`),
  ];
  return `${selector} {\n${lines.join("\n")}\n}\n`;
}

/** Radii derived from the control radius, keeping the proportions of the default scale (4, 6, 10, 14). */
export function radiusScale(control: number): Record<"sm" | "md" | "lg" | "xl", string> {
  const base = Math.max(0, Math.round(control));
  return {
    sm: `${Math.max(0, base - 2)}px`,
    md: `${base}px`,
    lg: `${Math.round((base * 5) / 3)}px`,
    xl: `${Math.round((base * 7) / 3)}px`,
  };
}

export interface ThemeStylesheetOptions {
  /** Light theme from `generateTheme({ appearance: "light" })`. */
  light: GeneratedTheme;
  /** Dark theme from `generateTheme({ appearance: "dark" })`. Both are needed, as each overrides the selectors of the other. */
  dark: GeneratedTheme;
  /** Control radius in px; the other radii follow with {@link radiusScale}. */
  radius?: number;
  /** Value of `--ts-font-ui`, such as `"IBM Plex Sans", system-ui, sans-serif`. */
  fontUi?: string;
  /** Value of `--ts-font-mono`. */
  fontMono?: string;
  /** Density used where no `data-density` is set. */
  density?: DensityName;
  /** Cascade layer of the output. Defaults to `tessera.theme`, after the built-in tokens; `false` for none. */
  layer?: string | false;
}

/**
 * A stylesheet that overrides the built-in tokens with a custom theme: both appearances with the
 * same selectors as `tokens.css` (`data-theme` and `prefers-color-scheme`), the radii, fonts and the
 * default density. It goes in a cascade layer after `tessera.tokens`, so `data-theme` and
 * `data-density` on any element keep working and unlayered app styles still win.
 */
export function createThemeStylesheet(options: ThemeStylesheetOptions): string {
  const indent = options.layer === false ? "" : "  ";
  const block = (selector: string, lines: string[], extra = ""): string =>
    `${indent}${extra}${selector} {\n${lines.map((line) => `${indent}${extra}  ${line}`).join("\n")}\n${indent}${extra}}`;
  const themeLines = (theme: GeneratedTheme): string[] =>
    themeToCss(theme, "x")
      .split("\n")
      .slice(1, -2)
      .map((line) => line.trim());

  const root: string[] = [];
  if (options.fontUi) root.push(`--ts-font-ui: ${options.fontUi};`);
  if (options.fontMono) root.push(`--ts-font-mono: ${options.fontMono};`);
  if (options.radius !== undefined) {
    for (const [name, value] of Object.entries(radiusScale(options.radius))) {
      root.push(`--ts-radius-${name}: ${value};`);
    }
  }

  const sections: string[] = [];
  if (root.length > 0) sections.push(block(":root", root));
  if (options.density && options.density !== "default") {
    const values = Object.entries(density[options.density]).map(
      ([name, value]) => `--ts-${name}: ${value};`,
    );
    sections.push(block(":root:not([data-density])", values));
  }
  sections.push(block(`:root,\n${indent}[data-theme="light"]`, themeLines(options.light)));
  const dark = themeLines(options.dark);
  sections.push(block('[data-theme="dark"]', dark));
  sections.push(
    `${indent}@media (prefers-color-scheme: dark) {\n${block(':root:not([data-theme="light"])', dark, "  ")}\n${indent}}`,
  );
  const body = sections.join("\n\n");
  return options.layer === false
    ? `${body}\n`
    : `@layer ${options.layer ?? "tessera.theme"} {\n${body}\n}\n`;
}
