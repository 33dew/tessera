import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ContextMenu, Menu, type MenuRootProps } from "../src/index.ts";

function Actions(props: MenuRootProps & { onSelect?: (value: string) => void }) {
  const { onSelect, ...rootProps } = props;
  return (
    <>
      <Menu.Root {...rootProps}>
        <Menu.Trigger>Actions</Menu.Trigger>
        <Menu.Content>
          <Menu.Group>
            <Menu.Label>Order</Menu.Label>
            <Menu.Item shortcut="⌘E" onSelect={() => onSelect?.("edit")}>
              Edit
            </Menu.Item>
            <Menu.Item onSelect={() => onSelect?.("duplicate")}>Duplicate</Menu.Item>
            <Menu.Item disabled onSelect={() => onSelect?.("archive")}>
              Archive
            </Menu.Item>
          </Menu.Group>
          <Menu.Separator />
          <Menu.Sub>
            <Menu.SubTrigger>Move to</Menu.SubTrigger>
            <Menu.SubContent>
              <Menu.Item onSelect={() => onSelect?.("inbox")}>Inbox</Menu.Item>
              <Menu.Item onSelect={() => onSelect?.("done")}>Done</Menu.Item>
            </Menu.SubContent>
          </Menu.Sub>
          <Menu.Separator />
          <Menu.Item variant="danger" onSelect={() => onSelect?.("delete")}>
            Delete
          </Menu.Item>
        </Menu.Content>
      </Menu.Root>
      <button type="button">Elsewhere</button>
    </>
  );
}

