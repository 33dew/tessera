import { describe, expect, it } from "vitest";
import {
  aggregateValues,
  allExpanded,
  type DataGridColumn,
  escapeCsvField,
  formatAggregate,
  getColumnLayout,
  getColumnWidth,
  getExportValue,
  groupRows,
  isGroupExpanded,
  moveColumn,
  orderColumns,
  setColumnPin,
  setGroupExpanded,
  toCsv,
} from "../src/index.ts";

interface Order {
  id: string;
  customer: string;
  status: string;
  country: string;
  total: number;
  placed: Date;
}

const orders: Order[] = [
  {
    id: "A",
    customer: "Porto Vinhos",
    status: "Paid",
    country: "PT",
    total: 120,
    placed: new Date(2026, 10, 2),
  },
  {
    id: "B",
    customer: "Malmö Frakt",
    status: "Pending",
    country: "SE",
    total: 80,
    placed: new Date(2026, 10, 3, 14, 30),
  },
  {
    id: "C",
    customer: '=HYPERLINK("x")',
    status: "Paid",
    country: "PT",
    total: 40,
    placed: new Date(2026, 10, 4),
  },
  {
    id: "D",
    customer: "Café, Zürich",
    status: "Pending",
    country: "CH",
    total: 60,
    placed: new Date(2026, 10, 5),
  },
];

const columns: DataGridColumn<Order>[] = [
  { id: "id", header: "Order", accessor: (row) => row.id, width: 90 },
  {
    id: "customer",
    header: "Customer",
    accessor: (row) => row.customer,
    minWidth: 120,
    maxWidth: 300,
  },
  { id: "status", header: "Status", accessor: (row) => row.status, type: "enum" },
  { id: "country", header: "Country", accessor: (row) => row.country, aggregate: "distinct" },
  { id: "total", header: "Total", accessor: (row) => row.total, type: "number", aggregate: "sum" },
  { id: "placed", header: "Placed", accessor: (row) => row.placed, type: "date" },
  { id: "actions", header: "Actions", cell: () => null },
];

describe("column layout", () => {
  it("orders columns, keeping unknown IDs out and new columns at the end", () => {
    expect(orderColumns(columns, ["total", "ghost", "id"]).map((column) => column.id)).toEqual([
      "total",
      "id",
      "customer",
      "status",
      "country",
      "placed",
      "actions",
    ]);
  });

  it("moves a column before or after another", () => {
    expect(moveColumn(columns, [], "total", "customer", "before").slice(0, 3)).toEqual([
      "id",
      "total",
      "customer",
    ]);
    expect(moveColumn(columns, [], "id", "status", "after").slice(0, 3)).toEqual([
      "customer",
      "status",
      "id",
    ]);
    expect(moveColumn(columns, [], "id", "id", "after")[0]).toBe("id");
  });

  it("pins to each edge and unpins", () => {
    let pinning = setColumnPin({ start: ["id"], end: ["actions"] }, "customer", "start");
    pinning = setColumnPin(pinning, "total", "end");
    expect(pinning).toEqual({ start: ["id", "customer"], end: ["total", "actions"] });
    expect(setColumnPin(pinning, "customer", null)).toEqual({
      start: ["id"],
      end: ["total", "actions"],
    });
  });

  it("clamps widths and splits columns into zones with offsets", () => {
    const customer = columns[1] as DataGridColumn<Order>;
    expect(getColumnWidth(customer, { customer: 40 })).toBe(120);
    expect(getColumnWidth(customer, { customer: 900 })).toBe(300);
    const layout = getColumnLayout(columns, { start: ["id"], end: ["actions"] }, { customer: 200 });
    expect(layout.start.columns.map((column) => column.id)).toEqual(["id"]);
    expect(layout.end.columns.map((column) => column.id)).toEqual(["actions"]);
    expect(layout.center.offsets.slice(0, 3)).toEqual([0, 200, 360]);
    expect(layout.columns.at(-1)?.id).toBe("actions");
  });
});

