import { type DateRange, toISODate } from "@tesseraui/core";
import {
  Avatar,
  Button,
  Card,
  DateRangePicker,
  Meter,
  Progress,
  Sparkline,
  Stat,
  Table,
  type TableColumn,
  Tabs,
} from "@tesseraui/react";
import { type ReactElement, useState } from "react";
import { Icon } from "../../components/Icon.tsx";
import { euro } from "../orders-data.ts";
import { DashboardShell, NewOrderButton, PageHeader } from "./Shell.tsx";

const channels = [
  { id: "web", label: "Web shop", color: "var(--ts-data-1)" },
  { id: "sales", label: "Sales team", color: "var(--ts-data-3)" },
  { id: "api", label: "API", color: "var(--ts-data-4)" },
  { id: "marketplace", label: "Marketplace", color: "var(--ts-data-2)" },
] as const;

type ChannelId = (typeof channels)[number]["id"];

interface Week {
  label: string;
  values: Record<ChannelId, number>;
}

const weeks: Week[] = [
  { label: "W41", values: { web: 38, sales: 22, api: 14, marketplace: 9 } },
  { label: "W42", values: { web: 41, sales: 20, api: 15, marketplace: 10 } },
  { label: "W43", values: { web: 39, sales: 24, api: 17, marketplace: 8 } },
  { label: "W44", values: { web: 44, sales: 23, api: 18, marketplace: 11 } },
  { label: "W45", values: { web: 47, sales: 25, api: 19, marketplace: 10 } },
  { label: "W46", values: { web: 45, sales: 27, api: 21, marketplace: 12 } },
  { label: "W47", values: { web: 52, sales: 26, api: 22, marketplace: 13 } },
  { label: "W48", values: { web: 58, sales: 29, api: 24, marketplace: 12 } },
  { label: "W49", values: { web: 63, sales: 31, api: 26, marketplace: 14 } },
];

const weekTotal = (week: Week) =>
  channels.reduce((sum, channel) => sum + week.values[channel.id], 0);
const thousands = (value: number) => `€ ${value}k`;

