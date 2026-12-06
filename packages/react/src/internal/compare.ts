const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

/** Compares two cell values: numbers and dates by value, everything else with `Intl.Collator`. */
export const isEmptyValue = (value: unknown): boolean =>
  value === null || value === undefined || value === "";

export function compareValues(a: unknown, b: unknown): number {
  if (a === b) return 0;
  if (isEmptyValue(a)) return 1;
  if (isEmptyValue(b)) return -1;
  if (typeof a === "number" && typeof b === "number") return a - b;
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  if (typeof a === "boolean" && typeof b === "boolean") return Number(a) - Number(b);
  return collator.compare(String(a), String(b));
}
