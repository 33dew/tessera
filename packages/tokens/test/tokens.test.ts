import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { checkThemeContrast, resolveRoles } from "../src/contrast.ts";
import { buildCss, tokenNames } from "../src/css.ts";
import { themes } from "../src/tokens.ts";
import { cssVar } from "../src/vars.ts";

const css = readFileSync(new URL("../src/tokens.css", import.meta.url), "utf8");

describe("tokens.css", () => {
  it("is generated from the token source (run `pnpm --filter @tesseraui/tokens generate`)", () => {
    expect(css).toBe(buildCss());
  });

  it("wraps everything in the tessera.tokens layer", () => {
    expect(css.startsWith("@layer tessera.tokens {")).toBe(true);
  });

  it("defines every token name", () => {
    for (const name of tokenNames()) {
      expect(css).toContain(`--ts-${name}:`);
    }
  });

  it("switches theme by attribute and by OS preference", () => {
    expect(css).toContain('[data-theme="dark"] {');
    expect(css).toContain(
      '@media (prefers-color-scheme: dark) {\n    :root:not([data-theme="light"]) {',
    );
  });

  it("defines all three densities and reduced motion", () => {
    for (const density of ["compact", "default", "comfortable"]) {
      expect(css).toContain(`[data-density="${density}"] {`);
    }
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain('[data-motion="reduce"] {');
  });
});

describe("themes", () => {
  it.each(["light", "dark"] as const)("%s has two 12-step scales", (name) => {
    expect(themes[name].gray).toHaveLength(12);
    expect(themes[name].accent).toHaveLength(12);
  });

  it("resolves palette references to the design values", () => {
    expect(resolveRoles(themes.light).bg).toBe("#F6F7F9");
    expect(resolveRoles(themes.light)["accent-text"]).toBe("#4531B0");
    expect(resolveRoles(themes.dark).surface).toBe("#16191C");
    expect(resolveRoles(themes.dark).fill).toBe("#22272C");
  });

  it.each(["light", "dark"] as const)("%s meets WCAG AA for every key role pair", (name) => {
    const failures = checkThemeContrast(name).filter((result) => !result.passes);
    expect(failures).toEqual([]);
  });
});

describe("cssVar", () => {
  it("references a token with an optional fallback", () => {
    expect(cssVar("text-muted")).toBe("var(--ts-text-muted)");
    expect(cssVar("radius-md", "6px")).toBe("var(--ts-radius-md, 6px)");
  });
});
