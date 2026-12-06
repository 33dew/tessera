import { describe, expect, it } from "vitest";
import {
  compareValues,
  type DataGridColumn,
  defaultDataGridLabels,
  describeSort,
  emptySelection,
  filterRows,
  getSelectedCount,
  getSelectedIds,
  getSelectionState,
  isRowSelected,
  matchesFilter,
  selectAllRows,
  setColumnFilter,
  setRowsSelected,
  sortRows,
  toggleSort,
} from "../src/index.ts";

interface Order {
  id: string;
  customer: string;
  status: string;
  total: number | null;
  date: Date;
}

const orders: Order[] = [
  {
    id: "ORD-3",
    customer: "Łukasz Nowak",
    status: "Paid",
    total: 120,
    date: new Date(2026, 10, 3),
  },
  {
    id: "ORD-1",
    customer: "Anna Kowalska",
    status: "Pending",
    total: 90,
    date: new Date(2026, 10, 1),
  },
  {
    id: "ORD-10",
    customer: "Bergmann GmbH",
    status: "Paid",
    total: null,
    date: new Date(2026, 10, 2),
  },
  {
    id: "ORD-2",
    customer: "Café Zürich",
    status: "Refunded",
    total: 120,
    date: new Date(2026, 10, 4),
  },
];

const columns: DataGridColumn<Order>[] = [
  { id: "id", header: "Order", accessor: (row) => row.id, rowHeader: true },
  { id: "customer", header: "Customer", accessor: (row) => row.customer },
  { id: "status", header: "Status", accessor: (row) => row.status, type: "enum" },
  { id: "total", header: "Total", accessor: (row) => row.total, type: "number" },
  { id: "date", header: "Date", accessor: (row) => row.date, type: "date" },
  { id: "actions", header: "" },
];

const ids = (rows: readonly Order[]) => rows.map((row) => row.id);

describe("compareValues", () => {
  it("orders numbers, dates and text naturally with empty values last", () => {
    expect(["ORD-10", "ORD-2", "ORD-1"].sort(compareValues)).toEqual(["ORD-1", "ORD-2", "ORD-10"]);
    expect(compareValues(new Date(2026, 0, 1), new Date(2025, 0, 1))).toBeGreaterThan(0);
    expect(compareValues(null, 1)).toBeGreaterThan(0);
    expect(compareValues(2, 10)).toBeLessThan(0);
  });
});

describe("toggleSort", () => {
  it("cycles one column through ascending, descending and none", () => {
    const asc = toggleSort([], "total");
    expect(asc).toEqual([{ columnId: "total", direction: "ascending" }]);
    const desc = toggleSort(asc, "total");
    expect(desc).toEqual([{ columnId: "total", direction: "descending" }]);
    expect(toggleSort(desc, "total")).toEqual([]);
  });

  it("adds, flips and removes levels with multi", () => {
    let sort = toggleSort([], "status");
    sort = toggleSort(sort, "total", true);
    expect(sort.map((item) => item.columnId)).toEqual(["status", "total"]);
    sort = toggleSort(sort, "total", true);
    expect(sort[1]).toEqual({ columnId: "total", direction: "descending" });
    sort = toggleSort(sort, "total", true);
    expect(sort).toEqual([{ columnId: "status", direction: "ascending" }]);
    sort = toggleSort(toggleSort(sort, "total", true), "customer");
    expect(sort).toEqual([{ columnId: "customer", direction: "ascending" }]);
  });
});

describe("sortRows", () => {
  it("sorts by several columns, keeps ties stable and puts empty values last", () => {
    expect(ids(sortRows(orders, columns, [{ columnId: "id", direction: "ascending" }]))).toEqual([
      "ORD-1",
      "ORD-2",
      "ORD-3",
      "ORD-10",
    ]);
    expect(
      ids(sortRows(orders, columns, [{ columnId: "total", direction: "descending" }])),
    ).toEqual(["ORD-3", "ORD-2", "ORD-1", "ORD-10"]);
    expect(
      ids(
        sortRows(orders, columns, [
          { columnId: "total", direction: "descending" },
          { columnId: "date", direction: "descending" },
        ]),
      ),
    ).toEqual(["ORD-2", "ORD-3", "ORD-1", "ORD-10"]);
  });

  it("uses a custom comparator and ignores unknown or unsortable columns", () => {
    const custom: DataGridColumn<Order>[] = [
      { id: "len", header: "Length", compare: (a, b) => a.customer.length - b.customer.length },
      ...columns,
    ];
    expect(ids(sortRows(orders, custom, [{ columnId: "len", direction: "ascending" }]))).toEqual([
      "ORD-2",
      "ORD-3",
      "ORD-1",
      "ORD-10",
    ]);
    expect(sortRows(orders, columns, [{ columnId: "actions", direction: "ascending" }])).toBe(
      orders,
    );
    expect(sortRows(orders, columns, [])).toBe(orders);
  });
});

