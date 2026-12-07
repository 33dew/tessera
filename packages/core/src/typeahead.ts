"use client";

import { useCallback, useEffect, useRef } from "react";

/**
 * Finds the item matching a typeahead `search`, following the WAI-ARIA APG: the search starts
 * after the current item and wraps; typing the same character repeatedly cycles through the
 * items starting with it. Returns the index of the match or `-1`.
 */
export function getTypeaheadMatch(
  texts: readonly string[],
  search: string,
  currentIndex: number,
): number {
  if (search.length === 0 || texts.length === 0) return -1;
  const normalized = search.toLocaleLowerCase();
  const isRepeated = [...normalized].every((char) => char === normalized[0]);
  const query = isRepeated ? normalized.slice(0, 1) : normalized;
  const start = isRepeated || currentIndex < 0 ? currentIndex + 1 : currentIndex;
  for (let offset = 0; offset < texts.length; offset += 1) {
    const index = (((start + offset) % texts.length) + texts.length) % texts.length;
    if (texts[index]?.trim().toLocaleLowerCase().startsWith(query)) return index;
  }
  return -1;
}

/** The part of a keyboard event typeahead needs; DOM and React events both fit. */
export interface TypeaheadKeyEvent {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  preventDefault(): void;
}

export interface UseTypeaheadOptions {
  /** Text of every item, in order. Disabled items should be excluded by the caller. */
  getTexts: () => readonly string[];
  /** Index of the currently highlighted item, or `-1`. */
  getCurrentIndex: () => number;
  /** Called with the index of the matched item. */
  onMatch: (index: number) => void;
  /** Milliseconds after which the typed search resets. Defaults to 500. */
  timeout?: number;
}

/**
 * Returns a keydown handler implementing typeahead. Printable keys without modifiers are
 * consumed; Space only counts while a search is in progress, so it can still activate items.
 */
export function useTypeahead({
  getTexts,
  getCurrentIndex,
  onMatch,
  timeout = 500,
}: UseTypeaheadOptions): (event: TypeaheadKeyEvent) => void {
  const search = useRef("");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  return useCallback(
    (event: TypeaheadKeyEvent) => {
      if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === " " && search.current.length === 0) return;
      event.preventDefault();
      search.current += event.key;
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        search.current = "";
      }, timeout);
      const index = getTypeaheadMatch(getTexts(), search.current, getCurrentIndex());
      if (index !== -1) onMatch(index);
    },
    [getTexts, getCurrentIndex, onMatch, timeout],
  );
}
