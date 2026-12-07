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
  DataGrid,
  type DataGridColumn,
  DescriptionList,
  EmptyState,
  FilterChip,
  Heading,
  Link,
  Meter,
  Progress,
  Separator,
  Skeleton,
  SkeletonGroup,
  Sparkline,
  Stat,
  Table,
  type TableColumn,
  Text,
  Timeline,
} from "@tesseraui/react";
import { type ReactElement, type ReactNode, useState } from "react";

function Demo({
  children,
  column = false,
}: {
  children: ReactNode;
  column?: boolean;
}): ReactElement {
  return (
    <div className="ts-demo not-content" data-column={column ? "" : undefined}>
      {children}
    </div>
  );
}

interface Invoice {
  id: string;
  customer: string;
  status: "Paid" | "Overdue" | "Draft";
  amount: number;
}

const statusTone = { Paid: "success", Overdue: "warning", Draft: "neutral" } as const;
const customers = ["Bergmann Logistik", "Majewski Transport", "Malmö Frakt", "Café Zürich"];
const invoices: Invoice[] = Array.from({ length: 240 }, (_, index) => ({
  id: `INV-${String(412 + index).padStart(4, "0")}`,
  customer: customers[index % customers.length] ?? "",
  status: (["Paid", "Overdue", "Paid", "Draft"] as const)[index % 4] ?? "Paid",
  amount: ((index * 7919) % 9000) + 120 + (index % 100) / 100,
}));
const euro = new Intl.NumberFormat("pl-PL", { style: "currency", currency: "EUR" });

export function CardExample(): ReactElement {
  return (
    <Demo>
      <Card.Root elevation={1} aria-labelledby="doc-card-title">
        <Card.Header>
          <Card.Title id="doc-card-title">Otwarte faktury</Card.Title>
          <Card.Description>Northwind Billing</Card.Description>
        </Card.Header>
        <Card.Body>
          <strong>€ 152 318,75</strong>
          <span>42 faktury, 6 po terminie</span>
        </Card.Body>
        <Card.Footer>Zaktualizowano 2 min temu</Card.Footer>
      </Card.Root>
      <ActionCard href="#faktury" title="Faktury" description="42 otwarte" />
    </Demo>
  );
}

export function BadgeExample(): ReactElement {
  const [filters, setFilters] = useState(["Status: Opłacone", "Kraj: Polska"]);
  return (
    <Demo column>
      <ChipGroup aria-label="Statusy">
        <Badge tone="success">Opłacona</Badge>
        <Badge tone="warning" variant="solid">
          Po terminie
        </Badge>
        <Badge tone="info" variant="dot">
          Zaplanowana
        </Badge>
        <Badge tone="danger" icon>
          Błąd
        </Badge>
      </ChipGroup>
      <ChipGroup aria-label="Filtr statusu">
        <FilterChip count={104}>Do zapłaty</FilterChip>
        <FilterChip count={214} defaultPressed>
          Opłacone
        </FilterChip>
      </ChipGroup>
      <ChipGroup aria-label="Aktywne filtry">
        {filters.map((filter) => (
          <Chip
            key={filter}
            removeLabel={`Usuń filtr ${filter}`}
            onRemove={() => setFilters((current) => current.filter((item) => item !== filter))}
          >
            {filter}
          </Chip>
        ))}
      </ChipGroup>
    </Demo>
  );
}

export function AvatarExample(): ReactElement {
  return (
    <Demo>
      <Avatar name="Ola Nowak" status="online" />
      <Avatar name="Jonas Weber" src="/brak.png" status="away" />
      <Avatar />
      <AvatarGroup aria-label="Członkowie projektu: 7 osób" max={3}>
        {[
          "Maja Kowalczyk",
          "Ola Nowak",
          "Jonas Weber",
          "Priya Shah",
          "Lea Fischer",
          "Erik Lund",
        ].map((name) => (
          <Avatar key={name} name={name} />
        ))}
      </AvatarGroup>
    </Demo>
  );
}

