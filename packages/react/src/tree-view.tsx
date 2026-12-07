"use client";

import {
  type FlatTreeNode,
  flattenTree,
  getTreeCheckStates,
  type TreeCheckState,
  toggleTreeChecked,
  useComposedRefs,
  useControllableState,
  useId,
  useIsomorphicLayoutEffect,
  useTypeahead,
  useVirtualList,
  VisuallyHidden,
} from "@tesseraui/core";
import {
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { cx, flag } from "./internal/cx.ts";
import { Icon } from "./internal/icons.tsx";
import { Spinner } from "./spinner.tsx";

/** A node of a {@link TreeView}. */
export interface TreeViewItem<T = unknown> {
  /** Unique across the whole tree. */
  id: string;
  /** Text for type-ahead and the default rendering. */
  label: string;
  children?: readonly TreeViewItem<T>[];
  /** The node has children that `loadChildren` fetches on first expand. */
  hasChildren?: boolean;
  disabled?: boolean;
  /** Replaces the default folder or file icon. */
  icon?: ReactNode;
  /** Secondary text at the end of the row, such as a size or a count. */
  meta?: ReactNode;
  /** Anything the app needs back in callbacks. */
  data?: T;
}

/** What a custom row rendering knows about its node. */
export interface TreeViewItemState {
  level: number;
  expandable: boolean;
  expanded: boolean;
  selected: boolean;
  checked: TreeCheckState;
  focused: boolean;
  loading: boolean;
  disabled: boolean;
}

/** Texts of the tree, for translation. */
export interface TreeViewLabels {
  loading: string;
  loadError: string;
  retry: string;
  empty: string;
  loadFailed: (label: string) => string;
}

export const defaultTreeViewLabels: TreeViewLabels = {
  loading: "Loading…",
  loadError: "Couldn’t load",
  retry: "Retry",
  empty: "Nothing here",
  loadFailed: (label) => `Couldn’t load the contents of ${label}`,
};

export type TreeViewSelectionMode = "none" | "single" | "multiple";

export interface TreeViewProps<T = unknown>
  extends Omit<
    HTMLAttributes<HTMLDivElement>,
    "defaultValue" | "defaultChecked" | "children" | "onChange"
  > {
  items: readonly TreeViewItem<T>[];
  /**
   * How rows are selected: `single` picks one with click, Enter or Space; `multiple` adds Ctrl or
   * ⌘ click, Shift ranges, Shift+↑↓ and Ctrl+A. Defaults to `single`, or `none` with checkboxes.
   */
  selectionMode?: TreeViewSelectionMode;
  /** Controlled selected IDs. */
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (value: string[]) => void;
  /** Controlled expanded IDs. */
  expanded?: readonly string[];
  defaultExpanded?: readonly string[];
  onExpandedChange?: (expanded: string[]) => void;
  /** Show tri-state checkboxes: parents follow their children, Space toggles. */
  checkable?: boolean;
  /** Controlled checked IDs. Changes report every checked node, parents included. */
  checked?: readonly string[];
  defaultChecked?: readonly string[];
  onCheckedChange?: (checked: string[]) => void;
  /** Loads the children of a node with `hasChildren` the first time it expands. */
  loadChildren?: (item: TreeViewItem<T>) => Promise<readonly TreeViewItem<T>[]>;
  /** Called on Enter or click, for opening a file or navigating. */
  onAction?: (item: TreeViewItem<T>) => void;
  /** Replaces the label and meta of a row; the chevron, checkbox and icon stay. */
  renderItem?: (item: TreeViewItem<T>, state: TreeViewItemState) => ReactNode;
  /** Disable the whole tree. */
  disabled?: boolean;
  labels?: Partial<TreeViewLabels>;
  ref?: Ref<HTMLDivElement>;
}

type LoadState<T> =
  | { status: "loading" }
  | { status: "error"; error: unknown }
  | { status: "loaded"; children: readonly TreeViewItem<T>[] };

type Row<T> =
  | { kind: "item"; flat: FlatTreeNode<TreeViewItem<T>> }
  | { kind: "status"; parent: TreeViewItem<T>; level: number; status: "loading" | "error" };

function readPx(element: Element, property: string, fallback: number): number {
  const value = Number.parseFloat(getComputedStyle(element).getPropertyValue(property));
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

/**
 * A hierarchy of folders and files following the APG tree pattern: arrows move and expand, `*`
 * expands siblings, type-ahead jumps, rows select singly or in ranges, and optional tri-state
 * checkboxes cascade. Children can load lazily, and only the visible rows are rendered, so trees
 * with tens of thousands of nodes stay smooth. Give it a height to scroll.
 */
export function TreeView<T = unknown>({
  items,
  selectionMode: selectionModeProp,
  value: valueProp,
  defaultValue,
  onValueChange,
  expanded: expandedProp,
  defaultExpanded,
  onExpandedChange,
  checkable = false,
  checked: checkedProp,
  defaultChecked,
  onCheckedChange,
  loadChildren,
  onAction,
  renderItem,
  disabled = false,
  labels: labelsProp,
  className,
  style,
  onKeyDown,
  ref,
  ...props
}: TreeViewProps<T>): ReactElement {
  const labels = { ...defaultTreeViewLabels, ...labelsProp };
  const selectionMode = selectionModeProp ?? (checkable ? "none" : "single");
  const [value, setValue] = useControllableState<readonly string[]>({
    value: valueProp,
    defaultValue: defaultValue ?? [],
    onChange: (next) => onValueChange?.([...next]),
  });
  const [expandedList, setExpandedList] = useControllableState<readonly string[]>({
    value: expandedProp,
    defaultValue: defaultExpanded ?? [],
    onChange: (next) => onExpandedChange?.([...next]),
  });
  const [checkedList, setCheckedList] = useControllableState<readonly string[]>({
    value: checkedProp,
    defaultValue: defaultChecked ?? [],
    onChange: (next) => onCheckedChange?.([...next]),
  });
  const [loads, setLoads] = useState<ReadonlyMap<string, LoadState<T>>>(() => new Map());
  const loadsRef = useRef(loads);
  loadsRef.current = loads;
  const [announcement, setAnnouncement] = useState("");
  const baseId = useId(undefined, "ts-tree");

  const selected = useMemo(() => new Set(value), [value]);
  const expandedSet = useMemo(() => new Set(expandedList), [expandedList]);
  const checkedSet = useMemo(() => new Set(checkedList), [checkedList]);

  const getChildren = useCallback(
    (item: TreeViewItem<T>): readonly TreeViewItem<T>[] | undefined => {
      if (item.children !== undefined) return item.children;
      const load = loads.get(item.id);
      return load?.status === "loaded" ? load.children : undefined;
    },
    [loads],
  );

  const flat = useMemo(
    () => flattenTree(items, (id) => expandedSet.has(id), getChildren),
    [items, expandedSet, getChildren],
  );

  const rows = useMemo<Row<T>[]>(() => {
    const result: Row<T>[] = [];
    for (const entry of flat) {
      result.push({ kind: "item", flat: entry });
      if (!entry.expanded || getChildren(entry.node) !== undefined) continue;
      const load = loads.get(entry.node.id);
      if (load?.status === "loading" || load?.status === "error") {
        result.push({
          kind: "status",
          parent: entry.node,
          level: entry.level + 1,
          status: load.status,
        });
      }
    }
    return result;
  }, [flat, loads, getChildren]);

  const indexById = useMemo(() => {
    const map = new Map<string, number>();
    rows.forEach((row, index) => {
      if (row.kind === "item") map.set(row.flat.node.id, index);
    });
    return map;
  }, [rows]);

  const checkStates = useMemo(
    () => (checkable ? getTreeCheckStates(items, checkedSet, getChildren) : null),
    [checkable, items, checkedSet, getChildren],
  );

  const [focusedId, setFocusedId] = useState<string | null>(null);
  const firstSelected = flat.find((entry) => selected.has(entry.node.id))?.node.id;
  const activeId =
    focusedId !== null && indexById.has(focusedId)
      ? focusedId
      : (firstSelected ?? flat.find((entry) => !isDisabled(entry.node))?.node.id ?? null);
  const anchorId = useRef<string | null>(null);

  function isDisabled(item: TreeViewItem<T>): boolean {
    return disabled || item.disabled === true;
  }

  const [itemSize, setItemSize] = useState(32);
  const [padding, setPadding] = useState(4);
  const [probe, setProbe] = useState<HTMLDivElement | null>(null);
  useIsomorphicLayoutEffect(() => {
    if (probe === null) return;
    const measure = () => {
      const height = probe.getBoundingClientRect().height;
      if (height > 0) setItemSize(height);
      const tree = probe.parentElement;
      if (tree) setPadding(readPx(tree, "--ts-tree-padding", 4));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(probe);
    return () => observer.disconnect();
  }, [probe]);

  const list = useVirtualList({
    count: rows.length,
    itemSize,
    paddingStart: padding,
    paddingEnd: padding,
    overscan: 8,
  });
  const treeRef = useRef<HTMLDivElement | null>(null);
  const composedRef = useComposedRefs<HTMLDivElement>(ref, treeRef, list.scrollRef);
  const itemRefs = useRef(new Map<string, HTMLDivElement>());
  const pendingFocus = useRef(false);

  useIsomorphicLayoutEffect(() => {
    if (!pendingFocus.current || activeId === null) return;
    pendingFocus.current = false;
    itemRefs.current.get(activeId)?.focus({ preventScroll: true });
  });

  const focusItem = (id: string) => {
    const index = indexById.get(id);
    if (index === undefined) return;
    setFocusedId(id);
    pendingFocus.current = true;
    list.scrollToIndex(index);
    if (id === activeId) itemRefs.current.get(id)?.focus({ preventScroll: true });
  };

  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const load = (item: TreeViewItem<T>) => {
    if (loadChildren === undefined || item.children !== undefined) return;
    const current = loadsRef.current.get(item.id);
    if (current?.status === "loading" || current?.status === "loaded") return;
    setLoads((previous) => new Map(previous).set(item.id, { status: "loading" }));
    loadChildren(item).then(
      (children) => {
        if (!mounted.current) return;
        setLoads((previous) => new Map(previous).set(item.id, { status: "loaded", children }));
      },
      (error: unknown) => {
        if (!mounted.current) return;
        setLoads((previous) => new Map(previous).set(item.id, { status: "error", error }));
        setAnnouncement(labels.loadFailed(item.label));
      },
    );
  };

  const setExpanded = (ids: readonly TreeViewItem<T>[], open: boolean) => {
    const next = new Set(expandedSet);
    for (const item of ids) {
      if (open) next.add(item.id);
      else next.delete(item.id);
    }
    setExpandedList([...next]);
    if (open) for (const item of ids) load(item);
  };

  const toggleExpanded = (entry: FlatTreeNode<TreeViewItem<T>>) => {
    if (!entry.expandable) return;
    if (!entry.expanded) {
      setExpanded([entry.node], true);
      return;
    }
    setExpanded([entry.node], false);
  };

  const retry = (item: TreeViewItem<T>) => {
    setLoads((previous) => {
      const next = new Map(previous);
      next.delete(item.id);
      loadsRef.current = next;
      return next;
    });
    setAnnouncement("");
    load(item);
  };

  const select = (id: string, mode: "replace" | "toggle" | "range" | "add") => {
    if (selectionMode === "none") return;
    if (selectionMode === "single") {
      if (!selected.has(id) || value.length !== 1) setValue([id]);
      anchorId.current = id;
      return;
    }
    if (mode === "replace") {
      setValue([id]);
      anchorId.current = id;
    } else if (mode === "toggle") {
      setValue(selected.has(id) ? value.filter((item) => item !== id) : [...value, id]);
      anchorId.current = id;
    } else if (mode === "add") {
      if (!selected.has(id)) setValue([...value, id]);
    } else {
      const from = indexById.get(anchorId.current ?? id) ?? indexById.get(id) ?? 0;
      const to = indexById.get(id) ?? 0;
      const [start, end] = from < to ? [from, to] : [to, from];
      const range: string[] = [];
      for (let index = start; index <= end; index += 1) {
        const row = rows[index];
        if (row?.kind === "item" && !isDisabled(row.flat.node)) range.push(row.flat.node.id);
      }
      setValue(range);
    }
  };

  const toggleChecked = (item: TreeViewItem<T>) => {
    if (!checkable) return;
    setCheckedList(toggleTreeChecked(items, checkedSet, item.id, getChildren));
  };

  const enabledRows = (from: number, step: 1 | -1): FlatTreeNode<TreeViewItem<T>> | undefined => {
    for (let index = from; index >= 0 && index < rows.length; index += step) {
      const row = rows[index];
      if (row?.kind === "item" && !isDisabled(row.flat.node)) return row.flat;
    }
    return undefined;
  };

  const typeahead = useTypeahead({
    getTexts: () =>
      rows.map((row) =>
        row.kind === "item" && !isDisabled(row.flat.node) ? row.flat.node.label : "",
      ),
    getCurrentIndex: () => (activeId === null ? -1 : (indexById.get(activeId) ?? -1)),
    onMatch: (index) => {
      const row = rows[index];
      if (row?.kind === "item") focusItem(row.flat.node.id);
    },
  });

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || activeId === null) return;
    if ((event.target as HTMLElement).getAttribute("role") !== "treeitem") return;
    const index = indexById.get(activeId);
    const row = index === undefined ? undefined : rows[index];
    if (index === undefined || row?.kind !== "item") return;
    const entry = row.flat;
    const item = entry.node;
    const mod = event.ctrlKey || event.metaKey;
    const move = (target: FlatTreeNode<TreeViewItem<T>> | undefined) => {
      event.preventDefault();
      if (target === undefined) return;
      focusItem(target.node.id);
      if (event.shiftKey && selectionMode === "multiple") select(target.node.id, "add");
    };
    switch (event.key) {
      case "ArrowDown":
        move(enabledRows(index + 1, 1));
        return;
      case "ArrowUp":
        move(enabledRows(index - 1, -1));
        return;
      case "Home":
        move(enabledRows(0, 1));
        return;
      case "End":
        move(enabledRows(rows.length - 1, -1));
        return;
      case "ArrowRight": {
        event.preventDefault();
        const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
        if (rtl) collapseOrParent(entry);
        else expandOrChild(entry, index);
        return;
      }
      case "ArrowLeft": {
        event.preventDefault();
        const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
        if (rtl) expandOrChild(entry, index);
        else collapseOrParent(entry);
        return;
      }
      case "Enter":
        event.preventDefault();
        if (isDisabled(item)) return;
        if (selectionMode === "single") select(item.id, "replace");
        if (entry.expandable) toggleExpanded(entry);
        onAction?.(item);
        return;
      case " ":
        event.preventDefault();
        if (isDisabled(item)) return;
        if (checkable) toggleChecked(item);
        else if (selectionMode === "multiple") {
          if (event.shiftKey) select(item.id, "range");
          else select(item.id, "toggle");
        } else select(item.id, "replace");
        return;
      case "*": {
        event.preventDefault();
        const siblings = flat.filter(
          (other) => other.parentId === entry.parentId && other.expandable && !other.expanded,
        );
        if (siblings.length > 0)
          setExpanded(
            siblings.map((other) => other.node),
            true,
          );
        return;
      }
      default:
        if (mod && event.key.toLowerCase() === "a" && selectionMode === "multiple") {
          event.preventDefault();
          setValue(flat.filter((other) => !isDisabled(other.node)).map((other) => other.node.id));
          return;
        }
        typeahead(event);
    }
  };

  const expandOrChild = (entry: FlatTreeNode<TreeViewItem<T>>, index: number) => {
    if (!entry.expandable || isDisabled(entry.node)) return;
    if (!entry.expanded) {
      toggleExpanded(entry);
      return;
    }
    if (loadsRef.current.get(entry.node.id)?.status === "error") {
      retry(entry.node);
      return;
    }
    const next = rows[index + 1];
    if (next?.kind === "item" && next.flat.parentId === entry.node.id) focusItem(next.flat.node.id);
  };

  const collapseOrParent = (entry: FlatTreeNode<TreeViewItem<T>>) => {
    if (entry.expanded && !isDisabled(entry.node)) {
      setExpanded([entry.node], false);
      return;
    }
    if (entry.parentId !== null) focusItem(entry.parentId);
  };

  const handleItemClick = (
    event: MouseEvent<HTMLDivElement>,
    entry: FlatTreeNode<TreeViewItem<T>>,
  ) => {
    const item = entry.node;
    if (isDisabled(item)) return;
    setFocusedId(item.id);
    const target = event.target as HTMLElement;
    if (target.closest(".ts-tree-toggle")) {
      toggleExpanded(entry);
      return;
    }
    if (target.closest(".ts-tree-check")) {
      toggleChecked(item);
      return;
    }
    if (selectionMode === "multiple") {
      if (event.shiftKey) select(item.id, "range");
      else if (event.metaKey || event.ctrlKey) select(item.id, "toggle");
      else select(item.id, "replace");
    } else if (selectionMode === "single") select(item.id, "replace");
    else if (checkable) toggleChecked(item);
    else if (entry.expandable) toggleExpanded(entry);
    onAction?.(item);
  };

  const rendered = list.items.slice();
  const activeIndex = activeId === null ? undefined : indexById.get(activeId);
  if (activeIndex !== undefined && !rendered.some((virtual) => virtual.index === activeIndex)) {
    rendered.push({ index: activeIndex, start: padding + activeIndex * itemSize, size: itemSize });
  }

  return (
    <>
      <div
        role="tree"
        aria-multiselectable={selectionMode === "multiple" || undefined}
        aria-disabled={disabled || undefined}
        {...props}
        ref={composedRef}
        className={cx("ts-tree", className)}
        data-disabled={flag(disabled)}
        data-checkable={flag(checkable)}
        style={style}
        onKeyDown={handleKeyDown}
      >
        <div aria-hidden="true" className="ts-tree-item ts-tree-probe" ref={setProbe} />
        {rows.length === 0 ? (
          <div className="ts-tree-empty">{labels.empty}</div>
        ) : (
          <div className="ts-tree-rows" style={{ blockSize: list.totalSize }}>
            {rendered.map((virtual) => {
              const row = rows[virtual.index];
              if (row === undefined) return null;
              const position: CSSProperties = {
                insetBlockStart: virtual.start,
                blockSize: virtual.size,
                ["--ts-tree-level" as string]: row.kind === "item" ? row.flat.level : row.level,
              };
              if (row.kind === "status") {
                return (
                  <div
                    key={`status-${row.parent.id}`}
                    aria-hidden="true"
                    className="ts-tree-status"
                    data-status={row.status}
                    style={position}
                  >
                    <span className="ts-tree-toggle-slot">
                      {row.status === "loading" ? <Spinner /> : <Icon name="alert" />}
                    </span>
                    {row.status === "loading" ? (
                      <span className="ts-tree-label">{labels.loading}</span>
                    ) : (
                      <>
                        <span className="ts-tree-label" id={`${baseId}-error-${row.parent.id}`}>
                          {labels.loadError}
                        </span>
                        <button
                          type="button"
                          tabIndex={-1}
                          className="ts-tree-retry"
                          onClick={() => retry(row.parent)}
                        >
                          {labels.retry}
                        </button>
                      </>
                    )}
                  </div>
                );
              }
              const entry = row.flat;
              const item = entry.node;
              const loadState = loads.get(item.id);
              const loading = loadState?.status === "loading";
              const failed = loadState?.status === "error";
              const isSelected = selected.has(item.id);
              const checkState =
                checkStates?.get(item.id) ?? (checkedSet.has(item.id) as TreeCheckState);
              const itemDisabled = isDisabled(item);
              const state: TreeViewItemState = {
                level: entry.level,
                expandable: entry.expandable,
                expanded: entry.expanded,
                selected: isSelected,
                checked: checkState,
                focused: item.id === activeId,
                loading,
                disabled: itemDisabled,
              };
              return (
                // biome-ignore lint/a11y/useKeyWithClickEvents: the tree handles the keyboard for its items through roving focus
                <div
                  key={item.id}
                  ref={(element) => {
                    if (element) itemRefs.current.set(item.id, element);
                    else itemRefs.current.delete(item.id);
                  }}
                  role="treeitem"
                  id={`${baseId}-${item.id}`}
                  aria-level={entry.level}
                  aria-posinset={entry.posinset}
                  aria-setsize={entry.setsize}
                  aria-expanded={entry.expandable ? entry.expanded : undefined}
                  aria-selected={selectionMode === "none" ? undefined : isSelected}
                  aria-checked={
                    checkable ? (checkState === "indeterminate" ? "mixed" : checkState) : undefined
                  }
                  aria-disabled={itemDisabled || undefined}
                  aria-busy={loading || undefined}
                  aria-describedby={
                    failed && entry.expanded ? `${baseId}-error-${item.id}` : undefined
                  }
                  tabIndex={item.id === activeId ? 0 : -1}
                  className="ts-tree-item"
                  data-state={entry.expandable ? (entry.expanded ? "open" : "closed") : undefined}
                  data-selected={flag(isSelected)}
                  data-checked={checkable ? String(checkState) : undefined}
                  data-disabled={flag(itemDisabled)}
                  data-loading={flag(loading)}
                  style={position}
                  onClick={(event) => handleItemClick(event, entry)}
                  onFocus={(event) => {
                    if (event.target === event.currentTarget && focusedId !== item.id)
                      setFocusedId(item.id);
                  }}
                >
                  <span className="ts-tree-toggle-slot">
                    {loading ? (
                      <Spinner />
                    ) : entry.expandable ? (
                      <span className="ts-tree-toggle" aria-hidden="true">
                        <Icon name="chevronRight" />
                      </span>
                    ) : null}
                  </span>
                  {checkable ? (
                    <span
                      className="ts-tree-check"
                      aria-hidden="true"
                      data-state={checkStateName(checkState)}
                    >
                      {checkState === true ? (
                        <Icon name="check" />
                      ) : checkState === "indeterminate" ? (
                        <Icon name="minus" />
                      ) : null}
                    </span>
                  ) : null}
                  <span className="ts-tree-icon" aria-hidden="true">
                    {item.icon ?? (
                      <Icon
                        name={
                          entry.expandable ? (entry.expanded ? "folderOpen" : "folder") : "file"
                        }
                      />
                    )}
                  </span>
                  {renderItem ? (
                    renderItem(item, state)
                  ) : (
                    <>
                      <span className="ts-tree-label">{item.label}</span>
                      {item.meta === undefined ? null : (
                        <span className="ts-tree-meta">{item.meta}</span>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
      <VisuallyHidden role="status">{announcement}</VisuallyHidden>
    </>
  );
}

function checkStateName(state: TreeCheckState): string {
  return state === "indeterminate" ? "indeterminate" : state ? "checked" : "unchecked";
}
