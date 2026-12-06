const foldedLetters: Record<string, string> = {
  ł: "l",
  Ł: "l",
  ø: "o",
  Ø: "o",
  đ: "d",
  Đ: "d",
  ħ: "h",
  ı: "i",
  ß: "ss",
  æ: "ae",
  Æ: "ae",
  œ: "oe",
  Œ: "oe",
};

const foldedPattern = new RegExp(`[${Object.keys(foldedLetters).join("")}]`, "g");
const combiningMarks = /\p{M}/gu;

function foldCharacter(character: string): string {
  return (
    foldedLetters[character] ?? character.normalize("NFD").replace(combiningMarks, "")
  ).toLocaleLowerCase();
}

/**
 * Folds text for searching: lower case, without accents and with letters such as `ł` or `ø`
 * mapped to their base letter, so “lodz” matches “Łódź”.
 */
export function foldText(value: string): string {
  return value
    .normalize("NFD")
    .replace(combiningMarks, "")
    .replace(foldedPattern, (character) => foldedLetters[character] ?? character)
    .toLocaleLowerCase();
}

/**
 * Finds `query` in `text` ignoring case and accents. Returns the `[start, end)` range of the match
 * in the original `text`, for highlighting, or `null`.
 *
 * @example
 * findTextMatch("Rosenberg & Söhne", "SOHNE"); // [12, 17]
 */
export function findTextMatch(text: string, query: string): [number, number] | null {
  const needle = foldText(query).trim();
  if (needle === "") return null;
  let folded = "";
  const sourceIndex: number[] = [];
  for (let index = 0; index < text.length; index += 1) {
    for (const character of foldCharacter(text.charAt(index))) {
      folded += character;
      sourceIndex.push(index);
    }
  }
  const start = folded.indexOf(needle);
  if (start === -1) return null;
  const first = sourceIndex[start] ?? 0;
  const last = sourceIndex[start + needle.length - 1] ?? first;
  return [first, last + 1];
}
