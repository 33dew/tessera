export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function decimalPlaces(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const [, fraction = ""] = String(value).split(".");
  const exponent = /e-(\d+)$/.exec(String(value));
  return exponent ? Number(exponent[1]) + fraction.replace(/e.*$/, "").length : fraction.length;
}

export function roundTo(value: number, places: number): number {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
}

/** Snaps `value` to the nearest `min + n * step`, keeping the precision of `step` and `min`. */
export function snapToStep(value: number, step: number, min: number): number {
  if (step <= 0) return value;
  const places = Math.max(decimalPlaces(step), decimalPlaces(min));
  return roundTo(min + Math.round((value - min) / step) * step, places);
}
