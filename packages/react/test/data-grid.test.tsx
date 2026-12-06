import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  DataGrid,
  type DataGridColumn,
  type DataGridProps,
  type DataGridSort,
  type RowSelection,
} from "../src/index.ts";

interface Order {
  id: string;
  customer: string;
  status: "Paid" | "Pending" | "Refunded";
  total: number;
}

const statuses = ["Paid", "Pending", "Refunded"] as const;

const makeOrders = (count: number): Order[] =>
  Array.from({ length: count }, (_, index) => ({
    id: `ORD-${String(index + 1).padStart(4, "0")}`,
    customer: `Customer ${String.fromCharCode(65 + (index % 26))}`,
    status: statuses[index % 3] ?? "Paid",
    total: ((index * 37) % 500) + 10,
  }));

const columns: DataGridColumn<Order>[] = [
  { id: "id", header: "Order", accessor: (row) => row.id, rowHeader: true, width: 120 },
  { id: "customer", header: "Customer", accessor: (row) => row.customer },
  { id: "status", header: "Status", accessor: (row) => row.status, type: "enum" },
  { id: "total", header: "Total", accessor: (row) => row.total, type: "number" },
  {
    id: "open",
    header: "Open",
    sortable: false,
    cell: ({ row }) => <button type="button">Open {row.id}</button>,
  },
];

function OrdersGrid(props: Partial<DataGridProps<Order>>) {
  return (
    <DataGrid
      aria-label="Orders"
      columns={columns}
      rows={makeOrders(12)}
      getRowId={(row) => row.id}
      getRowLabel={(row) => row.id}
      height={400}
      {...props}
    />
  );
}

const cell = (row: number, col: number) =>
  document.querySelector<HTMLElement>(`[data-cell="${row}:${col}"]`);

const columnText = (col: number) =>
  [...document.querySelectorAll<HTMLElement>(".ts-dg-body [data-cell]")]
    .filter((element) => element.dataset.cell?.endsWith(`:${col}`))
    .map((element) => element.textContent);

