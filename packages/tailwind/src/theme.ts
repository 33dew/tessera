import {
  breakpoint,
  dataCategoryNames,
  density,
  type RoleName,
  type ShadowName,
  type StatusName,
  sequentialSteps,
  type TextStyleName,
  text,
  themes,
} from "@tesseraui/tokens";

type Entries = [name: string, value: string][];

const ref = (token: string): string => `var(--ts-${token})`;

const steps = Array.from({ length: 12 }, (_, index) => index + 1);
const roleNames = Object.keys(themes.light.roles) as RoleName[];
const statusNames = Object.keys(themes.light.status) as StatusName[];
const shadowNames = Object.keys(themes.light.shadow) as ShadowName[];
const textNames = Object.keys(text) as TextStyleName[];
const radiusNames = ["none", "sm", "md", "lg", "xl", "full"] as const;
const densityNames = Object.keys(density.default).filter((name) => !name.endsWith("-font"));
const motionNames = ["fast", "base", "slow"] as const;

/** Colour utilities: `bg-surface`, `text-text-muted`, `border-border`, `bg-accent-3`, `text-danger-text`. */
export function colorEntries(): Entries {
  return [
    ...(["gray", "accent"] as const).flatMap((scale) =>
      steps.map((step): [string, string] => [`${scale}-${step}`, ref(`${scale}-${step}`)]),
    ),
    ...roleNames.map((role): [string, string] => [role, ref(role)]),
    ...statusNames.flatMap((status): [string, string][] => [
      [status, ref(status)],
      [`${status}-soft`, ref(`${status}-soft`)],
      [`${status}-text`, ref(`${status}-text`)],
    ]),
    ...dataCategoryNames.map((_, index): [string, string] => [
      `data-${index + 1}`,
      ref(`data-${index + 1}`),
    ]),
    ...sequentialSteps.map((_, index): [string, string] => [
      `data-seq-${index + 1}`,
      ref(`data-seq-${index + 1}`),
    ]),
    ...themes.light.data.diverging.map((_, index): [string, string] => [
      `data-div-${index + 1}`,
      ref(`data-div-${index + 1}`),
    ]),
  ];
}

/** Density-aware sizes: `h-control-height`, `px-control-padding-x`, `h-row-height`, `p-card-padding`. */
export function densityEntries(): Entries {
  return densityNames.map((name): [string, string] => [name, ref(name)]);
}

const dark = '[data-theme="dark"]';

/**
 * Tailwind CSS v4 stylesheet that maps every Tessera token onto the Tailwind theme with
 * `@theme inline`, so utilities read the live `--ts-*` variables and follow `data-theme` and
 * `data-density` without a rebuild. Adds the `dark`, `compact` and `comfortable` variants.
 */
export function buildThemeCss(): string {
  const line = (name: string, value: string): string => `  --${name}: ${value};`;
  const theme = [
    ...colorEntries().map(([name, value]) => line(`color-${name}`, value)),
    "",
    line("font-ui", ref("font-ui")),
    line("font-mono", ref("font-mono")),
    "",
    ...textNames.flatMap((name) => [
      line(`text-${name}`, ref(`text-${name}`)),
      line(`text-${name}--line-height`, ref(`text-${name}-line-height`)),
      line(`text-${name}--font-weight`, ref(`text-${name}-weight`)),
      line(`text-${name}--letter-spacing`, ref(`text-${name}-tracking`)),
    ]),
    line("text-control", ref("control-font")),
    line("text-label", ref("label-font")),
    "",
    ...radiusNames.map((name) => line(`radius-${name}`, ref(`radius-${name}`))),
    "",
    ...shadowNames.map((name) => line(`shadow-${name}`, ref(`shadow-${name}`))),
    "",
    ...densityEntries().map(([name, value]) => line(`spacing-${name}`, value)),
    "",
    line("ease-ts", ref("ease")),
    ...(Object.keys(breakpoint) as (keyof typeof breakpoint)[])
      .filter((name) => name !== "base")
      .map((name) => line(`breakpoint-${name}`, breakpoint[name])),
  ];
  return [
    "@theme inline {",
    ...theme,
    "}",
    "",
    "@custom-variant dark {",
    `  &:where(${dark}, ${dark} *) {`,
    "    @slot;",
    "  }",
    "  @media (prefers-color-scheme: dark) {",
    "    &:where(:root:not([data-theme]), :root:not([data-theme]) *) {",
    "      @slot;",
    "    }",
    "  }",
    "}",
    "",
    '@custom-variant compact (&:where([data-density="compact"], [data-density="compact"] *));',
    '@custom-variant comfortable (&:where([data-density="comfortable"], [data-density="comfortable"] *));',
    "",
  ].join("\n");
}

/** Shape of the Tailwind CSS v3 preset, kept local so the package does not need Tailwind's types. */
export interface TailwindPreset {
  darkMode: ["variant", string];
  theme: {
    extend: {
      colors: Record<string, string>;
      fontFamily: Record<string, string>;
      fontSize: Record<
        string,
        string | [string, { lineHeight: string; fontWeight: string; letterSpacing: string }]
      >;
      borderRadius: Record<string, string>;
      boxShadow: Record<string, string>;
      spacing: Record<string, string>;
      height: Record<string, string>;
      zIndex: Record<string, string>;
      transitionDuration: Record<string, string>;
      transitionTimingFunction: Record<string, string>;
    };
  };
}

/**
 * Tailwind CSS v3 preset with the same names as the v4 theme: `presets: [preset]` in
 * `tailwind.config.js`. The `dark:` variant follows `data-theme="dark"`.
 */
export const preset: TailwindPreset = {
  darkMode: ["variant", `&:where(${dark}, ${dark} *)`],
  theme: {
    extend: {
      colors: Object.fromEntries(colorEntries()),
      fontFamily: { ui: ref("font-ui"), mono: ref("font-mono") },
      fontSize: Object.fromEntries([
        ["control", ref("control-font")],
        ["label", ref("label-font")],
        ...textNames.map((name) => [
          name,
          [
            ref(`text-${name}`),
            {
              lineHeight: ref(`text-${name}-line-height`),
              fontWeight: ref(`text-${name}-weight`),
              letterSpacing: ref(`text-${name}-tracking`),
            },
          ],
        ]),
      ]),
      borderRadius: Object.fromEntries(radiusNames.map((name) => [name, ref(`radius-${name}`)])),
      boxShadow: Object.fromEntries(shadowNames.map((name) => [name, ref(`shadow-${name}`)])),
      spacing: Object.fromEntries(densityEntries()),
      height: Object.fromEntries(densityEntries()),
      zIndex: Object.fromEntries(
        ["sticky", "nav", "popover", "overlay", "toast", "tooltip"].map((name) => [
          name,
          ref(`z-${name}`),
        ]),
      ),
      transitionDuration: Object.fromEntries(
        motionNames.map((name) => [name, ref(`duration-${name}`)]),
      ),
      transitionTimingFunction: { ts: ref("ease") },
    },
  },
};
