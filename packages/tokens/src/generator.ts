import { contrast, hexToOklch, type Oklch, oklchToHex, parseHex, toHex } from "./color.ts";
import {
  type ContrastResult,
  checkContrast,
  type ResolvedRoles,
  resolveRoles,
} from "./contrast.ts";
import type { Scale, StatusColors, StatusName, ThemeName } from "./tokens.ts";
import { themes } from "./tokens.ts";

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
