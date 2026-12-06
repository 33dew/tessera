import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Table, type TableColumn, type TableProps } from "../src/index.ts";

interface Invoice {
  id: string;
  customer: string;
  amount: number;
}

const invoices: Invoice[] = [
  { id: "INV-3", customer: "Café Zürich", amount: 120 },
  { id: "INV-1", customer: "Anna Kowalska", amount: 1200 },
  { id: "INV-2", customer: "Bergmann GmbH", amount: 90 },
  { id: "INV-4", customer: "Delta AB", amount: 400 },
];

const columns: TableColumn<Invoice>[] = [
  { id: "id", header: "Invoice", accessor: (row) => row.id, rowHeader: true },
  { id: "customer", header: "Customer", accessor: (row) => row.customer },
  {
    id: "amount",
    header: "Amount",
    accessor: (row) => row.amount,
    numeric: true,
    footer: "1,810",
  },
  { id: "note", header: "Note", cell: () => "—" },
];

function Invoices(props: Partial<TableProps<Invoice>>) {
  return (
    <Table
      caption="Invoices"
      columns={columns}
      rows={invoices}
      getRowId={(row) => row.id}
      getRowLabel={(row) => row.id}
      {...props}
    />
  );
}

const firstColumn = () =>
  within(screen.getByRole("table"))
    .getAllByRole("rowheader")
    .map((cell) => cell.textContent);

describe("Table", () => {
  it("renders a captioned table with row headers, numeric cells and a footer", () => {
    render(<Invoices />);
    const table = screen.getByRole("table", { name: "Invoices" });
    expect(within(table).getAllByRole("row")).toHaveLength(6);
    const amount = screen.getByRole("cell", { name: "1200" });
    expect(amount).toHaveAttribute("data-align", "end");
    expect(amount).toHaveAttribute("data-numeric", "");
    expect(table.querySelector("tfoot")).toHaveTextContent("1,810");
  });

  it("sorts with header buttons and aria-sort through ascending, descending and none", async () => {
    const user = userEvent.setup();
    const onSortChange = vi.fn();
    render(<Invoices onSortChange={onSortChange} />);
    const header = screen.getByRole("columnheader", { name: "Amount" });
    expect(header).toHaveAttribute("aria-sort", "none");
    expect(screen.getByRole("columnheader", { name: "Note" })).not.toHaveAttribute("aria-sort");
    await user.click(screen.getByRole("button", { name: "Amount" }));
    expect(header).toHaveAttribute("aria-sort", "ascending");
    expect(firstColumn()).toEqual(["INV-2", "INV-3", "INV-4", "INV-1"]);
    await user.click(screen.getByRole("button", { name: "Amount" }));
    expect(header).toHaveAttribute("aria-sort", "descending");
    expect(firstColumn()).toEqual(["INV-1", "INV-4", "INV-3", "INV-2"]);
    await user.click(screen.getByRole("button", { name: "Amount" }));
    expect(header).toHaveAttribute("aria-sort", "none");
    expect(firstColumn()).toEqual(["INV-3", "INV-1", "INV-2", "INV-4"]);
    expect(onSortChange).toHaveBeenLastCalledWith(null);
  });

  it("keeps empty values last in both directions", async () => {
    const user = userEvent.setup();
    const rows = [...invoices, { id: "INV-5", customer: "", amount: 10 }];
    render(<Invoices rows={rows} />);
    await user.click(screen.getByRole("button", { name: "Customer" }));
    expect(firstColumn().at(-1)).toBe("INV-5");
    await user.click(screen.getByRole("button", { name: "Customer" }));
    expect(firstColumn()).toEqual(["INV-4", "INV-3", "INV-2", "INV-1", "INV-5"]);
  });

  it("only reports the sort with manualSorting", async () => {
    const user = userEvent.setup();
    const onSortChange = vi.fn();
    render(<Invoices manualSorting onSortChange={onSortChange} />);
    await user.click(screen.getByRole("button", { name: "Invoice" }));
    expect(onSortChange).toHaveBeenCalledWith({ columnId: "id", direction: "ascending" });
    expect(firstColumn()).toEqual(["INV-3", "INV-1", "INV-2", "INV-4"]);
  });

  it("selects rows, ranges with Shift and all rows, with a bulk bar", async () => {
    const user = userEvent.setup();
    const onSelectedRowsChange = vi.fn();
    render(
      <Invoices
        selectable
        onSelectedRowsChange={onSelectedRowsChange}
        bulkActions={(ids) => <button type="button">Send {ids.length}</button>}
      />,
    );
    await user.click(screen.getByRole("checkbox", { name: "Select INV-3" }));
    await user.keyboard("{Shift>}");
    await user.click(screen.getByRole("checkbox", { name: "Select INV-2" }));
    await user.keyboard("{/Shift}");
    expect(onSelectedRowsChange).toHaveBeenLastCalledWith(new Set(["INV-3", "INV-1", "INV-2"]));
    const bar = screen.getByRole("group", { name: "3 selected" });
    expect(within(bar).getByRole("button", { name: "Send 3" })).toBeVisible();
    const all = screen.getByRole("checkbox", { name: "Select all rows" });
    expect(all).toBePartiallyChecked();
    expect(screen.getByRole("checkbox", { name: "Select INV-1" }).closest("tr")).toHaveAttribute(
      "data-state",
      "selected",
    );
    await user.click(all);
    expect(all).toBeChecked();
    await user.click(all);
    expect(screen.queryByRole("group", { name: /selected/ })).toBeNull();
    await user.click(screen.getByRole("checkbox", { name: "Select INV-4" }));
    await user.click(screen.getByRole("button", { name: "Clear selection" }));
    expect(screen.getByRole("checkbox", { name: "Select INV-4" })).not.toBeChecked();
  });

  it("keeps a controlled selection", async () => {
    const user = userEvent.setup();
    render(<Invoices selectable selectedRows={new Set(["INV-1"])} />);
    await user.click(screen.getByRole("checkbox", { name: "Select INV-2" }));
    expect(screen.getByRole("checkbox", { name: "Select INV-2" })).not.toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Select INV-1" })).toBeChecked();
  });

  it("shows empty and loading states", () => {
    const { rerender, container } = render(<Invoices rows={[]} emptyState="No invoices match" />);
    expect(screen.getByRole("cell", { name: "No invoices match" })).toHaveAttribute("colspan", "4");
    rerender(<Invoices rows={[]} loading skeletonRows={3} />);
    expect(screen.getByRole("table")).toHaveAttribute("aria-busy", "true");
    expect(container.querySelectorAll("tbody tr[aria-hidden='true']")).toHaveLength(3);
    rerender(<Invoices loading />);
    expect(container.querySelector(".ts-table-loading-bar")).toBeInTheDocument();
  });

  it("composes from parts", () => {
    render(
      <Table.Root>
        <Table.Caption hidden={false}>Totals</Table.Caption>
        <Table.Header>
          <Table.Row>
            <Table.Head sort="descending">Month</Table.Head>
            <Table.Head align="end">Revenue</Table.Head>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          <Table.Row selected>
            <Table.RowHeader>Nov</Table.RowHeader>
            <Table.Cell numeric>482,910</Table.Cell>
          </Table.Row>
        </Table.Body>
      </Table.Root>,
    );
    expect(screen.getByRole("table", { name: "Totals" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Month" })).toHaveAttribute(
      "aria-sort",
      "descending",
    );
    expect(screen.getByRole("rowheader", { name: "Nov" })).toHaveAttribute("scope", "row");
  });
});
