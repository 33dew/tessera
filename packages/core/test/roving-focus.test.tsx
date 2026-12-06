import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { RovingFocus, type RovingFocusRootProps } from "../src/roving-focus.tsx";

function Toolbar(props: RovingFocusRootProps) {
  return (
    <>
      <button type="button">Before</button>
      <RovingFocus.Root role="toolbar" aria-label="Formatting" {...props}>
        <RovingFocus.Item asChild>
          <button type="button">Bold</button>
        </RovingFocus.Item>
        <RovingFocus.Item asChild focusable={false}>
          <button type="button" aria-disabled="true">
            Italic
          </button>
        </RovingFocus.Item>
        <RovingFocus.Item asChild tabStopId="underline">
          <button type="button">Underline</button>
        </RovingFocus.Item>
      </RovingFocus.Root>
      <button type="button">After</button>
    </>
  );
}

const button = (name: string) => screen.getByRole("button", { name });

describe("RovingFocus", () => {
  it("makes the group a single Tab stop", async () => {
    render(<Toolbar orientation="horizontal" />);
    expect(button("Bold")).toHaveAttribute("tabindex", "0");
    expect(button("Underline")).toHaveAttribute("tabindex", "-1");
    await userEvent.tab();
    await userEvent.tab();
    expect(button("Bold")).toHaveFocus();
    await userEvent.tab();
    expect(button("After")).toHaveFocus();
  });

  it("moves with arrows, skips unfocusable items and remembers the Tab stop", async () => {
    render(<Toolbar orientation="horizontal" />);
    button("Bold").focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(button("Underline")).toHaveFocus();
    expect(button("Underline")).toHaveAttribute("tabindex", "0");
    await userEvent.keyboard("{ArrowRight}");
    expect(button("Underline")).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    expect(button("Underline")).toHaveFocus();
    await userEvent.tab({ shift: true });
    await userEvent.tab();
    expect(button("Underline")).toHaveFocus();
  });

  it("supports Home, End, looping and right-to-left", async () => {
    render(<Toolbar orientation="horizontal" loop dir="rtl" />);
    button("Bold").focus();
    await userEvent.keyboard("{End}");
    expect(button("Underline")).toHaveFocus();
    await userEvent.keyboard("{ArrowLeft}");
    expect(button("Bold")).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    expect(button("Underline")).toHaveFocus();
    await userEvent.keyboard("{Home}");
    expect(button("Bold")).toHaveFocus();
  });

  it("inherits the reading direction when dir is omitted", () => {
    render(<Toolbar />);
    expect(screen.getByRole("toolbar")).not.toHaveAttribute("dir");
  });

  it("can be controlled", async () => {
    const onChange = vi.fn();
    render(<Toolbar currentTabStopId="underline" onCurrentTabStopIdChange={onChange} />);
    expect(button("Underline")).toHaveAttribute("tabindex", "0");
    button("Underline").focus();
    await userEvent.keyboard("{ArrowUp}");
    expect(button("Bold")).toHaveFocus();
    expect(onChange).toHaveBeenLastCalledWith(expect.stringMatching(/^ts-roving-/));
  });
});
