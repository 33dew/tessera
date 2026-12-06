import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  AlertDialog,
  Button,
  Drawer,
  Field,
  Menu,
  Modal,
  type ModalProps,
  TextField,
} from "../src/index.ts";

function Invite(props: Partial<ModalProps>) {
  return (
    <Modal
      title="Invite team member"
      description="They get an email with a link."
      trigger={<Button>Invite</Button>}
      footer={
        <>
          <Modal.Close>Cancel</Modal.Close>
          <Button>Send invite</Button>
        </>
      }
      {...props}
    >
      <Field label="Work email">
        <TextField type="email" />
      </Field>
    </Modal>
  );
}

function OrderActions() {
  const [open, setOpen] = useState(false);
  return (
    <Modal.Root open={open} onOpenChange={setOpen}>
      <Menu.Root>
        <Menu.Trigger>Actions</Menu.Trigger>
        <Menu.Content>
          <Menu.Item onSelect={() => setOpen(true)}>Rename…</Menu.Item>
        </Menu.Content>
      </Menu.Root>
      <Modal.Content>
        <Modal.Title>Rename order</Modal.Title>
        <Modal.Close>Done</Modal.Close>
      </Modal.Content>
    </Modal.Root>
  );
}

describe("Modal", () => {
  it("makes the rest of the page inert while open, including nested dialogs", async () => {
    const user = userEvent.setup();
    render(
      <>
        <main>Page</main>
        <Modal.Root defaultOpen>
          <Modal.Content>
            <Modal.Title>Outer</Modal.Title>
            <Modal.Root>
              <Modal.Trigger>Open inner</Modal.Trigger>
              <Modal.Content>
                <Modal.Title>Inner</Modal.Title>
                <Modal.Close>Close inner</Modal.Close>
              </Modal.Content>
            </Modal.Root>
          </Modal.Content>
        </Modal.Root>
      </>,
    );
    const page = screen.getByText("Page").parentElement as HTMLElement;
    expect(page).toHaveAttribute("inert");
    const outer = screen.getByRole("dialog", { name: "Outer" }).closest(".ts-dialog-overlay");
    await user.click(screen.getByRole("button", { name: "Open inner" }));
    expect(outer).toHaveAttribute("inert");
    await user.click(screen.getByRole("button", { name: "Close inner" }));
    await vi.waitFor(() => expect(outer).not.toHaveAttribute("inert"));
    expect(page).toHaveAttribute("inert");
    await user.keyboard("{Escape}");
    await vi.waitFor(() => expect(page).not.toHaveAttribute("inert"));
  });

  it("opens a labelled modal dialog, focuses the first field and restores focus", async () => {
    const user = userEvent.setup();
    render(<Invite />);
    const trigger = screen.getByRole("button", { name: "Invite" });
    expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
    await user.click(trigger);
    const dialog = screen.getByRole("dialog", { name: "Invite team member" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveAccessibleDescription("They get an email with a link.");
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(document.documentElement).toHaveAttribute("data-scroll-locked");
    expect(screen.getByRole("textbox", { name: "Work email" })).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.documentElement).not.toHaveAttribute("data-scroll-locked");
    expect(trigger).toHaveFocus();
  });

  it("traps focus inside", async () => {
    const user = userEvent.setup();
    render(<Invite defaultOpen />);
    const field = screen.getByRole("textbox", { name: "Work email" });
    expect(field).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("button", { name: "Send invite" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("button", { name: "Close" })).toHaveFocus();
    await user.tab();
    expect(field).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.getByRole("button", { name: "Close" })).toHaveFocus();
  });

  it("closes with the × button, Modal.Close and the scrim", async () => {
    const user = userEvent.setup();
    render(<Invite />);
    const trigger = screen.getByRole("button", { name: "Invite" });
    await user.click(trigger);
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await user.click(trigger);
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await user.click(trigger);
    const scrim = document.querySelector(".ts-dialog-scrim") as HTMLElement;
    fireEvent.pointerDown(scrim);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("supports the controlled open state", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const { rerender } = render(<Invite open={false} onOpenChange={onOpenChange} />);
    await user.click(screen.getByRole("button", { name: "Invite" }));
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    rerender(<Invite open onOpenChange={onOpenChange} />);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("closes a modal opened from a modal first, then the outer one", async () => {
    const user = userEvent.setup();
    render(
      <Modal title="Order #10492" trigger={<Button>Open order</Button>}>
        <Modal title="Refund" trigger={<Button>Refund</Button>}>
          <Field label="Amount">
            <TextField />
          </Field>
        </Modal>
      </Modal>,
    );
    await user.click(screen.getByRole("button", { name: "Open order" }));
    await user.click(screen.getByRole("button", { name: "Refund" }));
    expect(screen.getByRole("textbox", { name: "Amount" })).toHaveFocus();
    const outer = screen.getByRole("dialog", { name: "Order #10492" });
    const inner = screen.getByRole("dialog", { name: "Refund" });
    const zOf = (element: HTMLElement) =>
      (element.closest(".ts-dialog-overlay") as HTMLElement).style.getPropertyValue("--ts-layer-z");
    expect(zOf(inner)).toContain(zOf(outer));
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: "Refund" })).not.toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "Order #10492" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Refund" })).toHaveFocus();
    expect(document.documentElement).toHaveAttribute("data-scroll-locked");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Open order" })).toHaveFocus();
    expect(document.documentElement).not.toHaveAttribute("data-scroll-locked");
  });

  it("closes a menu inside a modal before the modal", async () => {
    const user = userEvent.setup();
    render(
      <Modal title="Order #10492" defaultOpen>
        <Menu.Root>
          <Menu.Trigger>More</Menu.Trigger>
          <Menu.Content>
            <Menu.Item>Duplicate</Menu.Item>
          </Menu.Content>
        </Menu.Root>
      </Modal>,
    );
    screen.getByRole("button", { name: "More" }).focus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("menuitem", { name: "Duplicate" })).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "More" })).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("restores focus to the menu button after a modal opened from a menu item", async () => {
    const user = userEvent.setup();
    render(<OrderActions />);
    const trigger = screen.getByRole("button", { name: "Actions" });
    trigger.focus();
    await user.keyboard("{Enter}{Enter}");
    expect(screen.getByRole("dialog", { name: "Rename order" })).toBeInTheDocument();
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(trigger).toHaveFocus();
  });
});

