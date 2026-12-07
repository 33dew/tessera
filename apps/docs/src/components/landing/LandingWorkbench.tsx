import {
  addDays,
  type CalendarDate,
  type DateRange,
  endOfMonth,
  today as getToday,
  startOfMonth,
  toISODate,
} from "@tesseraui/core";
import {
  Badge,
  ButtonGroup,
  CommandPalette,
  type CommandPaletteItem,
  DataGrid,
  type DataGridColumn,
  Kbd,
  RangeCalendar,
} from "@tesseraui/react";
import type { DensityName, ThemeName } from "@tesseraui/tokens";
import { type ReactElement, useMemo, useState } from "react";

interface Order {
  id: string;
  client: string;
  status: "paid" | "shipped" | "pending" | "returned";
  amount: number;
  date: string;
}

const clients = [
  "Bergmann Logistik",
  "Majewski Transport",
  "Malmö Frakt",
  "Café Zürich",
  "Nordwind Sp. z o.o.",
  "Studio Kowalska",
];

const statuses: Order["status"][] = ["paid", "shipped", "pending", "paid", "returned", "shipped"];

const statusLabel: Record<Order["status"], string> = {
  paid: "Opłacone",
  shipped: "Wysłane",
  pending: "Oczekuje",
  returned: "Zwrot",
};

const statusTone = {
  paid: "success",
  shipped: "info",
  pending: "warning",
  returned: "danger",
} as const;

const money = new Intl.NumberFormat("pl-PL", { style: "currency", currency: "PLN" });
const count = new Intl.NumberFormat("pl-PL");
const shortDate = new Intl.DateTimeFormat("pl-PL", { day: "numeric", month: "short" });

function createOrders(total: number): Order[] {
  const start = Date.UTC(2026, 11, 7);
  return Array.from({ length: total }, (_, index) => ({
    id: `ZAM-${String(10482 + index).padStart(6, "0")}`,
    client: clients[(index * 7) % clients.length] ?? "",
    status: statuses[(index * 5) % statuses.length] ?? "paid",
    amount: ((index * 7919) % 480000) / 100 + 24,
    date: new Date(start - (index % 365) * 86_400_000).toISOString().slice(0, 10),
  }));
}

const columns: DataGridColumn<Order>[] = [
  { id: "id", header: "Zamówienie", accessor: (row) => row.id, rowHeader: true, width: 140 },
  { id: "client", header: "Klient", accessor: (row) => row.client, width: 200 },
  {
    id: "status",
    header: "Status",
    accessor: (row) => row.status,
    type: "enum",
    width: 130,
    cell: ({ row }) => <Badge tone={statusTone[row.status]}>{statusLabel[row.status]}</Badge>,
  },
  {
    id: "amount",
    header: "Kwota",
    accessor: (row) => row.amount,
    type: "number",
    width: 130,
    format: (value) => money.format(value as number),
  },
  {
    id: "date",
    header: "Data",
    accessor: (row) => row.date,
    width: 110,
    format: (value) => shortDate.format(new Date(`${value as string}T00:00:00`)),
  },
];

const gridLabels = {
  search: "Szukaj",
  searchPlaceholder: "Szukaj zamówień",
  selected: (value: string) => `Zaznaczono: ${value}`,
  selectAll: (value: string) => `Zaznacz wszystkie ${value}`,
  clearSelection: "Wyczyść zaznaczenie (Esc)",
  selectPage: "Zaznacz wiersze na tej stronie",
  selectAllRows: "Zaznacz wszystkie wiersze",
  selectRow: (label: string) => `Zaznacz ${label}`,
  rowCount: (shown: string, total: string, filtered: boolean) =>
    filtered ? (
      <>
        Wiersze: <strong>{shown}</strong> z {total}
      </>
    ) : (
      <>
        Wiersze: <strong>{shown}</strong>
      </>
    ),
  visibleRange: (first: string, last: string) => `widoczne ${first}–${last}`,
  ascending: "rosnąco",
  descending: "malejąco",
  sortedBy: (parts: string) => `Sortowanie: ${parts}`,
  thenBy: "potem",
  unsorted: "Bez sortowania",
  sortLevel: (level: number) => `poziom sortowania ${level}`,
  empty: "Brak wierszy",
  emptyFiltered: "Żaden wiersz nie pasuje do filtrów",
  emptyFilteredDescription: "Zmień wyszukiwanie albo usuń filtr.",
  clearFilters: "Wyczyść filtry",
};

