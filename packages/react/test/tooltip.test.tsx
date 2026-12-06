import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { HoverCard, IconButton, Tooltip } from "../src/index.ts";

const setup = () => userEvent.setup();
const wait = (ms: number) => act(() => new Promise<void>((resolve) => setTimeout(resolve, ms)));

describe("Tooltip", () => {
  it("opens after the hover delay and describes its trigger", async () => {
    const user = setup();
    render(
      <Tooltip content="Only owners can delete projects" delayDuration={80}>
        <button type="button" aria-disabled="true">
          Delete
        </button>
      </Tooltip>,
    );
    const trigger = screen.getByRole("button", { name: "Delete" });
    await user.hover(trigger);
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    await wait(120);
    const tooltip = screen.getByRole("tooltip");
    expect(tooltip).toHaveTextContent("Only owners can delete projects");
    expect(trigger).toHaveAccessibleDescription("Only owners can delete projects");
    await user.unhover(trigger);
    await wait(200);
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("opens at once on keyboard focus, never takes focus and closes on Escape", async () => {
    const user = setup();
    render(
      <>
        <button type="button">Before</button>
        <Tooltip content="Archive">
          <button type="button" aria-label="Archive order">
            A
          </button>
        </Tooltip>
      </>,
    );
    await user.tab();
    await user.tab();
    const trigger = screen.getByRole("button", { name: "Archive order" });
    expect(trigger).toHaveFocus();
    expect(screen.getByRole("tooltip")).toHaveTextContent("Archive");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("skips the delay when moving between neighbouring triggers", async () => {
    const user = setup();
    render(
      <Tooltip.Provider delayDuration={80} skipDelayDuration={300}>
        <Tooltip content="Bold">
          <button type="button">B</button>
        </Tooltip>
        <Tooltip content="Italic">
          <button type="button">I</button>
        </Tooltip>
      </Tooltip.Provider>,
    );
    await user.hover(screen.getByRole("button", { name: "B" }));
    await wait(120);
    expect(screen.getByRole("tooltip")).toHaveTextContent("Bold");
    await user.hover(screen.getByRole("button", { name: "I" }));
    expect(screen.getAllByRole("tooltip")).toHaveLength(1);
    expect(screen.getByRole("tooltip")).toHaveTextContent("Italic");
  });

  it("shows a shortcut and closes when the trigger is pressed", async () => {
    const user = setup();
    render(
      <Tooltip content="Duplicate order" shortcut="⌘D" defaultOpen>
        <button type="button">Duplicate</button>
      </Tooltip>,
    );
    expect(screen.getByRole("tooltip")).toHaveTextContent("Duplicate order⌘D");
    await user.click(screen.getByRole("button", { name: "Duplicate" }));
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("supports the controlled state and disabled tooltips", async () => {
    const user = setup();
    const onOpenChange = vi.fn();
    const { rerender } = render(
      <Tooltip content="Help" open={false} onOpenChange={onOpenChange} delayDuration={0}>
        <button type="button">?</button>
      </Tooltip>,
    );
    await user.hover(screen.getByRole("button"));
    await wait(0);
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    rerender(
      <Tooltip content="Help" open disabled>
        <button type="button">?</button>
      </Tooltip>,
    );
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("is opt-in on IconButton and repeats the aria-label without describing it twice", async () => {
    const user = setup();
    render(
      <IconButton aria-label="Refresh" tooltip shortcut="R">
        <svg />
      </IconButton>,
    );
    await user.tab();
    const button = screen.getByRole("button", { name: "Refresh" });
    expect(screen.getByRole("tooltip")).toHaveTextContent("RefreshR");
    expect(button).not.toHaveAttribute("aria-describedby");
  });
});

function Card() {
  return (
    <HoverCard.Root openDelay={150} closeDelay={150}>
      <HoverCard.Trigger href="#ola">Ola Nowak</HoverCard.Trigger>
      <HoverCard.Content>
        <span>Finance lead</span>
        <button type="button">Message</button>
      </HoverCard.Content>
    </HoverCard.Root>
  );
}

describe("HoverCard", () => {
  it("opens after the open delay and stays while the pointer is over it", async () => {
    const user = setup();
    render(<Card />);
    const link = screen.getByRole("link", { name: "Ola Nowak" });
    await user.hover(link);
    await wait(60);
    expect(screen.queryByText("Finance lead")).not.toBeInTheDocument();
    await wait(150);
    expect(screen.getByText("Finance lead")).toBeInTheDocument();
    expect(link).toHaveAttribute("data-state", "open");
    await user.unhover(link);
    await user.hover(screen.getByRole("button", { name: "Message" }));
    await wait(250);
    expect(screen.getByText("Finance lead")).toBeInTheDocument();
    await user.unhover(screen.getByRole("button", { name: "Message" }));
    await wait(250);
    expect(screen.queryByText("Finance lead")).not.toBeInTheDocument();
  });

  it("opens on focus and closes on Escape", async () => {
    const user = setup();
    render(<Card />);
    await user.tab();
    await wait(250);
    expect(screen.getByText("Finance lead")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByText("Finance lead")).not.toBeInTheDocument();
  });
});
