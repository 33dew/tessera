import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DataGrid, type DataGridColumn, type DataGridProps } from "../src/index.ts";

interface Order {
  id: string;
  customer: string;
  status: "paid" | "pending" | "refunded";
  total: number;
}

const statusOptions = [
  { value: "paid", label: "Paid" },
  { value: "pending", label: "Pending" },
  { value: "refunded", label: "Refunded" },
];

const makeOrders = (): Order[] => [
  { id: "A-1", customer: "Porto Vinhos", status: "paid", total: 120 },
  { id: "A-2", customer: "Malmö Frakt", status: "pending", total: 80 },
  { id: "A-3", customer: "Café Zürich", status: "paid", total: 40 },
  { id: "A-4", customer: "Bergen Sjømat", status: "refunded", total: 60 },
];

const columns: DataGridColumn<Order>[] = [
  { id: "id", header: "Order", accessor: (row) => row.id, rowHeader: true, width: 100 },
  {
    id: "customer",
    header: "Customer",
    accessor: (row) => row.customer,
    width: 160,
    editable: true,
  },
  {
    id: "status",
    header: "Status",
    accessor: (row) => row.status,
    type: "enum",
    options: statusOptions,
    editable: true,
  },
  {
    id: "total",
    header: "Total",
    accessor: (row) => row.total,
    type: "number",
    aggregate: "sum",
    editable: (row) => row.status !== "refunded",
    validate: (value) =>
      typeof value === "number" && value < 0 ? "Total can’t be negative." : null,
  },
];

function Grid(props: Partial<DataGridProps<Order>>) {
  return (
    <DataGrid
      aria-label="Orders"
      columns={columns}
      rows={makeOrders()}
      getRowId={(row) => row.id}
      getRowLabel={(row) => row.id}
      height={400}
      {...props}
    />
  );
}

const cell = (row: number, col: number) =>
  document.querySelector<HTMLElement>(`.ts-dg-cell[data-cell="${row}:${col}"]`);

const groupRow = (grid: HTMLElement, name: string) => {
  const row = within(grid)
    .getAllByRole("row")
    .find((candidate) =>
      candidate.querySelector(".ts-dg-group-label")?.textContent?.includes(name),
    );
  if (row === undefined) throw new Error(`no ${name} group`);
  return row;
};

const description = (element: HTMLElement) =>
  (element.getAttribute("aria-describedby") ?? "")
    .split(" ")
    .map((id) => document.getElementById(id)?.textContent ?? "")
    .join(" ")
    .trim();

const headerOrder = () =>
  screen.getAllByRole("columnheader").map((header) => header.getAttribute("data-col-id"));

afterEach(() => {
  vi.restoreAllMocks();
});

