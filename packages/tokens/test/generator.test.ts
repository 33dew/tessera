import { describe, expect, it } from "vitest";
import { contrast, hexToOklch } from "../src/color.ts";
import { generateTheme, themeToCss } from "../src/generator.ts";
import { themes } from "../src/tokens.ts";

const lightness = (scale: readonly string[]): number[] => scale.map((hex) => hexToOklch(hex).l);

describe("generateTheme", () => {
  it("reproduces the built-in scales from the built-in accent", () => {
    for (const appearance of ["light", "dark"] as const) {
      const theme = generateTheme({ accent: themes[appearance].accent[8], appearance });
      theme.accent.forEach((hex, i) => {
        expect(contrast(hex, themes[appearance].accent[i] as string)).toBeLessThan(1.05);
      });
      theme.gray.forEach((hex, i) => {
        expect(contrast(hex, themes[appearance].gray[i] as string)).toBeLessThan(1.05);
      });
    }
  });

  it("keeps the input accent as step 9", () => {
    const theme = generateTheme({ accent: "#0E7C66", appearance: "light" });
    expect(theme.accent[8]).toBe("#0E7C66");
    expect(theme.roles.accent).toBe("#0E7C66");
  });

  it.each([
    ["#0E7C66", "#7D8A86", "light"],
    ["#C62A2F", "#8B8D98", "light"],
    ["#F5D90A", undefined, "light"],
    ["#3E63DD", "#8B8D98", "dark"],
    ["#12A594", "#7D8A86", "dark"],
    ["#FFB224", undefined, "dark"],
  ] as const)("accent %s on gray %s (%s) passes AA", (accent, gray, appearance) => {
    const theme = generateTheme({ accent, gray, appearance });
    const failures = theme.contrast.filter((r) => !r.passes && !r.foreground.startsWith("focus"));
    expect(failures).toEqual([]);
  });

  it("flips on-accent to dark text for light accents", () => {
    const theme = generateTheme({ accent: "#F5D90A", appearance: "light" });
    expect(theme.roles["on-accent"]).toBe("#1B1F24");
    expect(contrast(theme.roles["on-accent"], theme.roles.accent)).toBeGreaterThanOrEqual(4.5);
  });

  it("reports an accent that fails with both white and dark text", () => {
    const theme = generateTheme({ accent: "#E5484D", appearance: "light" });
    expect(theme.passesAA).toBe(false);
    expect(theme.contrast).toContainEqual(
      expect.objectContaining({ foreground: "on-accent", background: "accent", passes: false }),
    );
  });

  it("produces monotonic lightness", () => {
    const light = generateTheme({ accent: "#3E63DD", appearance: "light" });
    const dark = generateTheme({ accent: "#3E63DD", appearance: "dark" });
    const isMonotonic = (values: number[], dir: 1 | -1): boolean =>
      values.every((v, i) => i === 0 || (v - (values[i - 1] as number)) * dir >= -0.002);
    expect(isMonotonic(lightness(light.gray), -1)).toBe(true);
    expect(isMonotonic(lightness(dark.gray), 1)).toBe(true);
  });

  it("reports a too-light accent as a focus-ring failure instead of changing it", () => {
    const theme = generateTheme({ accent: "#F5D90A", appearance: "light" });
    expect(theme.accent[8]).toBe("#F5D90A");
    expect(theme.passesAA).toBe(false);
    expect(theme.contrast.some((r) => r.foreground === "focus" && !r.passes)).toBe(true);
  });

  it("serialises to CSS custom properties", () => {
    const css = themeToCss(generateTheme({ accent: "#0E7C66", appearance: "dark" }));
    expect(css).toContain('[data-theme="dark"] {');
    expect(css).toContain("--ts-accent-9: #0E7C66;");
    expect(css).toContain("--ts-on-accent:");
  });
});
