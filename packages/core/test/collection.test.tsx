import { render, renderHook, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRef, useState } from "react";
import { describe, expect, it } from "vitest";
import {
  CollectionProvider,
  type CollectionStore,
  createCollection,
  useCollectionItem,
  useCollectionItems,
  useCollectionStore,
} from "../src/collection.tsx";
import { getTypeaheadMatch, useTypeahead } from "../src/typeahead.ts";

const List = createCollection<{ label: string }>("List");

function Item({ label }: { label: string }) {
  const ref = useRef<HTMLLIElement>(null);
  useCollectionItem(List, ref, { label });
  return <li ref={ref}>{label}</li>;
}

function Labels() {
  const items = useCollectionItems(List);
  return <output>{items.map((item) => item.data.label).join(",")}</output>;
}

function Example() {
  const [showFirst, setShowFirst] = useState(false);
  return (
    <CollectionProvider collection={List}>
      <button type="button" onClick={() => setShowFirst(true)}>
        Add
      </button>
      <ul>
        {showFirst && <Item label="Alpha" />}
        <Item label="Bravo" />
        <Item label="Charlie" />
      </ul>
      <Labels />
    </CollectionProvider>
  );
}

const fruits = ["Apple", "Apricot", "Banana"];

function FruitListbox() {
  const [index, setIndex] = useState(-1);
  const onKeyDown = useTypeahead({
    getTexts: () => fruits,
    getCurrentIndex: () => index,
    onMatch: setIndex,
    timeout: 50,
  });
  return (
    <div role="listbox" tabIndex={0} aria-label="Fruit" onKeyDown={onKeyDown}>
      {fruits[index] ?? "none"}
    </div>
  );
}

const spied: { store?: CollectionStore<{ label: string }> } = {};
const stableData = { label: "Stable" };

function Spy() {
  spied.store = useCollectionStore(List);
  return null;
}

function Stable({ tick }: { tick: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useCollectionItem(List, ref, stableData);
  return <div ref={ref} data-tick={tick} />;
}

describe("createCollection", () => {
  it("reports items in DOM order, including later insertions", async () => {
    render(<Example />);
    expect(screen.getByRole("status")).toHaveTextContent("Bravo,Charlie");
    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(screen.getByRole("status")).toHaveTextContent("Alpha,Bravo,Charlie");
  });

  it("keeps a registration when an item re-renders with the same data", () => {
    const tree = (tick: number) => (
      <CollectionProvider collection={List}>
        <Spy />
        <Stable tick={tick} />
      </CollectionProvider>
    );
    const { rerender } = render(tree(0));
    const version = spied.store?.getVersion();
    rerender(tree(1));
    expect(spied.store?.getVersion()).toBe(version);
    expect(spied.store?.getItems()).toHaveLength(1);
  });

  it("throws a helpful error outside the provider", () => {
    expect(() => renderHook(() => useCollectionItems(List))).toThrow(
      /inside its CollectionProvider/,
    );
  });
});

describe("getTypeaheadMatch", () => {
  const words = ["Apple", "Apricot", "Banana", "Blueberry", "Cherry"];

  it("matches a prefix starting from the current item", () => {
    expect(getTypeaheadMatch(words, "b", -1)).toBe(2);
    expect(getTypeaheadMatch(words, "blu", 2)).toBe(3);
    expect(getTypeaheadMatch(words, "apr", 0)).toBe(1);
  });

  it("cycles through items when the same letter repeats", () => {
    expect(getTypeaheadMatch(words, "a", 0)).toBe(1);
    expect(getTypeaheadMatch(words, "aa", 1)).toBe(0);
  });

  it("returns -1 without a match", () => {
    expect(getTypeaheadMatch(words, "z", 0)).toBe(-1);
  });
});

describe("useTypeahead", () => {
  it("accumulates keys and resets after the timeout", async () => {
    render(<FruitListbox />);
    const listbox = screen.getByRole("listbox");
    listbox.focus();
    await userEvent.keyboard("apr");
    expect(listbox).toHaveTextContent("Apricot");
    await new Promise((resolve) => setTimeout(resolve, 80));
    await userEvent.keyboard("b");
    expect(listbox).toHaveTextContent("Banana");
  });
});
