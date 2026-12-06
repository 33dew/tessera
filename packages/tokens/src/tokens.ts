export type Step = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

export type Scale = readonly [
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
];

export type ThemeName = "light" | "dark";

export type DensityName = "compact" | "default" | "comfortable";

export type ScaleRef = `gray-${Step}` | `accent-${Step}`;

/** A colour value: a reference to a palette step (`gray-2`) or a raw CSS colour. */
export type ColorValue = ScaleRef | `#${string}` | `rgba(${string})`;

export type RoleName =
  | "bg"
  | "surface"
  | "surface-raised"
  | "surface-sunken"
  | "border"
  | "border-strong"
  | "border-control"
  | "border-hover"
  | "fill"
  | "fill-hover"
  | "hover"
  | "text"
  | "text-muted"
  | "text-faint"
  | "accent"
  | "accent-hover"
  | "on-accent"
  | "accent-soft"
  | "accent-text"
  | "focus"
  | "danger-hover"
  | "scrim";

/**
 * Elevations `e1`–`e3` for floating surfaces, `pressed` and `pressed-soft` for the inset of pressed
 * buttons on solid and soft fills, `thumb` for switch and slider thumbs.
 */
export type ShadowName = "e1" | "e2" | "e3" | "pressed" | "pressed-soft" | "thumb";

export type StatusName = "success" | "warning" | "danger" | "info" | "neutral";

export interface StatusColors {
  /** Solid fill, carries white text and icons. */
  solid: string;
  /** Soft background for badges and banners. */
  soft: string;
  /** Text and icons on `soft` and on surfaces. */
  text: string;
}

export interface ThemeTokens {
  gray: Scale;
  accent: Scale;
  roles: Record<RoleName, ColorValue>;
  status: Record<StatusName, StatusColors>;
  shadow: Record<ShadowName, string>;
  data: {
    categorical: readonly string[];
    diverging: readonly string[];
  };
}

