import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Popover, type PopoverRootProps } from "../src/index.ts";

function Share(props: PopoverRootProps & { side?: "top" | "right" | "bottom" | "left" }) {
  const { side, ...rootProps } = props;
  return (
    <>
      <Popover.Root {...rootProps}>
        <Popover.Trigger>Share</Popover.Trigger>
        <Popover.Content side={side}>
          <Popover.Title>Share invoice</Popover.Title>
          <Popover.Description>Anyone with the link can view it.</Popover.Description>
          <button type="button">Copy</button>
          <Popover.Close>Done</Popover.Close>
          <Popover.Arrow data-testid="arrow" />
        </Popover.Content>
      </Popover.Root>
      <button type="button">Elsewhere</button>
    </>
  );
}

function Nested() {
  const [inner, setInner] = useState(false);
  return (
    <Popover.Root>
      <Popover.Trigger>Outer</Popover.Trigger>
      <Popover.Content aria-label="Outer panel">
        <Popover.Root open={inner} onOpenChange={setInner}>
          <Popover.Trigger>Inner</Popover.Trigger>
          <Popover.Content aria-label="Inner panel">
            <button type="button">Deep</button>
          </Popover.Content>
        </Popover.Root>
      </Popover.Content>
    </Popover.Root>
  );
}

describe("Popover", () => {
  it("opens a labelled dialog on click and moves focus into it", async () => {
    const user = userEvent.setup();
    render(<Share />);
    const trigger = screen.getByRole("button", { name: "Share" });
    expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    await user.click(trigger);
    const dialog = screen.getByRole("dialog", { name: "Share invoice" });
    expect(dialog).toHaveAccessibleDescription("Anyone with the link can view it.");
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(trigger).toHaveAttribute("aria-controls", dialog.id);
    expect(dialog).toHaveAttribute("data-state", "open");
    expect(dialog).toHaveAttribute("data-side", "bottom");
    expect(screen.getByRole("button", { name: "Copy" })).toHaveFocus();
    expect(screen.getByTestId("arrow")).toHaveAttribute("aria-hidden", "true");
  });

  it("closes on Escape and returns focus to the trigger", async () => {
    const user = userEvent.setup();
    render(<Share />);
    await user.click(screen.getByRole("button", { name: "Share" }));
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Share" })).toHaveFocus();
  });

  it("closes on a click outside without stealing focus from the clicked control", async () => {
    const user = userEvent.setup();
    render(<Share />);
    await user.click(screen.getByRole("button", { name: "Share" }));
    await user.click(screen.getByRole("button", { name: "Elsewhere" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Elsewhere" })).toHaveFocus();
  });

  it("toggles from the trigger and closes with Popover.Close", async () => {
    const user = userEvent.setup();
    render(<Share />);
    const trigger = screen.getByRole("button", { name: "Share" });
    await user.click(trigger);
    await user.click(trigger);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await user.click(trigger);
    await user.click(screen.getByRole("button", { name: "Done" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("supports the controlled and uncontrolled open state", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const { rerender } = render(<Share open={false} onOpenChange={onOpenChange} />);
    await user.click(screen.getByRole("button", { name: "Share" }));
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    rerender(<Share open onOpenChange={onOpenChange} />);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    rerender(<Share defaultOpen key="uncontrolled" />);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("traps focus and locks scroll when modal", async () => {
    const user = userEvent.setup();
    render(<Share modal />);
    await user.click(screen.getByRole("button", { name: "Share" }));
    expect(screen.getByRole("dialog")).toHaveAttribute("aria-modal", "true");
    expect(document.documentElement).toHaveAttribute("data-scroll-locked");
    await user.tab();
    expect(screen.getByRole("button", { name: "Done" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("button", { name: "Copy" })).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(document.documentElement).not.toHaveAttribute("data-scroll-locked");
  });

  it("closes nested popovers one at a time", async () => {
    const user = userEvent.setup();
    render(<Nested />);
    await user.click(screen.getByRole("button", { name: "Outer" }));
    await user.click(screen.getByRole("button", { name: "Inner" }));
    await user.click(screen.getByRole("button", { name: "Deep" }));
    expect(screen.getByRole("dialog", { name: "Outer panel" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: "Inner panel" })).not.toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "Outer panel" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Inner" })).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Outer" })).toHaveFocus();
  });

  it("positions against Popover.Anchor and reports the requested side", async () => {
    const user = userEvent.setup();
    render(
      <Popover.Root>
        <Popover.Anchor data-testid="anchor">Row</Popover.Anchor>
        <Popover.Trigger>Edit</Popover.Trigger>
        <Popover.Content side="left" align="end" aria-label="Edit row">
          Content
        </Popover.Content>
      </Popover.Root>,
    );
    await user.click(screen.getByRole("button", { name: "Edit" }));
    const dialog = screen.getByRole("dialog", { name: "Edit row" });
    expect(dialog).toHaveAttribute("data-side", "left");
    expect(dialog).toHaveAttribute("data-align", "end");
    expect(dialog.style.position).toBe("fixed");
  });
});