export function StatExample(): ReactElement {
  return (
    <Demo>
      <Stat
        label="Przychód"
        period="lis 2026"
        value="€ 482 910"
        trend={{ direction: "up", value: "+12,4%", note: "vs październik" }}
        chart={
          <Sparkline
            data={[12, 13, 12.5, 14, 15, 14.6, 16, 17.2, 18, 19.5, 21]}
            label="Przychód dzienny w listopadzie, rośnie z 12 do 21 tys. euro"
          />
        }
        labels={{
          direction: { up: "Wzrost", down: "Spadek", flat: "Bez zmian" },
          sentiment: { positive: "dobrze", negative: "źle", warning: "uwaga", neutral: "" },
        }}
      />
    </Demo>
  );
}

export function MeterExample(): ReactElement {
  return (
    <Demo column>
      <Meter
        label="Miejsce na dysku"
        value={43}
        max={50}
        warningAt={40}
        dangerAt={47.5}
        valueLabel="43 GB z 50 GB"
        valueText="43 z 50 gigabajtów, ostrzeżenie"
        status="Powyżej 80% · eksport zatrzyma się przy 100%"
        locale="pl"
      />
      <Progress label="Wysyłanie raport-q3.zip" value={64} valueLabel="64% · 9 s" />
      <Progress label="Przygotowanie eksportu" />
      <Progress
        label="Konfiguracja"
        steps={5}
        value={3}
        formatStep={(step, steps) => `Krok ${step} z ${steps}`}
      />
    </Demo>
  );
}

export function DetailsExample(): ReactElement {
  return (
    <Demo column>
      <DescriptionList
        items={[
          { term: "Klient", description: "Bergmann Logistik GmbH" },
          { term: "NIP UE", description: "DE 298 471 556", mono: true, copyValue: "DE298471556" },
          { term: "Limit kredytowy", description: "€ 25 000,00", numeric: true },
        ]}
        copyLabel={(term) => `Kopiuj ${term}`}
      />
      <Timeline aria-label="Historia zamówienia">
        <Timeline.Item
          tone="success"
          time="wczoraj"
          dateTime="2026-12-05T16:20"
          content={<Timeline.Change from="Oczekuje" to="Opłacone" separatorLabel="zmieniono na" />}
        >
          <strong>Płatność</strong> zaksięgowana
        </Timeline.Item>
        <Timeline.Item time="18 lis" dateTime="2026-11-18T09:42">
          Zamówienie złożone przez <strong>Web</strong>
        </Timeline.Item>
      </Timeline>
    </Demo>
  );
}

export function EmptyStateExample(): ReactElement {
  return (
    <Demo column>
      <EmptyState
        title="Brak faktur"
        description="Faktury utworzone lub zaimportowane ze Stripe pojawią się tutaj."
        actions={<Button variant="primary">Utwórz fakturę</Button>}
      />
      <SkeletonGroup label="Wczytywanie klienta" delay={300}>
        <Skeleton shape="circle" width={40} />
        <Skeleton width="60%" />
        <Skeleton width="40%" />
      </SkeletonGroup>
    </Demo>
  );
}

const tableColumns: TableColumn<Invoice>[] = [
  { id: "id", header: "Faktura", accessor: (row) => row.id, rowHeader: true },
  { id: "customer", header: "Klient", accessor: (row) => row.customer },
  {
    id: "status",
    header: "Status",
    accessor: (row) => row.status,
    cell: (row) => <Badge tone={statusTone[row.status]}>{row.status}</Badge>,
  },
  {
    id: "amount",
    header: "Kwota",
    accessor: (row) => row.amount,
    cell: (row) => euro.format(row.amount),
    numeric: true,
  },
];

export function TableExample(): ReactElement {
  return (
    <Demo column>
      <Table
        caption="Faktury"
        columns={tableColumns}
        rows={invoices.slice(0, 6)}
        getRowId={(row) => row.id}
        selectable
        maxHeight={280}
        labels={{
          selectAll: "Zaznacz wszystkie",
          selectRow: (label) => `Zaznacz ${label}`,
          selected: (count) => `Zaznaczono: ${count}`,
          clearSelection: "Wyczyść zaznaczenie",
        }}
        bulkActions={(ids) => <span>Akcje dla {ids.length}</span>}
      />
    </Demo>
  );
}

