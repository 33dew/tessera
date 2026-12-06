import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { composeRefs } from "../src/compose-refs.ts";
import { composeEventHandlers, mergeProps } from "../src/merge-props.ts";
import { Slot } from "../src/slot.tsx";
import { VisuallyHidden } from "../src/visually-hidden.tsx";

describe("Slot", () => {
  it("renders the child with merged props, handlers and refs", async () => {
    const slotClick = vi.fn();
    const childClick = vi.fn((event: { preventDefault(): void }) => event.preventDefault());
    const slotRef = createRef<HTMLElement>();
    const childRef = createRef<HTMLAnchorElement>();
    render(
      <Slot
        className="base"
        data-state="open"
        onClick={slotClick}
        ref={slotRef}
        style={{ color: "red" }}
      >
        <a href="/home" className="child" onClick={childClick} ref={childRef} style={{ margin: 1 }}>
          Home
        </a>
      </Slot>,
    );
    const link = screen.getByRole("link", { name: "Home" });
    expect(link).toHaveClass("base", "child");
    expect(link).toHaveAttribute("data-state", "open");
    expect(link).toHaveStyle({ color: "rgb(255, 0, 0)", margin: "1px" });
    expect(slotRef.current).toBe(link);
    expect(childRef.current).toBe(link);
    await userEvent.click(link);
    expect(childClick).toHaveBeenCalledBefore(slotClick);
  });

  it("renders nothing without an element child", () => {
    const { container } = render(<Slot>text</Slot>);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("mergeProps", () => {
  it("lets child props win and ignores undefined", () => {
    expect(mergeProps({ id: "a", title: "x" }, { id: "b", title: undefined })).toEqual({
      id: "b",
      title: "x",
    });
  });
});

describe("composeEventHandlers", () => {
  it("skips the internal handler when the external one prevents default", () => {
    const internal = vi.fn();
    const handler = composeEventHandlers<Event>((event) => event.preventDefault(), internal);
    handler(new Event("click", { cancelable: true }));
    expect(internal).not.toHaveBeenCalled();
  });
});

describe("composeRefs", () => {
  it("runs React 19 ref cleanups and resets object refs", () => {
    const cleanup = vi.fn();
    const objectRef = createRef<HTMLDivElement>();
    const node = document.createElement("div");
    const unmount = composeRefs<HTMLDivElement>(objectRef, () => cleanup)(node);
    expect(objectRef.current).toBe(node);
    expect(typeof unmount).toBe("function");
    if (typeof unmount === "function") unmount();
    expect(cleanup).toHaveBeenCalled();
    expect(objectRef.current).toBeNull();
  });
});

describe("VisuallyHidden", () => {
  it("keeps content accessible", () => {
    render(
      <button type="button">
        <VisuallyHidden>Close</VisuallyHidden>
      </button>,
    );
    expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();
    expect(screen.getByText("Close")).toHaveStyle({ position: "absolute", width: "1px" });
  });
});