interface Preset {
  id: string;
  label: string;
  range: DateRange;
}

function createPresets(today: CalendarDate): Preset[] {
  return [
    { id: "today", label: "Dziś", range: { start: today, end: today } },
    { id: "7", label: "Ostatnie 7 dni", range: { start: addDays(today, -6), end: today } },
    { id: "30", label: "Ostatnie 30 dni", range: { start: addDays(today, -29), end: today } },
    {
      id: "month",
      label: "Ten miesiąc",
      range: { start: startOfMonth(today), end: endOfMonth(today) },
    },
  ];
}

const calendarLabels = {
  previousMonth: "Poprzedni miesiąc",
  nextMonth: "Następny miesiąc",
  previousYear: "Poprzedni rok",
  nextYear: "Następny rok",
  chooseMonth: "Wybierz miesiąc i rok",
  selectEndDate: "Wybierz datę końcową",
};

const rangeFormat = new Intl.DateTimeFormat("pl-PL", { day: "numeric", month: "short" });

function formatRange(range: DateRange | null): string {
  if (!range) return "Wybierz dwa dni w kalendarzu";
  const toDate = (date: CalendarDate) => new Date(`${toISODate(date)}T00:00:00`);
  const days =
    Math.round((toDate(range.end).getTime() - toDate(range.start).getTime()) / 86_400_000) + 1;
  const label = days === 1 ? "1 dzień" : `${days} dni`;
  return `${rangeFormat.format(toDate(range.start))} – ${rangeFormat.format(toDate(range.end))} · ${label}`;
}

function sameRange(a: DateRange | null, b: DateRange): boolean {
  return (
    a !== null && toISODate(a.start) === toISODate(b.start) && toISODate(a.end) === toISODate(b.end)
  );
}

const paletteLabels = {
  title: "Paleta poleceń",
  placeholder: "Wpisz polecenie albo szukaj…",
  results: "Wyniki",
  defaultGroup: "Polecenia",
  recent: "Ostatnie",
  noResults: (search: string) => `Brak poleceń dla „${search}”`,
  noResultsHint: "Spróbuj innego słowa.",
  navigate: "wybierz",
  open: "uruchom",
  filterByGroup: "filtr grupy",
  resultCount: (value: number) => `Wyniki: ${value}`,
  scopedTo: (group: string) => `Tylko ${group}`,
};

