import { describe, expect, it } from "vitest";
import {
  flattenTree,
  formatShortcut,
  fuzzyMatch,
  getTreeCheckStates,
  matchesChord,
  matchesShortcut,
  parseShortcut,
  toggleTreeChecked,
} from "../src/index.ts";

const key = (
  key: string,
  modifiers: Partial<Record<"ctrlKey" | "metaKey" | "altKey" | "shiftKey", boolean>> = {},
) => ({
  key,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  shiftKey: false,
  ...modifiers,
});

describe("fuzzyMatch", () => {
  it("ranks an exact prefix over a word start over a substring over scattered letters", () => {
    const prefix = fuzzyMatch("Invoices", "inv");
    const word = fuzzyMatch("Create invoice", "inv");
    const substring = fuzzyMatch("Uninvited", "inv");
    const fuzzy = fuzzyMatch("Create invoice", "crin");
    expect(prefix?.score).toBeGreaterThan(word?.score ?? 0);
    expect(word?.score).toBeGreaterThan(substring?.score ?? 0);
    expect(substring?.score).toBeGreaterThan(fuzzy?.score ?? 0);
    expect(word?.ranges).toEqual([[7, 10]]);
    expect(fuzzy?.ranges).toEqual([
      [0, 2],
      [7, 9],
    ]);
  });

  it("ignores case and accents and returns null when letters are missing", () => {
    expect(fuzzyMatch("Café Zürich", "cafe zu")?.ranges).toEqual([[0, 7]]);
    expect(fuzzyMatch("Orders", "xyz")).toBeNull();
    expect(fuzzyMatch("Orders", "sro")).toBeNull();
  });

  it("prefers letters at word starts for scattered matches", () => {
    const match = fuzzyMatch("export invoices as csv", "eic");
    expect(match?.ranges).toEqual([
      [0, 1],
      [7, 8],
      [19, 20],
    ]);
  });
});

describe("shortcuts", () => {
  it("parses chords and sequences", () => {
    expect(parseShortcut("mod+shift+i")).toEqual([
      { key: "i", mod: true, ctrl: false, meta: false, alt: false, shift: true },
    ]);
    expect(parseShortcut("g i").map((chord) => chord.key)).toEqual(["g", "i"]);
    expect(parseShortcut("ctrl++")[0]?.key).toBe("+");
  });

  it("maps mod to ⌘ on Apple and Ctrl elsewhere", () => {
    const [chord] = parseShortcut("mod+k");
    if (chord === undefined) throw new Error("no chord");
    expect(matchesChord(key("k", { metaKey: true }), chord, true)).toBe(true);
    expect(matchesChord(key("k", { ctrlKey: true }), chord, true)).toBe(false);
    expect(matchesChord(key("k", { ctrlKey: true }), chord, false)).toBe(true);
    expect(matchesChord(key("K", { ctrlKey: true, shiftKey: true }), chord, false)).toBe(false);
  });

  it("matches single chords only with matchesShortcut", () => {
    expect(matchesShortcut(key("Escape"), "escape")).toBe(true);
    expect(matchesShortcut(key("g"), "g i")).toBe(false);
  });

  it("formats keys for each platform", () => {
    expect(formatShortcut("mod+shift+i", true)).toEqual([["⇧", "⌘", "I"]]);
    expect(formatShortcut("mod+shift+i", false)).toEqual([["Ctrl", "Shift", "I"]]);
    expect(formatShortcut("g i", true)).toEqual([["G"], ["I"]]);
  });
});

interface Node {
  id: string;
  children?: Node[];
  hasChildren?: boolean;
}

const tree: Node[] = [
  {
    id: "a",
    children: [{ id: "a1" }, { id: "a2", children: [{ id: "a2x" }, { id: "a2y" }] }],
  },
  { id: "b", hasChildren: true },
  { id: "c" },
];

const childrenOf = (node: Node) => node.children;

describe("flattenTree", () => {
  it("lists visible nodes depth first with level, position and set size", () => {
    const flat = flattenTree(tree, (id) => id === "a" || id === "b", childrenOf);
    expect(
      flat.map((entry) => [entry.node.id, entry.level, entry.posinset, entry.setsize]),
    ).toEqual([
      ["a", 1, 1, 3],
      ["a1", 2, 1, 2],
      ["a2", 2, 2, 2],
      ["b", 1, 2, 3],
      ["c", 1, 3, 3],
    ]);
    expect(flat.find((entry) => entry.node.id === "b")).toMatchObject({
      expandable: true,
      expanded: true,
    });
    expect(flat.find((entry) => entry.node.id === "a2")).toMatchObject({
      expandable: true,
      expanded: false,
    });
    expect(flat.find((entry) => entry.node.id === "c")?.expandable).toBe(false);
  });

  it("uses children loaded later and treats an empty result as a leaf", () => {
    const loaded = new Map<string, Node[]>([["b", []]]);
    const flat = flattenTree(
      tree,
      () => true,
      (node) => node.children ?? loaded.get(node.id),
    );
    expect(flat.find((entry) => entry.node.id === "b")?.expandable).toBe(false);
  });
});

describe("tree check states", () => {
  it("cascades a parent to its descendants and inherits into nodes loaded later", () => {
    const states = getTreeCheckStates(tree, new Set(["a2"]), childrenOf);
    expect(states.get("a2x")).toBe(true);
    expect(states.get("a2")).toBe(true);
    expect(states.get("a")).toBe("indeterminate");
    expect(states.get("a1")).toBe(false);
  });

  it("toggles mixed parents to checked and unchecks a child of a checked parent", () => {
    const checked = toggleTreeChecked(tree, new Set(["a2x"]), "a", childrenOf);
    expect(new Set(checked)).toEqual(new Set(["a", "a1", "a2", "a2x", "a2y"]));
    const unchecked = toggleTreeChecked(tree, new Set(["a"]), "a2y", childrenOf);
    expect(new Set(unchecked)).toEqual(new Set(["a1", "a2x"]));
    expect(getTreeCheckStates(tree, new Set(unchecked), childrenOf).get("a")).toBe("indeterminate");
  });

  it("keeps IDs of nodes that are not in the tree", () => {
    expect(toggleTreeChecked(tree, new Set(["elsewhere"]), "c", childrenOf)).toEqual([
      "c",
      "elsewhere",
    ]);
  });
});
