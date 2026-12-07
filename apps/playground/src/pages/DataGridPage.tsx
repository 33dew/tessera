import {
  Avatar,
  Badge,
  Button,
  ChipGroup,
  type ColumnFilter,
  DataGrid,
  type DataGridColumn,
  EmptyState,
  FilterChip,
} from "@tesseraui/react";
import {
  type ReactElement,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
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

const sections = ["Orders", "States", "Pagination", "100 000 rows"] as const;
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
  const id = `dg-section-${index}`;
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

const columns: DataGridColumn<Order>[] = [
  {
    id: "id",
    header: "Order",
    accessor: (row) => row.id,
    rowHeader: true,
    width: 104,
    cell: ({ row }) => <span className="dg-mono">{row.id}</span>,
  },
  {
    id: "customer",
    header: "Customer",
    accessor: (row) => row.customer,
    width: 260,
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
    width: 130,
    format: (value) => statusMeta[value as OrderStatus].label,
    compare: (a, b) => statusOrder.indexOf(a.status) - statusOrder.indexOf(b.status),
    cell: ({ row }) => (
      <Badge tone={statusMeta[row.status].tone} icon>
        {statusMeta[row.status].label}
      </Badge>
    ),
  },
  {
    id: "date",
    header: "Date",
    accessor: (row) => row.date,
    type: "date",
    width: 128,
    format: (value) => shortDate.format(value as Date),
  },
  { id: "items", header: "Items", accessor: (row) => row.items, type: "number", width: 84 },
  {
    id: "total",
    header: "Total",
    accessor: (row) => row.total,
    type: "number",
    width: 136,
    format: (value) => euro.format(value as number),
  },
  { id: "country", header: "Country", accessor: (row) => row.country, width: 170 },
  {
    id: "channel",
    header: "Channel",
    accessor: (row) => row.channel,
    type: "enum",
    width: 112,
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
    cell: ({ row }) => (
      <Button size="sm" variant="ghost" aria-label={`Open order ${row.id}`}>
        Open
      </Button>
    ),
  },
];

const orders = makeOrders(1284);
const getRowId = (row: Order) => row.id;
const getRowLabel = (row: Order) => `order ${row.id}`;

function StatusFilter({
  filters,
  onChange,
}: {
  filters: readonly ColumnFilter[];
  onChange: (filters: readonly ColumnFilter[]) => void;
}): ReactElement {
  const current = filters.find((filter) => filter.id === "status")?.value;
  const values = current?.type === "set" ? current.values : [];
  const toggle = (status: OrderStatus, pressed: boolean) => {
    const next = pressed ? [...values, status] : values.filter((value) => value !== status);
    const rest = filters.filter((filter) => filter.id !== "status");
    onChange(
      next.length === 0 ? rest : [...rest, { id: "status", value: { type: "set", values: next } }],
    );
  };
  return (
    <ChipGroup aria-label="Filter by status">
      {statusOrder.slice(0, 4).map((status) => (
        <FilterChip
          key={status}
          pressed={values.includes(status)}
          onPressedChange={(pressed) => toggle(status, pressed)}
          count={orders.filter((order) => order.status === status).length}
        >
          {statusMeta[status].label}
        </FilterChip>
      ))}
    </ChipGroup>
  );
}

function OrdersDemo(): ReactElement {
  const [filters, setFilters] = useState<readonly ColumnFilter[]>([
    { id: "channel", value: { type: "set", values: ["Marketplace"], exclude: true } },
  ]);
  return (
    <div className="pg-stack-md">
      <StatusFilter filters={filters} onChange={setFilters} />
      <DataGrid
        aria-label="Orders"
        columns={columns}
        rows={orders}
        getRowId={getRowId}
        getRowLabel={getRowLabel}
        selectable
        height={520}
        defaultSort={[
          { columnId: "status", direction: "ascending" },
          { columnId: "total", direction: "descending" },
        ]}
        columnFilters={filters}
        onColumnFiltersChange={setFilters}
        labels={{ searchPlaceholder: "Search orders", search: "Search orders" }}
        toolbar={
          <span className="dg-toolbar-actions">
            <Button size="sm" variant="outline" startIcon={<Icon name="download" />}>
              Export
            </Button>
          </span>
        }
        bulkActions={({ selectedCount }) => (
          <>
            <Button size="sm" variant="outline" startIcon={<Icon name="download" />}>
              Export {selectedCount.toLocaleString("en-US")}
            </Button>
            <Button size="sm" variant="outline" startIcon={<Icon name="mail" />}>
              Email customers
            </Button>
            <Button size="sm" variant="danger" startIcon={<Icon name="trash" />}>
              Cancel orders
            </Button>
          </>
        )}
        selectionSummary={({ selectedIds, allSelected }) =>
          allSelected
            ? "all matching orders"
            : euro.format(
                orders
                  .filter((order) => selectedIds.includes(order.id))
                  .reduce((sum, order) => sum + order.total, 0),
              )
        }
      />
    </div>
  );
}

function StatesDemo(): ReactElement {
  const [state, setState] = useState<"loading" | "refreshing" | "empty" | "filtered">("refreshing");
  const rows = state === "refreshing" ? orders.slice(0, 40) : [];
  return (
    <div className="pg-stack-md">
      <ChipGroup aria-label="Grid state">
        {(
          [
            ["loading", "First load"],
            ["refreshing", "Refreshing"],
            ["empty", "No data"],
            ["filtered", "No matches"],
          ] as const
        ).map(([value, label]) => (
          <FilterChip key={value} pressed={state === value} onPressedChange={() => setState(value)}>
            {label}
          </FilterChip>
        ))}
      </ChipGroup>
      <DataGrid
        key={state}
        aria-label="Orders in a loading or empty state"
        columns={columns}
        rows={rows}
        getRowId={getRowId}
        getRowLabel={getRowLabel}
        selectable
        height={320}
        loading={state === "loading" || state === "refreshing"}
        onCancelLoading={() => setState("empty")}
        defaultGlobalFilter={state === "filtered" ? "Bergmann 2025" : ""}
        emptyState={
          state === "empty"
            ? () => (
                <EmptyState
                  size="sm"
                  icon={<Icon name="box" />}
                  title="No orders yet"
                  description="Orders from the web shop, sales and the API appear here."
                  actions={<Button size="sm">Connect a channel</Button>}
                />
              )
            : undefined
        }
      />
    </div>
  );
}

function PaginatedDemo(): ReactElement {
  return (
    <DataGrid
      aria-label="Orders, paginated"
      columns={columns}
      rows={orders}
      getRowId={getRowId}
      getRowLabel={getRowLabel}
      paginated
      defaultPagination={{ pageIndex: 0, pageSize: 25 }}
      height={400}
      locale="en-US"
    />
  );
}

interface BenchResult {
  firstRender?: number;
  scrollAverage?: number;
  scrollMax?: number;
  frames?: number;
}

const format = (value: number | undefined) =>
  value === undefined ? "—" : `${value.toFixed(1)} ms`;

function BenchGrid({ rows, onReady }: { rows: Order[]; onReady: () => void }): ReactElement {
  useEffect(() => {
    requestAnimationFrame(() => requestAnimationFrame(onReady));
  }, [onReady]);
  return (
    <DataGrid
      aria-label="100 000 orders"
      columns={columns}
      rows={rows}
      getRowId={getRowId}
      getRowLabel={getRowLabel}
      selectable
      height={480}
      searchable
    />
  );
}

function BenchmarkDemo(): ReactElement {
  const [rows, setRows] = useState<Order[] | null>(null);
  const [result, setResult] = useState<BenchResult>({});
  const [status, setStatus] = useState("Not run");
  const started = useRef(0);
  const host = useRef<HTMLDivElement | null>(null);

  const start = () => {
    setResult({});
    setStatus("Rendering");
    const data = makeOrders(100_000);
    started.current = performance.now();
    setRows(data);
  };

  const onReady = useCallback(() => {
    setResult({ firstRender: performance.now() - started.current });
    setStatus("Rendered");
  }, []);

  const scroll = () => {
    const viewport = host.current?.querySelector<HTMLElement>(".ts-dg-viewport");
    if (!viewport) return;
    setStatus("Scrolling");
    const steps = 120;
    const max = viewport.scrollHeight - viewport.clientHeight;
    const frames: number[] = [];
    let step = 0;
    let last = performance.now();
    const tick = (now: number) => {
      frames.push(now - last);
      last = now;
      step += 1;
      viewport.scrollTop = (max * step) / steps;
      if (step < steps) requestAnimationFrame(tick);
      else {
        const measured = frames.slice(2);
        setResult((current) => ({
          ...current,
          frames: measured.length,
          scrollAverage: measured.reduce((sum, value) => sum + value, 0) / measured.length,
          scrollMax: Math.max(...measured),
        }));
        setStatus("Done");
      }
    };
    requestAnimationFrame((now) => {
      last = now;
      requestAnimationFrame(tick);
    });
  };

  const summary = useMemo(
    () => [
      ["First render", format(result.firstRender)],
      ["Scroll frame avg", format(result.scrollAverage)],
      ["Scroll frame max", format(result.scrollMax)],
      ["Frames", result.frames === undefined ? "—" : String(result.frames)],
    ],
    [result],
  );

  return (
    <div className="pg-stack-md" ref={host}>
      <div className="pg-card dg-bench">
        <Button variant="primary" onClick={start}>
          Render 100 000 rows
        </Button>
        <Button variant="outline" onClick={scroll} disabled={rows === null}>
          Scroll top to bottom
        </Button>
        <span role="status" className="dg-muted" data-bench-status={status}>
          {status}
        </span>
        <dl aria-label="Benchmark results">
          {summary.map(([term, value]) => (
            <div key={term}>
              <dt>{term}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      {rows === null ? null : <BenchGrid rows={rows} onReady={onReady} />}
    </div>
  );
}

export function DataGridPage(): ReactElement {
  return (
    <div className="pg-page">
      <header className="pg-hero">
        <h1>DataGrid</h1>
        <p className="pg-text-md pg-muted">
          An ARIA grid with one tab stop: arrows move between cells, Enter or F2 reaches the
          controls inside, Shift+click adds sort levels and Shift+Space selects ranges. Rows and
          columns are virtualised; everything is controlled or uncontrolled and ready for
          server-side data.
        </p>
      </header>
      <Section
        index={1}
        description="1 284 orders, sorted by Status then Total, Marketplace excluded. Select rows to swap the toolbar for the bulk bar with “Select all”. Press / to search."
      >
        <OrdersDemo />
      </Section>
      <Section
        index={2}
        description="Skeleton rows on the first load, a cancellable overlay while refreshing, and empty states for no data and for filters that match nothing."
      >
        <StatesDemo />
      </Section>
      <Section
        index={3}
        description="The same data with the Pagination footer from the navigation components. aria-rowindex keeps the real position across pages."
      >
        <PaginatedDemo />
      </Section>
      <Section
        index={4}
        description="Renders 100 000 generated orders and scrolls through them frame by frame. The end-to-end test fails when the first render or the scroll frames get slow."
      >
        <BenchmarkDemo />
      </Section>
    </div>
  );
}
