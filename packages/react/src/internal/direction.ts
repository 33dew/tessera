/** Whether `element` is laid out right to left, from its own or an ancestor's `dir` or the computed style. */
export function isRtl(element: Element): boolean {
  const attribute = element.closest("[dir]")?.getAttribute("dir");
  if (attribute === "rtl") return true;
  if (attribute === "ltr") return false;
  return getComputedStyle(element).direction === "rtl";
}
