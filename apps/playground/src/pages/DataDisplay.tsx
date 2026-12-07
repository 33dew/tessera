import {
  ActionCard,
  Avatar,
  AvatarGroup,
  Badge,
  Button,
  Card,
  Chip,
  ChipGroup,
  Code,
  DescriptionList,
  EmptyState,
  FilterChip,
  Heading,
  Kbd,
  Link,
  Meter,
  Progress,
  ProgressCircle,
  Separator,
  Skeleton,
  SkeletonGroup,
  Sparkline,
  Stat,
  type StatusTone,
  Table,
  type TableColumn,
  Text,
  Timeline,
} from "@tesseraui/react";
import { type ReactElement, type ReactNode, useMemo, useState } from "react";
import { Icon } from "../components/Icon.tsx";
import { euro, makeOrders, type Order, shortDate, statusMeta } from "./orders-data.ts";
import "./data-display.css";

const sections = [
  "Card",
  "Badge, Chip and Kbd",
  "Avatar and AvatarGroup",
  "Stat",
  "Meter and Progress",
  "DescriptionList, Timeline, EmptyState and Skeleton",
  "Typography",
  "Table",
] as const;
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
  const id = `dd-section-${index}`;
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

function Cap({ children }: { children: ReactNode }): ReactElement {
  return <span className="dd-cap">{children}</span>;
}

const elevations = [
  {
    level: 0,
    note: "e0 · flat",
    title: "Open invoices",
    sub: "Northwind Billing",
    value: "€ 152,318.75",
    body: "42 invoices, 6 overdue",
    foot: "Updated 2 min ago",
  },
  {
    level: 1,
    note: "e1 · raised",
    title: "Shipments today",
    sub: "All warehouses",
    value: "318",
    body: "204 picked, 114 waiting",
    foot: "Cut-off 14:00",
  },
  {
    level: 2,
    note: "e2 · floating",
    title: "Refund requests",
    sub: "Last 7 days",
    value: "23",
    body: "€ 3,912.40 pending",
    foot: "Oldest: 3 days",
  },
  {
    level: 3,
    note: "e3 · overlay",
    title: "Payout",
    sub: "Stripe · EUR",
    value: "€ 18,240.55",
    body: "Arrives Tue 8 Dec",
    foot: "Bank •••• 2041",
  },
] as const;

const mediaBars = [22, 30, 26, 38, 34, 41, 37, 48, 44, 56, 52, 63, 70, 82];

function CardsDemo(): ReactElement {
  const [plan, setPlan] = useState("standard");
  return (
    <>
      <div className="pg-grid-4">
        {elevations.map((card) => (
          <div key={card.level} className="pg-stack-sm">
            <Cap>{card.note}</Cap>
            <Card.Root elevation={card.level} aria-labelledby={`dd-card-${card.level}`}>
              <Card.Header>
                <Card.Title id={`dd-card-${card.level}`}>{card.title}</Card.Title>
                <Card.Description>{card.sub}</Card.Description>
                <Card.Action>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`More actions for ${card.title}`}
                    startIcon={<Icon name="more" />}
                  />
                </Card.Action>
              </Card.Header>
              <Card.Body>
                <Text size="2xl" weight="semibold" numeric>
                  {card.value}
                </Text>
                <Text size="sm" tone="muted">
                  {card.body}
                </Text>
              </Card.Body>
              <Card.Footer>{card.foot}</Card.Footer>
            </Card.Root>
          </div>
        ))}
      </div>
      <div className="pg-grid-3 pg-align-start">
        <div className="pg-stack-sm">
          <Cap>clickable · link</Cap>
          <ActionCard
            href="#/data-display"
            icon={<Icon name="receipt" />}
            title="Invoices"
            description="42 open · € 152,318.75"
          />
          <ActionCard
            href="#/data-display"
            icon={<Icon name="lock" />}
            title="Audit log"
            description="Needs the Admin role"
            disabled
          />
        </div>
        <fieldset className="pg-stack-sm dd-fieldset">
          <legend className="dd-cap">clickable · toggle button</legend>
          {[
            { id: "starter", title: "Starter", description: "€ 0 · 3 seats" },
            { id: "standard", title: "Standard", description: "€ 12 per seat" },
          ].map((item) => (
            <ActionCard
              key={item.id}
              icon={<Icon name="users" />}
              title={item.title}
              description={item.description}
              selected={plan === item.id}
              onClick={() => setPlan(item.id)}
            />
          ))}
        </fieldset>
        <div className="pg-stack-sm">
          <Cap>with media</Cap>
          <Card.Root aria-labelledby="dd-media-title">
            <Card.Media>
              <div className="dd-media" aria-hidden="true">
                {mediaBars.map((height, index) => (
                  <span
                    // biome-ignore lint/suspicious/noArrayIndexKey: static decorative bars
                    key={index}
                    style={{ blockSize: `${height}%` }}
                    data-current={index >= 12 ? "" : undefined}
                  />
                ))}
              </div>
            </Card.Media>
            <Card.Header>
              <Card.Eyebrow>REPORT · WEEKLY</Card.Eyebrow>
              <Card.Title id="dd-media-title">Orders by week</Card.Title>
              <Card.Description>Week 49 is the busiest this year.</Card.Description>
            </Card.Header>
            <Card.Footer>
              <span>Generated Mon 7:00</span>
              <Link href="#/data-display" variant="standalone">
                Open report
              </Link>
            </Card.Footer>
          </Card.Root>
        </div>
      </div>
    </>
  );
}

