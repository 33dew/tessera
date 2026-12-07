import { Button, TreeView, type TreeViewItem } from "@tesseraui/react";
import { type ReactElement, type ReactNode, useMemo, useState } from "react";
import { Icon } from "../components/Icon.tsx";
import "./tree-view.css";

const sections = ["Checkboxes and lazy loading", "Navigation", "Large tree"] as const;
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
  const id = `tv-section-${index}`;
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

interface FileData {
  size: number;
}

const kb = (size: number) =>
  size >= 1024 * 1024 ? `${(size / 1024 / 1024).toFixed(1)} MB` : `${Math.round(size / 1024)} KB`;

const file = (id: string, label: string, size: number): TreeViewItem<FileData> => ({
  id,
  label,
  meta: kb(size),
  data: { size },
});

const months = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

const quarter = (year: number, q: number): TreeViewItem<FileData> => ({
  id: `invoices/${year}/q${q}`,
  label: `Q${q}`,
  meta: "3",
  children: months
    .slice((q - 1) * 3, q * 3)
    .map((month, index) =>
      file(
        `invoices/${year}/q${q}/${month}`,
        `invoice-${month}-${year}.pdf`,
        180_000 + ((q * 7 + index * 13) % 40) * 1000,
      ),
    ),
});

const driveItems: TreeViewItem<FileData>[] = [
  {
    id: "drive",
    label: "Northwind Drive",
    children: [
      {
        id: "invoices",
        label: "Invoices",
        meta: "24",
        children: [2026, 2025].map((year) => ({
          id: `invoices/${year}`,
          label: String(year),
          meta: "12",
          children: [1, 2, 3, 4].map((q) => quarter(year, q)),
        })),
      },
      {
        id: "contracts",
        label: "Contracts",
        meta: "3",
        children: [
          file("contracts/bergmann", "contract-bergmann.pdf", 1_150_000),
          file("contracts/malmo", "contract-malmo-frakt.pdf", 940_000),
          file("contracts/porto", "contract-porto-vinhos.pdf", 1_020_000),
        ],
      },
      { id: "exports", label: "Exports", hasChildren: true },
      { id: "archive", label: "Archive 2019–2024", hasChildren: true },
      {
        id: "brand",
        label: "Brand",
        meta: "2",
        children: [
          file("brand/logo", "logo.svg", 24_000),
          file("brand/guidelines", "brand-guidelines.pdf", 4_400_000),
        ],
      },
    ],
  },
];

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function useDriveLoader(onLoaded: (id: string, children: TreeViewItem<FileData>[]) => void) {
  const [failArchive, setFailArchive] = useState(true);
  const load = async (item: TreeViewItem<FileData>): Promise<TreeViewItem<FileData>[]> => {
    await wait(900);
    if (item.id === "archive" && failArchive) {
      setFailArchive(false);
      throw new Error("Archive is offline");
    }
    const prefix = item.id === "archive" ? "archive" : "export";
    const children = Array.from({ length: 6 }, (_, index) =>
      file(`${item.id}/${index}`, `${prefix}-${2019 + index}.csv`, 60_000 + index * 37_000),
    );
    onLoaded(item.id, children);
    return children;
  };
  return load;
}

function collectFiles(
  items: readonly TreeViewItem<FileData>[],
  checked: ReadonlySet<string>,
  loaded: Readonly<Record<string, readonly TreeViewItem<FileData>[]>>,
) {
  let count = 0;
  let size = 0;
  const visit = (nodes: readonly TreeViewItem<FileData>[], inherited: boolean) => {
    for (const node of nodes) {
      const on = inherited || checked.has(node.id);
      const children = node.children ?? loaded[node.id];
      if (children) visit(children, on);
      else if (node.data && on) {
        count += 1;
        size += node.data.size;
      }
    }
  };
  visit(items, false);
  return { count, size };
}

function DriveDemo(): ReactElement {
  const [checked, setChecked] = useState<string[]>(["contracts", "invoices/2026/q3"]);
  const [loaded, setLoaded] = useState<Record<string, readonly TreeViewItem<FileData>[]>>({});
  const loadChildren = useDriveLoader((id, children) =>
    setLoaded((current) => ({ ...current, [id]: children })),
  );
  const { count, size } = collectFiles(driveItems, new Set(checked), loaded);
  return (
    <div className="pg-card pg-flush tv-card">
      <div className="tv-card-head">
        <span className="pg-strong">Export selection</span>
        <span className="pg-text-xs pg-muted">tri-state · lazy</span>
      </div>
      <TreeView
        aria-label="Northwind Drive"
        className="tv-tree"
        items={driveItems}
        checkable
        checked={checked}
        onCheckedChange={setChecked}
        defaultExpanded={["drive", "invoices", "invoices/2026"]}
        loadChildren={loadChildren}
      />
      <div className="tv-card-foot">
        <span className="pg-num">
          <strong className="pg-strong">{count} files</strong>
          <span className="pg-muted"> · {kb(size)}</span>
        </span>
        <Button
          size="sm"
          variant="primary"
          disabled={count === 0}
          startIcon={<Icon name="download" />}
        >
          Download .zip
        </Button>
      </div>
    </div>
  );
}