describe("Menu", () => {
  it("is an APG menu button labelled by its trigger", async () => {
    const user = userEvent.setup();
    render(<Actions />);
    const trigger = screen.getByRole("button", { name: "Actions" });
    expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    await user.click(trigger);
    const menu = screen.getByRole("menu", { name: "Actions" });
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(trigger).toHaveAttribute("aria-controls", menu.id);
    expect(menu).toHaveFocus();
    expect(screen.getByRole("group", { name: "Order" })).toBeInTheDocument();
    expect(screen.getAllByRole("separator")).toHaveLength(2);
    expect(screen.getByRole("menuitem", { name: "Archive" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(screen.getByRole("menuitem", { name: "Move to" })).toHaveAttribute(
      "aria-haspopup",
      "menu",
    );
  });

  it("opens on the first item with Enter and on the last with ArrowUp", async () => {
    const user = userEvent.setup();
    render(<Actions />);
    screen.getByRole("button", { name: "Actions" }).focus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("menuitem", { name: /Edit/ })).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Actions" })).toHaveFocus();
    await user.keyboard("{ArrowUp}");
    expect(screen.getByRole("menuitem", { name: "Delete" })).toHaveFocus();
  });

  it("moves with arrows, skips disabled items, loops and supports Home and End", async () => {
    const user = userEvent.setup();
    render(<Actions />);
    screen.getByRole("button", { name: "Actions" }).focus();
    await user.keyboard("{ArrowDown}");
    const edit = screen.getByRole("menuitem", { name: /Edit/ });
    expect(edit).toHaveFocus();
    expect(edit).toHaveAttribute("data-highlighted");
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menuitem", { name: "Duplicate" })).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menuitem", { name: "Move to" })).toHaveFocus();
    await user.keyboard("{End}");
    expect(screen.getByRole("menuitem", { name: "Delete" })).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(edit).toHaveFocus();
    await user.keyboard("{ArrowUp}");
    expect(screen.getByRole("menuitem", { name: "Delete" })).toHaveFocus();
    await user.keyboard("{Home}");
    expect(edit).toHaveFocus();
  });

  it("jumps to items by typing", async () => {
    const user = userEvent.setup();
    render(<Actions />);
    screen.getByRole("button", { name: "Actions" }).focus();
    await user.keyboard("{ArrowDown}");
    await user.keyboard("d");
    expect(screen.getByRole("menuitem", { name: "Duplicate" })).toHaveFocus();
    await user.keyboard("e");
    expect(screen.getByRole("menuitem", { name: "Delete" })).toHaveFocus();
  });

  it("selects with Enter and click, closes and returns focus to the trigger", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<Actions onSelect={onSelect} />);
    const trigger = screen.getByRole("button", { name: "Actions" });
    trigger.focus();
    await user.keyboard("{Enter}");
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onSelect).toHaveBeenLastCalledWith("duplicate");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    await user.click(trigger);
    await user.click(screen.getByRole("menuitem", { name: "Archive" }));
    expect(onSelect).not.toHaveBeenCalledWith("archive");
    expect(screen.getByRole("menu")).toBeInTheDocument();
    await user.click(screen.getByRole("menuitem", { name: "Delete" }));
    expect(onSelect).toHaveBeenLastCalledWith("delete");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("opens the submenu from the keyboard and closes it with ArrowLeft and Escape", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<Actions onSelect={onSelect} />);
    screen.getByRole("button", { name: "Actions" }).focus();
    await user.keyboard("{Enter}");
    const subTrigger = screen.getByRole("menuitem", { name: "Move to" });
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(subTrigger).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    const submenu = screen.getByRole("menu", { name: "Move to" });
    expect(subTrigger).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("menuitem", { name: "Inbox" })).toHaveFocus();
    await user.keyboard("{ArrowLeft}");
    expect(submenu).not.toBeInTheDocument();
    expect(subTrigger).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("menuitem", { name: "Inbox" })).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu", { name: "Move to" })).not.toBeInTheDocument();
    expect(screen.getByRole("menu", { name: "Actions" })).toBeInTheDocument();
    expect(subTrigger).toHaveFocus();
    await user.keyboard("{ArrowRight}{ArrowDown}{Enter}");
    expect(onSelect).toHaveBeenLastCalledWith("done");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("opens the submenu on hover and keeps it open while the pointer stays on its trigger", async () => {
    const user = userEvent.setup();
    render(<Actions />);
    await user.click(screen.getByRole("button", { name: "Actions" }));
    const subTrigger = screen.getByRole("menuitem", { name: "Move to" });
    fireEvent.pointerMove(subTrigger, { pointerType: "mouse", clientX: 10, clientY: 10 });
    expect(subTrigger).toHaveFocus();
    const submenu = await screen.findByRole("menu", { name: "Move to" });
    expect(subTrigger).toHaveFocus();
    fireEvent.pointerMove(subTrigger, { pointerType: "mouse", clientX: 12, clientY: 10 });
    expect(submenu).toBeInTheDocument();
    expect(subTrigger).toHaveAttribute("aria-expanded", "true");
    fireEvent.pointerMove(screen.getByRole("menuitem", { name: "Inbox" }), {
      pointerType: "mouse",
    });
    expect(screen.getByRole("menuitem", { name: "Inbox" })).toHaveFocus();
    fireEvent.pointerMove(screen.getByRole("menuitem", { name: "Duplicate" }), {
      pointerType: "mouse",
    });
    expect(screen.queryByRole("menu", { name: "Move to" })).not.toBeInTheDocument();
  });

  it("closes everything on Tab and on a click outside", async () => {
    const user = userEvent.setup();
    render(<Actions />);
    const trigger = screen.getByRole("button", { name: "Actions" });
    await user.click(trigger);
    await user.click(screen.getByRole("button", { name: "Elsewhere" }));
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Elsewhere" })).toHaveFocus();
    trigger.focus();
    await user.keyboard("{Enter}");
    await user.keyboard("{Tab}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("toggles checkbox and radio items without closing when prevented", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    const onValueChange = vi.fn();
    render(
      <Menu.Root defaultOpen>
        <Menu.Trigger>View</Menu.Trigger>
        <Menu.Content>
          <Menu.CheckboxItem
            defaultChecked
            onCheckedChange={onCheckedChange}
            onSelect={(event) => event.preventDefault()}
          >
            Show archived
          </Menu.CheckboxItem>
          <Menu.RadioGroup defaultValue="date" onValueChange={onValueChange}>
            <Menu.RadioItem value="date">Date</Menu.RadioItem>
            <Menu.RadioItem value="amount">Amount</Menu.RadioItem>
          </Menu.RadioGroup>
        </Menu.Content>
      </Menu.Root>,
    );
    const archived = screen.getByRole("menuitemcheckbox", { name: "Show archived" });
    expect(archived).toHaveAttribute("aria-checked", "true");
    await user.click(archived);
    expect(onCheckedChange).toHaveBeenCalledWith(false);
    expect(archived).toHaveAttribute("aria-checked", "false");
    expect(screen.getByRole("menu")).toBeInTheDocument();
    expect(screen.getByRole("menuitemradio", { name: "Date" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    await user.click(screen.getByRole("menuitemradio", { name: "Amount" }));
    expect(onValueChange).toHaveBeenCalledWith("amount");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("supports the controlled open state", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const { rerender } = render(<Actions open={false} onOpenChange={onOpenChange} />);
    await user.click(screen.getByRole("button", { name: "Actions" }));
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    rerender(<Actions open onOpenChange={onOpenChange} />);
    expect(screen.getByRole("menu")).toBeInTheDocument();
  });
});

function FileRow() {
  return (
    <ContextMenu.Root>
      <ContextMenu.Trigger asChild>
        {/* biome-ignore lint/a11y/noNoninteractiveTabindex: focusable row for keyboard access to its context menu */}
        <div tabIndex={0}>invoice.pdf</div>
      </ContextMenu.Trigger>
      <ContextMenu.Content aria-label="invoice.pdf">
        <ContextMenu.Item>Open</ContextMenu.Item>
        <ContextMenu.Item>Rename</ContextMenu.Item>
      </ContextMenu.Content>
    </ContextMenu.Root>
  );
}

describe("ContextMenu", () => {
  it("opens on right-click and marks the trigger open", () => {
    render(<FileRow />);
    const row = screen.getByText("invoice.pdf");
    const event = fireEvent.contextMenu(row, { clientX: 40, clientY: 20 });
    expect(event).toBe(false);
    expect(screen.getByRole("menu", { name: "invoice.pdf" })).toHaveFocus();
    expect(row).toHaveAttribute("data-state", "open");
  });

  it("opens with Shift+F10 and the Menu key on the first item and restores focus", async () => {
    const user = userEvent.setup();
    render(<FileRow />);
    const row = screen.getByText("invoice.pdf");
    row.focus();
    await user.keyboard("{Shift>}{F10}{/Shift}");
    expect(screen.getByRole("menuitem", { name: "Open" })).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(row).toHaveFocus();
    await user.keyboard("{ContextMenu}");
    expect(screen.getByRole("menuitem", { name: "Open" })).toHaveFocus();
    await user.keyboard("{ArrowDown}{Enter}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(row).toHaveFocus();
  });

  it("opens on a long press with touch", async () => {
    render(<FileRow />);
    const row = screen.getByText("invoice.pdf");
    fireEvent.pointerDown(row, { pointerType: "touch", clientX: 10, clientY: 10 });
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(await screen.findByRole("menu", {}, { timeout: 1500 })).toBeInTheDocument();
  });

  it("opens in the theme of the trigger's scope", () => {
    render(
      <div data-theme="dark">
        <FileRow />
      </div>,
    );
    fireEvent.contextMenu(screen.getByText("invoice.pdf"), { clientX: 40, clientY: 20 });
    expect(screen.getByRole("menu")).toHaveAttribute("data-theme", "dark");
    expect(screen.getByRole("menu")).not.toHaveAttribute("data-density");
  });
});
