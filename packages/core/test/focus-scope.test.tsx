import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { FocusScope } from "../src/focus-scope.tsx";

function Dialog({ trapped = true, loop = true }: { trapped?: boolean; loop?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open
      </button>
      <button type="button">Outside</button>
      {open && (
        <FocusScope trapped={trapped} loop={loop}>
          <input aria-label="Name" />
          <button type="button" disabled>
            Disabled
          </button>
          <button type="button" onClick={() => setOpen(false)}>
            Close
          </button>
        </FocusScope>
      )}
    </>
  );
}

function Nested() {
  const [inner, setInner] = useState(false);
  return (
    <FocusScope trapped loop>
      <button type="button" onClick={() => setInner(true)}>
        Outer
      </button>
      {inner && (
        <FocusScope trapped loop>
          <button type="button" onClick={() => setInner(false)}>
            Inner
          </button>
        </FocusScope>
      )}
    </FocusScope>
  );
}

function NonModal() {
  const [open, setOpen] = useState(true);
  return (
    <>
      <button type="button" onClick={() => setOpen(false)}>
        Elsewhere
      </button>
      {open && (
        <FocusScope>
          <button type="button">Inside</button>
        </FocusScope>
      )}
    </>
  );
}

describe("FocusScope", () => {
  it("focuses the first tabbable element on mount", async () => {
    render(<Dialog />);
    await userEvent.click(screen.getByRole("button", { name: "Open" }));
    expect(screen.getByRole("textbox", { name: "Name" })).toHaveFocus();
  });

  it("loops Tab and Shift+Tab inside the scope, skipping disabled elements", async () => {
    render(<Dialog />);
    await userEvent.click(screen.getByRole("button", { name: "Open" }));
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Close" })).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole("textbox", { name: "Name" })).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(screen.getByRole("button", { name: "Close" })).toHaveFocus();
  });

  it("pulls focus back when it moves outside a trapped scope", async () => {
    render(<Dialog />);
    await userEvent.click(screen.getByRole("button", { name: "Open" }));
    screen.getByRole("button", { name: "Outside" }).focus();
    expect(screen.getByRole("textbox", { name: "Name" })).toHaveFocus();
  });

  it("restores focus to the trigger on unmount", async () => {
    render(<Dialog />);
    await userEvent.click(screen.getByRole("button", { name: "Open" }));
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.getByRole("button", { name: "Open" })).toHaveFocus();
  });

  it("keeps focus where it is when it already moved outside the scope", async () => {
    render(<NonModal />);
    expect(screen.getByRole("button", { name: "Inside" })).toHaveFocus();
    await userEvent.click(screen.getByRole("button", { name: "Elsewhere" }));
    expect(screen.getByRole("button", { name: "Elsewhere" })).toHaveFocus();
  });

  it("lets auto-focus be prevented", () => {
    const onMountAutoFocus = vi.fn((event: Event) => event.preventDefault());
    render(
      <FocusScope onMountAutoFocus={onMountAutoFocus}>
        <button type="button">Inside</button>
      </FocusScope>,
    );
    expect(onMountAutoFocus).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Inside" })).not.toHaveFocus();
  });

  it("focuses the container when nothing inside is tabbable", () => {
    render(<FocusScope data-testid="scope">Text only</FocusScope>);
    expect(screen.getByTestId("scope")).toHaveFocus();
  });

  it("pauses the outer scope while a nested scope is mounted", async () => {
    render(<Nested />);
    await userEvent.click(screen.getByRole("button", { name: "Outer" }));
    expect(screen.getByRole("button", { name: "Inner" })).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Inner" })).toHaveFocus();
    await userEvent.click(screen.getByRole("button", { name: "Inner" }));
    expect(screen.getByRole("button", { name: "Outer" })).toHaveFocus();
  });
});
