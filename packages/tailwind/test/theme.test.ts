import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname } from "node:path";
import { tokenNames } from "@tesseraui/tokens";
import postcss from "postcss";
import { compile } from "tailwindcss";
import tailwind3 from "tailwindcss3";
import { describe, expect, it } from "vitest";
import { buildThemeCss, colorEntries, preset } from "../src/index.ts";

const require = createRequire(import.meta.url);
const themeCss = readFileSync(new URL("../src/theme.css", import.meta.url), "utf8");

const candidates = [
  "bg-surface",
  "text-text-muted",
  "border-border-strong",
  "bg-accent-9",
  "text-on-accent",
  "bg-danger-soft",
  "text-danger-text",
  "fill-data-3",
  "rounded-md",
  "shadow-e2",
  "font-ui",
  "font-mono",
  "text-sm",
  "text-2xs",
  "text-control",
  "h-control-height",
  "px-control-padding-x",
  "p-card-padding",
  "gap-field-gap",
  "size-icon-size",
  "ease-ts",
  "dark:bg-surface-raised",
  "compact:h-row-height",
  "comfortable:px-cell-padding-x",
];

async function buildV4(classes: readonly string[]): Promise<string> {
  const compiler = await compile(`@import "tailwindcss";\n${themeCss}`, {
    base: import.meta.dirname,
    loadStylesheet: async (id: string) => {
      const path = require.resolve(id === "tailwindcss" ? "tailwindcss/index.css" : id);
      return { path, base: dirname(path), content: readFileSync(path, "utf8") };
    },
  });
  return compiler.build([...classes]);
}

function rule(selector: string, declaration: string): RegExp {
  const escaped = selector.replace(/[.:\\[\]]/g, (char) => `\\${char}`);
  return new RegExp(`${escaped}[^{]*\\{[^}]*${declaration.replace(/[()]/g, "\\$&")}`);
}

describe("theme.css", () => {
  it("is generated from the tokens (run `pnpm --filter @tesseraui/tailwind generate`)", () => {
    expect(themeCss).toBe(buildThemeCss());
  });

  it("only references tokens that exist", () => {
    const known = new Set(tokenNames());
    const referenced = [...themeCss.matchAll(/var\(--ts-([a-z0-9-]+)\)/g)].map((match) => match[1]);
    expect(referenced.filter((name) => !known.has(name ?? ""))).toEqual([]);
  });

  it("maps every colour role", () => {
    const names = colorEntries().map(([name]) => name);
    expect(names).toEqual(
      expect.arrayContaining([
        "bg",
        "surface",
        "text",
        "text-muted",
        "accent",
        "on-accent",
        "focus",
      ]),
    );
  });
});

describe("Tailwind v4", () => {
  it("generates utilities that read the live tokens", async () => {
    const css = await buildV4(candidates);
    expect(css).toMatch(rule(".bg-surface", "background-color: var(--ts-surface)"));
    expect(css).toMatch(rule(".text-text-muted", "color: var(--ts-text-muted)"));
    expect(css).toMatch(rule(".border-border-strong", "border-color: var(--ts-border-strong)"));
    expect(css).toMatch(rule(".bg-accent-9", "background-color: var(--ts-accent-9)"));
    expect(css).toMatch(rule(".text-danger-text", "color: var(--ts-danger-text)"));
    expect(css).toMatch(rule(".fill-data-3", "fill: var(--ts-data-3)"));
    expect(css).toMatch(rule(".rounded-md", "border-radius: var(--ts-radius-md)"));
    expect(css).toMatch(rule(".font-ui", "font-family: var(--ts-font-ui)"));
    expect(css).toMatch(rule(".text-sm", "font-size: var(--ts-text-sm)"));
    expect(css).toMatch(rule(".text-sm", "var(--ts-text-sm-line-height)"));
    expect(css).toMatch(rule(".text-control", "font-size: var(--ts-control-font)"));
    expect(css).toMatch(rule(".h-control-height", "height: var(--ts-control-height)"));
    expect(css).toMatch(rule(".p-card-padding", "padding: var(--ts-card-padding)"));
    expect(css).toMatch(rule(".gap-field-gap", "gap: var(--ts-field-gap)"));
    expect(css).toMatch(/\.shadow-e2[^{]*\{[^}]*var\(--ts-shadow-e2\)/);
    expect(css).toMatch(/\.ease-ts[^{]*\{[^}]*var\(--ts-ease\)/);
  });

  it("adds dark and density variants that follow the data attributes", async () => {
    const css = await buildV4(["dark:bg-surface-raised", "compact:h-row-height"]);
    expect(css).toContain('[data-theme="dark"]');
    expect(css).toContain("prefers-color-scheme: dark");
    expect(css).toContain('[data-density="compact"]');
    expect(css).toContain("var(--ts-surface-raised)");
    expect(css).toContain("var(--ts-row-height)");
  });

  it("ignores unknown names instead of inventing values", async () => {
    const css = await buildV4(["bg-surface-nope", "h-control-nope"]);
    expect(css).not.toContain("surface-nope");
    expect(css).not.toContain("control-nope");
  });
});

describe("Tailwind v3 preset", () => {
  it("generates the same utilities", async () => {
    const html = `<div class="${candidates.join(" ")}"></div>`;
    const result = await postcss([
      tailwind3({ content: [{ raw: html }], presets: [preset], corePlugins: { preflight: false } }),
    ]).process("@tailwind utilities;", { from: undefined });
    const css = result.css;
    expect(css).toMatch(rule(".bg-surface", "background-color: var(--ts-surface)"));
    expect(css).toMatch(rule(".text-text-muted", "color: var(--ts-text-muted)"));
    expect(css).toMatch(rule(".rounded-md", "border-radius: var(--ts-radius-md)"));
    expect(css).toMatch(rule(".text-sm", "font-size: var(--ts-text-sm)"));
    expect(css).toMatch(rule(".h-control-height", "height: var(--ts-control-height)"));
    expect(css).toMatch(rule(".shadow-e2", "var(--ts-shadow-e2)"));
    expect(css).toContain('[data-theme="dark"]');
  });
});
