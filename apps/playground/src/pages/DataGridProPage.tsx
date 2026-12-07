import {
  Avatar,
  Badge,
  Button,
  type ColumnFilter,
  DataGrid,
  type DataGridCellEdit,
  type DataGridColumn,
  type DataGridSort,
  type PaginationState,
  Switch,
} from "@tesseraui/react";
import { type ReactElement, type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "../components/Icon.tsx";
import {
  euro,
  makeOrders,
  type Order,
  type OrderStatus,
  shortDate,
  statusMeta,
} from "./orders-data.ts";
import "./data-display.css";

const sections = ["Orders", "Server-side data"] as const;
const pad = (n: number) => String(n).padStart(2, "0");

function Section({
  index,
  description,
  children,
}: {
  index: number;
  description: ReactNode;
  children: ReactNode;
}): ReactElement {
  const id = `dgp-section-${index}`;
  return (
    <section className="pg-section" aria-labelledby={id}>
      <div className="pg-section-head">
        <h2 id={id}>
          <span className="pg-section-index">{pad(index)}</span>
          {sections[index - 1]}
        </h2>
        <p>{description}</p>
      </div>
      {children}
    </section>
  );
}

const statusOrder: OrderStatus[] = [
  "overdue",
  "processing",
  "shipped",
  "delivered",
  "refunded",
  "cancelled",
];

const statusOptions = statusOrder.map((status) => ({
  value: status,
  label: statusMeta[status].label,
}));

const paid = (order: Order) => order.status === "delivered" || order.status === "refunded";

const StatusBadge = ({ status }: { status: OrderStatus }) => (
  <Badge tone={statusMeta[status].tone} icon>
    {statusMeta[status].label}
  </Badge>
);

export const proColumns: DataGridColumn<Order>[] = [
  {
    id: "id",
    header: "Order",
    accessor: (row) => row.id,
    rowHeader: true,
    width: 104,
    pinned: "start",
    groupable: false,
    cell: ({ row }) => <span className="dg-mono">{row.id}</span>,
  },
  {
    id: "customer",
    header: "Customer",
    accessor: (row) => row.customer,
    width: 250,
    editable: true,
    validate: (value) => (String(value).trim() === "" ? "Enter a customer name." : null),
    cell: ({ row }) => (
      <span className="dg-customer">
        <Avatar name={row.customer} size="2xs" decorative />
        <span>{row.customer}</span>
      </span>
    ),
  },
  {
    id: "status",
    header: "Status",
    accessor: (row) => row.status,
    type: "enum",
    width: 136,
    options: statusOptions,
    editable: true,
    format: (value) => statusMeta[value as OrderStatus].label,
    compare: (a, b) => statusOrder.indexOf(a.status) - statusOrder.indexOf(b.status),
    groupLabel: ({ value }) => <StatusBadge status={value as OrderStatus} />,
    cell: ({ row }) => <StatusBadge status={row.status} />,
  },
  {
    id: "date",
    header: "Date",
    accessor: (row) => row.date,
    type: "date",
    width: 132,
    editable: true,
    validate: (value) =>
      value instanceof Date && value.getTime() > new Date(2026, 11, 31).getTime()
        ? "Orders can’t be dated after this year."
        : value === null
          ? "Enter a date like 30 Nov 2026."
          : null,
    format: (value) => shortDate.format(value as Date),
  },
  {
    id: "items",
    header: "Items",
    accessor: (row) => row.items,
    type: "number",
    width: 92,
    aggregate: "sum",
  },
  {
    id: "total",
    header: "Total",
    accessor: (row) => row.total,
    type: "number",
    width: 150,
    aggregate: "sum",
    editable: (row) => !paid(row),
    validate: (value) =>
      value === null ? "Enter a total." : (value as number) < 0 ? "Total can’t be negative." : null,
    format: (value) => euro.format(value as number),
  },
  {
    id: "country",
    header: "Country",
    accessor: (row) => row.country,
    width: 170,
    aggregate: "distinct",
  },
  {
    id: "channel",
    header: "Channel",
    accessor: (row) => row.channel,
    type: "enum",
    width: 120,
    cell: ({ row }) => <span className="dg-muted">{row.channel}</span>,
  },
  {
    id: "warehouse",
    header: "Warehouse",
    accessor: (row) => row.warehouse,
    width: 120,
    cell: ({ row }) => <span className="dg-mono">{row.warehouse}</span>,
  },
  {
    id: "placedBy",
    header: "Placed by",
    accessor: (row) => row.placedBy,
    width: 160,
    cell: ({ row }) => <span className="dg-muted">{row.placedBy}</span>,
  },
  {
    id: "actions",
    header: "Actions",
    title: "Actions",
    width: 96,
    align: "end",
    sortable: false,
    resizable: false,
    reorderable: false,
    hideable: false,
    pinned: "end",
    cell: ({ row }) => (
      <Button size="sm" variant="ghost" aria-label={`Open order ${row.id}`}>
        Open
      </Button>
    ),
  },
];

const getRowId = (row: Order) => row.id;
const getRowLabel = (row: Order) => `order ${row.id}`;

function OrdersProDemo(): ReactElement {
  const [rows, setRows] = useState(() => makeOrders(1284));
  const [lastEdit, setLastEdit] = useState("No changes yet");
  const onCellEditCommit = ({ rowId, columnId, value }: DataGridCellEdit<Order>) => {
    setRows((current) =>
      current.map((order) => (order.id === rowId ? { ...order, [columnId]: value } : order)),
    );
    const column = proColumns.find((item) => item.id === columnId);
    setLastEdit(`${rowId} · ${column?.title ?? String(column?.header)} saved`);
  };
  return (
    <div className="pg-stack-md">
      <DataGrid
        aria-label="Orders, grouped"
        columns={proColumns}
        rows={rows}
        getRowId={getRowId}
        getRowLabel={getRowLabel}
        selectable
        height={560}
        locale="en-GB"
        defaultGrouping={["status"]}
        defaultExpanded={{
          mode: "exclude",
          ids: new Set([
            "status:shipped",
            "status:delivered",
            "status:refunded",
            "status:cancelled",
          ]),
        }}
        defaultSort={[{ columnId: "total", direction: "descending" }]}
        defaultColumnFilters={[
          { id: "channel", value: { type: "set", values: ["Marketplace"], exclude: true } },
        ]}
        onCellEditCommit={onCellEditCommit}
        labels={{
          searchPlaceholder: "Search orders",
          search: "Search orders",
          groupCount: (count) => `${count} orders`,
          summary: "All orders",
        }}
        exportable={{ filename: "orders.csv" }}
        columnsMenu
        bulkActions={({ selectedCount }) => (
          <Button size="sm" variant="outline" startIcon={<Icon name="mail" />}>
            Email {selectedCount.toLocaleString("en-US")} customers
          </Button>
        )}
      />
      <p className="dg-muted" role="status" data-testid="last-edit">
        {lastEdit}
      </p>
    </div>
  );
}

interface ServerQuery {
  sort: DataGridSort;
  filters: readonly ColumnFilter[];
  search: string;
  pagination: PaginationState;
}

interface ServerPage {
  rows: Order[];
  total: number;
}

const database = makeOrders(5000, 20_481);
const serverColumns = proColumns
  .filter((column) => column.id !== "actions")
  .map(({ editable, aggregate, pinned, ...column }) => ({
    ...column,
    pinned: column.id === "id" ? ("start" as const) : undefined,
  }));

function fakeApi(query: ServerQuery, fail: boolean, signal: AbortSignal): Promise<ServerPage> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => {
        if (fail) {
          reject(new Error("The orders service answered 503 Service Unavailable."));
          return;
        }
        let result = database;
        const words = query.search.toLowerCase().split(/\s+/).filter(Boolean);
        if (words.length > 0) {
          result = result.filter((order) =>
            words.every((word) =>
              `${order.id} ${order.customer} ${order.country}`.toLowerCase().includes(word),
            ),
          );
        }
        for (const filter of query.filters) {
          const column = serverColumns.find((item) => item.id === filter.id);
          const accessor = column?.accessor;
          if (accessor === undefined) continue;
          const value = filter.value;
          result = result.filter((order) => {
            const cell = accessor(order);
            if (value.type === "set") {
              const included = value.values.includes(cell);
              return value.exclude ? !included : included;
            }
            if (value.type === "range") {
              const number = cell instanceof Date ? cell.getTime() : (cell as number);
              const min =
                value.min instanceof Date ? value.min.getTime() : (value.min as number | undefined);
              const max =
                value.max instanceof Date ? value.max.getTime() : (value.max as number | undefined);
              return (min === undefined || number >= min) && (max === undefined || number <= max);
            }
            if (value.type === "text") {
              return String(cell).toLowerCase().includes(value.value.toLowerCase());
            }
            return true;
          });
        }
        const sort = query.sort[0];
        if (sort) {
          const column = serverColumns.find((item) => item.id === sort.columnId);
          const sign = sort.direction === "ascending" ? 1 : -1;
          result = [...result].sort((a, b) => {
            if (column?.compare) return column.compare(a, b) * sign;
            const left = column?.accessor?.(a);
            const right = column?.accessor?.(b);
            if (left instanceof Date && right instanceof Date)
              return (left.getTime() - right.getTime()) * sign;
            if (typeof left === "number" && typeof right === "number") return (left - right) * sign;
            return String(left).localeCompare(String(right)) * sign;
          });
        }
        const start = query.pagination.pageIndex * query.pagination.pageSize;
        resolve({
          rows: result.slice(start, start + query.pagination.pageSize),
          total: result.length,
        });
      },
      350 + Math.random() * 300,
    );
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });
}

