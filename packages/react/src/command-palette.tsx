"use client";

import {
  formatShortcut,
  fuzzyMatch,
  isApplePlatform,
  matchesChord,
  matchesShortcut,
  parseShortcut,
  type ShortcutKeyEvent,
  useControllableState,
  useId,
  useIsomorphicLayoutEffect,
  VisuallyHidden,
} from "@tesseraui/core";
import {
  Fragment,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { flag } from "./internal/cx.ts";
import { DialogContentBase, DialogRoot } from "./internal/dialog.tsx";
import { Icon } from "./internal/icons.tsx";
import { Kbd } from "./kbd.tsx";
import { Spinner } from "./spinner.tsx";

const toIdPart = (text: string): string =>
  text.replace(/[^\w-]/g, (char) => `_${char.codePointAt(0)?.toString(16) ?? ""}`);

/** A command or result in a {@link CommandPalette}. */
export interface CommandPaletteItem {
  /** Unique across all items. */
  id: string;
  /** Searched and shown; matched letters are highlighted. */
  label: string;
  /** Group heading. Items without one go to `labels.defaultGroup`. */
  group?: string;
  /** Extra words that find the item without being shown, such as synonyms. */
  keywords?: readonly string[];
  /** Secondary text after the label. */
  description?: string;
  icon?: ReactNode;
  /**
   * Shortcut shown on the right and, with `globalShortcuts`, run from anywhere while the palette
   * is closed: `mod+shift+i`, or a sequence such as `g i`. `mod` is ⌘ on Apple and Ctrl elsewhere.
   */
  shortcut?: string;
  disabled?: boolean;
  /** Runs the command. `newTab` is true for ⌘↵ or Ctrl+↵. */
  onSelect?: (details: { newTab: boolean }) => void;
}

/** Texts of the palette, for translation. */
export interface CommandPaletteLabels {
  title: string;
  placeholder: string;
  results: string;
  defaultGroup: string;
  recent: string;
  loading: string;
  noResults: (search: string) => string;
  noResultsHint: string;
  navigate: string;
  open: string;
  filterByGroup: string;
  /** Name of the key that closes the palette, shown at the end of the search field. */
  closeKey: string;
  resultCount: (count: number) => string;
  scopedTo: (group: string) => string;
}

export const defaultCommandPaletteLabels: CommandPaletteLabels = {
  title: "Command palette",
  placeholder: "Search commands, pages and records…",
  results: "Results",
  defaultGroup: "Commands",
  recent: "Recent",
  loading: "Loading results…",
  noResults: (search) => `No results for “${search}”`,
  noResultsHint: "Try a different word, or check the spelling.",
  navigate: "navigate",
  open: "open",
  filterByGroup: "filter by group",
  closeKey: "esc",
  resultCount: (count) => `${count} ${count === 1 ? "result" : "results"}`,
  scopedTo: (group) => `Only ${group}`,
};

export interface CommandPaletteProps {
  items: readonly CommandPaletteItem[];
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Toggles the palette from anywhere. Defaults to `mod+k`; `null` turns it off. */
  hotkey?: string | null;
  /** Run item shortcuts from anywhere while the palette is closed. Defaults to true. */
  globalShortcuts?: boolean;
  /** Controlled search text, for loading results from a server. */
  search?: string;
  defaultSearch?: string;
  onSearchChange?: (search: string) => void;
  /** Rank and filter `items` by the search. Turn off when the server already did. Defaults to true. */
  filter?: boolean;
  /** Results are loading; shows a spinner and sets `aria-busy`. */
  loading?: boolean;
  /** IDs shown first, before typing, and boosted while searching. */
  recent?: readonly string[];
  /** Order of the groups before typing. Others follow in order of appearance. */
  groups?: readonly string[];
  /** Results per group. Defaults to 5. */
  maxPerGroup?: number;
  /** Prefixes that limit the search to one group, such as `{ ">": "Actions", "@": "People" }`. */
  scopes?: Readonly<Record<string, string>>;
  /** Called for every run command, after the item's own `onSelect`. */
  onSelect?: (item: CommandPaletteItem, details: { newTab: boolean }) => void;
  /** Close after running a command. Defaults to true. */
  closeOnSelect?: boolean;
  /** Extra content under the empty state, such as links to the docs or support. */
  renderEmpty?: (search: string) => ReactNode;
  labels?: Partial<CommandPaletteLabels>;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

interface Result {
  item: CommandPaletteItem;
  group: string;
  score: number;
  ranges: [number, number][];
}

interface ResultGroup {
  name: string;
  results: Result[];
}

function isEditable(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  if (tag === "TEXTAREA" || tag === "SELECT") return true;
  if (tag !== "INPUT") return false;
  const type = (target as HTMLInputElement).type;
  return !["checkbox", "radio", "button", "submit", "reset", "range", "color", "file"].includes(
    type,
  );
}

function copyKey(event: ShortcutKeyEvent): ShortcutKeyEvent {
  return {
    key: event.key,
    code: event.code,
    ctrlKey: event.ctrlKey,
    metaKey: event.metaKey,
    altKey: event.altKey,
    shiftKey: event.shiftKey,
  };
}

function Highlight({
  text,
  ranges,
}: {
  text: string;
  ranges: readonly [number, number][];
}): ReactNode {
  if (ranges.length === 0) return text;
  const parts: ReactNode[] = [];
  let last = 0;
  for (const [start, end] of ranges) {
    if (start > last) parts.push(text.slice(last, start));
    parts.push(
      <mark key={start} className="ts-command-match">
        {text.slice(start, end)}
      </mark>,
    );
    last = end;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

/** Renders a shortcut as keys, using ⌘⇧ symbols on Apple platforms and words elsewhere. */
function ShortcutKeys({ shortcut, apple }: { shortcut: string; apple: boolean }): ReactElement {
  const chords = formatShortcut(shortcut, apple);
  return (
    <span className="ts-command-keys" aria-hidden="true">
      {chords.map((keys, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: the chords of a sequence keep their order and may repeat
        <Fragment key={`${index}-${keys.join("+")}`}>
          {keys.map((key) => (
            <Kbd key={key} size="sm">
              {key}
            </Kbd>
          ))}
        </Fragment>
      ))}
    </span>
  );
}

/**
 * A ⌘K search over commands, pages and records: one combobox over grouped results, ranked by exact
 * prefix, then word start, then fuzzy matches, with recent items first. ↑↓ move, ↵ runs, Tab
 * limits to one group, and item shortcuts work from anywhere. Built on the modal dialog.
 */
export function CommandPalette({
  items,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  hotkey = "mod+k",
  globalShortcuts = true,
  search: searchProp,
  defaultSearch = "",
  onSearchChange,
  filter = true,
  loading = false,
  recent = [],
  groups: groupOrder = [],
  maxPerGroup = 5,
  scopes = {},
  onSelect,
  closeOnSelect = true,
  renderEmpty,
  labels: labelsProp,
  className,
  ref,
}: CommandPaletteProps): ReactElement {
  const labels = { ...defaultCommandPaletteLabels, ...labelsProp };
  const [open, setOpen] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });
  const [search, setSearch] = useControllableState({
    value: searchProp,
    defaultValue: defaultSearch,
    onChange: onSearchChange,
  });
  const [apple, setApple] = useState(false);
  useEffect(() => setApple(isApplePlatform()), []);

  const itemsRef = useRef(items);
  itemsRef.current = items;
  const openRef = useRef(open);
  openRef.current = open;
  const runItem = (item: CommandPaletteItem, newTab: boolean) => {
    item.onSelect?.({ newTab });
    onSelect?.(item, { newTab });
    if (closeOnSelect) setOpen(false);
  };
  const runRef = useRef(runItem);
  runRef.current = runItem;

  useEffect(() => {
    const sequence: ShortcutKeyEvent[] = [];
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing) return;
      if (hotkey !== null && matchesShortcut(event, hotkey)) {
        event.preventDefault();
        setOpen(!openRef.current);
        return;
      }
      if (!globalShortcuts || openRef.current || isEditable(event.target)) return;
      if (["Shift", "Control", "Alt", "Meta"].includes(event.key)) return;
      sequence.push(copyKey(event));
      if (sequence.length > 4) sequence.shift();
      clearTimeout(timer);
      timer = setTimeout(() => {
        sequence.length = 0;
      }, 1000);
      for (const item of itemsRef.current) {
        if (item.shortcut === undefined || item.disabled) continue;
        const chords = parseShortcut(item.shortcut);
        if (chords.length === 0 || chords.length > sequence.length) continue;
        const tail = sequence.slice(-chords.length);
        if (
          chords.every(
            (chord, index) => tail[index] !== undefined && matchesChord(tail[index], chord),
          )
        ) {
          event.preventDefault();
          sequence.length = 0;
          runRef.current(item, false);
          return;
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      clearTimeout(timer);
    };
  }, [hotkey, globalShortcuts, setOpen]);

  return (
    <DialogRoot component="CommandPalette" open={open} onOpenChange={setOpen}>
      <DialogContentBase
        component="CommandPalette"
        role="dialog"
        kind="command"
        baseClassName="ts-command"
        className={className}
        aria-label={labels.title}
        aria-labelledby={undefined}
        initialFocus={(panel) => panel.querySelector<HTMLElement>(".ts-command-input")}
        onCloseAutoFocus={() => {
          if (searchProp === undefined) setSearch("");
        }}
        ref={ref}
      >
        <CommandPaletteBody
          items={items}
          search={search}
          setSearch={setSearch}
          filter={filter}
          loading={loading}
          recent={recent}
          groupOrder={groupOrder}
          maxPerGroup={maxPerGroup}
          scopes={scopes}
          labels={labels}
          apple={apple}
          renderEmpty={renderEmpty}
          onRun={runItem}
        />
      </DialogContentBase>
    </DialogRoot>
  );
}

interface BodyProps {
  items: readonly CommandPaletteItem[];
  search: string;
  setSearch: (search: string) => void;
  filter: boolean;
  loading: boolean;
  recent: readonly string[];
  groupOrder: readonly string[];
  maxPerGroup: number;
  scopes: Readonly<Record<string, string>>;
  labels: CommandPaletteLabels;
  apple: boolean;
  renderEmpty: ((search: string) => ReactNode) | undefined;
  onRun: (item: CommandPaletteItem, newTab: boolean) => void;
}

function CommandPaletteBody({
  items,
  search,
  setSearch,
  filter,
  loading,
  recent,
  groupOrder,
  maxPerGroup,
  scopes,
  labels,
  apple,
  renderEmpty,
  onRun,
}: BodyProps): ReactElement {
  const baseId = useId(undefined, "ts-command");
  const listId = `${baseId}-list`;
  const [activeGroup, setActiveGroup] = useState<string | null>(null);
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const [scrollTarget, setScrollTarget] = useState(false);
  const listRef = useRef<HTMLDivElement | null>(null);

  const scopePrefix = Object.keys(scopes).find((prefix) => search.startsWith(prefix));
  const scopeGroup = scopePrefix === undefined ? null : (scopes[scopePrefix] ?? null);
  const query = (scopePrefix === undefined ? search : search.slice(scopePrefix.length)).trim();
  const groupFilter = scopeGroup ?? activeGroup;

  const allGroups = useMemo(() => {
    const names: string[] = [...groupOrder];
    for (const item of items) {
      const name = item.group ?? labels.defaultGroup;
      if (!names.includes(name)) names.push(name);
    }
    return names;
  }, [items, groupOrder, labels.defaultGroup]);

  const resultGroups = useMemo<ResultGroup[]>(() => {
    const recentRank = new Map(recent.map((id, index) => [id, index]));
    const byGroup = new Map<string, Result[]>();
    const add = (group: string, result: Result) => {
      const list = byGroup.get(group);
      if (list) list.push(result);
      else byGroup.set(group, [result]);
    };
    if (query === "" && groupFilter === null) {
      const recentItems = items
        .filter((item) => recentRank.has(item.id))
        .sort((a, b) => (recentRank.get(a.id) ?? 0) - (recentRank.get(b.id) ?? 0));
      for (const item of recentItems)
        add(labels.recent, { item, group: labels.recent, score: 0, ranges: [] });
      for (const item of items) {
        if (recentRank.has(item.id)) continue;
        const group = item.group ?? labels.defaultGroup;
        add(group, { item, group, score: 0, ranges: [] });
      }
      const order = [labels.recent, ...allGroups];
      return order
        .filter((name) => byGroup.has(name))
        .map((name) => ({ name, results: (byGroup.get(name) ?? []).slice(0, maxPerGroup) }));
    }
    for (const item of items) {
      const group = item.group ?? labels.defaultGroup;
      if (groupFilter !== null && group !== groupFilter) continue;
      if (!filter || query === "") {
        add(group, { item, group, score: 0, ranges: [] });
        continue;
      }
      const match = fuzzyMatch(item.label, query);
      let score = match?.score ?? -1;
      let ranges = match?.ranges ?? [];
      for (const keyword of item.keywords ?? []) {
        const keywordMatch = fuzzyMatch(keyword, query);
        if (keywordMatch !== null && keywordMatch.score - 100 > score) {
          score = keywordMatch.score - 100;
          ranges = [];
        }
      }
      if (score < 0) continue;
      const rank = recentRank.get(item.id);
      if (rank !== undefined) score += 150 - Math.min(rank, 10) * 5;
      add(group, { item, group, score, ranges });
    }
    const result: ResultGroup[] = [];
    for (const [name, list] of byGroup) {
      if (filter && query !== "") list.sort((a, b) => b.score - a.score);
      result.push({ name, results: groupFilter === null ? list.slice(0, maxPerGroup) : list });
    }
    if (filter && query !== "") {
      result.sort((a, b) => (b.results[0]?.score ?? 0) - (a.results[0]?.score ?? 0));
    } else {
      result.sort((a, b) => allGroups.indexOf(a.name) - allGroups.indexOf(b.name));
    }
    return result;
  }, [
    items,
    recent,
    query,
    groupFilter,
    filter,
    maxPerGroup,
    allGroups,
    labels.recent,
    labels.defaultGroup,
  ]);

  const flat = useMemo(() => resultGroups.flatMap((group) => group.results), [resultGroups]);
  const enabled = flat.filter((result) => !result.item.disabled);
  const optionId = (result: Result) =>
    `${baseId}-${toIdPart(result.group)}-${toIdPart(result.item.id)}`;
  const current = enabled.find((result) => optionId(result) === highlighted) ?? enabled[0] ?? null;
  const currentId = current === null ? null : optionId(current);

  useIsomorphicLayoutEffect(() => {
    if (!scrollTarget || currentId === null) return;
    setScrollTarget(false);
    const element = listRef.current?.ownerDocument.getElementById(currentId);
    element?.scrollIntoView?.({ block: "nearest" });
  }, [scrollTarget, currentId]);

  const [announced, setAnnounced] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => {
      setAnnounced(
        loading
          ? labels.loading
          : flat.length === 0 && search !== ""
            ? labels.noResults(search)
            : labels.resultCount(flat.length),
      );
    }, 400);
    return () => clearTimeout(timer);
  }, [flat.length, loading, search, labels]);

  const move = (step: number) => {
    if (enabled.length === 0) return;
    const index = current === null ? -1 : enabled.indexOf(current);
    const next = enabled[(index + step + enabled.length) % enabled.length];
    if (next) {
      setHighlighted(optionId(next));
      setScrollTarget(true);
    }
  };

  const cycleGroup = (step: 1 | -1) => {
    if (scopeGroup !== null) return;
    const names = allGroups.filter((name) =>
      items.some((item) => (item.group ?? labels.defaultGroup) === name),
    );
    const cycle: (string | null)[] = [null, ...names];
    const index = Math.max(0, cycle.indexOf(activeGroup));
    setActiveGroup(cycle[(index + step + cycle.length) % cycle.length] ?? null);
    setHighlighted(null);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        move(1);
        return;
      case "ArrowUp":
        event.preventDefault();
        move(-1);
        return;
      case "Home":
      case "End":
        if (!event.ctrlKey) return;
        event.preventDefault();
        if (enabled.length > 0) {
          const target = event.key === "Home" ? enabled[0] : enabled[enabled.length - 1];
          if (target) setHighlighted(optionId(target));
          setScrollTarget(true);
        }
        return;
      case "PageDown":
        event.preventDefault();
        move(5);
        return;
      case "PageUp":
        event.preventDefault();
        move(-5);
        return;
      case "Tab":
        event.preventDefault();
        cycleGroup(event.shiftKey ? -1 : 1);
        return;
      case "Backspace":
        if (search === "" && activeGroup !== null) {
          event.preventDefault();
          setActiveGroup(null);
        }
        return;
      case "Enter":
        event.preventDefault();
        if (current !== null) onRun(current.item, event.metaKey || event.ctrlKey);
        return;
    }
  };

  const empty = flat.length === 0;

  return (
    <>
      <div className="ts-command-search">
        <Icon name="search" className="ts-icon ts-command-search-icon" />
        {groupFilter === null ? null : (
          <span className="ts-command-scope" data-scoped={flag(scopeGroup !== null)}>
            {groupFilter}
          </span>
        )}
        <input
          className="ts-command-input"
          role="combobox"
          aria-label={labels.placeholder}
          aria-expanded="true"
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={currentId ?? undefined}
          aria-describedby={groupFilter === null ? undefined : `${baseId}-scope`}
          placeholder={labels.placeholder}
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setHighlighted(null);
            listRef.current?.scrollTo?.({ top: 0 });
          }}
          onKeyDown={handleKeyDown}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
        />
        {groupFilter === null ? null : (
          <VisuallyHidden id={`${baseId}-scope`}>{labels.scopedTo(groupFilter)}</VisuallyHidden>
        )}
        {loading ? <Spinner className="ts-command-spinner" /> : null}
        <Kbd size="sm" className="ts-command-esc">
          {labels.closeKey}
        </Kbd>
      </div>
      <div
        ref={listRef}
        id={listId}
        role="listbox"
        aria-label={labels.results}
        aria-busy={loading || undefined}
        className="ts-command-list"
        data-empty={flag(empty)}
      >
        {resultGroups.map((group) => {
          const headingId = `${baseId}-group-${toIdPart(group.name)}`;
          return (
            // biome-ignore lint/a11y/useSemanticElements: role="group" is how a listbox groups options; a fieldset is not allowed in a listbox
            <div
              key={group.name}
              role="group"
              aria-labelledby={headingId}
              className="ts-command-group"
            >
              <div id={headingId} role="presentation" className="ts-command-group-label">
                {group.name}
              </div>
              {group.results.map((result) => {
                const id = optionId(result);
                const active = id === currentId;
                return (
                  // biome-ignore lint/a11y/useFocusableInteractive: options stay unfocused; focus remains in the combobox, which points at them through aria-activedescendant
                  // biome-ignore lint/a11y/useKeyWithClickEvents: the combobox handles the keyboard for its options
                  <div
                    key={id}
                    id={id}
                    role="option"
                    aria-selected={active}
                    aria-disabled={result.item.disabled || undefined}
                    className="ts-command-item"
                    data-highlighted={flag(active)}
                    data-disabled={flag(result.item.disabled)}
                    onPointerMove={() => {
                      if (!result.item.disabled && !active) setHighlighted(id);
                    }}
                    onPointerDown={(event) => event.preventDefault()}
                    onClick={(event) => {
                      if (!result.item.disabled) onRun(result.item, event.metaKey || event.ctrlKey);
                    }}
                  >
                    <span className="ts-command-item-icon" aria-hidden="true">
                      {result.item.icon ?? <Icon name="command" />}
                    </span>
                    <span className="ts-command-item-text">
                      <span className="ts-command-item-label">
                        <Highlight text={result.item.label} ranges={result.ranges} />
                      </span>
                      {result.item.description ? (
                        <span className="ts-command-item-description">
                          {result.item.description}
                        </span>
                      ) : null}
                    </span>
                    {result.item.shortcut ? (
                      <ShortcutKeys shortcut={result.item.shortcut} apple={apple} />
                    ) : null}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
      {empty && !loading ? (
        <div className="ts-command-empty">
          {search === "" ? null : (
            <>
              <span className="ts-command-empty-title">{labels.noResults(search)}</span>
              <span className="ts-command-empty-hint">{labels.noResultsHint}</span>
            </>
          )}
          {renderEmpty?.(search)}
        </div>
      ) : null}
      <div className="ts-command-footer">
        <span className="ts-command-hint">
          <Kbd size="sm">↑</Kbd>
          <Kbd size="sm">↓</Kbd>
          {labels.navigate}
        </span>
        <span className="ts-command-hint">
          <Kbd size="sm">↵</Kbd>
          {labels.open}
        </span>
        <span className="ts-command-hint">
          <Kbd size="sm">tab</Kbd>
          {labels.filterByGroup}
        </span>
        <span className="ts-command-count">
          {loading ? labels.loading : labels.resultCount(flat.length)}
        </span>
      </div>
      <VisuallyHidden role="status">{announced}</VisuallyHidden>
    </>
  );
}
