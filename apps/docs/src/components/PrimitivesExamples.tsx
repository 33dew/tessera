import {
  addDays,
  addMonths,
  type CalendarDate,
  CollectionProvider,
  createCollection,
  DismissableLayer,
  daysBetween,
  FocusScope,
  type FuzzyMatch,
  formatDate,
  formatShortcut,
  fuzzyMatch,
  getIsoWeekNumber,
  getPageItems,
  matchesShortcut,
  Presence,
  parseISODate,
  RovingFocus,
  Slot,
  today,
  toISODate,
  useCollectionItem,
  useCollectionItems,
  useControllableState,
  useId,
  useTypeahead,
  useVirtualList,
} from "@tesseraui/core";
import { Button, Field, Kbd, TextField } from "@tesseraui/react";
import {
  type ComponentProps,
  type ReactElement,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";

function Demo({ children, column = false }: { children: ReactNode; column?: boolean }) {
  return (
    <div className="ts-demo not-content" data-column={column ? "" : undefined}>
      {children}
    </div>
  );
}

interface DisclosureProps {
  title: string;
  children: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

function Disclosure({ title, children, open, defaultOpen = false, onOpenChange }: DisclosureProps) {
  const [isOpen, setOpen] = useControllableState({
    value: open,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });
  const contentId = useId(undefined, "disclosure");
  return (
    <div className="docs-disclosure">
      <Button
        variant="ghost"
        aria-expanded={isOpen}
        aria-controls={contentId}
        onClick={() => setOpen((current) => !current)}
      >
        {isOpen ? "▾" : "▸"} {title}
      </Button>
      <div id={contentId} hidden={!isOpen}>
        {children}
      </div>
    </div>
  );
}

export function ControllableStateExample(): ReactElement {
  const [open, setOpen] = useState(true);
  return (
    <Demo column>
      <Disclosure title="Niekontrolowany" defaultOpen>
        Stan trzyma komponent; <code>defaultOpen</code> ustawia go tylko na starcie.
      </Disclosure>
      <Disclosure title="Kontrolowany" open={open} onOpenChange={setOpen}>
        Stan trzyma rodzic: <code>open={String(open)}</code>.
      </Disclosure>
      <Button size="sm" variant="outline" onClick={() => setOpen((current) => !current)}>
        Przełącz z zewnątrz
      </Button>
    </Demo>
  );
}

function Pill({
  asChild = false,
  className,
  ...props
}: ComponentProps<"button"> & { asChild?: boolean }) {
  const Component = asChild ? Slot : "button";
  return <Component className={["docs-pill", className].filter(Boolean).join(" ")} {...props} />;
}

export function SlotExample(): ReactElement {
  return (
    <Demo>
      <Pill type="button">Przycisk</Pill>
      <Pill asChild>
        <a href="#slot">Link z wyglądem przycisku</a>
      </Pill>
    </Demo>
  );
}

export function LayerExample(): ReactElement {
  const [open, setOpen] = useState(false);
  const titleId = useId(undefined, "layer");
  return (
    <Demo column>
      <div>
        <Button variant="outline" aria-expanded={open} onClick={() => setOpen(true)}>
          Otwórz panel
        </Button>
      </div>
      <Presence present={open}>
        <DismissableLayer
          className="docs-layer"
          data-state={open ? "open" : "closed"}
          role="dialog"
          aria-labelledby={titleId}
          onDismiss={() => setOpen(false)}
        >
          <FocusScope trapped loop className="docs-layer-body">
            <strong id={titleId}>Panel z pułapką fokusu</strong>
            <span>Tab krąży w środku, Escape albo klik obok zamyka, fokus wraca na przycisk.</span>
            <Field label="Nazwa">
              <TextField defaultValue="Raport miesięczny" />
            </Field>
            <Button size="sm" onClick={() => setOpen(false)}>
              Zamknij
            </Button>
          </FocusScope>
        </DismissableLayer>
      </Presence>
    </Demo>
  );
}

export function RovingFocusExample(): ReactElement {
  const [last, setLast] = useState("—");
  return (
    <Demo column>
      <RovingFocus.Root
        role="toolbar"
        aria-label="Formatowanie"
        orientation="horizontal"
        loop
        className="docs-toolbar"
      >
        {["Pogrubienie", "Kursywa", "Podkreślenie", "Link"].map((label) => (
          <RovingFocus.Item key={label} asChild focusable={label !== "Link"}>
            <button
              type="button"
              className="docs-pill"
              disabled={label === "Link"}
              onClick={() => setLast(label)}
            >
              {label}
            </button>
          </RovingFocus.Item>
        ))}
      </RovingFocus.Root>
      <span>Ostatnio: {last}</span>
    </Demo>
  );
}

const Countries = createCollection<{ label: string }>("Countries");
const countries = ["Austria", "Czechy", "Dania", "Finlandia", "Norwegia", "Polska", "Portugalia"];

function CountryOption({ label, selected }: { label: string; selected: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useCollectionItem(Countries, ref, { label });
  return (
    // biome-ignore lint/a11y/useFocusableInteractive: options of an aria-activedescendant listbox are not focusable, the listbox is
    <div ref={ref} role="option" aria-selected={selected} id={`docs-country-${label}`}>
      {label}
    </div>
  );
}

function CountryListbox() {
  const items = useCollectionItems(Countries);
  const [selected, setSelected] = useState(0);
  const onTypeahead = useTypeahead({
    getTexts: () => items.map((item) => item.data.label),
    getCurrentIndex: () => selected,
    onMatch: setSelected,
  });
  const current = items[selected]?.data.label ?? countries[0];
  return (
    <div
      role="listbox"
      tabIndex={0}
      aria-label="Kraj"
      aria-activedescendant={`docs-country-${current}`}
      className="docs-listbox"
      onKeyDown={(event) => {
        if (event.key === "ArrowDown")
          setSelected((index) => Math.min(index + 1, items.length - 1));
        else if (event.key === "ArrowUp") setSelected((index) => Math.max(index - 1, 0));
        else return onTypeahead(event);
        event.preventDefault();
      }}
    >
      {countries.map((label) => (
        <CountryOption key={label} label={label} selected={label === current} />
      ))}
    </div>
  );
}

export function CollectionExample(): ReactElement {
  return (
    <Demo column>
      <CollectionProvider collection={Countries}>
        <CountryListbox />
      </CollectionProvider>
      <span>Ustaw fokus na liście i wpisz „p”, potem jeszcze raz „p”, albo „fi”.</span>
    </Demo>
  );
}

const commands = [
  "Utwórz fakturę",
  "Wyślij przypomnienie",
  "Eksportuj zamówienia do CSV",
  "Przejdź do ustawień",
  "Zaproś osobę do zespołu",
  "Zmień motyw na ciemny",
];

function Highlight({ text, match }: { text: string; match: FuzzyMatch }) {
  const parts: ReactNode[] = [];
  let cursor = 0;
  for (const [start, end] of match.ranges) {
    parts.push(text.slice(cursor, start), <mark key={start}>{text.slice(start, end)}</mark>);
    cursor = end;
  }
  parts.push(text.slice(cursor));
  return <>{parts}</>;
}

export function FuzzyExample(): ReactElement {
  const [query, setQuery] = useState("eks");
  const results = commands
    .map((text) => ({ text, match: fuzzyMatch(text, query) }))
    .filter((result): result is { text: string; match: FuzzyMatch } => result.match !== null)
    .sort((a, b) => b.match.score - a.match.score);
  return (
    <Demo column>
      <Field label="Szukaj polecenia">
        <TextField value={query} onValueChange={setQuery} />
      </Field>
      <ol className="docs-results" aria-live="polite">
        {results.map(({ text, match }) => (
          <li key={text}>
            <Highlight text={text} match={match} /> <small>{match.score}</small>
          </li>
        ))}
      </ol>
    </Demo>
  );
}

export function VirtualListExample(): ReactElement {
  const list = useVirtualList({ count: 10_000, itemSize: 32 });
  return (
    <Demo column>
      <section
        ref={list.scrollRef}
        className="docs-virtual"
        aria-label="10 000 wierszy"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: the scroll container must be reachable with the keyboard
        tabIndex={0}
      >
        <ul style={{ position: "relative", height: list.totalSize, margin: 0, padding: 0 }}>
          {list.items.map((item) => (
            <li
              key={item.index}
              className="docs-virtual-row"
              style={{ position: "absolute", insetInline: 0, top: item.start, height: item.size }}
            >
              Wiersz {item.index + 1}
            </li>
          ))}
        </ul>
      </section>
      <div>
        <Button size="sm" variant="outline" onClick={() => list.scrollToIndex(4_999, "center")}>
          Przewiń do 5000
        </Button>{" "}
        <span>W DOM: {list.items.length} wierszy</span>
      </div>
    </Demo>
  );
}

export function ShortcutExample(): ReactElement {
  const [pressed, setPressed] = useState(0);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (matchesShortcut(event, "mod+shift+u")) {
        event.preventDefault();
        setPressed((count) => count + 1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
  return (
    <Demo column>
      {["mod+k", "mod+shift+u", "g i", "alt+enter"].map((shortcut) => (
        <div key={shortcut} className="docs-shortcut">
          <code>{shortcut}</code>
          <span>
            {formatShortcut(shortcut).map((chord, index) => (
              <span key={chord.join("+") + String(index)}>
                {chord.map((key) => (
                  <Kbd key={key}>{key}</Kbd>
                ))}
              </span>
            ))}
          </span>
        </div>
      ))}
      <span role="status">
        Naciśnij {formatShortcut("mod+shift+u")[0]?.join(" ")}: {pressed}×
      </span>
    </Demo>
  );
}

export function DateUtilsExample(): ReactElement {
  const [text, setText] = useState("2026-12-07");
  const [now, setNow] = useState<CalendarDate | null>(null);
  useEffect(() => setNow(today()), []);
  const date = parseISODate(text);
  return (
    <Demo column>
      <Field label="Data ISO" error={date ? undefined : "Wpisz datę jako RRRR-MM-DD"}>
        <TextField value={text} onValueChange={setText} />
      </Field>
      {date ? (
        <dl className="docs-facts">
          <dt>Po polsku</dt>
          <dd>{formatDate(date, "pl-PL", { dateStyle: "full" })}</dd>
          <dt>+30 dni</dt>
          <dd>{toISODate(addDays(date, 30))}</dd>
          <dt>+1 miesiąc</dt>
          <dd>{toISODate(addMonths(date, 1))}</dd>
          <dt>Tydzień ISO</dt>
          <dd>{getIsoWeekNumber(date)}</dd>
          <dt>Dni od dziś</dt>
          <dd>{now ? daysBetween(now, date) : "…"}</dd>
        </dl>
      ) : null}
    </Demo>
  );
}

export function PageItemsExample(): ReactElement {
  const [page, setPage] = useState(7);
  const items = getPageItems({ page, pageCount: 65 });
  return (
    <Demo column>
      <nav aria-label="Strony" className="docs-pages">
        {items.map((item) =>
          item.type === "page" ? (
            <Button
              key={item.page}
              size="sm"
              variant={item.page === page ? "primary" : "ghost"}
              aria-current={item.page === page ? "page" : undefined}
              onClick={() => setPage(item.page)}
            >
              {item.page}
            </Button>
          ) : (
            <span key={item.position} aria-hidden="true">
              …
            </span>
          ),
        )}
      </nav>
    </Demo>
  );
}
