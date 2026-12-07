"use client";

import {
  type Context,
  createContext,
  type ReactElement,
  type ReactNode,
  type RefObject,
  useContext,
  useRef,
  useSyncExternalStore,
} from "react";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.ts";

/** An item registered in a collection: its DOM element plus the data it registered with. */
export interface CollectionItem<Data> {
  element: HTMLElement;
  data: Data;
}

/** A registry of list items that always reports them in DOM order. */
export interface CollectionStore<Data> {
  /** Registers an element and returns a function that unregisters it. */
  register(element: HTMLElement, data: Data): () => void;
  /** Registered items sorted by their position in the document. */
  getItems(): CollectionItem<Data>[];
  subscribe(listener: () => void): () => void;
  /** Increments whenever an item is added, removed or re-registered with new data. */
  getVersion(): number;
}

function sortByDocumentPosition<Data>(items: CollectionItem<Data>[]): CollectionItem<Data>[] {
  return items.sort((a, b) => {
    const position = a.element.compareDocumentPosition(b.element);
    if (position & Node.DOCUMENT_POSITION_FOLLOWING) return -1;
    if (position & Node.DOCUMENT_POSITION_PRECEDING) return 1;
    return 0;
  });
}

/** Creates a standalone collection store. Usually used through {@link createCollection}. */
export function createCollectionStore<Data>(): CollectionStore<Data> {
  const items = new Map<HTMLElement, Data>();
  const listeners = new Set<() => void>();
  let version = 0;
  const notify = () => {
    version += 1;
    for (const listener of listeners) listener();
  };
  return {
    register(element, data) {
      items.set(element, data);
      notify();
      return () => {
        if (items.get(element) !== data) return;
        items.delete(element);
        notify();
      };
    },
    getItems() {
      return sortByDocumentPosition(
        Array.from(items, ([element, data]) => ({ element, data })).filter(
          (item) => item.element.isConnected,
        ),
      );
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getVersion: () => version,
  };
}

interface Registration<Data> {
  element: HTMLElement;
  data: Data;
  unregister: () => void;
}

/** A typed collection handle created by {@link createCollection}. */
export interface Collection<Data> {
  readonly name: string;
  /** @internal */
  readonly context: Context<CollectionStore<Data> | null>;
}

/**
 * Creates a typed collection: a context-scoped registry of items that knows their DOM order even
 * when they render through fragments or conditionally. The base of lists, menus and roving focus.
 *
 * @example
 * const Options = createCollection<{ label: string }>("Options");
 * <CollectionProvider collection={Options}>...</CollectionProvider>
 * useCollectionItem(Options, ref, { label });
 * const items = useCollectionItems(Options);
 */
export function createCollection<Data>(name = "Collection"): Collection<Data> {
  const context = createContext<CollectionStore<Data> | null>(null);
  context.displayName = name;
  return { name, context };
}

export interface CollectionProviderProps<Data> {
  collection: Collection<Data>;
  children?: ReactNode;
}

/** Provides a fresh store for `collection` to the items below it. */
export function CollectionProvider<Data>({
  collection,
  children,
}: CollectionProviderProps<Data>): ReactElement {
  const store = useRef<CollectionStore<Data> | null>(null);
  store.current ??= createCollectionStore<Data>();
  return (
    <collection.context.Provider value={store.current}>{children}</collection.context.Provider>
  );
}

/** The store of the nearest provider of `collection`. */
export function useCollectionStore<Data>(collection: Collection<Data>): CollectionStore<Data> {
  const store = useContext(collection.context);
  if (store === null) {
    throw new Error(`${collection.name} items must be rendered inside its CollectionProvider`);
  }
  return store;
}

/** Registers `ref.current` with `data` while mounted. Re-registers when the element or `data` changes. */
export function useCollectionItem<Data>(
  collection: Collection<Data>,
  ref: RefObject<HTMLElement | null>,
  data: Data,
): void {
  const store = useCollectionStore(collection);
  const registration = useRef<Registration<Data> | null>(null);
  useIsomorphicLayoutEffect(() => {
    const element = ref.current;
    const current = registration.current;
    if (current !== null && current.element === element && current.data === data) return;
    current?.unregister();
    registration.current =
      element === null ? null : { element, data, unregister: store.register(element, data) };
  });
  useIsomorphicLayoutEffect(
    () => () => {
      registration.current?.unregister();
      registration.current = null;
    },
    [store],
  );
}

/** Items in DOM order; re-renders the caller whenever the collection changes. */
export function useCollectionItems<Data>(collection: Collection<Data>): CollectionItem<Data>[] {
  const store = useCollectionStore(collection);
  useSyncExternalStore(store.subscribe, store.getVersion, store.getVersion);
  return store.getItems();
}