function ServerDemo(): ReactElement {
  const [sort, setSort] = useState<DataGridSort>([{ columnId: "date", direction: "descending" }]);
  const [filters, setFilters] = useState<readonly ColumnFilter[]>([]);
  const [search, setSearch] = useState("");
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 25 });
  const [page, setPage] = useState<ServerPage>({ rows: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fail, setFail] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const controller = useRef<AbortController | null>(null);

  const load = useCallback(() => {
    controller.current?.abort();
    const next = new AbortController();
    controller.current = next;
    setLoading(true);
    setError(null);
    fakeApi({ sort, filters, search, pagination }, fail, next.signal).then(
      (result) => {
        if (next.signal.aborted) return;
        setPage(result);
        setLoading(false);
      },
      (reason: unknown) => {
        if (next.signal.aborted) return;
        setError(reason instanceof Error ? reason.message : String(reason));
        setLoading(false);
      },
    );
  }, [sort, filters, search, pagination, fail]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: attempt changes only to retry a failed request
  useEffect(() => {
    load();
    return () => controller.current?.abort();
  }, [load, attempt]);

  return (
    <div className="pg-stack-md">
      <Switch label="Fail the next requests" checked={fail} onCheckedChange={setFail} />
      <DataGrid
        aria-label="Orders from the server"
        columns={serverColumns}
        rows={page.rows}
        rowCount={page.total}
        getRowId={getRowId}
        getRowLabel={getRowLabel}
        height={420}
        locale="en-GB"
        paginated
        manualPagination
        manualSorting
        manualFiltering
        sort={sort}
        onSortChange={setSort}
        columnFilters={filters}
        onColumnFiltersChange={setFilters}
        globalFilter={search}
        onGlobalFilterChange={setSearch}
        pagination={pagination}
        onPaginationChange={setPagination}
        loading={loading}
        onCancelLoading={() => {
          controller.current?.abort();
          setLoading(false);
        }}
        error={error ?? false}
        onRetry={() => setAttempt((value) => value + 1)}
        exportable={{ filename: "orders-page.csv", scopes: ["page"] }}
        labels={{ searchPlaceholder: "Search orders", search: "Search server orders" }}
      />
    </div>
  );
}

export function DataGridProPage(): ReactElement {
  return (
    <div className="pg-page">
      <header className="pg-hero">
        <h1>DataGrid Pro</h1>
        <p className="pg-text-md pg-muted">
          Pinned columns, drag and keyboard reordering, resizing, grouping with aggregates, inline
          editing with validation, column filter popovers, CSV export and a server-side grid with
          loading and error states. Free, like everything else.
        </p>
      </header>
      <Section
        index={1}
        description="Grouped by Status with sums per group, Order pinned left and Actions right. Enter, F2 or typing edits a cell; Enter commits and moves down, Tab moves right, Escape cancels. Paid orders keep their total. Header menus (Alt+↓) sort, filter, pin, group, autosize and hide; Ctrl+Shift+← → moves a column."
      >
        <OrdersProDemo />
      </Section>
      <Section
        index={2}
        description="A fake API with 350–650 ms latency pages, sorts, filters and searches 5 000 orders. The grid only reports state; loading keeps the last page, and a failed request offers Retry."
      >
        <ServerDemo />
      </Section>
    </div>
  );
}
