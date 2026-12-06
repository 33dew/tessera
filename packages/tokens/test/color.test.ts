import { describe, expect, it } from "vitest";
import { contrast, hexToOklch, oklchToHex, parseHex, toHex } from "../src/color.ts";

describe("color", () => {
  it("parses short and long hex", () => {
    expect(parseHex("#fff")).toEqual({ r: 1, g: 1, b: 1 });
    expect(toHex(parseHex("5b43d6"))).toBe("#5B43D6");
  });

  it("rejects invalid input", () => {
    expect(() => parseHex("rgb(0,0,0)")).toThrow(TypeError);
  });

  it("matches the WCAG contrast extremes", () => {
    expect(contrast("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
    expect(contrast("#777777", "#777777")).toBe(1);
  });

  it("round-trips through OKLCH", () => {
    for (const hex of ["#5B43D6", "#1B1F24", "#F6F7F9", "#C27A0E", "#FFFFFF", "#000000"]) {
      expect(oklchToHex(hexToOklch(hex))).toBe(hex);
    }
  });

  it("maps out-of-gamut colours back into sRGB", () => {
    const hex = oklchToHex({ l: 0.6, c: 0.5, h: 145 });
    expect(hex).toMatch(/^#[0-9A-F]{6}$/);
  });
});
