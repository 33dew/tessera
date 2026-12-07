import {
  Button,
  CommandPalette,
  type CommandPaletteItem,
  type CommandPaletteLabels,
  TreeView,
  type TreeViewItem,
  type TreeViewLabels,
} from "@tesseraui/react";
import { type ReactElement, useState } from "react";

function Demo({ children }: { children: ReactElement | ReactElement[] }): ReactElement {
  return (
    <div className="ts-demo not-content" data-column="">
      {children}
    </div>
  );
}

const treeLabels: Partial<TreeViewLabels> = {
  loading: "Wczytywanie…",
  loadError: "Nie udało się wczytać",
  retry: "Ponów",
  empty: "Brak elementów",
  loadFailed: (label) => `Nie udało się wczytać zawartości: ${label}`,
};

const files: TreeViewItem[] = [
  {
    id: "invoices",
    label: "Faktury",
    meta: "6",
    children: [
      {
        id: "2026",
        label: "2026",
        children: [
          { id: "2026-q1", label: "faktury-q1.pdf", meta: "1,2 MB" },
          { id: "2026-q2", label: "faktury-q2.pdf", meta: "980 KB" },
          { id: "2026-q3", label: "faktury-q3.pdf", meta: "1,4 MB" },
        ],
      },
      {
        id: "2025",
        label: "2025",
        children: [
          { id: "2025-q3", label: "faktury-q3.pdf", meta: "1,1 MB" },
          { id: "2025-q4", label: "faktury-q4.pdf", meta: "1,3 MB" },
          { id: "2025-summary", label: "podsumowanie.xlsx", meta: "88 KB" },
        ],
      },
    ],
  },
  {
    id: "contracts",
    label: "Umowy",
    children: [
      { id: "bergmann", label: "bergmann-logistik.pdf", meta: "420 KB" },
      { id: "malmo", label: "malmo-frakt.pdf", meta: "380 KB" },
    ],
  },
  { id: "exports", label: "Eksporty", hasChildren: true },
  { id: "readme", label: "czytaj-mnie.md", meta: "2 KB" },
];

const loadExports = (item: TreeViewItem): Promise<TreeViewItem[]> =>
  new Promise((resolve) =>
    setTimeout(
      () =>
        resolve(
          Array.from({ length: 4 }, (_, index) => ({
            id: `${item.id}/${index}`,
            label: `eksport-${2022 + index}.csv`,
            meta: `${120 + index * 40} KB`,
          })),
        ),
      600,
    ),
  );

export function TreeViewExample(): ReactElement {
  const [checked, setChecked] = useState<string[]>(["2026-q3"]);
  return (
    <Demo>
      <TreeView
        aria-label="Dysk firmowy"
        items={files}
        checkable
        checked={checked}
        onCheckedChange={setChecked}
        defaultExpanded={["invoices", "2026"]}
        loadChildren={loadExports}
        labels={treeLabels}
        style={{ blockSize: 320 }}
      />
      <p>Zaznaczone: {checked.length === 0 ? "nic" : checked.join(", ")}</p>
    </Demo>
  );
}

const paletteLabels: Partial<CommandPaletteLabels> = {
  title: "Paleta poleceń",
  placeholder: "Szukaj poleceń, stron i rekordów…",
  results: "Wyniki",
  defaultGroup: "Polecenia",
  recent: "Ostatnie",
  loading: "Szukam…",
  noResults: (search) => `Brak wyników dla „${search}”`,
  noResultsHint: "Spróbuj innego słowa albo usuń prefiks grupy.",
  navigate: "wybór",
  open: "otwórz",
  filterByGroup: "filtr grupy",
  resultCount: (count) => `Wyniki: ${count}`,
  scopedTo: (group) => `Tylko ${group}`,
};

export function CommandPaletteExample(): ReactElement {
  const [open, setOpen] = useState(false);
  const [log, setLog] = useState("Nic jeszcze nie uruchomiono");
  const items: CommandPaletteItem[] = [
    { id: "invoices", group: "Nawigacja", label: "Faktury", shortcut: "g f" },
    { id: "customers", group: "Nawigacja", label: "Klienci", shortcut: "g k" },
    { id: "settings", group: "Nawigacja", label: "Ustawienia", keywords: ["konto", "profil"] },
    {
      id: "new-invoice",
      group: "Akcje",
      label: "Nowa faktura",
      description: "Bergmann Logistik",
      shortcut: "mod+shift+i",
    },
    { id: "export", group: "Akcje", label: "Eksportuj faktury do CSV" },
    { id: "archive", group: "Akcje", label: "Archiwizuj opłacone", disabled: true },
    { id: "maja", group: "Osoby", label: "Maja Kowalska", keywords: ["księgowość"] },
    { id: "jan", group: "Osoby", label: "Jan Nowak" },
  ];
  return (
    <Demo>
      <div>
        <Button variant="outline" onClick={() => setOpen(true)}>
          Otwórz paletę
        </Button>
      </div>
      <CommandPalette
        items={items}
        open={open}
        onOpenChange={setOpen}
        hotkey={null}
        recent={["new-invoice"]}
        scopes={{ ">": "Akcje", "@": "Osoby" }}
        onSelect={(item, { newTab }) => setLog(`${item.label}${newTab ? " (nowa karta)" : ""}`)}
        labels={paletteLabels}
      />
      <p role="status">Ostatnie polecenie: {log}</p>
    </Demo>
  );
}
