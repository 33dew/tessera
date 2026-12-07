import {
  Avatar,
  Badge,
  Button,
  Card,
  type ColumnFilter,
  DataGrid,
  type DataGridColumn,
  DescriptionList,
  IconButton,
  Sparkline,
  Stat,
  Tabs,
  Timeline,
  toast,
} from "@tesseraui/react";
import { type ReactElement, useMemo, useState } from "react";
import { Icon } from "../../components/Icon.tsx";
import {
  euro,
  makeOrders,
  type Order,
  type OrderStatus,
  shortDate,
  statusMeta,
} from "../orders-data.ts";
import { DashboardShell, NewOrderButton, PageHeader } from "./Shell.tsx";

const orders = makeOrders(1284);

const views: { value: string; label: string; statuses: OrderStatus[] | null }[] = [
  { value: "all", label: "All", statuses: null },
  { value: "action", label: "Needs action", statuses: ["overdue", "processing"] },
  { value: "shipped", label: "Shipped", statuses: ["shipped"] },
  { value: "delivered", label: "Delivered", statuses: ["delivered"] },
  { value: "returns", label: "Returns", statuses: ["refunded", "cancelled"] },
];

const count = (statuses: OrderStatus[] | null) =>
  statuses === null
    ? orders.length
    : orders.filter((order) => statuses.includes(order.status)).length;

const kpis = [
  {
    label: "Revenue",
    value: "€ 482,910",
    trend: { direction: "up", value: "+12.4%", note: "vs previous 30 days" },
    data: [12, 13, 12.5, 14, 15, 14.6, 16, 17.2, 18, 19.4, 21],
    color: "var(--ts-data-1)",
    chart: "Revenue per day rising from 12k to 21k euros",
  },
  {
    label: "Orders",
    value: "1,284",
    trend: { direction: "down", value: "−3.1%", note: "vs previous 30 days" },
    data: [48, 46, 47, 44, 45, 43, 44, 42, 41, 40],
    color: "var(--ts-data-3)",
    chart: "Orders per day slightly falling",
  },
  {
    label: "Needs action",
    value: String(count(["overdue", "processing"])),
    trend: { direction: "up", value: "+18", sentiment: "warning", note: "since last week" },
    data: [262, 270, 268, 281, 290, 287, 299, 301, 319],
    color: "var(--ts-data-2)",
    chart: "Orders needing action rising",
  },
  {
    label: "Avg. fulfilment",
    value: "1.8 days",
    trend: { direction: "down", value: "−0.4 d", sentiment: "positive", note: "faster is better" },
    data: [2.3, 2.2, 2.1, 2.15, 2.0, 1.95, 1.9, 1.85, 1.8],
    color: "var(--ts-data-4)",
    chart: "Fulfilment time falling from 2.3 to 1.8 days",
  },
] as const;