export function LandingWorkbench(): ReactElement {
  const [theme, setTheme] = useState<ThemeName>(() =>
    document.documentElement.dataset.theme === "dark" ? "dark" : "light",
  );
  const [density, setDensity] = useState<DensityName>("default");
  const presets = useMemo(() => createPresets(getToday()), []);
  const [range, setRange] = useState<DateRange | null>(presets[2]?.range ?? null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [lastCommand, setLastCommand] = useState("");
  const orders = useMemo(() => createOrders(100_000), []);

  const commands: CommandPaletteItem[] = [
    { id: "orders", group: "Nawigacja", label: "Przejdź do zamówień", shortcut: "g z" },
    { id: "clients", group: "Nawigacja", label: "Przejdź do klientów", shortcut: "g k" },
    { id: "new", group: "Akcje", label: "Nowe zamówienie", shortcut: "mod+shift+n" },
    { id: "export", group: "Akcje", label: "Eksportuj widok do CSV" },
    { id: "density", group: "Widok", label: "Przełącz gęstość", keywords: ["compact", "gęsto"] },
    { id: "theme", group: "Widok", label: "Przełącz motyw", keywords: ["ciemny", "jasny"] },
  ];

  return (
    <div className="lp-wb">
      <div className="lp-wb-bar">
        <span className="lp-live">
          <span className="lp-live-dot" aria-hidden="true" />
          Na żywo
        </span>
        <span className="lp-wb-note">
          Prawdziwe komponenty Tessery. Sortuj, zaznaczaj, wybieraj daty, uruchom polecenie.
        </span>
        <div className="lp-wb-controls">
          <div className="lp-wb-field">
            <span className="lp-wb-label" id="lp-wb-theme">
              Motyw
            </span>
            <ButtonGroup
              size="sm"
              aria-labelledby="lp-wb-theme"
              value={theme}
              onValueChange={(value) => setTheme(value as ThemeName)}
            >
              <ButtonGroup.Item value="light">Jasny</ButtonGroup.Item>
              <ButtonGroup.Item value="dark">Ciemny</ButtonGroup.Item>
            </ButtonGroup>
          </div>
          <div className="lp-wb-field">
            <span className="lp-wb-label" id="lp-wb-density">
              Gęstość
            </span>
            <ButtonGroup
              size="sm"
              aria-labelledby="lp-wb-density"
              value={density}
              onValueChange={(value) => setDensity(value as DensityName)}
            >
              <ButtonGroup.Item value="compact">Compact</ButtonGroup.Item>
              <ButtonGroup.Item value="default">Default</ButtonGroup.Item>
              <ButtonGroup.Item value="comfortable">Comfortable</ButtonGroup.Item>
            </ButtonGroup>
          </div>
        </div>
      </div>
      <div className="lp-wb-attr" aria-hidden="true">
        <span className="tk-p">&lt;</span>
        <span className="tk-t">div</span> <span className="tk-a">data-theme</span>
        <span className="tk-p">=</span>
        <span className="tk-s">"{theme}"</span> <span className="tk-a">data-density</span>
        <span className="tk-p">=</span>
        <span className="tk-s">"{density}"</span>
        <span className="tk-p">&gt;</span>
      </div>
      <div className="lp-wb-stage docs-stage" data-theme={theme} data-density={density}>
        <div className="lp-wb-grid">
          <div className="lp-wb-table">
            <DataGrid
              aria-label="Zamówienia"
              columns={columns}
              rows={orders}
              getRowId={(row) => row.id}
              selectable
              height={432}
              locale="pl-PL"
              defaultSort={[{ columnId: "amount", direction: "descending" }]}
              labels={gridLabels}
            />
          </div>
          <div className="lp-wb-side">
            <section className="lp-panel" aria-labelledby="lp-range-title">
              <div className="lp-panel-head">
                <h3 id="lp-range-title" className="lp-panel-title">
                  Okres raportu
                </h3>
                <span className="lp-panel-meta" role="status">
                  {formatRange(range)}
                </span>
              </div>
              <div className="lp-range">
                <fieldset className="lp-presets">
                  <legend className="sr-only">Gotowe zakresy</legend>
                  {presets.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      className="lp-preset"
                      aria-pressed={sameRange(range, preset.range)}
                      onClick={() => setRange(preset.range)}
                    >
                      {preset.label}
                    </button>
                  ))}
                </fieldset>
                <RangeCalendar
                  locale="pl-PL"
                  labels={calendarLabels}
                  value={range}
                  onValueChange={setRange}
                />
              </div>
            </section>
            <section className="lp-panel lp-command" aria-labelledby="lp-command-title">
              <div className="lp-panel-head">
                <h3 id="lp-command-title" className="lp-panel-title">
                  Paleta poleceń
                </h3>
                <span className="lp-panel-meta" role="status">
                  {lastCommand ? `Uruchomiono: ${lastCommand}` : "Fuzzy search, grupy, skróty"}
                </span>
              </div>
              <button
                type="button"
                className="lp-command-trigger"
                onClick={() => setPaletteOpen(true)}
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4" />
                </svg>
                <span>Przejdź do…</span>
                <Kbd size="sm">Otwórz</Kbd>
              </button>
              <CommandPalette
                items={commands}
                open={paletteOpen}
                onOpenChange={setPaletteOpen}
                hotkey={null}
                recent={["new"]}
                labels={paletteLabels}
                onSelect={(item) => {
                  setLastCommand(item.label);
                  if (item.id === "density") {
                    setDensity((value) => (value === "compact" ? "default" : "compact"));
                  }
                  if (item.id === "theme")
                    setTheme((value) => (value === "dark" ? "light" : "dark"));
                }}
              />
            </section>
          </div>
        </div>
      </div>
      <div className="lp-wb-foot">
        <span>{count.format(orders.length)} wierszy z wirtualizacją: w DOM są tylko widoczne.</span>
      </div>
    </div>
  );
}
