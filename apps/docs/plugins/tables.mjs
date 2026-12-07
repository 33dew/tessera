const keyPattern =
  /(?:(?:⌘|(?:Shift|Ctrl|Alt|Option)\s?\+\s?))*(?:(?:Page Up|Page Down|PageUp|PageDown|Backspace|Delete|Escape|Spacja|Enter|Home|End|Tab|Esc|Shift|Ctrl|Alt|Option|Menu|F\d{1,2})(?![A-Za-ząćęłńóśźż0-9])|[←→↑↓↵]|[A-Z](?![A-Za-ząćęłńóśźż]))/g;

function textOf(node) {
  if (node.type === "text") return node.value;
  return (node.children ?? []).map(textOf).join("");
}

function children(node, tagName) {
  return (node.children ?? []).filter(
    (child) => child.type === "element" && child.tagName === tagName,
  );
}

function rows(table) {
  return children(table, "thead")
    .concat(children(table, "tbody"))
    .flatMap((section) => children(section, "tr"));
}

function splitKeys(value) {
  const parts = [];
  let last = 0;
  for (const match of value.matchAll(keyPattern)) {
    if (match.index > last) parts.push({ type: "text", value: value.slice(last, match.index) });
    parts.push({
      type: "element",
      tagName: "kbd",
      properties: {},
      children: [{ type: "text", value: match[0] }],
    });
    last = match.index + match[0].length;
  }
  if (last < value.length) parts.push({ type: "text", value: value.slice(last) });
  return parts;
}

function markKeys(cell) {
  cell.children = (cell.children ?? []).flatMap((child) =>
    child.type === "text" ? splitKeys(child.value) : [child],
  );
  cell.properties = { ...cell.properties, class: "docs-keys" };
}

function transform(table) {
  const all = rows(table);
  const header = all[0];
  if (!header) return;
  const labels = children(header, "th").map((cell) => textOf(cell).trim());
  const keyboard = labels[0] === "Klawisz";
  table.properties = {
    ...table.properties,
    class: [
      "docs-table",
      labels.length >= 3 ? "docs-table-cards" : "",
      keyboard ? "docs-table-keys" : "",
    ]
      .filter(Boolean)
      .join(" "),
  };
  for (const cell of children(header, "th")) cell.properties = { ...cell.properties, scope: "col" };
  for (const row of all.slice(1)) {
    children(row, "td").forEach((cell, index) => {
      cell.properties = { ...cell.properties };
      if (index > 0 && labels[index]) cell.properties["data-label"] = labels[index];
      if (keyboard && index === 0) markKeys(cell);
    });
  }
}

export const tablesPlugin = {
  name: "tessera-docs-tables",
  element: {
    filter: ["table"],
    visit(node) {
      const table = JSON.parse(JSON.stringify(node));
      transform(table);
      return table;
    },
  },
};

export function tesseraMarkdown() {
  return {
    name: "tessera-docs-markdown",
    hooks: {
      "astro:config:setup": ({ config }) => {
        config.markdown.processor.options.hastPlugins.push(tablesPlugin);
      },
    },
  };
}
