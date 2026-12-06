import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useId } from "../src/use-id.ts";

describe("useId", () => {
  it("prefers the given id", () => {
    expect(renderHook(() => useId("custom")).result.current).toBe("custom");
  });

  it("generates stable, selector-safe ids", () => {
    const { result, rerender } = renderHook(() => useId(undefined, "field"));
    const first = result.current;
    rerender();
    expect(result.current).toBe(first);
    expect(first).toMatch(/^field-[a-zA-Z0-9_-]+$/);
  });
});
