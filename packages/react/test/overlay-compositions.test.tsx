import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ColorPickerPopover, Field, Menu, SplitButton } from "../src/index.ts";
import { renderInForm } from "./helpers.tsx";

function Deploy(props: { onDeploy?: () => void; onStaging?: () => void }) {
  return (
    <SplitButton
      variant="primary"
      onClick={props.onDeploy}
      menuLabel="More deploy options"
      menu={
        <>
          <Menu.Item onSelect={props.onStaging}>Deploy to staging</Menu.Item>
          <Menu.Item>Schedule deploy…</Menu.Item>
        </>
      }
    >
      Deploy to production
    </SplitButton>
  );
}

describe("SplitButton", () => {
  it("runs the main action and opens related actions from the menu button", async () => {
    const user = userEvent.setup();
    const onDeploy = vi.fn();
    const onStaging = vi.fn();
    render(<Deploy onDeploy={onDeploy} onStaging={onStaging} />);
    await user.click(screen.getByRole("button", { name: "Deploy to production" }));
    expect(onDeploy).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("group")).toContainElement(
      screen.getByRole("button", { name: "More deploy options" }),
    );
    const menuButton = screen.getByRole("button", { name: "More deploy options" });
    expect(menuButton).toHaveAttribute("aria-haspopup", "menu");
    menuButton.focus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menu", { name: "More deploy options" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Deploy to staging" })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(onStaging).toHaveBeenCalledTimes(1);
    expect(onDeploy).toHaveBeenCalledTimes(1);
    expect(menuButton).toHaveFocus();
  });
});

describe("ColorPickerPopover", () => {
  it("shows the colour on the trigger and edits it in a popover", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Field label="Project colour">
        <ColorPickerPopover defaultValue="#2f7fd8" onValueChange={onValueChange} />
      </Field>,
    );
    const trigger = screen.getByRole("button", { name: "Project colour #2F7FD8" });
    expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
    await user.click(trigger);
    const dialog = screen.getByRole("dialog", { name: "Choose colour" });
    const hex = screen.getByRole("textbox", { name: "Hex colour" });
    expect(dialog).toContainElement(hex);
    await user.clear(hex);
    await user.type(hex, "16A34A{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith("#16A34A");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveAccessibleName("Project colour #16A34A");
  });

  it("submits and resets the value in a form", async () => {
    const user = userEvent.setup();
    const { data, reset } = renderInForm(
      <ColorPickerPopover name="colour" aria-label="Brand" defaultValue="#ff0000" />,
    );
    expect(data().get("colour")).toBe("#FF0000");
    await user.click(screen.getByRole("button", { name: "Brand, #FF0000" }));
    const hex = screen.getByRole("textbox", { name: "Hex colour" });
    await user.clear(hex);
    await user.type(hex, "000000{Enter}");
    expect(data().get("colour")).toBe("#000000");
    act(() => reset());
    expect(data().get("colour")).toBe("#FF0000");
  });

  it("cannot open when disabled", async () => {
    const user = userEvent.setup();
    render(<ColorPickerPopover aria-label="Brand" defaultValue="#000000" disabled />);
    const trigger = screen.getByRole("button", { name: "Brand, #000000" });
    expect(trigger).toBeDisabled();
    await user.click(trigger);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