describe("DataGrid", () => {
  it("exposes an ARIA grid with real row and column counts", () => {
    render(<OrdersGrid rows={makeOrders(1000)} selectable />);
    const grid = screen.getByRole("grid", { name: "Orders" });
    expect(grid).toHaveAttribute("aria-rowcount", "1001");
    expect(grid).toHaveAttribute("aria-colcount", "6");
    expect(grid).toHaveAttribute("aria-multiselectable", "true");
    const rows = within(grid).getAllByRole("row");
    expect(rows.length).toBeLessThan(40);
    expect(rows[1]).toHaveAttribute("aria-rowindex", "2");
    expect(screen.getByRole("rowheader", { name: "ORD-0001" })).toBeInTheDocument();
    expect(screen.getByText(/Showing/)).toHaveTextContent("Showing 1,000 rows");
  });

  it("has one tab stop and moves between cells with the APG keys", async () => {
    const user = userEvent.setup();
    render(
      <>
        <OrdersGrid searchable={false} />
        <button type="button">After</button>
      </>,
    );
    await user.tab();
    expect(cell(0, 0)).toHaveFocus();
    expect(screen.getByRole("columnheader", { name: "Order" })).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(cell(1, 0)).toHaveFocus();
    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(cell(1, 2)).toHaveFocus();
    await user.keyboard("{End}");
    expect(cell(1, 4)).toHaveFocus();
    await user.keyboard("{Home}");
    expect(cell(1, 0)).toHaveFocus();
    await user.keyboard("{Control>}{End}{/Control}");
    expect(cell(12, 4)).toHaveFocus();
    await user.keyboard("{Control>}{Home}{/Control}");
    expect(cell(0, 0)).toHaveFocus();
    await user.keyboard("{PageDown}");
    expect(document.activeElement?.getAttribute("data-cell")).toMatch(/^\d+:0$/);
    expect(
      Number(document.activeElement?.getAttribute("data-cell")?.split(":")[0]),
    ).toBeGreaterThan(1);
    await user.keyboard("{PageUp}");
    expect(cell(1, 0)).toHaveFocus();
    expect(cell(1, 0)).toHaveAttribute("tabindex", "0");
    expect(cell(0, 0)).toHaveAttribute("tabindex", "-1");
    await user.tab();
    expect(screen.getByRole("button", { name: "After" })).toHaveFocus();
    await user.tab({ shift: true });
    expect(cell(1, 0)).toHaveFocus();
  });

  it("enters a cell with Enter and leaves with Escape", async () => {
    const user = userEvent.setup();
    render(<OrdersGrid searchable={false} />);
    const open = screen.getByRole("button", { name: "Open ORD-0001" });
    expect(open).toHaveAttribute("tabindex", "-1");
    await user.tab();
    await user.keyboard("{ArrowDown}{End}{Enter}");
    expect(open).toHaveFocus();
    expect(screen.getByRole("grid")).toHaveAttribute("data-interacting", "");
    await user.keyboard("{Escape}");
    expect(cell(1, 4)).toHaveFocus();
    await user.keyboard("{F2}");
    expect(open).toHaveFocus();
    await user.keyboard("{F2}");
    expect(cell(1, 4)).toHaveFocus();
  });

  it("sorts by clicking headers, adds levels with Shift and announces the sort", async () => {
    const user = userEvent.setup();
    const onSortChange = vi.fn();
    render(<OrdersGrid searchable={false} onSortChange={onSortChange} />);
    const total = screen.getByRole("columnheader", { name: "Total" });
    expect(total).toHaveAttribute("aria-sort", "none");
    expect(screen.getByRole("columnheader", { name: "Open" })).not.toHaveAttribute("aria-sort");
    await user.click(total);
    expect(total).toHaveAttribute("aria-sort", "ascending");
    expect(columnText(3).slice(0, 3)).toEqual(["10", "47", "84"]);
    await user.click(total);
    expect(total).toHaveAttribute("aria-sort", "descending");
    const status = screen.getByRole("columnheader", { name: "Status" });
    await user.keyboard("{Shift>}");
    await user.click(status);
    await user.keyboard("{/Shift}");
    expect(onSortChange).toHaveBeenLastCalledWith([
      { columnId: "total", direction: "descending" },
      { columnId: "status", direction: "ascending" },
    ]);
    expect(status).not.toHaveAttribute("aria-sort", "ascending");
    expect(status).toHaveTextContent("2");
    expect(document.querySelector(".ts-dg-announcer")).toHaveTextContent(
      "Sorted by Total descending, then Status ascending",
    );
  });

  it("sorts from the keyboard on a header", async () => {
    const user = userEvent.setup();
    render(<OrdersGrid searchable={false} />);
    await user.tab();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("columnheader", { name: "Order" })).toHaveAttribute(
      "aria-sort",
      "ascending",
    );
    await user.keyboard(" ");
    expect(screen.getByRole("columnheader", { name: "Order" })).toHaveAttribute(
      "aria-sort",
      "descending",
    );
    expect(columnText(0)[0]).toBe("ORD-0012");
  });

  it("keeps a controlled sort", async () => {
    const user = userEvent.setup();
    const sort: DataGridSort = [{ columnId: "total", direction: "descending" }];
    render(<OrdersGrid searchable={false} sort={sort} />);
    await user.click(screen.getByRole("columnheader", { name: "Customer" }));
    expect(screen.getByRole("columnheader", { name: "Total" })).toHaveAttribute(
      "aria-sort",
      "descending",
    );
  });

  it("selects rows with the checkbox, Space, Shift ranges and the bulk bar", async () => {
    const user = userEvent.setup();
    const onRowSelectionChange = vi.fn();
    render(
      <OrdersGrid
        selectable
        onRowSelectionChange={onRowSelectionChange}
        bulkActions={({ selectedCount }) => <button type="button">Export {selectedCount}</button>}
      />,
    );
    await user.click(screen.getByRole("checkbox", { name: "Select ORD-0002" }));
    expect(screen.getByRole("row", { selected: true })).toHaveAttribute("aria-rowindex", "3");
    await user.keyboard("{Shift>}");
    await user.click(screen.getByRole("checkbox", { name: "Select ORD-0005" }));
    await user.keyboard("{/Shift}");
    expect(screen.getAllByRole("row", { selected: true })).toHaveLength(4);
    const bar = screen.getByRole("group", { name: "4 selected" });
    expect(within(bar).getByRole("button", { name: "Export 4" })).toBeVisible();
    expect(screen.getByRole("checkbox", { name: "Select all rows" })).toBePartiallyChecked();
    await user.click(within(bar).getByRole("button", { name: "Select all 12" }));
    expect(screen.getByRole("group", { name: "12 selected" })).toBeInTheDocument();
    expect(onRowSelectionChange).toHaveBeenLastCalledWith({ mode: "exclude", ids: new Set() });
    await user.click(screen.getByRole("button", { name: "Clear selection (Esc)" }));
    expect(screen.queryByRole("row", { selected: true })).toBeNull();

    cell(1, 1)?.focus();
    await user.keyboard(" ");
    expect(screen.getByRole("row", { selected: true })).toHaveAttribute("aria-rowindex", "2");
    await user.keyboard("{ArrowDown}{ArrowDown}{Shift>} {/Shift}");
    expect(screen.getAllByRole("row", { selected: true })).toHaveLength(3);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("row", { selected: true })).toBeNull();
    await user.keyboard("{Control>}a{/Control}");
    expect(screen.getAllByRole("row", { selected: true })).toHaveLength(12);
  });

  it("keeps a controlled selection", async () => {
    const user = userEvent.setup();
    const selection: RowSelection = { mode: "include", ids: new Set(["ORD-0001"]) };
    render(<OrdersGrid selectable rowSelection={selection} />);
    await user.click(screen.getByRole("checkbox", { name: "Select ORD-0003" }));
    expect(screen.getAllByRole("row", { selected: true })).toHaveLength(1);
  });

  it("searches after a pause and shows the empty state with a way out", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<OrdersGrid />);
    await user.type(screen.getByRole("searchbox", { name: "Search" }), "customer b");
    expect(screen.getByText(/Showing/)).toHaveTextContent("Showing 12 rows");
    act(() => vi.advanceTimersByTime(300));
    expect(screen.getByText(/Showing/)).toHaveTextContent("Showing 1 of 12 rows");
    await user.clear(screen.getByRole("searchbox", { name: "Search" }));
    await user.type(screen.getByRole("searchbox", { name: "Search" }), "nothing");
    act(() => vi.advanceTimersByTime(300));
    expect(screen.getByText("No rows match these filters")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Clear all filters" }));
    expect(screen.getByText(/Showing/)).toHaveTextContent("Showing 12 rows");
    expect(screen.getByRole("searchbox", { name: "Search" })).toHaveValue("");
    vi.useRealTimers();
  });

  it("focuses the search with / from the grid", async () => {
    const user = userEvent.setup();
    render(<OrdersGrid />);
    cell(1, 1)?.focus();
    await user.keyboard("/");
    expect(screen.getByRole("searchbox", { name: "Search" })).toHaveFocus();
  });

  it("shows column filters as removable chips", async () => {
    const user = userEvent.setup();
    const onColumnFiltersChange = vi.fn();
    render(
      <OrdersGrid
        defaultColumnFilters={[{ id: "status", value: { type: "set", values: ["Paid"] } }]}
        onColumnFiltersChange={onColumnFiltersChange}
      />,
    );
    expect(screen.getByText(/Showing/)).toHaveTextContent("Showing 4 of 12 rows");
    await user.click(screen.getByRole("button", { name: "Remove filter Status Paid" }));
    expect(onColumnFiltersChange).toHaveBeenLastCalledWith([]);
    expect(screen.getByText(/Showing/)).toHaveTextContent("Showing 12 rows");
  });

  it("paginates", async () => {
    const user = userEvent.setup();
    render(
      <OrdersGrid
        rows={makeOrders(60)}
        paginated
        defaultPagination={{ pageIndex: 0, pageSize: 25 }}
      />,
    );
    expect(screen.getByRole("rowheader", { name: "ORD-0001" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Next page/i }));
    expect(screen.getByRole("rowheader", { name: "ORD-0026" })).toBeInTheDocument();
    expect(screen.getByRole("row", { name: /ORD-0026/ })).toHaveAttribute("aria-rowindex", "27");
  });

  it("numbers server-paginated rows from their position across pages", () => {
    const onVisibleRangeChange = vi.fn();
    render(
      <OrdersGrid
        rows={makeOrders(10)}
        rowCount={1000}
        paginated
        manualPagination
        pagination={{ pageIndex: 2, pageSize: 10 }}
        onVisibleRangeChange={onVisibleRangeChange}
      />,
    );
    expect(screen.getByRole("grid", { name: "Orders" })).toHaveAttribute("aria-rowcount", "1001");
    expect(screen.getByRole("row", { name: /ORD-0001/ })).toHaveAttribute("aria-rowindex", "22");
    expect(onVisibleRangeChange).toHaveBeenLastCalledWith(expect.objectContaining({ first: 20 }));
  });

  it("does not report a search the user did not change", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onGlobalFilterChange = vi.fn();
    const onPaginationChange = vi.fn();
    render(
      <OrdersGrid
        rows={makeOrders(60)}
        paginated
        defaultPagination={{ pageIndex: 1, pageSize: 25 }}
        onGlobalFilterChange={onGlobalFilterChange}
        onPaginationChange={onPaginationChange}
      />,
    );
    act(() => vi.advanceTimersByTime(500));
    expect(onGlobalFilterChange).not.toHaveBeenCalled();
    expect(onPaginationChange).not.toHaveBeenCalled();
    await user.type(screen.getByRole("searchbox", { name: "Search" }), "customer b{Enter}");
    act(() => vi.advanceTimersByTime(500));
    expect(onGlobalFilterChange).toHaveBeenCalledTimes(1);
    expect(onGlobalFilterChange).toHaveBeenCalledWith("customer b");
    vi.useRealTimers();
  });

  it("shows skeletons, then a loading overlay over existing rows", () => {
    const { rerender } = render(<OrdersGrid rows={[]} loading />);
    expect(screen.getByRole("grid")).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("status")).toHaveTextContent("Loading…");
    const onCancel = vi.fn();
    rerender(<OrdersGrid loading onCancelLoading={onCancel} />);
    const overlay = screen.getByRole("status");
    expect(overlay).toHaveTextContent("Loading…");
    within(overlay).getByRole("button", { name: "Cancel" }).click();
    expect(onCancel).toHaveBeenCalled();
  });
});
