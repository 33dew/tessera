import { foldText } from "./text-match.ts";

/** How well a text matched a query, and which characters matched. */
export interface FuzzyMatch {
  /** Higher is better. Exact prefixes beat word starts, which beat scattered letters. */
  score: number;
  /** `[start, end)` ranges of matched characters in the original text, for highlighting. */
  ranges: [number, number][];
}

function foldWithMap(text: string): { folded: string; source: number[] } {
  let folded = "";
  const source: number[] = [];
  for (let index = 0; index < text.length; index += 1) {
    for (const character of foldText(text.charAt(index))) {
      folded += character;
      source.push(index);
    }
  }
  return { folded, source };
}

const isWordStart = (text: string, index: number) =>
  index === 0 || /[\s\-_/.,:;([{#@]/.test(text.charAt(index - 1));

function toRanges(positions: readonly number[], source: readonly number[]): [number, number][] {
  const ranges: [number, number][] = [];
  for (const position of positions) {
    const index = source[position] ?? 0;
    const last = ranges[ranges.length - 1];
    if (last !== undefined && last[1] === index) last[1] = index + 1;
    else if (last === undefined || last[1] <= index) ranges.push([index, index + 1]);
  }
  return ranges;
}

/**
 * Matches `query` against `text`, ignoring case and accents. Ranks an exact prefix first, then a
 * match at the start of a word, then a substring, then the query's letters in order anywhere in
 * the text (fuzzy). Returns `null` when the letters do not all appear in order.
 *
 * @example
 * fuzzyMatch("Create invoice", "inv"); // { score: 800, ranges: [[7, 10]] }
 * fuzzyMatch("Create invoice", "crin"); // fuzzy: ranges [[0, 2], [7, 9]]
 */
export function fuzzyMatch(text: string, query: string): FuzzyMatch | null {
  const needle = foldText(query).replace(/\s+/g, " ").trim();
  if (needle === "") return { score: 0, ranges: [] };
  const { folded, source } = foldWithMap(text);
  const lengthPenalty = Math.min(folded.length, 100) / 10;

  const at = folded.indexOf(needle);
  if (at !== -1) {
    let start = at;
    let wordStart = isWordStart(folded, at);
    if (!wordStart) {
      let next = folded.indexOf(needle, at + 1);
      while (next !== -1) {
        if (isWordStart(folded, next)) {
          start = next;
          wordStart = true;
          break;
        }
        next = folded.indexOf(needle, next + 1);
      }
    }
    const positions = Array.from({ length: needle.length }, (_, offset) => start + offset);
    const base = start === 0 ? 1000 : wordStart ? 800 : 600;
    return { score: base - lengthPenalty - start / 10, ranges: toRanges(positions, source) };
  }

  const letters = needle.replace(/ /g, "");
  const fits = (rest: string, start: number) => {
    let position = start;
    for (const character of rest) {
      position = folded.indexOf(character, position);
      if (position === -1) return false;
      position += 1;
    }
    return true;
  };
  const positions: number[] = [];
  let score = 300;
  let previous = -2;
  let from = 0;
  for (let step = 0; step < letters.length; step += 1) {
    const character = letters.charAt(step);
    const rest = letters.slice(step + 1);
    const first = folded.indexOf(character, from);
    if (first === -1) return null;
    let index = first;
    for (
      let candidate = first;
      candidate !== -1;
      candidate = folded.indexOf(character, candidate + 1)
    ) {
      if (!fits(rest, candidate + 1)) break;
      if (isWordStart(folded, candidate) || candidate === previous + 1) {
        index = candidate;
        break;
      }
    }
    if (index === previous + 1) score += 8;
    else if (isWordStart(folded, index)) score += 6;
    else score -= Math.min(10, index - previous);
    positions.push(index);
    previous = index;
    from = index + 1;
  }
  return { score: score - lengthPenalty, ranges: toRanges(positions, source) };
}
