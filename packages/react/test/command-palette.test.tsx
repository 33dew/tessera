import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CommandPalette, type CommandPaletteItem, type CommandPaletteProps } from "../src/index.ts";

const run = vi.fn();

const items: CommandPaletteItem[] = [
  {
    id: "invoices",
    group: "Navigation",
    label: "Invoices",
    shortcut: "g i",
    onSelect: () => run("invoices"),
  },
  { id: "inventory", group: "Navigation", label: "Inventory", onSelect: () => run("inventory") },
  { id: "orders", group: "Navigation", label: "Orders", onSelect: () => run("orders") },
  {
    id: "new-invoice",
    group: "Actions",
    label: "Create invoice",
    description: "Northwind Billing",
    shortcut: "mod+shift+i",
    keywords: ["bill"],
    onSelect: ({ newTab }) => run(newTab ? "new-invoice:tab" : "new-invoice"),
  },
  { id: "invite", group: "Actions", label: "Invite team member", onSelect: () => run("invite") },
  { id: "archive", group: "Actions", label: "Archive invoices", disabled: true },
  ...Array.from({ length: 8 }, (_, index) => ({
    id: `order-${index}`,
    group: "Orders",
    label: `#1047${index}`,
    keywords: ["order"],
  })),
  { id: "maja", group: "People", label: "Maja Kowalska" },
];

function Palette(props: Partial<CommandPaletteProps>) {
  return <CommandPalette items={items} scopes={{ ">": "Actions", "@": "People" }} {...props} />;
}

const options = () =>
  screen
    .getAllByRole("option")
    .map((option) => option.querySelector(".ts-command-item-text")?.textContent);
const active = () => {
  const id = screen.getByRole("combobox").getAttribute("aria-activedescendant");
  return id === null ? null : document.getElementById(id)?.textContent;
};