const badgeTones: { tone: StatusTone; label: string; short: string }[] = [
  { tone: "success", label: "Paid", short: "PAID" },
  { tone: "warning", label: "Overdue", short: "LATE" },
  { tone: "danger", label: "Failed", short: "FAIL" },
  { tone: "info", label: "Scheduled", short: "SOON" },
  { tone: "neutral", label: "Draft", short: "DRAFT" },
  { tone: "accent", label: "New", short: "NEW" },
];

function BadgesDemo(): ReactElement {
  const [filters, setFilters] = useState([
    { k: "Status", v: "Paid, Overdue" },
    { k: "Country", v: "Poland" },
    { k: "Amount", v: "≥ € 1,000" },
  ]);
  return (
    <div className="pg-grid-2 pg-align-start">
      <div className="pg-card pg-stack-md">
        <Cap>soft · solid · dot · icon · sm · count</Cap>
        <div className="dd-badge-grid">
          {badgeTones.map((item) => (
            <div key={item.tone} className="dd-badge-row">
              <Badge tone={item.tone}>{item.label}</Badge>
              <Badge tone={item.tone} variant="solid">
                {item.label}
              </Badge>
              <Badge tone={item.tone} variant="dot">
                {item.label}
              </Badge>
              <Badge tone={item.tone} icon>
                {item.label}
              </Badge>
              <Badge tone={item.tone} size="sm">
                {item.short}
              </Badge>
              <Badge tone={item.tone === "neutral" ? "neutral" : "danger"} variant="count">
                {item.tone === "neutral" ? 9 : 12}
              </Badge>
            </div>
          ))}
        </div>
        <Separator />
        <Cap>Kbd · sm · md · lg</Cap>
        <div className="pg-inline-wrap">
          <Kbd size="sm">Esc</Kbd>
          <Kbd>⌘ K</Kbd>
          <Kbd size="lg">Shift</Kbd>
          <Text size="sm" tone="muted">
            Press <Kbd>/</Kbd> to search
          </Text>
        </div>
      </div>
      <div className="pg-card pg-stack-md">
        <Cap>filter chips · aria-pressed</Cap>
        <ChipGroup aria-label="Invoice status">
          <FilterChip count={104}>Awaiting payment</FilterChip>
          <FilterChip count={6}>Overdue</FilterChip>
          <FilterChip count={214} defaultPressed>
            Paid
          </FilterChip>
          <FilterChip count={11}>Partially paid</FilterChip>
          <FilterChip count={0} disabled>
            Refunded
          </FilterChip>
        </ChipGroup>
        <Cap>removable · Delete or Backspace removes</Cap>
        <ChipGroup aria-label="Active filters">
          {filters.map((filter) => (
            <Chip
              key={filter.k}
              label={filter.k}
              onRemove={() => setFilters((current) => current.filter((item) => item !== filter))}
            >
              {filter.v}
            </Chip>
          ))}
          {filters.length === 0 ? (
            <Text size="sm" tone="muted">
              No filters
            </Text>
          ) : null}
        </ChipGroup>
        <Cap>with avatar</Cap>
        <ChipGroup aria-label="Assignees">
          {["Ola Nowak", "Jonas Weber", "Priya Shah"].map((name) => (
            <Chip
              key={name}
              variant="outline"
              avatar={<Avatar name={name} size="2xs" decorative />}
            >
              {name}
            </Chip>
          ))}
        </ChipGroup>
      </div>
    </div>
  );
}

