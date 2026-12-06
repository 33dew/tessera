/** The part of a keyboard event a shortcut needs; DOM and React events both fit. */
export interface ShortcutKeyEvent {
  key: string;
  code?: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
}

/** One key press of a shortcut, such as `mod+shift+i`. */
export interface ShortcutChord {
  key: string;
  mod: boolean;
  ctrl: boolean;
  meta: boolean;
  alt: boolean;
  shift: boolean;
}

const aliases: Record<string, string> = {
  esc: "escape",
  return: "enter",
  space: " ",
  up: "arrowup",
  down: "arrowdown",
  left: "arrowleft",
  right: "arrowright",
  del: "delete",
  plus: "+",
};

/** Whether the platform uses ⌘ (Apple) rather than Ctrl for shortcuts. */
export function isApplePlatform(): boolean {
  if (typeof navigator === "undefined") return false;
  const platform =
    (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ??
    navigator.platform ??
    "";
  return /mac|iphone|ipad|ipod/i.test(platform);
}

/**
 * Parses a shortcut such as `mod+k`, `mod+shift+i` or the sequence `g i` into chords. `mod` is ⌘
 * on Apple platforms and Ctrl elsewhere.
 */
export function parseShortcut(shortcut: string): ShortcutChord[] {
  return shortcut
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((chord) => {
      const parts = chord.toLowerCase().split(/\+(?!$)/);
      const raw = parts.pop() ?? "";
      const key = aliases[raw] ?? raw;
      return {
        key,
        mod: parts.includes("mod"),
        ctrl: parts.includes("ctrl") || parts.includes("control"),
        meta: parts.includes("meta") || parts.includes("cmd"),
        alt: parts.includes("alt") || parts.includes("option"),
        shift: parts.includes("shift"),
      };
    });
}

/** Whether a key press matches one chord. Letters match by key and by physical key. */
export function matchesChord(
  event: ShortcutKeyEvent,
  chord: ShortcutChord,
  apple: boolean = isApplePlatform(),
): boolean {
  const ctrl = chord.ctrl || (chord.mod && !apple);
  const meta = chord.meta || (chord.mod && apple);
  if (event.ctrlKey !== ctrl || event.metaKey !== meta || event.altKey !== chord.alt) return false;
  const key = event.key.toLowerCase();
  const shifted = chord.key.length === 1 && !/[a-z0-9 ]/.test(chord.key);
  if (!shifted && event.shiftKey !== chord.shift) return false;
  if (key === chord.key) return true;
  if (/^[a-z]$/.test(chord.key)) return event.code === `Key${chord.key.toUpperCase()}`;
  if (/^[0-9]$/.test(chord.key)) return event.code === `Digit${chord.key}`;
  return false;
}

/** Whether a key press matches a single-chord shortcut such as `mod+k`. */
export function matchesShortcut(event: ShortcutKeyEvent, shortcut: string): boolean {
  const chords = parseShortcut(shortcut);
  return chords.length === 1 && chords[0] !== undefined && matchesChord(event, chords[0]);
}

const symbols: Record<string, string> = {
  escape: "Esc",
  enter: "↵",
  " ": "Space",
  arrowup: "↑",
  arrowdown: "↓",
  arrowleft: "←",
  arrowright: "→",
  backspace: "⌫",
  delete: "Del",
  tab: "Tab",
};

/**
 * The keys of a shortcut as labels for `Kbd`, one array per chord: `mod+shift+i` is
 * `[["⌘", "⇧", "I"]]` on Apple platforms and `[["Ctrl", "Shift", "I"]]` elsewhere.
 */
export function formatShortcut(shortcut: string, apple: boolean = isApplePlatform()): string[][] {
  return parseShortcut(shortcut).map((chord) => {
    const keys: string[] = [];
    if (chord.ctrl || (chord.mod && !apple)) keys.push(apple ? "⌃" : "Ctrl");
    if (chord.alt) keys.push(apple ? "⌥" : "Alt");
    if (chord.shift) keys.push(apple ? "⇧" : "Shift");
    if (chord.meta || (chord.mod && apple)) keys.push(apple ? "⌘" : "Meta");
    keys.push(symbols[chord.key] ?? chord.key.toUpperCase());
    return keys;
  });
}