function RevenueChart(): ReactElement {
  const max = 140;
  const ticks = [0, 35, 70, 105, 140];
  const top = 12;
  const height = 220;
  const barWidth = 32;
  const gap = 36;
  const left = 48;
  const width = left + weeks.length * (barWidth + gap);
  const y = (value: number) => top + height - (value / max) * height;
  return (
    <figure className="db-chart">
      <section
        className="db-chart-scroll"
        aria-label="Chart, scrolls horizontally on narrow screens"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: the scroll container must be reachable with the keyboard
        tabIndex={0}
      >
        <svg
          viewBox={`0 0 ${width} ${top + height + 24}`}
          role="img"
          aria-labelledby="db-chart-title db-chart-desc"
          preserveAspectRatio="xMinYMid meet"
        >
          <title id="db-chart-title">Revenue by channel, weeks 41 to 49</title>
          <desc id="db-chart-desc">
            Weekly revenue grew from € 83k to € 134k. The web shop is the largest channel every
            week.
          </desc>
          {ticks.map((tick) => (
            <g key={tick} className="db-chart-grid">
              <line x1={left} x2={width} y1={y(tick)} y2={y(tick)} />
              <text x={left - 8} y={y(tick)} dy="0.32em" textAnchor="end">
                {tick === 0 ? "0" : thousands(tick)}
              </text>
            </g>
          ))}
          {weeks.map((week, index) => {
            const x = left + gap / 2 + index * (barWidth + gap);
            let base = 0;
            return (
              <g key={week.label}>
                {channels.map((channel) => {
                  const value = week.values[channel.id];
                  const end = base + value;
                  const rect = (
                    <rect
                      key={channel.id}
                      x={x}
                      y={y(end)}
                      width={barWidth}
                      height={Math.max(0, y(base) - y(end) - 1)}
                      rx={2}
                      fill={channel.color}
                    />
                  );
                  base = end;
                  return rect;
                })}
                <text
                  className="db-chart-axis"
                  x={x + barWidth / 2}
                  y={top + height + 18}
                  textAnchor="middle"
                >
                  {week.label}
                </text>
              </g>
            );
          })}
        </svg>
      </section>
      <figcaption className="db-legend">
        {channels.map((channel) => (
          <span key={channel.id}>
            <span className="db-swatch" style={{ background: channel.color }} aria-hidden="true" />
            {channel.label}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}

const weekColumns: TableColumn<Week>[] = [
  { id: "week", header: "Week", accessor: (row) => row.label, rowHeader: true },
  ...channels.map(
    (channel): TableColumn<Week> => ({
      id: channel.id,
      header: channel.label,
      accessor: (row) => row.values[channel.id],
      cell: (row) => thousands(row.values[channel.id]),
      numeric: true,
    }),
  ),
  {
    id: "total",
    header: "Total",
    accessor: weekTotal,
    cell: (row) => thousands(weekTotal(row)),
    numeric: true,
  },
];

interface Customer {
  name: string;
  orders: number;
  revenue: number;
  share: number;
}

const customers: Customer[] = [
  { name: "Bergmann Logistik GmbH", orders: 142, revenue: 61_240, share: 12.7 },
  { name: "Marine Supply BV", orders: 118, revenue: 48_910, share: 10.1 },
  { name: "Heidelberg Print Sp. z o.o.", orders: 96, revenue: 39_380, share: 8.2 },
  { name: "Bergen Sjømat AS", orders: 87, revenue: 31_020, share: 6.4 },
  { name: "Atlas Freight Ltd", orders: 64, revenue: 24_760, share: 5.1 },
];

const customerColumns: TableColumn<Customer>[] = [
  {
    id: "name",
    header: "Customer",
    accessor: (row) => row.name,
    rowHeader: true,
    cell: (row) => (
      <span className="db-customer">
        <Avatar name={row.name} size="2xs" decorative />
        <span>{row.name}</span>
      </span>
    ),
  },
  { id: "orders", header: "Orders", accessor: (row) => row.orders, numeric: true },
  {
    id: "revenue",
    header: "Revenue",
    accessor: (row) => row.revenue,
    cell: (row) => euro.format(row.revenue),
    numeric: true,
  },
  {
    id: "share",
    header: "Share",
    accessor: (row) => row.share,
    cell: (row) => (
      <Progress
        value={row.share}
        max={20}
        size="sm"
        aria-label={`${row.name} share`}
        valueText={`${row.share}% of revenue`}
        className="db-share"
      />
    ),
    width: 140,
  },
];

const regions = [
  { label: "Poland", value: 38 },
  { label: "Germany", value: 27 },
  { label: "Nordics", value: 16 },
  { label: "Benelux", value: 11 },
  { label: "Other", value: 8 },
];

const initialRange: DateRange = {
  start: { year: 2026, month: 10, day: 5 },
  end: { year: 2026, month: 12, day: 6 },
};

/** A revenue report: KPIs, a stacked bar chart with a table view, targets and top customers. */
export function AnalyticsDashboard(): ReactElement {
  const [range, setRange] = useState<DateRange | null>(initialRange);
  return (
    <DashboardShell route="analytics" actions={<NewOrderButton />}>
      <PageHeader
        title="Analytics"
        description={
          range
            ? `Revenue from ${toISODate(range.start)} to ${toISODate(range.end)}, all channels`
            : "Choose a period to compare channels"
        }
        actions={
          <>
            <DateRangePicker
              aria-label="Report period"
              value={range}
              onValueChange={setRange}
              locale="en-GB"
            />
            <Button variant="outline" startIcon={<Icon name="download" />}>
              Export
            </Button>
          </>
        }
      />
      <section className="db-kpis" aria-label="Key figures for the period">
        <Stat
          label="Net revenue"
          period="9 weeks"
          value="€ 1.02M"
          trend={{ direction: "up", value: "+18.2%", note: "vs previous 9 weeks" }}
          chart={
            <Sparkline
              data={weeks.map(weekTotal)}
              label="Weekly revenue rising from 83k to 134k euros"
            />
          }
        />
        <Stat
          label="Average order"
          period="9 weeks"
          value="€ 376"
          trend={{ direction: "up", value: "+4.0%", note: "vs previous 9 weeks" }}
          chart={
            <Sparkline
              data={[352, 349, 360, 358, 364, 361, 369, 372, 376]}
              color="var(--ts-data-3)"
              label="Average order value slowly rising"
            />
          }
        />
        <Stat
          label="Repeat customers"
          period="9 weeks"
          value="64%"
          trend={{ direction: "down", value: "−1.2 pp", note: "vs previous 9 weeks" }}
          chart={
            <Sparkline
              data={[66, 65.5, 65.8, 65, 64.6, 64.9, 64.2, 64.1, 64]}
              color="var(--ts-data-4)"
              label="Repeat customer share slightly falling"
            />
          }
        />
        <Stat
          label="Refund rate"
          period="9 weeks"
          value="2.3%"
          trend={{ direction: "up", value: "+0.6 pp", sentiment: "warning", note: "above target" }}
          chart={
            <Sparkline
              data={[1.7, 1.75, 1.8, 1.85, 1.9, 2.0, 2.1, 2.2, 2.3]}
              color="var(--ts-data-2)"
              label="Refund rate rising from 1.7 to 2.3 percent"
            />
          }
        />
      </section>
      <div className="db-columns">
        <Card.Root aria-labelledby="db-revenue-title" className="db-wide">
          <Card.Header>
            <Card.Title level={2} id="db-revenue-title">
              Revenue by channel
            </Card.Title>
            <Card.Description>Weekly, in thousands of euros</Card.Description>
          </Card.Header>
          <Card.Body>
            <Tabs
              aria-label="Revenue view"
              variant="segmented"
              items={[
                { value: "chart", label: "Chart", content: <RevenueChart /> },
                {
                  value: "table",
                  label: "Table",
                  content: (
                    <Table
                      caption="Revenue by channel and week"
                      columns={weekColumns}
                      rows={weeks}
                      getRowId={(row) => row.label}
                    />
                  ),
                },
              ]}
            />
          </Card.Body>
        </Card.Root>
        <Card.Root aria-labelledby="db-targets-title">
          <Card.Header>
            <Card.Title level={2} id="db-targets-title">
              Targets
            </Card.Title>
            <Card.Description>December, month to date</Card.Description>
          </Card.Header>
          <Card.Body className="pg-stack-md">
            <Meter
              label="Revenue target"
              value={134}
              max={480}
              valueLabel="€ 134k of € 480k"
              valueText="134 thousand of 480 thousand euros"
              status="On track"
            />
            <Meter
              label="Refund budget"
              value={2.3}
              max={3}
              warningAt={2}
              dangerAt={2.7}
              valueLabel="2.3% of 3%"
              valueText="2.3 percent of a 3 percent budget"
              status="Above 2% target"
            />
            <Meter
              label="Warehouse capacity"
              value={91}
              max={100}
              warningAt={75}
              dangerAt={90}
              valueLabel="91%"
              valueText="91 percent used"
              status="Almost full"
            />
          </Card.Body>
        </Card.Root>
        <Card.Root aria-labelledby="db-customers-title" className="db-wide">
          <Card.Header>
            <Card.Title level={2} id="db-customers-title">
              Top customers
            </Card.Title>
            <Card.Description>By revenue in the period</Card.Description>
          </Card.Header>
          <Card.Body>
            <Table
              caption="Top customers by revenue"
              columns={customerColumns}
              rows={customers}
              getRowId={(row) => row.name}
              defaultSort={{ columnId: "revenue", direction: "descending" }}
            />
          </Card.Body>
        </Card.Root>
        <Card.Root aria-labelledby="db-regions-title">
          <Card.Header>
            <Card.Title level={2} id="db-regions-title">
              Revenue by region
            </Card.Title>
            <Card.Description>Share of net revenue</Card.Description>
          </Card.Header>
          <Card.Body className="pg-stack-md">
            {regions.map((region) => (
              <Progress
                key={region.label}
                label={region.label}
                value={region.value}
                valueLabel={`${region.value}%`}
                size="sm"
              />
            ))}
          </Card.Body>
        </Card.Root>
      </div>
    </DashboardShell>
  );
}
