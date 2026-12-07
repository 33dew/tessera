import { act } from "@testing-library/react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ssrFixtures } from "./ssr-fixtures.tsx";

describe("hydration", () => {
  let errors: unknown[][];
  let root: Root | undefined;
  let container: HTMLDivElement;

  beforeEach(() => {
    errors = [];
    vi.spyOn(console, "error").mockImplementation((...args) => errors.push(args));
    container = document.createElement("div");
    document.body.append(container);
  });

  afterEach(() => {
    act(() => root?.unmount());
    root = undefined;
    container.remove();
    vi.restoreAllMocks();
  });

  it.each(Object.entries(ssrFixtures))("hydrates %s without mismatches", (_name, Fixture) => {
    container.innerHTML = renderToString(<Fixture />);
    const recoverable: unknown[] = [];
    act(() => {
      root = hydrateRoot(container, <Fixture />, {
        onRecoverableError: (error) => recoverable.push(error),
      });
    });
    expect(recoverable).toEqual([]);
    expect(errors).toEqual([]);
  });
});
