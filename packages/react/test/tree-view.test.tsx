import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { TreeView, type TreeViewItem, type TreeViewProps } from "../src/index.ts";

const items: TreeViewItem[] = [
  {
    id: "docs",
    label: "Documents",
    children: [
      {
        id: "invoices",
        label: "Invoices",
        children: [
          { id: "jan", label: "january.pdf" },
          { id: "feb", label: "february.pdf" },
        ],
      },
      {
        id: "contracts",
        label: "Contracts",
        children: [{ id: "bergmann", label: "bergmann.pdf" }],
      },
      { id: "notes", label: "notes.txt" },
    ],
  },
  { id: "photos", label: "Photos", children: [{ id: "beach", label: "beach.jpg" }] },
  { id: "readme", label: "readme.md" },
  { id: "locked", label: "Locked", disabled: true },
];

function Tree(props: Partial<TreeViewProps>) {
  return <TreeView aria-label="Files" items={items} {...props} />;
}

function ControlledMultiple() {
  const [value, setValue] = useState<string[]>([]);
  return <Tree selectionMode="multiple" value={value} onValueChange={setValue} />;
}

const item = (name: string | RegExp) => screen.getByRole("treeitem", { name });
const focused = () => document.activeElement?.textContent;

describe("TreeView", () => {
  it("exposes a flat APG tree with level, position, set size and one tab stop", () => {
    render(<Tree defaultExpanded={["docs"]} />);
    expect(screen.getByRole("tree", { name: "Files" })).toBeInTheDocument();
    const invoices = item("Invoices");
    expect(invoices).toHaveAttribute("aria-level", "2");
    expect(invoices).toHaveAttribute("aria-posinset", "1");
    expect(invoices).toHaveAttribute("aria-setsize", "3");
    expect(invoices).toHaveAttribute("aria-expanded", "false");
    expect(item("notes.txt")).not.toHaveAttribute("aria-expanded");
    expect(item("Locked")).toHaveAttribute("aria-disabled", "true");
    const tabbable = screen.getAllByRole("treeitem").filter((element) => element.tabIndex === 0);
    expect(tabbable).toHaveLength(1);
    expect(tabbable[0]).toHaveTextContent("Documents");
  });

  it("moves, expands and collapses with the arrow keys, Home and End", async () => {
    const user = userEvent.setup();
    const onExpandedChange = vi.fn();
    render(<Tree onExpandedChange={onExpandedChange} />);
    await user.tab();
    expect(focused()).toBe("Documents");
    await user.keyboard("{ArrowRight}");
    expect(onExpandedChange).toHaveBeenLastCalledWith(["docs"]);
    expect(focused()).toBe("Documents");
    await user.keyboard("{ArrowRight}");
    expect(focused()).toBe("Invoices");
    await user.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}");
    expect(focused()).toBe("Photos");
    await user.keyboard("{ArrowUp}{ArrowLeft}");
    expect(focused()).toBe("Documents");
    await user.keyboard("{ArrowLeft}");
    expect(onExpandedChange).toHaveBeenLastCalledWith([]);
    expect(screen.queryByRole("treeitem", { name: "Invoices" })).not.toBeInTheDocument();
    await user.keyboard("{End}");
    expect(focused()).toBe("readme.md");
    await user.keyboard("{Home}");
    expect(focused()).toBe("Documents");
  });

  it("expands all siblings with * and jumps with type-ahead", async () => {
    const user = userEvent.setup();
    render(<Tree defaultExpanded={["docs"]} />);
    act(() => item("Invoices").focus());
    await user.keyboard("*");
    expect(item("Invoices")).toHaveAttribute("aria-expanded", "true");
    expect(item("Contracts")).toHaveAttribute("aria-expanded", "true");
    expect(item("Photos")).toHaveAttribute("aria-expanded", "false");
    await user.keyboard("be");
    expect(focused()).toBe("bergmann.pdf");
  });

  it("selects one item with Enter, Space or click, apart from focus", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const onAction = vi.fn();
    render(<Tree defaultExpanded={["docs"]} onValueChange={onValueChange} onAction={onAction} />);
    await user.click(item("notes.txt"));
    expect(onValueChange).toHaveBeenLastCalledWith(["notes"]);
    expect(onAction).toHaveBeenLastCalledWith(expect.objectContaining({ id: "notes" }));
    expect(item("notes.txt")).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{ArrowDown}");
    expect(item("Photos")).toHaveAttribute("aria-selected", "false");
    await user.keyboard(" ");
    expect(onValueChange).toHaveBeenLastCalledWith(["photos"]);
    await user.keyboard("{Enter}");
    expect(item("Photos")).toHaveAttribute("aria-expanded", "true");
  });

  it("extends a multiple selection with Shift, Ctrl+A and modifier clicks", async () => {
    const user = userEvent.setup();
    render(<ControlledMultiple />);
    expect(screen.getByRole("tree")).toHaveAttribute("aria-multiselectable", "true");
    await user.click(item("Documents"));
    await user.keyboard("{Shift>}{ArrowDown}{ArrowDown}{/Shift}");
    expect(
      screen.getAllByRole("treeitem", { selected: true }).map((element) => element.textContent),
    ).toEqual(["Documents", "Photos", "readme.md"]);
    await user.keyboard("{Control>}");
    await user.click(item("Photos"));
    await user.keyboard("{/Control}");
    expect(item("Photos")).toHaveAttribute("aria-selected", "false");
    await user.keyboard("{Control>}a{/Control}");
    expect(screen.getAllByRole("treeitem", { selected: true })).toHaveLength(3);
    await user.click(item("Documents"));
    await user.keyboard("{Shift>}");
    await user.click(item("Photos"));
    await user.keyboard("{/Shift}");
    expect(
      screen.getAllByRole("treeitem", { selected: true }).map((element) => element.textContent),
    ).toEqual(["Documents", "Photos"]);
  });

  it("cascades tri-state checkboxes", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    render(
      <Tree
        checkable
        defaultExpanded={["docs", "invoices"]}
        defaultChecked={["jan"]}
        onCheckedChange={onCheckedChange}
      />,
    );
    expect(item("Invoices")).toHaveAttribute("aria-checked", "mixed");
    expect(item("Documents")).toHaveAttribute("aria-checked", "mixed");
    expect(item("january.pdf")).toHaveAttribute("aria-checked", "true");
    act(() => item("Invoices").focus());
    await user.keyboard(" ");
    expect(new Set(onCheckedChange.mock.lastCall?.[0])).toEqual(
      new Set(["invoices", "jan", "feb"]),
    );
    expect(item("february.pdf")).toHaveAttribute("aria-checked", "true");
    await user.keyboard("{ArrowDown}");
    await user.keyboard(" ");
    expect(item("Invoices")).toHaveAttribute("aria-checked", "mixed");
    expect(item("january.pdf")).toHaveAttribute("aria-checked", "false");
  });

  it("loads children lazily with aria-busy, inherits checks and retries after an error", async () => {
    const user = userEvent.setup();
    let fail = true;
    let resolve: () => void = () => {};
    const loadChildren = vi.fn(
      (node: TreeViewItem) =>
        new Promise<TreeViewItem[]>((done, reject) => {
          resolve = () => {
            if (fail) reject(new Error("offline"));
            else done([{ id: `${node.id}/1`, label: "export-1.csv" }]);
          };
        }),
    );
    render(
      <TreeView
        aria-label="Lazy"
        items={[{ id: "exports", label: "Exports", hasChildren: true }]}
        checkable
        defaultChecked={["exports"]}
        loadChildren={loadChildren}
      />,
    );
    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(loadChildren).toHaveBeenCalledTimes(1);
    expect(item("Exports")).toHaveAttribute("aria-busy", "true");
    expect(screen.getByText("Loading…")).toBeInTheDocument();
    await act(async () => resolve());
    expect(item("Exports")).not.toHaveAttribute("aria-busy");
    expect(screen.getByRole("status")).toHaveTextContent("Couldn’t load the contents of Exports");
    expect(screen.getByText("Couldn’t load")).toBeInTheDocument();
    fail = false;
    await user.keyboard("{ArrowRight}");
    expect(loadChildren).toHaveBeenCalledTimes(2);
    await act(async () => resolve());
    expect(item("export-1.csv")).toHaveAttribute("aria-checked", "true");
    expect(item("export-1.csv")).toHaveAttribute("aria-level", "2");
  });

  it("collapses a folder whose load failed instead of loading it again", async () => {
    const user = userEvent.setup();
    const loadChildren = vi.fn(() => Promise.reject(new Error("offline")));
    render(
      <TreeView
        aria-label="Lazy"
        items={[{ id: "exports", label: "Exports", hasChildren: true }]}
        loadChildren={loadChildren}
      />,
    );
    await user.tab();
    await user.keyboard("{ArrowRight}");
    await act(async () => {});
    expect(screen.getByText("Couldn’t load")).toBeInTheDocument();
    const toggle = item("Exports").querySelector<HTMLElement>(".ts-tree-toggle");
    if (toggle === null) throw new Error("no toggle");
    await user.click(toggle);
    expect(item("Exports")).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("Couldn’t load")).not.toBeInTheDocument();
    expect(loadChildren).toHaveBeenCalledTimes(1);
    await user.keyboard("{Enter}");
    expect(loadChildren).toHaveBeenCalledTimes(2);
  });

  it("renders only the rows in view for large trees and keeps the focused row mounted", async () => {
    const user = userEvent.setup();
    const many: TreeViewItem[] = Array.from({ length: 5000 }, (_, index) => ({
      id: `n${index}`,
      label: `Node ${index}`,
    }));
    render(<TreeView aria-label="Large" items={many} />);
    expect(screen.getAllByRole("treeitem").length).toBeLessThan(40);
    await user.tab();
    await user.keyboard("{End}");
    expect(focused()).toBe("Node 4999");
    expect(item("Node 4999")).toHaveAttribute("aria-posinset", "5000");
  });

  it("skips disabled items", async () => {
    const user = userEvent.setup();
    render(<Tree />);
    act(() => item("readme.md").focus());
    await user.keyboard("{ArrowDown}");
    expect(focused()).toBe("readme.md");
    await user.click(item("Locked"));
    expect(item("Locked")).not.toHaveAttribute("aria-selected", "true");
  });
});