export const themes: Record<ThemeName, ThemeTokens> = {
  light: {
    gray: [
      "#FCFCFD",
      "#F6F7F9",
      "#EEF0F3",
      "#E6E9ED",
      "#DDE1E6",
      "#D2D7DD",
      "#C2C8D0",
      "#A7AFB9",
      "#8A939E",
      "#7A838E",
      "#5D6570",
      "#1B1F24",
    ],
    accent: [
      "#FDFCFF",
      "#F8F6FF",
      "#F0EDFE",
      "#E6E1FD",
      "#D9D2FB",
      "#C8BEF7",
      "#AFA0F0",
      "#8E7AE6",
      "#5B43D6",
      "#4E36C4",
      "#4531B0",
      "#221659",
    ],
    roles: {
      bg: "gray-2",
      surface: "#FFFFFF",
      "surface-raised": "#FFFFFF",
      "surface-sunken": "gray-3",
      border: "gray-5",
      "border-strong": "gray-7",
      "border-control": "gray-9",
      "border-hover": "gray-10",
      fill: "gray-3",
      "fill-hover": "gray-4",
      hover: "gray-2",
      text: "gray-12",
      "text-muted": "gray-11",
      "text-faint": "gray-9",
      accent: "accent-9",
      "accent-hover": "accent-10",
      "on-accent": "#FFFFFF",
      "accent-soft": "accent-3",
      "accent-text": "accent-11",
      focus: "accent-9",
      "danger-hover": "#B02A25",
      scrim: "rgba(16,20,24,.40)",
    },
    status: {
      success: { solid: "#1E7B3E", soft: "#E7F5EC", text: "#18653A" },
      warning: { solid: "#B45309", soft: "#FEF3E2", text: "#8A4A0B" },
      danger: { solid: "#C8312B", soft: "#FDECEC", text: "#A82520" },
      info: { solid: "#1F6FC4", soft: "#E8F1FC", text: "#1A5DA6" },
      neutral: { solid: "#5D6570", soft: "#EEF0F2", text: "#3F4650" },
    },
    shadow: {
      e1: "0 1px 2px rgba(16,20,24,.06), 0 1px 1px rgba(16,20,24,.04)",
      e2: "0 6px 16px -4px rgba(16,20,24,.12), 0 2px 4px -2px rgba(16,20,24,.06)",
      e3: "0 20px 48px -12px rgba(16,20,24,.22), 0 6px 16px -6px rgba(16,20,24,.10)",
      pressed: "inset 0 1px 2px rgba(0,0,0,.24)",
      "pressed-soft": "inset 0 1px 2px rgba(0,0,0,.12)",
      thumb: "0 1px 1px rgba(0,0,0,.2)",
    },
    data: {
      categorical: [
        "#5B43D6",
        "#C27A0E",
        "#2F7FD8",
        "#00897B",
        "#9446C4",
        "#5E9A22",
        "#E0609A",
        "#B4531B",
      ],
      diverging: ["#B4531B", "#D98A5C", "#EDC3A6", "#E6E9ED", "#A9C8EE", "#5F9EE3", "#2F7FD8"],
    },
  },
  dark: {
    gray: [
      "#111315",
      "#16191C",
      "#1C2024",
      "#22272C",
      "#282E34",
      "#30373E",
      "#3C444C",
      "#4F5963",
      "#6B7580",
      "#7A848F",
      "#A9B1BA",
      "#EDEFF2",
    ],
    accent: [
      "#121120",
      "#17152A",
      "#201B3F",
      "#27204F",
      "#2E275D",
      "#382F6E",
      "#463C86",
      "#5848A8",
      "#6E58E8",
      "#6250DD",
      "#B3A6FF",
      "#E4DFFF",
    ],
    roles: {
      bg: "gray-1",
      surface: "gray-2",
      "surface-raised": "gray-3",
      "surface-sunken": "#0C0E10",
      border: "gray-5",
      "border-strong": "gray-7",
      "border-control": "gray-9",
      "border-hover": "gray-10",
      fill: "gray-4",
      "fill-hover": "gray-5",
      hover: "gray-3",
      text: "gray-12",
      "text-muted": "gray-11",
      "text-faint": "gray-9",
      accent: "accent-9",
      "accent-hover": "accent-10",
      "on-accent": "#FFFFFF",
      "accent-soft": "accent-3",
      "accent-text": "accent-11",
      focus: "accent-9",
      "danger-hover": "#BC342E",
      scrim: "rgba(0,0,0,.62)",
    },
    status: {
      success: { solid: "#23824A", soft: "#12261A", text: "#6DD394" },
      warning: { solid: "#A8570A", soft: "#2A1D0B", text: "#F2B65A" },
      danger: { solid: "#D13C35", soft: "#2C1414", text: "#FF8F87" },
      info: { solid: "#2A74C9", soft: "#0F1E33", text: "#79B3F5" },
      neutral: { solid: "#4F5963", soft: "#22272C", text: "#C3C9D0" },
    },
    shadow: {
      e1: "0 1px 2px rgba(0,0,0,.45)",
      e2: "0 8px 20px -4px rgba(0,0,0,.6), 0 0 0 1px rgba(255,255,255,.03)",
      e3: "0 24px 56px -12px rgba(0,0,0,.75), 0 0 0 1px rgba(255,255,255,.04)",
      pressed: "inset 0 1px 2px rgba(0,0,0,.24)",
      "pressed-soft": "inset 0 1px 2px rgba(0,0,0,.12)",
      thumb: "0 1px 1px rgba(0,0,0,.2)",
    },
    data: {
      categorical: [
        "#7C68F0",
        "#D08C22",
        "#4C9BF0",
        "#1FB3A1",
        "#B26AE6",
        "#6FAA2E",
        "#E46CB4",
        "#E0702E",
      ],
      diverging: ["#E0702E", "#A9572A", "#5C3A26", "#30373E", "#23446B", "#3A6FB3", "#4C9BF0"],
    },
  },
};

/** Names of the categorical data colours, in their fixed assignment order. */
export const dataCategoryNames: readonly string[] = [
  "Iris",
  "Amber",
  "Azure",
  "Teal",
  "Violet",
  "Moss",
  "Rose",
  "Rust",
];

/** Sequential data ramp: accent steps 3 to 11 of the active theme. */
export const sequentialSteps: readonly Step[] = [3, 4, 5, 6, 7, 8, 9, 10, 11];

export const font = {
  ui: '"Inter", "Inter Variable", system-ui, -apple-system, "Segoe UI", sans-serif',
  mono: '"JetBrains Mono", "JetBrains Mono Variable", ui-monospace, "SFMono-Regular", Menlo, monospace',
} as const;

export const fontWeight = {
  regular: 400,
  medium: 500,
  semibold: 600,
} as const;

export interface TextStyle {
  size: string;
  lineHeight: string;
  weight: number;
  tracking: string;
  transform: "none" | "uppercase";
}

export type TextStyleName = "3xl" | "2xl" | "xl" | "lg" | "md" | "base" | "sm" | "xs" | "2xs";