function columnsFor(onOpen: (order: Order) => void): DataGridColumn<Order>[] {
  return [
    {
      id: "id",
      header: "Order",
      accessor: (row) => row.id,
      rowHeader: true,
      width: 96,
      cell: ({ row }) => <span className="pg-mono">{row.id}</span>,
    },
    {
      id: "customer",
      header: "Customer",
      accessor: (row) => row.customer,
      width: 240,
      cell: ({ row }) => (
        <span className="db-customer">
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
      width: 128,
      format: (value) => statusMeta[value as OrderStatus].label,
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
      width: 124,
      format: (value) => shortDate.format(value as Date),
    },
    {
      id: "total",
      header: "Total",
      accessor: (row) => row.total,
      type: "number",
      width: 124,
      format: (value) => euro.format(value as number),
    },
    { id: "channel", header: "Channel", accessor: (row) => row.channel, type: "enum", width: 112 },
    {
      id: "open",
      header: "Details",
      title: "Details",
      width: 88,
      align: "end",
      sortable: false,
      cell: ({ row }) => (
        <Button
          size="sm"
          variant="ghost"
          aria-label={`Open order ${row.id}`}
          onClick={() => onOpen(row)}
        >
          Open
        </Button>
      ),
    },
  ];
}

function OrderPanel({ order, onClose }: { order: Order; onClose: () => void }): ReactElement {
  const meta = statusMeta[order.status];
  return (
    <Card.Root className="db-panel" aria-labelledby="db-order-title">
      <Card.Header>
        <Card.Eyebrow>Order</Card.Eyebrow>
        <Card.Title level={2} id="db-order-title">
          <span className="pg-mono">{order.id}</span>
        </Card.Title>
        <Card.Description>{order.customer}</Card.Description>
        <Card.Action>
          <IconButton aria-label="Close order details" variant="ghost" size="sm" onClick={onClose}>
            <Icon name="x" />
          </IconButton>
        </Card.Action>
      </Card.Header>
      <Card.Body className="pg-stack-md">
        {order.status === "overdue" ? (
          <p className="db-alert" role="note">
            <Icon name="alert" />
            Shipping is 2 days late. The customer was notified automatically.
          </p>
        ) : null}
        <DescriptionList
          items={[
            {
              term: "Status",
              description: (
                <Badge tone={meta.tone} icon>
                  {meta.label}
                </Badge>
              ),
            },
            { term: "Placed", description: shortDate.format(order.date), numeric: true },
            { term: "Items", description: String(order.items), numeric: true },
            { term: "Total", description: euro.format(order.total), numeric: true },
            { term: "Ship to", description: order.country },
            { term: "Warehouse", description: order.warehouse, mono: true },
            { term: "Placed by", description: order.placedBy },
          ]}
        />
        <Timeline aria-label={`Order ${order.id} activity`}>
          <Timeline.Item
            indicator={<Avatar name="Ola Nowak" size="xs" decorative />}
            time="2 min ago"
            dateTime="2026-12-06T11:58"
            content={<Timeline.Comment>Customer asked to deliver after 14:00.</Timeline.Comment>}
          >
            <strong>Ola Nowak</strong> commented
          </Timeline.Item>
          <Timeline.Item
            indicator={<Icon name="edit" />}
            time="1 h ago"
            dateTime="2026-12-06T11:00"
            content={
              <Timeline.Change
                from={<Badge tone="info">Processing</Badge>}
                to={<Badge tone={meta.tone}>{meta.label}</Badge>}
              />
            }
          >
            <strong>{order.placedBy}</strong> changed the status
          </Timeline.Item>
          <Timeline.Item indicator={<Icon name="box" />} time={shortDate.format(order.date)}>
            Order placed via <strong>{order.channel}</strong>
          </Timeline.Item>
        </Timeline>
      </Card.Body>
      <Card.Footer className="db-panel-footer">
        <Button variant="outline" startIcon={<Icon name="printer" />}>
          Packing slip
        </Button>
        <Button
          variant="primary"
          startIcon={<Icon name="truck" />}
          onClick={() => toast(`Order ${order.id} marked as shipped`)}
        >
          Mark shipped
        </Button>
      </Card.Footer>
    </Card.Root>
  );
}

/** An order admin: KPIs, saved views as tabs, the orders grid and a detail panel. */
export function OrdersDashboard(): ReactElement {
  const [view, setView] = useState("all");
  const [open, setOpen] = useState<Order | null>(
    orders.find((order) => order.status === "overdue") ?? null,
  );
  const [filters, setFilters] = useState<readonly ColumnFilter[]>([]);
  const columns = useMemo(() => columnsFor(setOpen), []);
  const statuses = views.find((item) => item.value === view)?.statuses ?? null;
  const rows = useMemo(
    () => (statuses === null ? orders : orders.filter((order) => statuses.includes(order.status))),
    [statuses],
  );
  return (
    <DashboardShell route="orders" actions={<NewOrderButton />}>
      <PageHeader
        title="Orders"
        description="1,284 orders in the last 30 days · synced 2 min ago"
        actions={
          <>
            <Button variant="outline" startIcon={<Icon name="upload" />}>
              Import CSV
            </Button>
            <Button variant="outline" startIcon={<Icon name="download" />}>
              Export
            </Button>
          </>
        }
      />
      <section className="db-kpis" aria-label="Key figures, last 30 days">
        {kpis.map((kpi) => (
          <Stat
            key={kpi.label}
            label={kpi.label}
            period="30 days"
            value={kpi.value}
            trend={kpi.trend}
            chart={<Sparkline data={[...kpi.data]} color={kpi.color} label={kpi.chart} />}
          />
        ))}
      </section>
      <div className="db-split" data-panel={open ? "" : undefined}>
        <section className="db-stack" aria-label="Order list">
          <Tabs
            aria-label="Order views"
            value={view}
            onValueChange={setView}
            items={views.map((item) => ({
              value: item.value,
              label: item.label,
              count: count(item.statuses).toLocaleString("en-US"),
            }))}
          />
          <DataGrid
            aria-label="Orders"
            columns={columns}
            rows={rows}
            getRowId={(row) => row.id}
            getRowLabel={(row) => `order ${row.id}`}
            selectable
            height={560}
            defaultSort={[{ columnId: "date", direction: "descending" }]}
            columnFilters={filters}
            onColumnFiltersChange={setFilters}
            labels={{ searchPlaceholder: "Search orders, customers", search: "Search orders" }}
            bulkActions={({ selectedCount }) => (
              <>
                <Button size="sm" variant="outline" startIcon={<Icon name="mail" />}>
                  Email {selectedCount.toLocaleString("en-US")} customers
                </Button>
                <Button size="sm" variant="outline" startIcon={<Icon name="truck" />}>
                  Mark shipped
                </Button>
              </>
            )}
          />
        </section>
        {open ? <OrderPanel order={open} onClose={() => setOpen(null)} /> : null}
      </div>
    </DashboardShell>
  );
}
