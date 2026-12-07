import { describe, expect, it } from "vitest";
import { createThemeStylesheet, generateTheme, radiusScale } from "../src/generator.ts";

const light = generateTheme({ accent: "#0B7A6A", appearance: "light" });
const dark = generateTheme({ accent: "#0F7F70", appearance: "dark" });

function blockOf(css: string, selector: string): string {
  const start = css.indexOf(`${selector} {`);
  expect(start).toBeGreaterThanOrEqual(0);
  return css.slice(start, css.indexOf("}", start));
}

describe("radiusScale", () => {
  it("reproduces the default radii from 6px", () => {
    expect(radiusScale(6)).toEqual({ sm: "4px", md: "6px", lg: "10px", xl: "14px" });
  });

  it("never goes below zero", () => {
    expect(radiusScale(0)).toEqual({ sm: "0px", md: "0px", lg: "0px", xl: "0px" });
    expect(radiusScale(1).sm).toBe("0px");
  });
});

describe("createThemeStylesheet", () => {
  it("overrides both themes with the selectors of tokens.css, in a later layer", () => {
    const css = createThemeStylesheet({ light, dark });
    expect(css.startsWith("@layer tessera.theme {")).toBe(true);
    expect(blockOf(css, '[data-theme="light"]')).toContain(`--ts-accent-9: ${light.accent[8]};`);
    expect(blockOf(css, '[data-theme="dark"]')).toContain(`--ts-accent-9: ${dark.accent[8]};`);
    const media = css.slice(css.indexOf("@media (prefers-color-scheme: dark)"));
    expect(blockOf(media, ':root:not([data-theme="light"])')).toContain(
      `--ts-bg: ${dark.roles.bg};`,
    );
    expect(css.indexOf('[data-theme="light"]')).toBeLessThan(css.indexOf('[data-theme="dark"]'));
  });

  it("adds radii, fonts and the default density only when asked", () => {
    const plain = createThemeStylesheet({ light, dark });
    expect(plain).not.toContain("--ts-radius-md");
    expect(plain).not.toContain("data-density");
    const css = createThemeStylesheet({
      light,
      dark,
      radius: 9,
      fontUi: "system-ui, sans-serif",
      density: "compact",
    });
    const root = blockOf(css, ":root");
    expect(root).toContain("--ts-font-ui: system-ui, sans-serif;");
    expect(root).toContain("--ts-radius-md: 9px;");
    expect(root).toContain("--ts-radius-lg: 15px;");
    const density = blockOf(css, ":root:not([data-density])");
    expect(density).toContain("--ts-control-height: 28px;");
    expect(createThemeStylesheet({ light, dark, density: "default" })).not.toContain(
      "data-density",
    );
  });

  it("can skip the layer or use another one", () => {
    expect(createThemeStylesheet({ light, dark, layer: false }).startsWith(":root,")).toBe(true);
    expect(createThemeStylesheet({ light, dark, layer: "brand" })).toMatch(/^@layer brand \{/);
  });

  it("produces balanced braces", () => {
    const css = createThemeStylesheet({ light, dark, radius: 4, density: "comfortable" });
    expect(css.split("{").length).toBe(css.split("}").length);
  });
});