const gridColumns: DataGridColumn<Invoice>[] = [
  { id: "id", header: "Faktura", accessor: (row) => row.id, rowHeader: true, width: 120 },
  { id: "customer", header: "Klient", accessor: (row) => row.customer, width: 200 },
  {
    id: "status",
    header: "Status",
    accessor: (row) => row.status,
    type: "enum",
    width: 130,
    cell: ({ row }) => <Badge tone={statusTone[row.status]}>{row.status}</Badge>,
  },
  {
    id: "amount",
    header: "Kwota",
    accessor: (row) => row.amount,
    type: "number",
    width: 140,
    format: (value) => euro.format(value as number),
  },
];

export function DataGridExample(): ReactElement {
  return (
    <Demo column>
      <DataGrid
        aria-label="Faktury"
        columns={gridColumns}
        rows={invoices}
        getRowId={(row) => row.id}
        selectable
        height={320}
        locale="pl-PL"
        defaultSort={[{ columnId: "amount", direction: "descending" }]}
      />
    </Demo>
  );
}

const statusLabel = { Paid: "Opłacona", Overdue: "Zaległa", Draft: "Szkic" } as const;

const proColumns: DataGridColumn<Invoice>[] = [
  {
    id: "id",
    header: "Faktura",
    accessor: (row) => row.id,
    rowHeader: true,
    width: 120,
    pinned: "start",
  },
  {
    id: "customer",
    header: "Klient",
    accessor: (row) => row.customer,
    width: 200,
    editable: true,
    validate: (value) => (String(value).trim() === "" ? "Podaj klienta." : null),
    aggregate: "distinct",
  },
  {
    id: "status",
    header: "Status",
    accessor: (row) => row.status,
    type: "enum",
    width: 130,
    options: Object.entries(statusLabel).map(([value, label]) => ({ value, label })),
    editable: true,
    groupLabel: ({ value }) => {
      const status = value as Invoice["status"];
      return <Badge tone={statusTone[status]}>{statusLabel[status]}</Badge>;
    },
    cell: ({ row }) => <Badge tone={statusTone[row.status]}>{statusLabel[row.status]}</Badge>,
  },
  {
    id: "amount",
    header: "Kwota",
    accessor: (row) => row.amount,
    type: "number",
    width: 140,
    editable: true,
    validate: (value) =>
      typeof value === "number" && value < 0 ? "Kwota nie może być ujemna." : null,
    aggregate: "sum",
    format: (value) => euro.format(value as number),
  },
];

export function DataGridProExample(): ReactElement {
  const [rows, setRows] = useState(invoices);
  return (
    <Demo column>
      <DataGrid
        aria-label="Faktury według statusu"
        columns={proColumns}
        rows={rows}
        getRowId={(row) => row.id}
        height={360}
        locale="pl-PL"
        defaultGrouping={["status"]}
        columnsMenu
        exportable={{ filename: "faktury.csv" }}
        labels={{ groupCount: (count) => `faktury: ${count}`, summary: "Wszystkie" }}
        onCellEditCommit={({ rowId, columnId, value }) =>
          setRows((current) =>
            current.map((row) => (row.id === rowId ? { ...row, [columnId]: value } : row)),
          )
        }
      />
    </Demo>
  );
}

export function TypographyExample(): ReactElement {
  return (
    <Demo column>
      <Heading level={3} size="xl">
        Zamówienie #10471
      </Heading>
      <Text as="p" tone="muted">
        Złożone <Text numeric>18 lis 2026</Text> przez <Code>erp-sync</Code>.
      </Text>
      <Text size="2xs" tone="faint">
        Status płatności
      </Text>
      <Text tone="success" weight="semibold">
        Opłacone
      </Text>
      <Separator />
      <span>
        <Link href="#typografia">Zasady realizacji</Link> ·{" "}
        <Link href="https://example.com" external externalLabel="(otwiera nową kartę)">
          Portal przewoźnika
        </Link>{" "}
        ·{" "}
        <Link href="#typografia" variant="muted">
          Historia zmian
        </Link>
      </span>
    </Demo>
  );
}