const projectItems: TreeViewItem[] = [
  {
    id: "projects",
    label: "Projects",
    children: [
      {
        id: "billing",
        label: "Northwind Billing",
        meta: "3",
        children: [
          {
            id: "billing/specs",
            label: "Specs",
            meta: "2",
            children: [
              { id: "billing/specs/api", label: "api-v2.md", meta: "18 KB" },
              { id: "billing/specs/invoices", label: "invoice-flow.md", meta: "9 KB" },
            ],
          },
          { id: "billing/contract", label: "contract-bergmann.pdf", meta: "1.1 MB" },
          { id: "billing/pricing", label: "pricing-2027.xlsx", meta: "88 KB" },
        ],
      },
      {
        id: "warehouse",
        label: "Warehouse Ops",
        meta: "3",
        children: [
          { id: "warehouse/routes", label: "pick-routes.csv", meta: "412 KB" },
          { id: "warehouse/shifts", label: "shift-plan-dec.pdf", meta: "240 KB" },
          {
            id: "warehouse/safety",
            label: "Safety",
            meta: "1",
            children: [
              { id: "warehouse/safety/checklist", label: "forklift-checklist.pdf", meta: "120 KB" },
            ],
          },
        ],
      },
      {
        id: "archive",
        label: "Archive",
        meta: "2019–2025",
        disabled: true,
        children: [{ id: "archive/2019", label: "2019" }],
      },
    ],
  },
  {
    id: "shared",
    label: "Shared with me",
    children: [{ id: "shared/roadmap", label: "roadmap-2027.pdf", meta: "2.4 MB" }],
  },
];

function NavigationDemo(): ReactElement {
  const [value, setValue] = useState<string[]>(["billing/pricing"]);
  const [opened, setOpened] = useState<string | null>(null);
  return (
    <div className="pg-card pg-flush tv-card">
      <div className="tv-card-head">
        <span className="pg-strong">Projects</span>
        <span className="pg-text-xs pg-muted">single selection</span>
      </div>
      <TreeView
        aria-label="Projects"
        className="tv-tree"
        items={projectItems}
        value={value}
        onValueChange={setValue}
        defaultExpanded={["projects", "billing", "warehouse"]}
        onAction={(item) => {
          if (item.children === undefined) setOpened(item.label);
        }}
      />
      <div className="tv-card-foot">
        <span className="pg-text-xs pg-muted" role="status">
          {opened === null ? "Enter or click opens a file" : `Opened ${opened}`}
        </span>
      </div>
    </div>
  );
}

function makeLargeTree(): { items: TreeViewItem[]; count: number } {
  let count = 0;
  const regions = ["North", "South", "East", "West", "Central"];
  const items = regions.map((region, r) => {
    count += 1;
    return {
      id: `r${r}`,
      label: `${region} region`,
      children: Array.from({ length: 40 }, (_, w) => {
        count += 1;
        return {
          id: `r${r}/w${w}`,
          label: `Warehouse ${region[0]}-${pad(w + 1)}`,
          children: Array.from({ length: 50 }, (_, s) => {
            count += 1;
            return {
              id: `r${r}/w${w}/s${s}`,
              label: `Shelf ${String.fromCharCode(65 + (s % 26))}${Math.floor(s / 26) + 1}`,
              meta: `${(s * 37 + w * 11) % 400} items`,
              children: Array.from({ length: 4 }, (_, b) => {
                count += 1;
                return { id: `r${r}/w${w}/s${s}/b${b}`, label: `Bin ${b + 1}` };
              }),
            };
          }),
        };
      }),
    };
  });
  return { items, count };
}

function LargeTreeDemo(): ReactElement {
  const { items, count } = useMemo(makeLargeTree, []);
  const [expanded, setExpanded] = useState<string[]>(["r0", "r0/w0", "r0/w1"]);
  const [value, setValue] = useState<string[]>([]);
  const allParents = useMemo(() => {
    const ids: string[] = [];
    const visit = (nodes: readonly TreeViewItem[]) => {
      for (const node of nodes) {
        if (node.children) {
          ids.push(node.id);
          visit(node.children);
        }
      }
    };
    visit(items);
    return ids;
  }, [items]);
  return (
    <div className="pg-card pg-flush tv-card">
      <div className="tv-card-head">
        <span className="pg-strong">Warehouses</span>
        <span className="pg-text-xs pg-muted">
          {count.toLocaleString("en")} nodes · multiple selection · {value.length} selected
        </span>
      </div>
      <div className="tv-toolbar">
        <Button size="sm" variant="secondary" onClick={() => setExpanded(allParents)}>
          Expand all
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setExpanded([])}>
          Collapse all
        </Button>
      </div>
      <TreeView
        aria-label="Warehouses"
        className="tv-tree tv-tree-large"
        items={items}
        selectionMode="multiple"
        value={value}
        onValueChange={setValue}
        expanded={expanded}
        onExpandedChange={setExpanded}
      />
    </div>
  );
}

export function TreeViewPage(): ReactElement {
  return (
    <div className="pg-page">
      <header className="pg-hero">
        <h1>TreeView</h1>
        <p className="pg-text-md pg-muted">
          The APG tree: arrows move, → and ← expand and collapse, * expands siblings, type-ahead
          jumps. Single or multiple selection, tri-state checkboxes, children loaded on first expand
          and virtual rendering for trees with tens of thousands of nodes.
        </p>
      </header>
      <Section
        index={1}
        description="Space toggles a checkbox; parents turn mixed, and a mixed parent checks everything below. Exports and Archive load on first expand; Archive fails once and offers Retry (→ or Enter retries from the keyboard)."
      >
        <div className="tv-grid">
          <DriveDemo />
        </div>
      </Section>
      <Section
        index={2}
        description="Focus is separate from selection: arrows move focus, Enter or Space selects, Enter opens files and toggles folders. Archive is disabled."
      >
        <div className="tv-grid">
          <NavigationDemo />
        </div>
      </Section>
      <Section
        index={3}
        description="50 205 nodes; only the rows in view are rendered. Shift+↑↓ extends the selection, Shift+click selects a range, Ctrl or ⌘ click toggles, Ctrl+A selects every visible node."
      >
        <LargeTreeDemo />
      </Section>
    </div>
  );
}
