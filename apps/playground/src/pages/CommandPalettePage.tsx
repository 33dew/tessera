import { Button, CommandPalette, type CommandPaletteItem, Kbd } from "@tesseraui/react";
import { type ReactElement, type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "../components/Icon.tsx";
import { euro, makeOrders, statusMeta } from "./orders-data.ts";

const sections = ["Commands", "Server results"] as const;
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
  const id = `cp-section-${index}`;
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

const people = [
  ["Maja Kowalska", "Finance lead"],
  ["Jonas Berg", "Warehouse Ops"],
  ["Priya Nair", "Customer success"],
  ["Olaf Sørensen", "Sales"],
  ["Ana Martel", "Billing"],
] as const;

function useCommands(onRun: (text: string) => void): CommandPaletteItem[] {
  return useMemo(() => {
    const run = (text: string) => () => onRun(text);
    const orders = makeOrders(40, 7).slice(0, 12);
    return [
      {
        id: "nav-invoices",
        group: "Navigation",
        label: "Invoices",
        description: "Go to page",
        icon: <Icon name="receipt" />,
        shortcut: "g i",
        onSelect: run("Opened Invoices"),
      },
      {
        id: "nav-inventory",
        group: "Navigation",
        label: "Inventory",
        description: "Go to page",
        icon: <Icon name="box" />,
        shortcut: "g n",
        onSelect: run("Opened Inventory"),
      },
      {
        id: "nav-orders",
        group: "Navigation",
        label: "Orders",
        description: "Go to page",
        icon: <Icon name="list" />,
        shortcut: "g o",
        onSelect: run("Opened Orders"),
      },
      {
        id: "nav-customers",
        group: "Navigation",
        label: "Customers",
        description: "Go to page",
        icon: <Icon name="users" />,
        shortcut: "g c",
        onSelect: run("Opened Customers"),
      },
      {
        id: "nav-settings",
        group: "Navigation",
        label: "Settings",
        description: "Go to page",
        icon: <Icon name="settings" />,
        shortcut: "g s",
        onSelect: run("Opened Settings"),
      },
      {
        id: "nav-reports",
        group: "Navigation",
        label: "Reports",
        description: "Go to page",
        icon: <Icon name="chart" />,
        onSelect: run("Opened Reports"),
      },
      {
        id: "act-new-invoice",
        group: "Actions",
        label: "Create invoice",
        description: "Northwind Billing",
        icon: <Icon name="plus" />,
        shortcut: "mod+shift+i",
        keywords: ["new", "bill"],
        onSelect: run("Created an invoice"),
      },
      {
        id: "act-invite",
        group: "Actions",
        label: "Invite team member",
        icon: <Icon name="users" />,
        onSelect: run("Invited a team member"),
      },
      {
        id: "act-export",
        group: "Actions",
        label: "Export invoices as CSV",
        description: "Last 30 days",
        icon: <Icon name="download" />,
        keywords: ["download"],
        onSelect: run("Exported invoices"),
      },
      {
        id: "act-theme",
        group: "Actions",
        label: "Switch theme",
        icon: <Icon name="moon" />,
        shortcut: "mod+shift+l",
        keywords: ["dark", "light"],
        onSelect: run("Switched theme"),
      },
      {
        id: "act-archive",
        group: "Actions",
        label: "Archive paid invoices",
        icon: <Icon name="archive" />,
        disabled: true,
      },
      ...orders.map((order) => ({
        id: `order-${order.id}`,
        group: "Orders",
        label: order.id,
        description: `${order.customer} · ${euro.format(order.total)} · ${statusMeta[order.status].label}`,
        keywords: [order.customer],
        icon: <Icon name="file" />,
        onSelect: run(`Opened order ${order.id}`),
      })),
      ...people.map(([name, role]) => ({
        id: `person-${name}`,
        group: "People",
        label: name,
        description: role,
        icon: <Icon name="user" />,
        onSelect: run(`Opened ${name}`),
      })),
    ];
  }, [onRun]);
}

function CommandsDemo(): ReactElement {
  const [log, setLog] = useState<{ id: number; text: string }[]>([]);
  const nextId = useRef(0);
  const [recent, setRecent] = useState<string[]>(["act-new-invoice", "nav-orders"]);
  const onRun = useMemo(
    () => (text: string) => {
      nextId.current += 1;
      const entry = { id: nextId.current, text };
      setLog((current) => [entry, ...current].slice(0, 4));
    },
    [],
  );
  const items = useCommands(onRun);
  const [open, setOpen] = useState(false);
  return (
    <div className="pg-card pg-stack-md">
      <div className="pg-inline-wrap">
        <Button startIcon={<Icon name="search" />} onClick={() => setOpen(true)}>
          Search…
          <Kbd size="sm">⌘K</Kbd>
        </Button>
        <span className="pg-muted pg-text-xs">
          Try “inv”, “crin”, “&gt;” for actions, “#” for orders or “@” for people. Press G then I to
          open Invoices without the palette.
        </span>
      </div>
      <CommandPalette
        items={items}
        open={open}
        onOpenChange={setOpen}
        recent={recent}
        groups={["Navigation", "Actions", "Orders", "People"]}
        scopes={{ ">": "Actions", "#": "Orders", "@": "People" }}
        onSelect={(item) =>
          setRecent((current) => [item.id, ...current.filter((id) => id !== item.id)].slice(0, 5))
        }
        renderEmpty={(search) => (
          <Button variant="ghost" size="sm" startIcon={<Icon name="help" />}>
            Search the docs for “{search}”
          </Button>
        )}
      />
      <div className="pg-stack-tight" role="log" aria-label="Command log">
        {log.length === 0 ? (
          <span className="pg-muted pg-text-xs">No commands run yet</span>
        ) : (
          log.map((entry, index) => (
            <span key={entry.id} className={index === 0 ? "pg-strong" : "pg-muted"}>
              {entry.text}
            </span>
          ))
        )}
      </div>
    </div>
  );
}

const customers = makeOrders(600, 11);

function ServerDemo(): ReactElement {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<CommandPaletteItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const request = useRef(0);
  useEffect(() => {
    const id = ++request.current;
    const query = search.trim().toLowerCase();
    if (query === "") {
      setResults([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const timer = setTimeout(() => {
      if (id !== request.current) return;
      const matches = customers
        .filter(
          (order) =>
            order.customer.toLowerCase().includes(query) || String(order.id).includes(query),
        )
        .slice(0, 8)
        .map((order) => ({
          id: String(order.id),
          group: "Orders",
          label: `${order.id} · ${order.customer}`,
          description: `${euro.format(order.total)} · ${statusMeta[order.status].label}`,
          icon: <Icon name="file" />,
        }));
      setResults(matches);
      setLoading(false);
    }, 450);
    return () => clearTimeout(timer);
  }, [search]);
  return (
    <div className="pg-card pg-stack-md">
      <div className="pg-inline-wrap">
        <Button
          variant="secondary"
          startIcon={<Icon name="search" />}
          onClick={() => setOpen(true)}
        >
          Find an order
        </Button>
        <span className="pg-muted pg-text-xs" role="status">
          {picked === null
            ? "Results come from a fake API with 450 ms latency"
            : `Picked ${picked}`}
        </span>
      </div>
      <CommandPalette
        items={results}
        open={open}
        onOpenChange={setOpen}
        hotkey={null}
        filter={false}
        search={search}
        onSearchChange={setSearch}
        loading={loading}
        onSelect={(item) => setPicked(item.label)}
        labels={{ placeholder: "Search orders by number or customer…" }}
      />
    </div>
  );
}

export function CommandPalettePage(): ReactElement {
  return (
    <div className="pg-page">
      <header className="pg-hero">
        <h1>CommandPalette</h1>
        <p className="pg-text-md pg-muted">
          ⌘K from anywhere. One combobox over grouped results ranked by prefix, word start and fuzzy
          matches, recent items first, scoped prefixes, Tab to cycle groups and shortcuts that work
          without opening it.
        </p>
      </header>
      <Section
        index={1}
        description="↑↓ move, ↵ runs, ⌘↵ runs in a new tab, Tab and Shift+Tab limit the results to one group, Esc closes. Matched letters are underlined; at most five results per group."
      >
        <CommandsDemo />
      </Section>
      <Section
        index={2}
        description="Controlled search with filtering turned off: the app fetches results, the palette shows a spinner and keeps the last results while loading."
      >
        <ServerDemo />
      </Section>
    </div>
  );
}
