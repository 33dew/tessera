/** Joins class names, skipping empty values. */
export function cx(...values: (string | false | null | undefined)[]): string | undefined {
  const result = values.filter(Boolean).join(" ");
  return result === "" ? undefined : result;
}

/** `""` when `value` is true, so `data-*` attributes render as present-or-absent flags. */
export function flag(value: boolean | undefined): "" | undefined {
  return value ? "" : undefined;
}

/** Joins space-separated id lists, such as `aria-describedby`, skipping empty values. */
export function joinIds(...ids: (string | false | null | undefined)[]): string | undefined {
  return cx(...ids);
}