const team = [
  "Maja Kowalczyk",
  "Ola Nowak",
  "Jonas Weber",
  "Priya Shah",
  "Tomasz Bielecki",
  "Lea Fischer",
  "Omar Haddad",
  "Sofia Rossi",
  "Erik Lund",
];

function AvatarsDemo(): ReactElement {
  const sizes = ["2xs", "xs", "sm", "md", "lg", "xl"] as const;
  return (
    <div className="pg-grid-2 pg-align-start">
      <div className="pg-card pg-stack-md">
        <Cap>initials · broken image · unknown</Cap>
        <div className="pg-inline-wrap dd-avatars">
          {sizes.map((size) => (
            <Avatar key={size} name="Maja Kowalczyk" size={size} />
          ))}
        </div>
        <div className="pg-inline-wrap dd-avatars">
          {sizes.map((size) => (
            <Avatar key={size} name="Jonas Weber" src="/missing-avatar.png" size={size} />
          ))}
        </div>
        <div className="pg-inline-wrap dd-avatars">
          {sizes.map((size) => (
            <Avatar key={size} size={size} />
          ))}
        </div>
      </div>
      <div className="pg-card pg-stack-md">
        <Cap>presence · told in text too</Cap>
        <ul className="dd-presence">
          {(
            [
              ["Ola Nowak", "online"],
              ["Jonas Weber", "away"],
              ["Priya Shah", "busy"],
              ["Tomasz Bielecki", "offline"],
            ] as const
          ).map(([name, status]) => (
            <li key={name}>
              <Avatar name={name} status={status} size="md" />
              <span>{name}</span>
            </li>
          ))}
        </ul>
        <Cap>groups · +N opens the rest</Cap>
        <AvatarGroup aria-label="Project members: 9 people">
          {team.map((name) => (
            <Avatar key={name} name={name} />
          ))}
        </AvatarGroup>
        <AvatarGroup aria-label="Reviewers: 9 people" size="xs">
          {team.map((name) => (
            <Avatar key={name} name={name} />
          ))}
        </AvatarGroup>
      </div>
    </div>
  );
}

const revenue = [12, 13, 12.5, 14, 13.8, 15, 14.6, 16, 17.2, 16.8, 18, 19.5, 19, 21];
const ordersPerDay = [48, 46, 47, 44, 45, 43, 44, 42, 43, 41, 42, 40, 41, 40];
const fulfilment = [2.3, 2.2, 2.25, 2.1, 2.15, 2.0, 2.05, 1.95, 1.9, 1.92, 1.85, 1.8];
const refunds = [1.7, 1.75, 1.7, 1.8, 1.85, 1.9, 1.88, 2.0, 2.05, 2.1, 2.2, 2.3];

function StatsDemo(): ReactElement {
  return (
    <>
      <div className="pg-grid-4">
        <Stat
          label="Revenue"
          period="Nov 2026"
          value="€ 482,910"
          trend={{ direction: "up", value: "+12.4%", note: "vs October" }}
          chart={
            <Sparkline
              data={revenue}
              label="Revenue per day in November, rising from about 12k to 21k euros"
            />
          }
          range={["1 Nov", "30 Nov"]}
        />
        <Stat
          label="Orders"
          period="Nov 2026"
          value="1,284"
          trend={{ direction: "down", value: "−3.1%", note: "vs October · fewer" }}
          chart={
            <Sparkline
              data={ordersPerDay}
              color="var(--ts-data-3)"
              label="Orders per day in November, slightly falling"
            />
          }
          range={["1 Nov", "30 Nov"]}
        />
        <Stat
          label="Avg. fulfilment time"
          period="Last 30 days"
          value="1.8 days"
          trend={{
            direction: "down",
            value: "−0.4 d",
            sentiment: "positive",
            note: "faster is better",
          }}
          chart={
            <Sparkline
              data={fulfilment}
              color="var(--ts-data-4)"
              label="Fulfilment time falling from 2.2 to 1.8 days"
            />
          }
          range={["6 Nov", "6 Dec"]}
        />
        <Stat
          label="Refund rate"
          period="Last 30 days"
          value="2.3%"
          trend={{
            direction: "up",
            value: "+0.6 pp",
            sentiment: "warning",
            note: "above 2% target",
          }}
          chart={
            <Sparkline
              data={refunds}
              color="var(--ts-data-2)"
              label="Refund rate rising from 1.7 to 2.3 percent"
            />
          }
          range={["6 Nov", "6 Dec"]}
        />
      </div>
      <div className="pg-grid-3 pg-align-start">
        <Stat label="Net revenue" period="Nov 2026" loading chart={<span />} />
        <Stat
          label="Margin"
          period="Nov 2026"
          value={null}
          description="Connect a cost source to see margin."
        />
        <Stat
          label="Payouts"
          period="Nov 2026"
          error={
            <>
              <span>Stripe did not respond.</span>
              <Button size="sm" variant="outline">
                Retry
              </Button>
            </>
          }
        />
      </div>
      <div className="pg-card dd-inline-stats">
        <Stat
          variant="inline"
          label="Conversion"
          value="3.42%"
          trend={{ direction: "up", value: "+0.3 pp" }}
        />
        <Stat
          variant="inline"
          label="AOV"
          value="€ 376.10"
          trend={{ direction: "up", value: "+4.1%" }}
        />
        <Stat
          variant="inline"
          label="Churn"
          value="1.9%"
          trend={{ direction: "up", value: "+0.2 pp", sentiment: "warning" }}
        />
      </div>
    </>
  );
}

