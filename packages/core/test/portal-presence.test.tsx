import { act, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Portal } from "../src/portal.tsx";
import { Presence } from "../src/presence.tsx";

describe("Portal", () => {
  it("renders into document.body by default", () => {
    const { container } = render(
      <Portal>
        <p>Floating</p>
      </Portal>,
    );
    expect(container).toBeEmptyDOMElement();
    expect(document.body).toContainElement(screen.getByText("Floating"));
  });

  it("renders into a custom container or in place", () => {
    const target = document.createElement("div");
    document.body.append(target);
    render(
      <>
        <Portal container={target}>
          <p>Inside</p>
        </Portal>
        <Portal disabled>
          <p>In place</p>
        </Portal>
      </>,
    );
    expect(target).toContainElement(screen.getByText("Inside"));
    expect(target).not.toContainElement(screen.getByText("In place"));
    target.remove();
  });
});

function Content({ open }: { open: boolean }) {
  return (
    <Presence present={open}>
      <div style={{ animationName: open ? "none" : "fade-out" }}>Content</div>
    </Presence>
  );
}

describe("Presence", () => {
  it("unmounts immediately without an exit animation", () => {
    const { rerender } = render(
      <Presence present>
        <div>Content</div>
      </Presence>,
    );
    expect(screen.getByText("Content")).toBeInTheDocument();
    rerender(
      <Presence present={false}>
        <div>Content</div>
      </Presence>,
    );
    expect(screen.queryByText("Content")).not.toBeInTheDocument();
  });

  it("waits for the exit animation to end", () => {
    const { rerender } = render(<Content open />);
    rerender(<Content open={false} />);
    const element = screen.getByText("Content");
    expect(element).toBeInTheDocument();
    act(() => {
      element.dispatchEvent(
        Object.assign(new Event("animationend"), { animationName: "fade-out" }),
      );
    });
    expect(screen.queryByText("Content")).not.toBeInTheDocument();
  });

  it("keeps force-mounted content and exposes presence to render functions", () => {
    const { rerender } = render(
      <Presence present={false}>
        {({ present }) => <div data-state={present ? "open" : "closed"}>Panel</div>}
      </Presence>,
    );
    expect(screen.getByText("Panel")).toHaveAttribute("data-state", "closed");
    rerender(
      <Presence present>
        {({ present }) => <div data-state={present ? "open" : "closed"}>Panel</div>}
      </Presence>,
    );
    expect(screen.getByText("Panel")).toHaveAttribute("data-state", "open");
  });
});
