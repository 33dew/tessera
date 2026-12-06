const counts = new WeakMap<Element, number>();
const skippedTags = new Set(["SCRIPT", "STYLE", "TEMPLATE", "LINK", "META", "NOSCRIPT"]);

/** Elements matching this selector are never made inert, such as a toast region. */
export const INERT_IGNORE_SELECTOR = "[data-ts-inert-ignore]";

/**
 * Makes everything outside `target` inert: the siblings of `target` and of each of its ancestors
 * up to `<body>`. Returns a function that undoes it. Calls nest: an element stays inert until
 * every call that hid it is undone, and elements that were inert before are left alone. Elements
 * added later, such as a menu portalled from inside a modal, stay interactive.
 *
 * @example
 * useEffect(() => (open ? hideOthers(dialogLayer) : undefined), [open]);
 */
export function hideOthers(target: Element): () => void {
  const hidden: Element[] = [];
  let node: Element = target;
  while (node.parentElement !== null && node !== node.ownerDocument.body) {
    for (const sibling of Array.from(node.parentElement.children)) {
      if (sibling === node || skippedTags.has(sibling.tagName)) continue;
      if (sibling.matches(INERT_IGNORE_SELECTOR)) continue;
      const count = counts.get(sibling) ?? 0;
      if (count === 0 && sibling.hasAttribute("inert")) continue;
      counts.set(sibling, count + 1);
      if (count === 0) sibling.setAttribute("inert", "");
      hidden.push(sibling);
    }
    node = node.parentElement;
  }
  return () => {
    for (const element of hidden) {
      const count = (counts.get(element) ?? 1) - 1;
      if (count > 0) {
        counts.set(element, count);
        continue;
      }
      counts.delete(element);
      element.removeAttribute("inert");
    }
  };
}