function MetersDemo(): ReactElement {
  return (
    <div className="pg-grid-2 pg-align-start">
      <div className="pg-card pg-stack">
        <Cap>meter · thresholds at 80% and 95%</Cap>
        <Meter
          label="API calls this month"
          value={4.2}
          max={10}
          warningAt={8}
          dangerAt={9.5}
          valueLabel="4.2M of 10M"
          valueText="4.2 million of 10 million, within plan"
          status="Within plan"
        />
        <Meter
          label="Storage"
          value={43}
          max={50}
          warningAt={40}
          dangerAt={47.5}
          valueLabel="43 GB of 50 GB"
          valueText="43 of 50 gigabytes, warning"
          status="Above 80% · exports pause at 100%"
        />
        <Meter
          label="Seats"
          value={48}
          max={50}
          warningAt={40}
          dangerAt={47.5}
          valueLabel="48 of 50"
          valueText="48 of 50 seats, critical"
          status="Above 95% · 2 seats left"
        />
      </div>
      <div className="pg-card pg-stack">
        <Cap>progress · determinate · indeterminate · steps</Cap>
        <Progress
          label="Uploading receipts-q3.zip"
          value={64}
          valueLabel="64% · 11.8 of 18.4 MB · 9s left"
        />
        <Progress label="Preparing export" valueLabel="Counting rows…" />
        <Progress
          label="Workspace setup"
          steps={5}
          value={3}
          valueLabel="Step 3 of 5 · Warehouses"
        />
        <Progress label="Import finished" value={100} tone="success" valueLabel="1,284 rows" />
        <div className="pg-inline-wrap dd-rings">
          <ProgressCircle value={72} valueLabel="72%" label="Profile complete" />
          <ProgressCircle value={100} tone="success" valueLabel="Done" label="Import finished" />
          <ProgressCircle value={35} tone="danger" valueLabel="35%" label="Sync failed at" />
        </div>
      </div>
    </div>
  );
}