export const text: Record<TextStyleName, TextStyle> = {
  "3xl": { size: "36px", lineHeight: "44px", weight: 600, tracking: "-0.02em", transform: "none" },
  "2xl": { size: "28px", lineHeight: "34px", weight: 600, tracking: "-0.02em", transform: "none" },
  xl: { size: "22px", lineHeight: "28px", weight: 600, tracking: "-0.01em", transform: "none" },
  lg: { size: "18px", lineHeight: "26px", weight: 600, tracking: "-0.01em", transform: "none" },
  md: { size: "16px", lineHeight: "24px", weight: 500, tracking: "0", transform: "none" },
  base: { size: "14px", lineHeight: "20px", weight: 400, tracking: "0", transform: "none" },
  sm: { size: "13px", lineHeight: "20px", weight: 400, tracking: "0", transform: "none" },
  xs: { size: "12px", lineHeight: "16px", weight: 500, tracking: "0", transform: "none" },
  "2xs": {
    size: "11px",
    lineHeight: "16px",
    weight: 600,
    tracking: "0.04em",
    transform: "uppercase",
  },
};

/** Spacing scale. Half steps use a dash in CSS: `space-0.5` is `--ts-space-0-5`. */
export const space = {
  "0.5": "2px",
  "1": "4px",
  "1.5": "6px",
  "2": "8px",
  "3": "12px",
  "4": "16px",
  "5": "20px",
  "6": "24px",
  "8": "32px",
  "10": "40px",
  "12": "48px",
  "16": "64px",
} as const;

export const radius = {
  none: "0",
  sm: "4px",
  md: "6px",
  lg: "10px",
  xl: "14px",
  full: "9999px",
} as const;

export const zIndex = {
  base: 0,
  sticky: 10,
  nav: 20,
  popover: 30,
  overlay: 40,
  toast: 50,
  tooltip: 60,
} as const;

/** Minimum viewport widths. CSS custom properties cannot be used in media queries, use these in JS. */
export const breakpoint = {
  base: "0px",
  sm: "640px",
  md: "768px",
  lg: "1024px",
  xl: "1280px",
} as const;

export const motion = {
  duration: {
    fast: "120ms",
    base: "180ms",
    slow: "240ms",
  },
  /** Every duration is capped to this when reduced motion is requested. */
  reducedDuration: "120ms",
  /** One cycle of looping indicators (indeterminate progress, skeleton shimmer), which stop under reduced motion instead. */
  loopDuration: "1400ms",
  ease: "cubic-bezier(0.2, 0, 0, 1)",
} as const;

export const focusRing = {
  width: "2px",
  offset: "2px",
  /** Offset used inside grids and tables so the ring never clips. */
  insetOffset: "-2px",
} as const;

export interface IconSize {
  size: string;
  /** Stroke width in 24-unit viewBox coordinates. */
  stroke: number;
}

export const icon: Record<"xs" | "sm" | "md" | "lg" | "xl", IconSize> = {
  xs: { size: "12px", stroke: 2 },
  sm: { size: "14px", stroke: 2.15 },
  md: { size: "16px", stroke: 2.25 },
  lg: { size: "20px", stroke: 1.8 },
  xl: { size: "24px", stroke: 1.75 },
};

export type DensityTokenName =
  | "control-height"
  | "control-padding-x"
  | "control-font"
  | "icon-size"
  | "field-gap"
  | "row-height"
  | "cell-padding-x"
  | "item-height"
  | "check-size"
  | "card-padding"
  | "label-font";

export const density: Record<DensityName, Record<DensityTokenName, string>> = {
  compact: {
    "control-height": "28px",
    "control-padding-x": "8px",
    "control-font": "13px",
    "icon-size": "14px",
    "field-gap": "12px",
    "row-height": "32px",
    "cell-padding-x": "8px",
    "item-height": "28px",
    "check-size": "14px",
    "card-padding": "16px",
    "label-font": "12px",
  },
  default: {
    "control-height": "32px",
    "control-padding-x": "12px",
    "control-font": "14px",
    "icon-size": "16px",
    "field-gap": "16px",
    "row-height": "40px",
    "cell-padding-x": "12px",
    "item-height": "32px",
    "check-size": "16px",
    "card-padding": "20px",
    "label-font": "13px",
  },
  comfortable: {
    "control-height": "40px",
    "control-padding-x": "14px",
    "control-font": "14px",
    "icon-size": "20px",
    "field-gap": "20px",
    "row-height": "48px",
    "cell-padding-x": "16px",
    "item-height": "36px",
    "check-size": "18px",
    "card-padding": "24px",
    "label-font": "13px",
  },
};