function DeleteProject(props: { onConfirm?: () => unknown }) {
  return (
    <AlertDialog
      title="Delete project “northwind-billing”?"
      description="This can't be undone."
      confirmLabel="Delete project"
      confirmationText="northwind-billing"
      trigger={<Button variant="danger">Delete</Button>}
      {...props}
    />
  );
}

describe("AlertDialog", () => {
  it("is an alertdialog that focuses Cancel and ignores the scrim", async () => {
    const user = userEvent.setup();
    render(<DeleteProject />);
    await user.click(screen.getByRole("button", { name: "Delete" }));
    const dialog = screen.getByRole("alertdialog", { name: "Delete project “northwind-billing”?" });
    expect(dialog).toHaveAccessibleDescription("This can't be undone.");
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();
    fireEvent.pointerDown(document.querySelector(".ts-dialog-scrim") as HTMLElement);
    expect(dialog).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Delete" })).toHaveFocus();
  });

  it("enables the action only when the exact text is typed", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    render(<DeleteProject onConfirm={onConfirm} />);
    await user.click(screen.getByRole("button", { name: "Delete" }));
    const action = screen.getByRole("button", { name: "Delete project" });
    const input = screen.getByRole("textbox", { name: "Type northwind-billing to confirm" });
    expect(action).toBeDisabled();
    expect(input).toHaveAccessibleDescription(/17 more characters/);
    await user.type(input, "Northwind");
    expect(input).toHaveAccessibleDescription(/Doesn’t match/);
    await user.clear(input);
    await user.type(input, "northwind-billin");
    expect(input).toHaveAccessibleDescription(/1 more character\./);
    expect(action).toBeDisabled();
    await user.type(input, "g");
    expect(input).toHaveAccessibleDescription("Matches.");
    expect(action).toBeEnabled();
    await user.click(action);
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(screen.getByRole("textbox")).toHaveValue("");
  });

  it("shows a spinner while the action runs and stays open when it fails", async () => {
    const user = userEvent.setup();
    let reject: (reason: Error) => void = () => {};
    let resolve: () => void = () => {};
    const onConfirm = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise<void>((_, fail) => {
            reject = fail;
          }),
      )
      .mockImplementationOnce(
        () =>
          new Promise<void>((done) => {
            resolve = done;
          }),
      );
    render(
      <AlertDialog
        title="Archive order?"
        confirmLabel="Archive"
        variant="primary"
        onConfirm={onConfirm}
        defaultOpen
      />,
    );
    const action = screen.getByRole("button", { name: "Archive" });
    await user.click(action);
    expect(action).toHaveAttribute("aria-busy", "true");
    reject(new Error("offline"));
    await vi.waitFor(() => expect(action).not.toHaveAttribute("aria-busy"));
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    await user.click(action);
    resolve();
    await vi.waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
  });
});

describe("Drawer", () => {
  it("opens from the chosen side as a modal dialog", async () => {
    const user = userEvent.setup();
    render(
      <Drawer title="Order #10492" trigger={<Button>Open order</Button>} side="left" size="lg">
        <button type="button">Refund</button>
      </Drawer>,
    );
    const trigger = screen.getByRole("button", { name: "Open order" });
    await user.click(trigger);
    const drawer = screen.getByRole("dialog", { name: "Order #10492" });
    expect(drawer).toHaveAttribute("aria-modal", "true");
    expect(drawer).toHaveAttribute("data-side", "left");
    expect(drawer).toHaveAttribute("data-size", "lg");
    expect(drawer).not.toHaveAttribute("data-sheet");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("becomes a bottom sheet with a handle that snaps and drags to close", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(
      <Drawer.Root defaultOpen onOpenChange={onOpenChange}>
        <Drawer.Content sheet="always" side="right">
          <Drawer.Title>Filters</Drawer.Title>
        </Drawer.Content>
      </Drawer.Root>,
    );
    const sheet = screen.getByRole("dialog", { name: "Filters" });
    expect(sheet).toHaveAttribute("data-sheet");
    expect(sheet).toHaveAttribute("data-side", "bottom");
    expect(sheet.style.getPropertyValue("--ts-sheet-snap")).toBe("0.9");
    const handle = screen.getByRole("button", { name: "Resize sheet" });
    handle.focus();
    await user.keyboard("{ArrowDown}");
    expect(sheet.style.getPropertyValue("--ts-sheet-snap")).toBe("0.5");
    await user.keyboard("{ArrowUp}");
    expect(sheet.style.getPropertyValue("--ts-sheet-snap")).toBe("0.9");
    await user.click(handle);
    expect(sheet.style.getPropertyValue("--ts-sheet-snap")).toBe("0.5");

    const area = sheet.querySelector(".ts-drawer-handle-area") as HTMLElement;
    fireEvent.pointerDown(area, { button: 0, pointerId: 1, clientY: 400 });
    fireEvent.pointerMove(area, { pointerId: 1, clientY: 450 });
    expect(sheet).toHaveAttribute("data-dragging");
    expect(sheet.style.getPropertyValue("--ts-sheet-drag")).toBe("50px");
    fireEvent.pointerUp(area, { pointerId: 1, clientY: 600 });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