describe("CommandPalette", () => {
  it("opens with ⌘K or Ctrl+K into a labelled combobox and closes with Escape", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<Palette onOpenChange={onOpenChange} />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await user.keyboard("{Control>}k{/Control}");
    const dialog = screen.getByRole("dialog", { name: "Command palette" });
    const input = within(dialog).getByRole("combobox");
    expect(input).toHaveFocus();
    expect(input).toHaveAttribute(
      "aria-controls",
      screen.getByRole("listbox", { name: "Results" }).id,
    );
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    await user.keyboard("{Escape}");
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });

  it("shows recent items first before typing and at most five per group", () => {
    render(<Palette defaultOpen recent={["invite", "orders"]} />);
    const groups = screen
      .getAllByRole("group")
      .map((group) => group.getAttribute("aria-labelledby"));
    expect(groups.map((id) => document.getElementById(id ?? "")?.textContent)).toEqual([
      "Recent",
      "Navigation",
      "Actions",
      "Orders",
      "People",
    ]);
    const recent = screen.getByRole("group", { name: "Recent" });
    expect(
      within(recent)
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual(["Invite team member", "Orders"]);
    expect(
      within(screen.getByRole("group", { name: "Orders" })).getAllByRole("option"),
    ).toHaveLength(5);
  });

  it("ranks prefixes over word starts over fuzzy matches and highlights matched letters", async () => {
    const user = userEvent.setup();
    render(<Palette defaultOpen />);
    await user.keyboard("inv");
    expect(options()).toEqual([
      "Invoices",
      "Inventory",
      "Invite team member",
      "Create invoiceNorthwind Billing",
      "Archive invoices",
    ]);
    const marks = screen.getAllByRole("option")[3]?.querySelectorAll("mark");
    expect([...(marks ?? [])].map((mark) => mark.textContent)).toEqual(["inv"]);
    await user.clear(screen.getByRole("combobox"));
    await user.keyboard("crin");
    expect(options()).toEqual(["Create invoiceNorthwind Billing"]);
    await user.clear(screen.getByRole("combobox"));
    await user.keyboard("bill");
    expect(options()[0]).toContain("Create invoice");
  });

  it("boosts recent items while searching", async () => {
    const user = userEvent.setup();
    render(<Palette defaultOpen recent={["inventory"]} />);
    await user.keyboard("inv");
    expect(options().slice(0, 2)).toEqual(["Inventory", "Invoices"]);
  });

  it("moves the active option with the arrows, skipping disabled ones, and runs it with Enter", async () => {
    const user = userEvent.setup();
    run.mockClear();
    const onOpenChange = vi.fn();
    render(<Palette defaultOpen onOpenChange={onOpenChange} />);
    await user.keyboard(">");
    expect(active()).toContain("Create invoice");
    await user.keyboard("{ArrowDown}");
    expect(active()).toBe("Invite team member");
    await user.keyboard("{ArrowDown}");
    expect(active()).toContain("Create invoice");
    await user.keyboard("{ArrowUp}{Enter}");
    expect(run).toHaveBeenLastCalledWith("invite");
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });

  it("passes ⌘↵ or Ctrl+↵ as a new tab", async () => {
    const user = userEvent.setup();
    run.mockClear();
    render(<Palette defaultOpen />);
    await user.keyboard("create");
    await user.keyboard("{Control>}{Enter}{/Control}");
    expect(run).toHaveBeenLastCalledWith("new-invoice:tab");
  });

  it("limits results to a group with a prefix or with Tab", async () => {
    const user = userEvent.setup();
    render(<Palette defaultOpen />);
    await user.keyboard("@ma");
    expect(options()).toEqual(["Maja Kowalska"]);
    expect(screen.getByRole("combobox")).toHaveAccessibleDescription("Only People");
    await user.clear(screen.getByRole("combobox"));
    await user.keyboard("{Tab}");
    expect(screen.getAllByRole("group")).toHaveLength(1);
    expect(screen.getByRole("group", { name: "Navigation" })).toBeInTheDocument();
    await user.keyboard("{Tab}");
    expect(screen.getByRole("group", { name: "Actions" })).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Navigation" })).not.toBeInTheDocument();
    await user.keyboard("{Shift>}{Tab}{Tab}{/Shift}");
    expect(screen.getAllByRole("group").length).toBeGreaterThan(1);
  });

  it("says what was searched when nothing matches", async () => {
    const user = userEvent.setup();
    render(
      <Palette
        defaultOpen
        renderEmpty={(search) => <a href="/docs">Search the docs for {search}</a>}
      />,
    );
    await user.keyboard("qwrt");
    expect(screen.queryAllByRole("option")).toHaveLength(0);
    expect(screen.getByText("No results for “qwrt”")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Search the docs for qwrt" })).toBeInTheDocument();
    expect(screen.getByText("0 results")).toBeInTheDocument();
  });

  it("runs item shortcuts and sequences while closed, but not while typing", async () => {
    const user = userEvent.setup();
    run.mockClear();
    render(
      <>
        <input aria-label="Notes" />
        <Palette />
      </>,
    );
    await user.keyboard("gi");
    expect(run).toHaveBeenLastCalledWith("invoices");
    await user.keyboard("{Control>}{Shift>}i{/Shift}{/Control}");
    expect(run).toHaveBeenLastCalledWith("new-invoice");
    run.mockClear();
    await user.click(screen.getByRole("textbox", { name: "Notes" }));
    await user.keyboard("gi");
    expect(run).not.toHaveBeenCalled();
  });

  it("shows item shortcuts as keys", () => {
    render(<Palette defaultOpen />);
    const option = screen.getByRole("option", { name: /Create invoice/ });
    expect([...option.querySelectorAll("kbd")].map((key) => key.textContent)).toEqual([
      "Ctrl",
      "Shift",
      "I",
    ]);
  });

  it("moves through groups and items whose names have quotes and backslashes", async () => {
    const user = userEvent.setup();
    render(
      <CommandPalette
        defaultOpen
        items={[
          { id: "a\\b", label: "Ask", group: 'Say "hi"' },
          { id: 'c"d', label: "Answer", group: 'Say "hi"' },
        ]}
      />,
    );
    expect(screen.getByRole("group", { name: 'Say "hi"' })).toBeInTheDocument();
    expect(active()).toBe("Ask");
    await user.keyboard("{ArrowDown}");
    expect(active()).toBe("Answer");
  });

  it("supports controlled search and loading for server results", async () => {
    const user = userEvent.setup();
    const onSearchChange = vi.fn();
    const { rerender } = render(
      <CommandPalette
        defaultOpen
        items={[]}
        search=""
        onSearchChange={onSearchChange}
        filter={false}
        loading
      />,
    );
    expect(screen.getByRole("listbox")).toHaveAttribute("aria-busy", "true");
    await user.keyboard("a");
    expect(onSearchChange).toHaveBeenLastCalledWith("a");
    rerender(
      <CommandPalette
        defaultOpen
        items={[{ id: "x", label: "Zebra crossing", group: "Server" }]}
        search="zzz"
        onSearchChange={onSearchChange}
        filter={false}
      />,
    );
    expect(options()).toEqual(["Zebra crossing"]);
    act(() => screen.getByRole("combobox").blur());
  });
});