describe("DataGrid Pro", () => {
  it("renders pinned columns in sticky start and end zones", () => {
    render(<Grid defaultColumnPinning={{ start: ["id"], end: ["total"] }} />);
    const order = screen.getByRole("columnheader", { name: /Order/ });
    const total = screen.getByRole("columnheader", { name: /Total/ });
    expect(order.closest("[data-zone]")?.getAttribute("data-zone")).toBe("start");
    expect(total.closest("[data-zone]")?.getAttribute("data-zone")).toBe("end");
    expect(headerOrder()).toEqual(["id", "customer", "status", "total"]);
  });

  it("pins from the column menu without sorting the column", async () => {
    const user = userEvent.setup();
    const onColumnPinningChange = vi.fn();
    render(<Grid onColumnPinningChange={onColumnPinningChange} />);
    await user.click(screen.getByRole("button", { name: "Customer column menu" }));
    await user.click(await screen.findByRole("menuitem", { name: "Pin to left" }));
    expect(onColumnPinningChange).toHaveBeenLastCalledWith({ start: ["customer"], end: [] });
    const header = screen.getByRole("columnheader", { name: /Customer/ });
    expect(header.closest("[data-zone]")?.getAttribute("data-zone")).toBe("start");
    expect(header).toHaveAttribute("aria-sort", "none");
  });

  it("opens the column menu with Alt+↓ on the first item and returns focus to the header", async () => {
    const user = userEvent.setup();
    render(<Grid />);
    const header = screen.getByRole("columnheader", { name: /Total/ });
    act(() => header.focus());
    await user.keyboard("{Alt>}{ArrowDown}{/Alt}");
    expect(await screen.findByRole("menu", { name: "Total column menu" })).toBeInTheDocument();
    expect(document.activeElement).toHaveTextContent("Sort ascending");
    await user.keyboard("{Escape}");
    expect(document.activeElement).toBe(screen.getByRole("columnheader", { name: /Total/ }));
  });

  it("moves columns with Ctrl+Shift+arrows and announces the position", async () => {
    const user = userEvent.setup();
    const onColumnOrderChange = vi.fn();
    render(<Grid onColumnOrderChange={onColumnOrderChange} />);
    act(() => screen.getByRole("columnheader", { name: /Total/ }).focus());
    await user.keyboard("{Control>}{Shift>}{ArrowLeft}{/Shift}{/Control}");
    expect(onColumnOrderChange).toHaveBeenLastCalledWith(["id", "customer", "total", "status"]);
    expect(headerOrder()).toEqual(["id", "customer", "total", "status"]);
    expect(screen.getByText("Moved Total. Position 3 of 4.")).toBeInTheDocument();
    expect(document.activeElement).toBe(screen.getByRole("columnheader", { name: /Total/ }));
  });

  it("resizes columns from the keyboard on the separator", async () => {
    const user = userEvent.setup();
    const onColumnWidthsChange = vi.fn();
    render(<Grid onColumnWidthsChange={onColumnWidthsChange} />);
    const handle = screen.getByRole("separator", { name: "Resize Customer" });
    expect(handle).toHaveAttribute("aria-valuenow", "160");
    act(() => handle.focus());
    await user.keyboard("{ArrowRight}");
    expect(onColumnWidthsChange).toHaveBeenLastCalledWith({ customer: 168 });
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(onColumnWidthsChange).toHaveBeenLastCalledWith({ customer: 136 });
  });

  it("groups rows into a treegrid with aggregates and toggles groups from the keyboard", async () => {
    const user = userEvent.setup();
    render(<Grid defaultGrouping={["status"]} />);
    const grid = screen.getByRole("treegrid", { name: "Orders" });
    const paid = groupRow(grid, "Paid");
    expect(paid).toHaveAttribute("aria-expanded", "true");
    expect(paid).toHaveTextContent("160");
    expect(screen.getByText("Porto Vinhos")).toBeInTheDocument();
    const label = paid.querySelector<HTMLElement>(".ts-dg-group-label");
    if (label === null) throw new Error("no group label");
    act(() => label.focus());
    await user.keyboard("{ArrowLeft}");
    expect(groupRow(grid, "Paid")).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("Porto Vinhos")).not.toBeInTheDocument();
    await user.keyboard("{Enter}");
    expect(screen.getByText("Porto Vinhos")).toBeInTheDocument();
  });

  it("edits a cell: Enter commits and moves down, Escape cancels, Tab moves right", async () => {
    const user = userEvent.setup();
    const onCellEditCommit = vi.fn();
    render(<Grid onCellEditCommit={onCellEditCommit} />);
    await user.click(cell(1, 1) as HTMLElement);
    await user.keyboard("{Enter}");
    const input = screen.getByRole("textbox", { name: "Customer for A-1" });
    expect(input).toHaveFocus();
    await user.clear(input);
    await user.type(input, "Porto Wines{Enter}");
    expect(onCellEditCommit).toHaveBeenCalledWith(
      expect.objectContaining({
        rowId: "A-1",
        columnId: "customer",
        value: "Porto Wines",
        previousValue: "Porto Vinhos",
      }),
    );
    expect(cell(2, 1)).toHaveFocus();
    await user.keyboard("X");
    expect(screen.getByRole("textbox", { name: "Customer for A-2" })).toHaveValue("X");
    await user.keyboard("{Escape}");
    expect(cell(2, 1)).toHaveFocus();
    expect(cell(2, 1)).toHaveTextContent("Malmö Frakt");
    await user.keyboard("{F2}");
    await user.keyboard("{Tab}");
    expect(cell(2, 2)).toHaveFocus();
    expect(onCellEditCommit).toHaveBeenCalledTimes(1);
  });

  it("keeps the editor open with an error when validation fails", async () => {
    const user = userEvent.setup();
    const onCellEditCommit = vi.fn();
    render(<Grid onCellEditCommit={onCellEditCommit} />);
    await user.click(cell(1, 3) as HTMLElement);
    await user.keyboard("{Enter}");
    const input = screen.getByRole("textbox", { name: "Total for A-1" });
    await user.clear(input);
    await user.type(input, "-12{Enter}");
    expect(onCellEditCommit).not.toHaveBeenCalled();
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(description(input)).toBe("Total can’t be negative.");
    await user.clear(input);
    await user.type(input, "abc{Enter}");
    expect(description(screen.getByRole("textbox", { name: "Total for A-1" }))).toBe(
      "Enter a number.",
    );
  });

  it("marks read-only cells and does not start editing them", async () => {
    const user = userEvent.setup();
    render(<Grid />);
    const refunded = cell(4, 3) as HTMLElement;
    expect(refunded).toHaveAttribute("aria-readonly", "true");
    await user.click(refunded);
    await user.keyboard("{Enter}");
    expect(screen.queryByRole("textbox", { name: "Total for A-4" })).not.toBeInTheDocument();
  });

  it("edits with a select whose list opens on the current value", async () => {
    const user = userEvent.setup();
    const onCellEditCommit = vi.fn();
    render(<Grid onCellEditCommit={onCellEditCommit} />);
    await user.click(cell(1, 2) as HTMLElement);
    await user.keyboard("{Enter}");
    const trigger = screen.getByRole("combobox", { name: "Status for A-1" });
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onCellEditCommit).toHaveBeenCalledWith(
      expect.objectContaining({
        rowId: "A-1",
        columnId: "status",
        value: "pending",
        previousValue: "paid",
      }),
    );
  });

  it("shows an excluding set filter as the values it keeps and applies changes", async () => {
    const user = userEvent.setup();
    const onColumnFiltersChange = vi.fn();
    render(
      <Grid
        defaultColumnFilters={[
          { id: "status", value: { type: "set", values: ["refunded"], exclude: true } },
        ]}
        onColumnFiltersChange={onColumnFiltersChange}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Edit filter on Status" }));
    const panel = await screen.findByRole("dialog");
    expect(within(panel).getByRole("checkbox", { name: /Paid/ })).toBeChecked();
    expect(within(panel).getByRole("checkbox", { name: /Pending/ })).toBeChecked();
    expect(within(panel).getByRole("checkbox", { name: /Refunded/ })).not.toBeChecked();
    await user.click(within(panel).getByRole("checkbox", { name: /Pending/ }));
    await user.click(within(panel).getByRole("button", { name: "Apply" }));
    expect(onColumnFiltersChange).toHaveBeenLastCalledWith([
      { id: "status", value: { type: "set", values: ["paid"] } },
    ]);
  });

  it("exports the current view as CSV", async () => {
    const user = userEvent.setup();
    const blobs: Blob[] = [];
    const createObjectURL = vi.fn((blob: Blob) => {
      blobs.push(blob);
      return "blob:orders";
    });
    Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    render(<Grid exportable={{ filename: "orders" }} defaultGlobalFilter="paid" />);
    await user.click(screen.getByRole("button", { name: "Export" }));
    await user.click(await screen.findByRole("menuitem", { name: /Current view/ }));
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    const text = await (blobs[0] as Blob).text();
    expect(text.replace(/^﻿/, "").split("\r\n")).toEqual([
      "Order,Customer,Status,Total",
      "A-1,Porto Vinhos,Paid,120",
      "A-3,Café Zürich,Paid,40",
    ]);
  });

  it("shows an error state with Retry", async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(<Grid rows={[]} error onRetry={onRetry} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Couldn’t load rows");
    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

describe("DataGrid Pro regressions", () => {
  it("spans the group label over the checkbox and leading columns when nothing is pinned", () => {
    render(<Grid selectable defaultGrouping={["status"]} />);
    const label = groupRow(screen.getByRole("treegrid"), "Paid").querySelector<HTMLElement>(
      ".ts-dg-group-label",
    );
    expect(label).toHaveAttribute("aria-colspan", "4");
    expect(label?.style.inlineSize).toBe(`${44 + 100 + 160 + 160}px`);
  });

  it("clips the group label when the next column shows an aggregate", () => {
    const withCustomerCount = columns.map((column) =>
      column.id === "customer" ? { ...column, aggregate: "distinct" as const } : column,
    );
    const { unmount } = render(
      <Grid
        columns={withCustomerCount}
        defaultGrouping={["status"]}
        defaultColumnPinning={{ start: ["id"], end: [] }}
      />,
    );
    const grid = screen.getByRole("treegrid");
    expect(groupRow(grid, "Paid").querySelector(".ts-dg-group-label")).toHaveAttribute("data-clip");
    unmount();
    render(<Grid defaultGrouping={["status"]} defaultColumnPinning={{ start: ["id"], end: [] }} />);
    expect(
      groupRow(screen.getByRole("treegrid"), "Paid").querySelector(".ts-dg-group-label"),
    ).not.toHaveAttribute("data-clip");
  });

  it("does not commit a date that was opened and left unchanged", async () => {
    const user = userEvent.setup();
    const onCellEditCommit = vi.fn();
    const placed = new Date(2026, 4, 1, 10, 30, 45, 123);
    render(
      <DataGrid
        aria-label="Shipments"
        columns={[
          { id: "id", header: "ID", accessor: (row: { id: string; placed: Date }) => row.id },
          {
            id: "placed",
            header: "Placed",
            type: "date",
            accessor: (row: { id: string; placed: Date }) => row.placed,
            editable: true,
          },
        ]}
        rows={[{ id: "S-1", placed }]}
        getRowId={(row) => row.id}
        getRowLabel={(row) => row.id}
        height={300}
        onCellEditCommit={onCellEditCommit}
      />,
    );
    await user.click(cell(1, 1) as HTMLElement);
    await user.keyboard("{Enter}");
    expect(cell(1, 1)).toHaveAttribute("data-editing");
    await user.keyboard("{Enter}");
    expect(cell(1, 1)).not.toHaveAttribute("data-editing");
    expect(onCellEditCommit).not.toHaveBeenCalled();
  });

  it("does not edit a boolean or enum column that has no editor for it", async () => {
    const user = userEvent.setup();
    render(
      <DataGrid
        aria-label="Invoices"
        columns={[
          { id: "id", header: "ID", accessor: (row: { id: string; paid: boolean }) => row.id },
          {
            id: "paid",
            header: "Paid",
            type: "boolean",
            accessor: (row: { id: string; paid: boolean }) => row.paid,
            editable: true,
          },
        ]}
        rows={[{ id: "I-1", paid: true }]}
        getRowId={(row) => row.id}
        height={300}
      />,
    );
    await user.click(cell(1, 1) as HTMLElement);
    await user.keyboard("{Enter}");
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(cell(1, 1)).toHaveAttribute("aria-readonly", "true");
  });

  it("keeps the latest save of a cell in charge of its saving and error state", async () => {
    const user = userEvent.setup();
    const saves: { resolve: () => void; reject: (error: Error) => void }[] = [];
    const onCellEditCommit = vi.fn(
      () =>
        new Promise<void>((resolve, reject) => {
          saves.push({ resolve, reject });
        }),
    );
    render(<Grid onCellEditCommit={onCellEditCommit} />);
    for (const value of ["10", "20"]) {
      await user.click(cell(1, 3) as HTMLElement);
      await user.keyboard("{Enter}");
      const input = screen.getByRole("textbox", { name: "Total for A-1" });
      await user.clear(input);
      await user.type(input, `${value}{Enter}`);
    }
    expect(saves).toHaveLength(2);
    await act(async () => saves[0]?.resolve());
    expect(cell(1, 3)).toHaveAttribute("data-saving");
    await act(async () => saves[1]?.resolve());
    expect(cell(1, 3)).not.toHaveAttribute("data-saving");
    await user.click(cell(1, 3) as HTMLElement);
    await user.keyboard("{Enter}");
    await user.type(screen.getByRole("textbox", { name: "Total for A-1" }), "5{Enter}");
    await user.click(cell(1, 3) as HTMLElement);
    await user.keyboard("{Enter}");
    await user.type(screen.getByRole("textbox", { name: "Total for A-1" }), "6{Enter}");
    await act(async () => saves[3]?.resolve());
    await act(async () => saves[2]?.reject(new Error("Conflict")));
    expect(cell(1, 3)).not.toHaveAttribute("data-invalid");
  });

  it("shows option labels in set filter chips", () => {
    render(
      <Grid defaultColumnFilters={[{ id: "status", value: { type: "set", values: ["paid"] } }]} />,
    );
    expect(screen.getByRole("button", { name: /Remove filter Status/ })).toBeInTheDocument();
    expect(document.querySelector(".ts-dg-filters")).toHaveTextContent("Paid");
    expect(document.querySelector(".ts-dg-filters")).not.toHaveTextContent("paid");
  });

  it("counts only the loaded rows in the export menu of a server grid", async () => {
    const user = userEvent.setup();
    render(<Grid exportable manualPagination manualFiltering rowCount={10_000} />);
    await user.click(screen.getByRole("button", { name: "Export" }));
    expect(await screen.findByRole("menuitem", { name: "Current view (4 rows)" })).toBeVisible();
    expect(screen.getByRole("menuitem", { name: "All rows (4)" })).toBeVisible();
  });

  it("moves focus to the next header after hiding a column from its menu", async () => {
    const user = userEvent.setup();
    render(<Grid />);
    await user.click(screen.getByRole("button", { name: "Customer column menu" }));
    await user.click(await screen.findByRole("menuitem", { name: "Hide column" }));
    expect(screen.queryByRole("columnheader", { name: /Customer/ })).not.toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: /Status/ })).toHaveFocus();
  });

  it("resets pinning with the other column settings", async () => {
    const user = userEvent.setup();
    const onColumnPinningChange = vi.fn();
    render(
      <Grid
        columnsMenu
        defaultColumnPinning={{ start: ["customer"], end: [] }}
        onColumnPinningChange={onColumnPinningChange}
      />,
    );
    await user.click(screen.getByRole("button", { name: /^Columns/ }));
    await user.click(await screen.findByRole("menuitem", { name: "Reset columns" }));
    expect(onColumnPinningChange).toHaveBeenLastCalledWith({ start: [], end: [] });
  });
});