describe("grouping", () => {
  it("nests groups, orders them by the sort and aggregates collapsed groups", () => {
    const rows = groupRows({
      rows: orders,
      rowIds: orders.map((order) => order.id),
      columns,
      grouping: ["status", "country"],
      sort: [{ columnId: "status", direction: "descending" }],
      expanded: setGroupExpanded(allExpanded, "status:Paid/country:PT", false),
    });
    const summary = rows.map((row) =>
      row.kind === "group" ? `${row.depth}:${row.key}` : row.rowId,
    );
    expect(summary).toEqual([
      "0:status:Pending",
      "1:status:Pending/country:CH",
      "D",
      "1:status:Pending/country:SE",
      "B",
      "0:status:Paid",
      "1:status:Paid/country:PT",
    ]);
    const paid = rows.find((row) => row.kind === "group" && row.key === "status:Paid/country:PT");
    expect(paid?.kind === "group" && paid.aggregates).toMatchObject({ total: 160, country: 1 });
  });

  it("tracks expanded groups in include and exclude modes", () => {
    const collapsed = setGroupExpanded(allExpanded, "a", false);
    expect(isGroupExpanded(collapsed, "a")).toBe(false);
    expect(isGroupExpanded(collapsed, "b")).toBe(true);
    const included = setGroupExpanded({ mode: "include", ids: new Set() }, "a", true);
    expect(isGroupExpanded(included, "a")).toBe(true);
    expect(isGroupExpanded(included, "b")).toBe(false);
  });

  it("computes and formats aggregates", () => {
    expect(aggregateValues("sum", [1, 2, null, 3])).toBe(6);
    expect(aggregateValues("avg", [2, 4])).toBe(3);
    expect(aggregateValues("min", [5, 2, 9])).toBe(2);
    expect(aggregateValues("max", [5, 2, 9])).toBe(9);
    expect(aggregateValues("count", [1, null, 3])).toBe(3);
    expect(aggregateValues("distinct", ["a", "b", "a"])).toBe(2);
    const total = columns[4] as DataGridColumn<Order>;
    expect(formatAggregate(total, 1234.5, orders, "en-GB")).toBe("1,234.5");
  });
});

describe("CSV", () => {
  it("writes raw numbers, ISO dates and quoted text", () => {
    const placed = columns[5] as DataGridColumn<Order>;
    expect(getExportValue(placed, orders[0] as Order)).toBe("2026-11-02");
    expect(getExportValue(placed, orders[1] as Order)).toBe("2026-11-03 14:30");
    const csv = toCsv(orders.slice(2), columns);
    expect(csv.split("\r\n")).toEqual([
      "Order,Customer,Status,Country,Total,Placed",
      'C,"\'=HYPERLINK(""x"")",Paid,PT,40,2026-11-04',
      'D,"Café, Zürich",Pending,CH,60,2026-11-05',
    ]);
  });

  it("writes option labels for numbers and booleans", () => {
    const priority: DataGridColumn<{ priority: number; paid: boolean }> = {
      id: "priority",
      header: "Priority",
      accessor: (row) => row.priority,
      type: "number",
      options: [{ value: 1, label: "High" }],
    };
    const paid: DataGridColumn<{ priority: number; paid: boolean }> = {
      id: "paid",
      header: "Paid",
      accessor: (row) => row.paid,
      type: "boolean",
      options: [{ value: true, label: "Paid" }],
    };
    expect(getExportValue(priority, { priority: 1, paid: true })).toBe("High");
    expect(getExportValue(priority, { priority: 2, paid: true })).toBe("2");
    expect(getExportValue(paid, { priority: 1, paid: true })).toBe("Paid");
    expect(getExportValue(paid, { priority: 1, paid: false })).toBe("false");
  });

  it("defuses formulas but keeps negative numbers", () => {
    expect(escapeCsvField("=1+1")).toBe("'=1+1");
    expect(escapeCsvField("@SUM(A1)")).toBe("'@SUM(A1)");
    expect(escapeCsvField("-12.5")).toBe("-12.5");
    expect(escapeCsvField("a;b", ";")).toBe('"a;b"');
  });
});
