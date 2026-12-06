/** The fields tree helpers need from a node. */
export interface TreeNodeLike {
  id: string;
  children?: readonly TreeNodeLike[] | undefined;
  /** The node has children that are not loaded yet. */
  hasChildren?: boolean | undefined;
}

/** Children of a node, including ones loaded later, or `undefined` when none are known. */
export type GetTreeChildren<Node> = (node: Node) => readonly Node[] | undefined;

/** A visible node in depth-first order, with the facts `aria-level`, `aria-posinset` and `aria-setsize` need. */
export interface FlatTreeNode<Node> {
  node: Node;
  /** Depth, starting at 1. */
  level: number;
  parentId: string | null;
  /** Position among its siblings, starting at 1. */
  posinset: number;
  setsize: number;
  /** The node has children, loaded or not. */
  expandable: boolean;
  expanded: boolean;
}

/** Whether a node can expand: it has children or says more can be loaded. */
export function isTreeNodeExpandable<Node extends TreeNodeLike>(
  node: Node,
  getChildren: GetTreeChildren<Node>,
): boolean {
  const children = getChildren(node);
  if (children !== undefined) return children.length > 0;
  return node.hasChildren === true;
}

/** The visible nodes of a tree, depth first, skipping the children of collapsed nodes. */
export function flattenTree<Node extends TreeNodeLike>(
  nodes: readonly Node[],
  isExpanded: (id: string) => boolean,
  getChildren: GetTreeChildren<Node>,
): FlatTreeNode<Node>[] {
  const result: FlatTreeNode<Node>[] = [];
  const visit = (siblings: readonly Node[], level: number, parentId: string | null) => {
    siblings.forEach((node, index) => {
      const expandable = isTreeNodeExpandable(node, getChildren);
      const expanded = expandable && isExpanded(node.id);
      result.push({
        node,
        level,
        parentId,
        posinset: index + 1,
        setsize: siblings.length,
        expandable,
        expanded,
      });
      if (expanded) visit(getChildren(node) ?? [], level + 1, node.id);
    });
  };
  visit(nodes, 1, null);
  return result;
}

/** Calls `visit` for every known node, parents before children. */
export function walkTree<Node extends TreeNodeLike>(
  nodes: readonly Node[],
  getChildren: GetTreeChildren<Node>,
  visit: (node: Node, parent: Node | null) => void,
  parent: Node | null = null,
): void {
  for (const node of nodes) {
    visit(node, parent);
    const children = getChildren(node);
    if (children !== undefined) walkTree(children, getChildren, visit, node);
  }
}

/** Check state of a node: a parent is checked when all its children are, mixed when some are. */
export type TreeCheckState = boolean | "indeterminate";

/**
 * Check state of every known node. A node is checked when its ID or an ancestor's ID is in
 * `checked`, so children loaded later inherit it; parents with children follow their children.
 */
export function getTreeCheckStates<Node extends TreeNodeLike>(
  nodes: readonly Node[],
  checked: ReadonlySet<string>,
  getChildren: GetTreeChildren<Node>,
): Map<string, TreeCheckState> {
  const states = new Map<string, TreeCheckState>();
  const visit = (node: Node, inherited: boolean): TreeCheckState => {
    const own = inherited || checked.has(node.id);
    const children = getChildren(node);
    let state: TreeCheckState = own;
    if (children !== undefined && children.length > 0) {
      let all = true;
      let some = false;
      for (const child of children) {
        const childState = visit(child, own);
        if (childState !== true) all = false;
        if (childState !== false) some = true;
      }
      state = all ? true : some ? "indeterminate" : false;
    }
    states.set(node.id, state);
    return state;
  };
  for (const node of nodes) visit(node, false);
  return states;
}

/** The IDs of every node whose state is checked, so parents follow their children. */
export function normalizeTreeChecked<Node extends TreeNodeLike>(
  nodes: readonly Node[],
  checked: ReadonlySet<string>,
  getChildren: GetTreeChildren<Node>,
): string[] {
  const result: string[] = [];
  for (const [id, state] of getTreeCheckStates(nodes, checked, getChildren)) {
    if (state === true) result.push(id);
  }
  return result;
}

/**
 * Toggles a node the way a tri-state checkbox does: an unchecked or mixed node becomes checked
 * with all its descendants, a checked one becomes unchecked with them, and its ancestors follow.
 * Returns every checked ID, parents included; IDs of nodes not in the tree are kept.
 */
export function toggleTreeChecked<Node extends TreeNodeLike>(
  nodes: readonly Node[],
  checked: ReadonlySet<string>,
  id: string,
  getChildren: GetTreeChildren<Node>,
): string[] {
  const states = getTreeCheckStates(nodes, checked, getChildren);
  const target = states.get(id) !== true;
  const next = new Set<string>();
  for (const [key, state] of states) if (state === true) next.add(key);
  const unknown = [...checked].filter((key) => !states.has(key));
  let path: Node[] = [];
  const find = (siblings: readonly Node[], ancestors: Node[]): boolean => {
    for (const node of siblings) {
      if (node.id === id) {
        path = [...ancestors, node];
        return true;
      }
      if (find(getChildren(node) ?? [], [...ancestors, node])) return true;
    }
    return false;
  };
  if (!find(nodes, [])) return [...next, ...unknown];
  const node = path[path.length - 1] as Node;
  const apply = (current: Node) => {
    if (target) next.add(current.id);
    else next.delete(current.id);
    for (const child of getChildren(current) ?? []) apply(child);
  };
  apply(node);
  if (!target) for (const ancestor of path.slice(0, -1)) next.delete(ancestor.id);
  return [...normalizeTreeChecked(nodes, next, getChildren), ...unknown];
}