describe("filters", () => {
  it("matches text, range and set filters", () => {
    expect(matchesFilter("Café Zürich", { type: "text", value: "cafe zur" })).toBe(true);
    expect(matchesFilter("Paid", { type: "text", operator: "equals", value: "paid" })).toBe(true);
    expect(matchesFilter("Paid", { type: "text", operator: "notContains", value: "ai" })).toBe(
      false,
    );
    expect(matchesFilter(100, { type: "range", min: 90, max: 120 })).toBe(true);
    expect(matchesFilter(130, { type: "range", max: 120 })).toBe(false);
    expect(matchesFilter(null, { type: "range", min: 1 })).toBe(false);
    expect(matchesFilter("Paid", { type: "set", values: ["Paid", "Pending"] })).toBe(true);
    expect(matchesFilter("Paid", { type: "set", values: ["Paid"], exclude: true })).toBe(false);
  });

  it("filters rows by every word of the search and every column filter", () => {
    expect(ids(filterRows(orders, columns, { globalFilter: "lukasz", columnFilters: [] }))).toEqual(
      ["ORD-3"],
    );
    expect(
      ids(filterRows(orders, columns, { globalFilter: "paid gmbh", columnFilters: [] })),
    ).toEqual(["ORD-10"]);
    expect(
      ids(
        filterRows(orders, columns, {
          globalFilter: "",
          columnFilters: [
            { id: "status", value: { type: "set", values: ["Paid", "Refunded"] } },
            { id: "total", value: { type: "range", min: 100 } },
          ],
        }),
      ),
    ).toEqual(["ORD-3", "ORD-2"]);
    expect(filterRows(orders, columns, { globalFilter: " ", columnFilters: [] })).toBe(orders);
  });

  it("does not search number columns unless asked", () => {
    expect(filterRows(orders, columns, { globalFilter: "120", columnFilters: [] })).toEqual([]);
  });

  it("sets, replaces in place and removes column filters", () => {
    let filters = setColumnFilter([], "status", { type: "set", values: ["Paid"] });
    filters = setColumnFilter(filters, "total", { type: "range", min: 1 });
    filters = setColumnFilter(filters, "status", { type: "set", values: ["Pending"] });
    expect(filters.map((filter) => filter.id)).toEqual(["status", "total"]);
    expect(filters[0]?.value).toEqual({ type: "set", values: ["Pending"] });
    expect(setColumnFilter(filters, "status", { type: "text", value: " " })).toHaveLength(1);
    expect(setColumnFilter(filters, "total", undefined)).toHaveLength(1);
  });
});

describe("selection", () => {
  const rowIds = ["a", "b", "c", "d"];

  it("tracks included rows", () => {
    const selection = setRowsSelected(emptySelection, ["a", "c"], true);
    expect(isRowSelected(selection, "a")).toBe(true);
    expect(getSelectedIds(selection, rowIds)).toEqual(["a", "c"]);
    expect(getSelectedCount(selection, 4, rowIds)).toBe(2);
    expect(getSelectionState(selection, rowIds)).toBe("indeterminate");
    expect(getSelectionState(selection, ["a", "c"])).toBe(true);
    expect(getSelectionState(selection, [])).toBe(false);
  });

  it("selects everything cheaply and excludes deselected rows", () => {
    const all = selectAllRows();
    expect(getSelectedCount(all, 100_000)).toBe(100_000);
    const some = setRowsSelected(all, ["b"], false);
    expect(isRowSelected(some, "b")).toBe(false);
    expect(getSelectedCount(some, 100_000)).toBe(99_999);
    expect(getSelectedCount(some, 4, rowIds)).toBe(3);
    expect(setRowsSelected(some, ["b"], true).ids.size).toBe(0);
  });
});

describe("describeSort", () => {
  it("puts the sort into words", () => {
    expect(describeSort([], columns, defaultDataGridLabels)).toBe("Not sorted");
    expect(
      describeSort(
        [
          { columnId: "status", direction: "ascending" },
          { columnId: "total", direction: "descending" },
        ],
        columns,
        defaultDataGridLabels,
      ),
    ).toBe("Sorted by Status ascending, then Total descending");
  });
});