function DetailsDemo(): ReactElement {
  const [reloaded, setReloaded] = useState(0);
  return (
    <>
      <div className="pg-grid-2 pg-align-start">
        <div className="pg-card pg-stack-md">
          <Cap>description list · one column</Cap>
          <DescriptionList
            items={[
              { term: "Customer", description: "Bergmann Logistik GmbH" },
              {
                term: "VAT ID",
                description: "DE 298 471 556",
                mono: true,
                copyValue: "DE298471556",
              },
              {
                term: "Billing email",
                description: "ap@bergmann-logistik.de",
                copyValue: "ap@bergmann-logistik.de",
              },
              { term: "Payment terms", description: "Net 30 · SEPA direct debit" },
              { term: "Credit limit", description: "€ 25,000.00", numeric: true },
              { term: "Customer since", description: "14 March 2023", numeric: true },
            ]}
          />
        </div>
        <div className="pg-card pg-stack-md">
          <Cap>description list · two columns, stacked</Cap>
          <DescriptionList
            layout="stacked"
            columns={2}
            items={[
              { term: "Order", description: "#10471", mono: true },
              { term: "Status", description: <Badge tone="warning">Overdue</Badge> },
              { term: "Placed", description: "18 Nov 2026, 09:42", numeric: true },
              { term: "Total", description: "€ 4,120.00", numeric: true },
              { term: "Warehouse", description: "WAW-1" },
              { term: "Placed by", description: "Ola Nowak" },
            ]}
          />
        </div>
      </div>
      <div className="pg-grid-2 pg-align-start">
        <div className="pg-card pg-stack-md">
          <Cap>timeline · activity feed</Cap>
          <Timeline aria-label="Order #10471 activity">
            <Timeline.Item
              indicator={<Avatar name="Ola Nowak" size="xs" decorative />}
              time="2 min ago"
              dateTime="2026-12-06T11:58"
              content={
                <Timeline.Comment>
                  Customer confirmed the new delivery window. Moving to Thursday.
                </Timeline.Comment>
              }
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
                  to={<Badge tone="warning">Overdue</Badge>}
                />
              }
            >
              <strong>Jonas Weber</strong> changed the status
            </Timeline.Item>
            <Timeline.Item
              tone="success"
              indicator={<Icon name="check" />}
              time="Yesterday"
              dateTime="2026-12-05T16:20"
            >
              <strong>Payment</strong> of € 4,120.00 received
            </Timeline.Item>
            <Timeline.Item
              indicator={<Icon name="box" />}
              time="18 Nov"
              dateTime="2026-11-18T09:42"
            >
              Order placed via <strong>Web</strong>
            </Timeline.Item>
          </Timeline>
        </div>
        <div className="pg-stack">
          <Card.Root aria-label="No invoices">
            <EmptyState
              icon={<Icon name="receipt" />}
              title="No invoices yet"
              description="Invoices you create or import from Stripe appear here."
              actions={
                <>
                  <Button variant="primary" startIcon={<Icon name="plus" />}>
                    Create invoice
                  </Button>
                  <Button variant="outline">Import from Stripe</Button>
                </>
              }
              footer={<Link href="#/data-display">Learn about invoicing</Link>}
            />
          </Card.Root>
          <Card.Root aria-label="No results">
            <EmptyState
              size="sm"
              icon={<Icon name="search" />}
              title="No orders match “Bergmann 2025”"
              description="Check the spelling or search all years."
              actions={<Button size="sm">Clear search</Button>}
            />
          </Card.Root>
          <div className="pg-card pg-stack-md">
            <div className="pg-row-between">
              <Cap>skeleton · card and table</Cap>
              <Button size="sm" variant="ghost" onClick={() => setReloaded((value) => value + 1)}>
                Replay 300ms delay
              </Button>
            </div>
            <SkeletonGroup key={reloaded} label="Loading customer" delay={300}>
              <div className="pg-inline">
                <Skeleton shape="circle" width={40} />
                <div className="pg-stack-sm dd-grow">
                  <Skeleton width="50%" />
                  <Skeleton width="30%" height={8} />
                </div>
              </div>
              <Skeleton shape="rect" height={44} />
              {[0, 1, 2].map((row) => (
                <div key={row} className="dd-skeleton-row">
                  <Skeleton width={`${70 - row * 10}%`} />
                  <Skeleton width="60%" />
                  <Skeleton width="40%" />
                </div>
              ))}
            </SkeletonGroup>
          </div>
        </div>
      </div>
    </>
  );
}

function TypographyDemo(): ReactElement {
  return (
    <div className="pg-card pg-stack-md">
      <Heading level={3} size="xl">
        Order #10471
      </Heading>
      <Text as="p" tone="muted">
        Placed on <Text numeric>18 Nov 2026</Text> by Ola Nowak via <Code>erp-sync</Code>. Read the{" "}
        <Link href="#/data-display">fulfilment policy</Link> or open the{" "}
        <Link href="https://example.com" external>
          carrier portal
        </Link>
        .
      </Text>
      <div className="pg-inline-wrap">
        <Text size="xs" tone="success" weight="medium">
          Paid in full
        </Text>
        <Separator orientation="vertical" />
        <Text size="xs" tone="warning" weight="medium">
          Ships late
        </Text>
        <Separator orientation="vertical" />
        <Text size="xs" mono>
          WAW-1
        </Text>
      </div>
    </div>
  );
}

const tableOrders = makeOrders(8);

