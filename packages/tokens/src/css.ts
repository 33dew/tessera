import type { ColorValue, DensityName, ThemeName, ThemeTokens } from "./tokens.ts";
import {
  breakpoint,
  density,
  focusRing,
  font,
  fontWeight,
  icon,
  motion,
  radius,
  sequentialSteps,
  space,
  text,
  themes,
  zIndex,
} from "./tokens.ts";

/** Prefix of every Tessera custom property. */
export const prefix = "--ts-";

type Declarations = [name: string, value: string | number][];

const cssName = (key: string): string => key.replace(".", "-");

const colorValue = (value: ColorValue): string =>
  /^(gray|accent)-\d+$/.test(value) ? `var(${prefix}${value})` : value;

function themeDeclarations(name: ThemeName): Declarations {
  const theme: ThemeTokens = themes[name];
  return [
    ["color-scheme", name],
    ...theme.gray.map((value, i): [string, string] => [`gray-${i + 1}`, value]),
    ...theme.accent.map((value, i): [string, string] => [`accent-${i + 1}`, value]),
    ...Object.entries(theme.roles).map(([role, value]): [string, string] => [
      role,
      colorValue(value),
    ]),
    ...Object.entries(theme.status).flatMap(([status, colors]): [string, string][] => [
      [status, colors.solid],
      [`${status}-soft`, colors.soft],
      [`${status}-text`, colors.text],
    ]),
    ...Object.entries(theme.shadow).map(([level, value]): [string, string] => [
      `shadow-${level}`,
      value,
    ]),
    ...theme.data.categorical.map((value, i): [string, string] => [`data-${i + 1}`, value]),
    ...sequentialSteps.map((step, i): [string, string] => [
      `data-seq-${i + 1}`,
      `var(${prefix}accent-${step})`,
    ]),
    ...theme.data.diverging.map((value, i): [string, string] => [`data-div-${i + 1}`, value]),
  ];
}

function staticDeclarations(): Declarations {
  return [
    ["font-ui", font.ui],
    ["font-mono", font.mono],
    ...Object.entries(fontWeight).map(([key, value]): [string, number] => [
      `font-weight-${key}`,
      value,
    ]),
    ...Object.entries(text).flatMap(([key, style]): [string, string | number][] => [
      [`text-${key}`, style.size],
      [`text-${key}-line-height`, style.lineHeight],
      [`text-${key}-weight`, style.weight],
      [`text-${key}-tracking`, style.tracking],
      [`text-${key}-transform`, style.transform],
    ]),
    ...Object.entries(space).map(([key, value]): [string, string] => [
      `space-${cssName(key)}`,
      value,
    ]),
    ...Object.entries(radius).map(([key, value]): [string, string] => [`radius-${key}`, value]),
    ...Object.entries(zIndex).map(([key, value]): [string, number] => [`z-${key}`, value]),
    ...Object.entries(breakpoint).map(([key, value]): [string, string] => [`bp-${key}`, value]),
    ...Object.entries(motion.duration).map(([key, value]): [string, string] => [
      `duration-${key}`,
      value,
    ]),
    ["duration-loop", motion.loopDuration],
    ["ease", motion.ease],
    ["motion-factor", 1],
    ["focus-ring-width", focusRing.width],
    ["focus-ring-offset", focusRing.offset],
    ["focus-ring-inset-offset", focusRing.insetOffset],
    ...Object.entries(icon).flatMap(([key, value]): [string, string | number][] => [
      [`icon-${key}`, value.size],
      [`icon-${key}-stroke`, value.stroke],
    ]),
  ];
}

function densityDeclarations(name: DensityName): Declarations {
  return Object.entries(density[name]);
}

const reducedMotionDeclarations: Declarations = [
  ...Object.keys(motion.duration).map((key): [string, string] => [
    `duration-${key}`,
    motion.reducedDuration,
  ]),
  ["motion-factor", 0],
];

function block(selector: string, declarations: Declarations, indent = "  "): string {
  const body = declarations
    .map(([name, value]) =>
      name === "color-scheme"
        ? `${indent}  color-scheme: ${value};`
        : `${indent}  ${prefix}${name}: ${value};`,
    )
    .join("\n");
  return `${indent}${selector} {\n${body}\n${indent}}`;
}

/**
 * Builds the complete token stylesheet. Light is the default, `[data-theme]` forces a theme and
 * `prefers-color-scheme` applies when no theme attribute is set on the root. Density defaults to
 * `default` and is switched with `[data-density]` on any container. Reduced motion follows the
 * OS setting and can be forced with `[data-motion="reduce"]` or opted out with `[data-motion="full"]`.
 */
export function buildCss(): string {
  const sections = [
    block(":root", [...staticDeclarations(), ...densityDeclarations("default")]),
    block(':root,\n  [data-theme="light"]', themeDeclarations("light")),
    block('[data-theme="dark"]', themeDeclarations("dark")),
    `  @media (prefers-color-scheme: dark) {\n${block(':root:not([data-theme="light"])', themeDeclarations("dark"), "    ")}\n  }`,
    block('[data-density="compact"]', densityDeclarations("compact")),
    block('[data-density="default"]', densityDeclarations("default")),
    block('[data-density="comfortable"]', densityDeclarations("comfortable")),
    `  @media (prefers-reduced-motion: reduce) {\n${block(':root:not([data-motion="full"])', reducedMotionDeclarations, "    ")}\n  }`,
    block('[data-motion="reduce"]', reducedMotionDeclarations),
  ];
  return `@layer tessera.tokens {\n${sections.join("\n\n")}\n}\n`;
}

/** Every custom property name the stylesheet defines, without the `--ts-` prefix. */
export function tokenNames(): string[] {
  const names = [
    ...staticDeclarations(),
    ...densityDeclarations("default"),
    ...themeDeclarations("light"),
  ]
    .map(([name]) => name)
    .filter((name) => name !== "color-scheme");
  return [...new Set(names)];
}
