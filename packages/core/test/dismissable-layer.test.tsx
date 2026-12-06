import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { flushSync } from "react-dom";
import { describe, expect, it, vi } from "vitest";
import { DismissableLayer } from "../src/dismissable-layer.tsx";
import { Portal } from "../src/portal.tsx";
import { Presence } from "../src/presence.tsx";

const tick = () => act(() => new Promise((resolve) => setTimeout(resolve, 0)));

function Nested({ onOuterDismiss }: { onOuterDismiss: () => void }) {
  const [inner, setInner] = useState(true);
  return (
    <DismissableLayer onDismiss={onOuterDismiss}>
      <p>Outer</p>
      {inner && (
        <Portal>
          <DismissableLayer onDismiss={() => setInner(false)}>
            <button type="button">Inner</button>
          </DismissableLayer>
        </Portal>
      )}
    </DismissableLayer>
  );
}

function Opener({ onDismiss }: { onDismiss: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onPointerDown={() => flushSync(() => setOpen(true))}>
        Open
      </button>
      {open && <DismissableLayer onDismiss={onDismiss}>Menu</DismissableLayer>}
    </>
  );
}

function Closing({ onOuterDismiss }: { onOuterDismiss: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <DismissableLayer onDismiss={onOuterDismiss}>
      <button type="button" onClick={() => setOpen(true)}>
        Open
      </button>
      <Presence present={open}>
        <DismissableLayer
          style={{ animationName: open ? "none" : "fade-out" }}
          onDismiss={() => setOpen(false)}
        >
          Inner
        </DismissableLayer>
      </Presence>
    </DismissableLayer>
  );
}

describe("DismissableLayer", () => {
  it("dismisses on Escape", async () => {
    const onDismiss = vi.fn();
    render(
      <DismissableLayer onDismiss={onDismiss}>
        <button type="button">Inside</button>
      </DismissableLayer>,
    );
    screen.getByRole("button").focus();
    await userEvent.keyboard("{Escape}");
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("dismisses on pointer down outside but not inside", async () => {
    const onDismiss = vi.fn();
    const onPointerDownOutside = vi.fn();
    render(
      <>
        <button type="button">Outside</button>
        <DismissableLayer onDismiss={onDismiss} onPointerDownOutside={onPointerDownOutside}>
          <p>Inside</p>
        </DismissableLayer>
      </>,
    );
    await tick();
    await userEvent.click(screen.getByText("Inside"));
    expect(onDismiss).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Outside" }));
    expect(onPointerDownOutside).toHaveBeenCalledTimes(1);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("can be kept open by preventing default", async () => {
    const onDismiss = vi.fn();
    render(
      <DismissableLayer onDismiss={onDismiss} onEscapeKeyDown={(event) => event.preventDefault()}>
        <button type="button">Inside</button>
      </DismissableLayer>,
    );
    screen.getByRole("button").focus();
    await userEvent.keyboard("{Escape}");
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it("dismisses when focus moves outside", async () => {
    const onDismiss = vi.fn();
    render(
      <>
        <button type="button">Outside</button>
        <DismissableLayer onDismiss={onDismiss}>
          <button type="button">Inside</button>
        </DismissableLayer>
      </>,
    );
    screen.getByRole("button", { name: "Inside" }).focus();
    screen.getByRole("button", { name: "Outside" }).focus();
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("closes nested layers from the top and ignores clicks in portalled children", async () => {
    const onOuterDismiss = vi.fn();
    render(<Nested onOuterDismiss={onOuterDismiss} />);
    await tick();
    await userEvent.click(screen.getByRole("button", { name: "Inner" }));
    expect(onOuterDismiss).not.toHaveBeenCalled();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("button", { name: "Inner" })).not.toBeInTheDocument();
    expect(onOuterDismiss).not.toHaveBeenCalled();
    await userEvent.keyboard("{Escape}");
    expect(onOuterDismiss).toHaveBeenCalledTimes(1);
  });

  it("ignores the pointer down that opened it", () => {
    const onDismiss = vi.fn();
    render(<Opener onDismiss={onDismiss} />);
    fireEvent.pointerDown(screen.getByRole("button", { name: "Open" }));
    expect(screen.getByText("Menu")).toBeInTheDocument();
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it("blocks pointer events below a modal layer", async () => {
    const { unmount } = render(
      <DismissableLayer disableOutsidePointerEvents data-testid="layer">
        Modal
      </DismissableLayer>,
    );
    expect(document.body.style.pointerEvents).toBe("none");
    expect(screen.getByTestId("layer")).toHaveStyle({ pointerEvents: "auto" });
    unmount();
    expect(document.body.style.pointerEvents).toBe("");
  });

  it("leaves the stack while its exit animation runs, so Escape reaches the layer below", async () => {
    const onOuterDismiss = vi.fn();
    render(<Closing onOuterDismiss={onOuterDismiss} />);
    await userEvent.click(screen.getByRole("button", { name: "Open" }));
    await userEvent.keyboard("{Escape}");
    expect(screen.getByText("Inner")).toBeInTheDocument();
    expect(onOuterDismiss).not.toHaveBeenCalled();
    await userEvent.keyboard("{Escape}");
    expect(onOuterDismiss).toHaveBeenCalledTimes(1);
  });

  it("stops blocking the page as soon as a modal layer starts closing", () => {
    const { rerender } = render(
      <Presence present>
        <DismissableLayer disableOutsidePointerEvents style={{ animationName: "none" }}>
          Modal
        </DismissableLayer>
      </Presence>,
    );
    expect(document.body.style.pointerEvents).toBe("none");
    rerender(
      <Presence present={false}>
        <DismissableLayer disableOutsidePointerEvents style={{ animationName: "fade-out" }}>
          Modal
        </DismissableLayer>
      </Presence>,
    );
    expect(screen.getByText("Modal")).toBeInTheDocument();
    expect(document.body.style.pointerEvents).toBe("");
  });
});