function TableDemo(): ReactElement {
  const [state, setState] = useState<"data" | "loading" | "empty">("data");
  const columns = useMemo<TableColumn<Order>[]>(
    () => [
      { id: "id", header: "Order", accessor: (row) => row.id, rowHeader: true, width: "96px" },
      { id: "customer", header: "Customer", accessor: (row) => row.customer },
      {
        id: "status",
        header: "Status",
        accessor: (row) => statusMeta[row.status].label,
        cell: (row) => (
          <Badge tone={statusMeta[row.status].tone} variant="dot">
            {statusMeta[row.status].label}
          </Badge>
        ),
      },
      {
        id: "date",
        header: "Date",
        accessor: (row) => row.date,
        cell: (row) => shortDate.format(row.date),
        numeric: true,
      },
      { id: "items", header: "Items", accessor: (row) => row.items, numeric: true, footer: "—" },
      {
        id: "total",
        header: "Total",
        accessor: (row) => row.total,
        cell: (row) => euro.format(row.total),
        numeric: true,
        footer: euro.format(tableOrders.reduce((sum, row) => sum + row.total, 0)),
      },
    ],
    [],
  );
  return (
    <div className="pg-stack-md">
      <div className="pg-inline-wrap">
        <ChipGroup aria-label="Table state">
          {(["data", "loading", "empty"] as const).map((value) => (
            <FilterChip
              key={value}
              pressed={state === value}
              onPressedChange={() => setState(value)}
            >
              {value[0]?.toUpperCase()}
              {value.slice(1)}
            </FilterChip>
          ))}
        </ChipGroup>
      </div>
      <Table
        caption="Recent orders"
        columns={columns}
        rows={state === "data" ? tableOrders : []}
        loading={state === "loading"}
        getRowId={(row) => row.id}
        getRowLabel={(row) => `order ${row.id}`}
        defaultSort={{ columnId: "date", direction: "descending" }}
        selectable
        maxHeight={360}
        bulkActions={(ids) => (
          <>
            <Button size="sm" variant="outline" startIcon={<Icon name="download" />}>
              Export {ids.length}
            </Button>
            <Button size="sm" variant="outline" startIcon={<Icon name="mail" />}>
              Send reminders
            </Button>
          </>
        )}
        selectionSummary={(ids) =>
          euro.format(
            tableOrders
              .filter((row) => ids.includes(row.id))
              .reduce((sum, row) => sum + row.total, 0),
          )
        }
        emptyState={
          <EmptyState
            size="sm"
            icon={<Icon name="box" />}
            title="No orders yet"
            description="Orders from every channel appear here."
          />
        }
      />
    </div>
  );
}

export function DataDisplay(): ReactElement {
  return (
    <div className="pg-page">
      <header className="pg-hero">
        <h1>Data display</h1>
        <p className="pg-text-md pg-muted">
          Cards, badges, avatars, KPIs, meters, lists, timelines, empty and loading states, and a
          semantic table. Status is always told in words or shape as well as colour.
        </p>
      </header>
      <Section
        index={1}
        description="Four elevation levels from the tokens, header, body and footer parts, cards with media, and clickable cards that are real links or toggle buttons."
      >
        <CardsDemo />
      </Section>
      <Section
        index={2}
        description="Badges in every status colour, soft and solid, with a dot or icon. Filter chips toggle with aria-pressed; removable chips close with their button or Delete."
      >
        <BadgesDemo />
      </Section>
      <Section
        index={3}
        description="Six sizes, initials as the fallback for missing or broken images, presence told in the accessible name, and groups that collapse into “+N”."
      >
        <AvatarsDemo />
      </Section>
      <Section
        index={4}
        description="Value, label, a trend with arrow, sign and words, and a plain SVG sparkline described for screen readers. Loading, empty and error states keep the layout."
      >
        <StatsDemo />
      </Section>
      <Section
        index={5}
        description="Meters measure a known range and turn warning and danger at their thresholds. Progress is determinate, indeterminate (static under reduced motion) or split into steps."
      >
        <MetersDemo />
      </Section>
      <Section
        index={6}
        description="Facts as term–value pairs with copy buttons, an activity feed with changes, empty states that say what to do, and skeletons that appear after 300ms."
      >
        <DetailsDemo />
      </Section>
      <Section
        index={7}
        description="Text, Heading, Link, Code and Separator take their sizes, tones and weights from the type tokens."
      >
        <TypographyDemo />
      </Section>
      <Section
        index={8}
        description="A semantic table: sortable headers with aria-sort, Shift-click ranges, a bulk bar, right-aligned tabular numbers, a sticky header and footer, and empty and loading states."
      >
        <TableDemo />
      </Section>
    </div>
  );
}
