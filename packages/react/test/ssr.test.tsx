// @vitest-environment node
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ssrFixtures } from "./ssr-fixtures.tsx";

describe("server rendering", () => {
  let errors: unknown[][];

  beforeEach(() => {
    errors = [];
    vi.spyOn(console, "error").mockImplementation((...args) => errors.push(args));
    vi.spyOn(console, "warn").mockImplementation((...args) => errors.push(args));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("runs without a DOM", () => {
    expect(typeof window).toBe("undefined");
    expect(typeof document).toBe("undefined");
  });

  it.each(Object.entries(ssrFixtures))("renders %s to a string", (_name, Fixture) => {
    expect(() => renderToString(<Fixture />)).not.toThrow();
    expect(errors).toEqual([]);
  });
});
