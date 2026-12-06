const candidateSelector = [
  "a[href]",
  "area[href]",
  "button",
  "input",
  "select",
  "textarea",
  "iframe",
  "summary",
  "audio[controls]",
  "video[controls]",
  "[contenteditable]:not([contenteditable='false'])",
  "[tabindex]",
].join(",");

function isHidden(element: Element): boolean {
  if (element.closest("[hidden], [inert]") !== null) return true;
  if (typeof element.checkVisibility === "function") {
    return !element.checkVisibility({ visibilityProperty: true });
  }
  let current: Element | null = element;
  while (current !== null) {
    const style = getComputedStyle(current);
    if (style.display === "none") return true;
    current = current.parentElement;
  }
  return getComputedStyle(element).visibility === "hidden";
}

function isDisabled(element: Element): boolean {
  if ("disabled" in element && element.disabled === true) return true;
  if (element instanceof HTMLInputElement && element.type === "hidden") return true;
  const fieldset = element.closest("fieldset[disabled]");
  if (fieldset === null) return false;
  const legend = fieldset.querySelector(":scope > legend");
  return legend === null || !legend.contains(element);
}

/** Whether an element can receive focus from script or a pointer. */
export function isFocusable(element: Element): element is HTMLElement {
  return (
    element instanceof HTMLElement &&
    element.matches(candidateSelector) &&
    !isDisabled(element) &&
    !isHidden(element)
  );
}

/** Whether an element is reachable with Tab. */
export function isTabbable(element: Element): element is HTMLElement {
  return isFocusable(element) && element.tabIndex >= 0;
}

/** Tabbable descendants of `container` in Tab order (positive `tabindex` first, then DOM order). */
export function getTabbables(container: HTMLElement): HTMLElement[] {
  const candidates = Array.from(container.querySelectorAll(candidateSelector)).filter(isTabbable);
  const positive = candidates
    .filter((element) => element.tabIndex > 0)
    .sort((a, b) => a.tabIndex - b.tabIndex);
  return [...positive, ...candidates.filter((element) => element.tabIndex === 0)];
}

/** Focuses the first element of `candidates` that accepts focus. Returns whether one did. */
export function focusFirst(
  candidates: readonly HTMLElement[],
  options: FocusOptions & { select?: boolean } = {},
): boolean {
  const previous = document.activeElement;
  for (const candidate of candidates) {
    focusElement(candidate, options);
    if (document.activeElement !== previous) return true;
  }
  return false;
}

/** Focuses an element; with `select`, also selects the text of inputs. */
export function focusElement(
  element: HTMLElement | null | undefined,
  { select = false, ...options }: FocusOptions & { select?: boolean } = {},
): void {
  if (!element?.focus) return;
  const previous = document.activeElement;
  element.focus({ preventScroll: true, ...options });
  if (select && element !== previous && element instanceof HTMLInputElement) element.select();
}
