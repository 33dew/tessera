import { act, render, renderHook, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { hideOthers } from "../src/hide-others.ts";
import { getPageItems } from "../src/pagination.ts";
import { findTextMatch, foldText } from "../src/text-match.ts";
import { getVirtualRange, getVirtualRangeForOffsets, useVirtualList } from "../src/virtual-list.ts";

const pages = (page: number, pageCount: number, siblings?: number) =>
  getPageItems({ page, pageCount, siblings })
    .map((item) => (item.type === "page" ? String(item.page) : "…"))
    .join(" ");

function List() {
  const list = useVirtualList({ count: 1000, itemSize: 20, initialViewportSize: 100 });
  return (
    <div ref={list.scrollRef} data-testid="scroller" data-first={list.firstVisibleIndex}>
      {list.items.map((item) => (
        <span key={item.index}>row {item.index}</span>
      ))}
    </div>
  );
}

describe("getPageItems", () => {
  it("keeps a window around the current page and collapses gaps", () => {
    expect(pages(1, 65)).toBe("1 2 3 … 65");
    expect(pages(7, 65)).toBe("1 … 6 7 8 … 65");
    expect(pages(65, 65)).toBe("1 … 63 64 65");
    expect(pages(2, 5)).toBe("1 2 3 4 5");
    expect(pages(4, 9)).toBe("1 2 3 4 5 … 9");
    expect(pages(5, 20, 2)).toBe("1 2 3 4 5 6 7 … 20");
  });

  it("handles empty and out-of-range input", () => {
    expect(pages(1, 0)).toBe("");
    expect(pages(99, 3)).toBe("1 2 3");
    expect(getPageItems({ page: 7, pageCount: 65 })[1]).toEqual({
      type: "ellipsis",
      position: "start",
    });
  });
});

describe("text matching", () => {
  it("folds case, accents and special letters", () => {
    expect(foldText("Łódź")).toBe("lodz");
    expect(foldText("Søren Æbelø")).toBe("soren aebelo");
  });

  it("returns the match range in the original text", () => {
    expect(findTextMatch("Rosenberg & Söhne KG", "SOHNE")).toEqual([12, 17]);
    expect(findTextMatch("Łódź Kaliska", "lodz")).toEqual([0, 4]);
    expect(findTextMatch("Bergmann", "xyz")).toBeNull();
    expect(findTextMatch("Bergmann", "  ")).toBeNull();
  });
});

describe("getVirtualRange", () => {
  it("adds overscan around the visible rows and clamps to the list", () => {
    expect(getVirtualRange(10_000, 32, 0, 320, 5)).toEqual([0, 14]);
    expect(getVirtualRange(10_000, 32, 3200, 320, 5)).toEqual([95, 114]);
    expect(getVirtualRange(10_000, 32, 320_000, 320, 5)).toEqual([9994, 9999]);
    expect(getVirtualRange(0, 32, 0, 320, 5)).toBeNull();
  });
});

describe("useVirtualList", () => {
  it("renders a window of rows and scrolls a row into view", () => {
    const { result } = renderHook(() =>
      useVirtualList({ count: 10_000, itemSize: 32, initialViewportSize: 320 }),
    );
    expect(result.current.totalSize).toBe(320_000);
    expect(result.current.items).toHaveLength(15);
    act(() => result.current.scrollToIndex(5000));
    const indices = result.current.items.map((item) => item.index);
    expect(indices).toContain(5000);
    expect(result.current.items.length).toBeLessThan(25);
    expect(result.current.items.find((item) => item.index === 5000)?.start).toBe(160_000);
  });

  it("follows the scroll position of the element", () => {
    render(<List />);
    const scroller = screen.getByTestId("scroller");
    act(() => {
      scroller.scrollTop = 2000;
      scroller.dispatchEvent(new Event("scroll"));
    });
    expect(screen.getByText("row 100")).toBeInTheDocument();
    expect(screen.queryByText("row 0")).not.toBeInTheDocument();
    expect(scroller).toHaveAttribute("data-first", "100");
  });
});

describe("hideOthers", () => {
  it("makes siblings inert, nests and leaves pre-existing inert elements alone", () => {
    document.body.innerHTML = `
      <div id="app"></div><div id="frozen" inert></div>
      <div id="toasts" data-ts-inert-ignore></div>
      <div id="first"></div><div id="second"></div>`;
    const byId = (id: string) => document.getElementById(id) as HTMLElement;
    const undoFirst = hideOthers(byId("first"));
    expect(byId("app")).toHaveAttribute("inert");
    expect(byId("second")).toHaveAttribute("inert");
    expect(byId("toasts")).not.toHaveAttribute("inert");
    expect(byId("first")).not.toHaveAttribute("inert");
    const undoSecond = hideOthers(byId("second"));
    expect(byId("first")).toHaveAttribute("inert");
    undoSecond();
    expect(byId("first")).not.toHaveAttribute("inert");
    expect(byId("app")).toHaveAttribute("inert");
    expect(byId("second")).toHaveAttribute("inert");
    undoFirst();
    expect(byId("app")).not.toHaveAttribute("inert");
    expect(byId("second")).not.toHaveAttribute("inert");
    expect(byId("frozen")).toHaveAttribute("inert");
    document.body.innerHTML = "";
  });
});

describe("getVirtualRangeForOffsets", () => {
  const widths = [100, 200, 50, 150, 300];
  const offsets = widths.map((_, index) => widths.slice(0, index).reduce((a, b) => a + b, 0));
  const total = 800;

  it("finds the items that overlap the viewport", () => {
    expect(getVirtualRangeForOffsets(offsets, total, 0, 250, 0)).toEqual([0, 1]);
    expect(getVirtualRangeForOffsets(offsets, total, 120, 200, 0)).toEqual([1, 2]);
    expect(getVirtualRangeForOffsets(offsets, total, 500, 300, 0)).toEqual([4, 4]);
  });

  it("adds overscan within bounds", () => {
    expect(getVirtualRangeForOffsets(offsets, total, 300, 50, 1)).toEqual([1, 3]);
    expect(getVirtualRangeForOffsets(offsets, total, 0, 100, 2)).toEqual([0, 2]);
  });

  it("clamps scroll positions and handles no items", () => {
    expect(getVirtualRangeForOffsets(offsets, total, 5000, 300, 0)).toEqual([4, 4]);
    expect(getVirtualRangeForOffsets([], 0, 0, 300, 2)).toBeNull();
  });
});
