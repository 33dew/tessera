const syntax = (role) => `var(--docs-syn-${role})`;

export const tesseraSyntaxTheme = {
  name: "tessera",
  type: "light",
  colors: {
    "editor.foreground": syntax("fn"),
    "editor.background": "var(--docs-code-bg)",
  },
  tokenColors: [
    { settings: { foreground: syntax("fn") } },
    {
      scope: ["comment", "punctuation.definition.comment", "string.quoted.docstring"],
      settings: { foreground: syntax("comment"), fontStyle: "italic" },
    },
    {
      scope: [
        "punctuation",
        "meta.brace",
        "keyword.operator",
        "punctuation.definition.tag",
        "punctuation.separator",
        "punctuation.terminator",
      ],
      settings: { foreground: syntax("punct") },
    },
    {
      scope: [
        "keyword",
        "storage",
        "storage.type",
        "storage.modifier",
        "keyword.control",
        "keyword.operator.new",
        "keyword.operator.expression",
        "keyword.operator.logical.python",
        "variable.language",
        "entity.name.tag.css",
        "keyword.other.unit",
        "support.type.builtin",
        "support.type.primitive",
      ],
      settings: { foreground: syntax("keyword") },
    },
    {
      scope: [
        "string",
        "string.quoted",
        "string.template",
        "punctuation.definition.string",
        "support.constant.property-value.css",
      ],
      settings: { foreground: syntax("string") },
    },
    {
      scope: [
        "constant.numeric",
        "constant.language",
        "constant.character",
        "constant.other.color",
        "keyword.other.unit.css",
      ],
      settings: { foreground: syntax("number") },
    },
    {
      scope: [
        "entity.name.tag",
        "support.class.component",
        "entity.name.type",
        "entity.name.class",
        "entity.other.inherited-class",
        "support.type",
        "support.class",
        "entity.other.attribute-name.class.css",
        "entity.other.attribute-name.pseudo-class.css",
        "entity.name.function.shell",
      ],
      settings: { foreground: syntax("tag") },
    },
    {
      scope: [
        "entity.other.attribute-name",
        "meta.object-literal.key",
        "support.type.property-name",
        "variable.parameter",
        "variable.css",
        "variable.argument.css",
        "constant.other.option",
        "punctuation.definition.parameters.shell",
      ],
      settings: { foreground: syntax("attr") },
    },
    {
      scope: ["entity.name.function", "support.function", "meta.function-call.generic"],
      settings: { foreground: syntax("fn") },
    },
  ],
};

const languageLabels = {
  sh: "Terminal",
  bash: "Terminal",
  shell: "Terminal",
  tsx: "TSX",
  ts: "TypeScript",
  js: "JavaScript",
  jsx: "JSX",
  css: "CSS",
  html: "HTML",
  json: "JSON",
  php: "PHP",
  blade: "Blade",
};

const copyIcon =
  "M8 8V5a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-3M5 8h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z";

function parseMeta(raw) {
  const title = /title=(?:"([^"]*)"|'([^']*)')/.exec(raw ?? "");
  const marks = /\{([\d,\s-]+)\}/.exec(raw ?? "");
  const highlighted = new Set();
  if (marks) {
    for (const part of marks[1].split(",")) {
      const [from, to] = part.trim().split("-").map(Number);
      if (!Number.isFinite(from)) continue;
      for (let line = from; line <= (Number.isFinite(to) ? to : from); line += 1) {
        highlighted.add(line);
      }
    }
  }
  return { title: title ? (title[1] ?? title[2]) : undefined, highlighted };
}

function element(tagName, properties, children = []) {
  return { type: "element", tagName, properties, children };
}

function text(value) {
  return { type: "text", value };
}

export const codeFrameTransformer = {
  name: "tessera-code-frame",
  line(node, line) {
    const { highlighted } = parseMeta(this.options.meta?.__raw);
    if (highlighted.has(line)) this.addClassToHast(node, "hl");
  },
  root(root) {
    const pre = root.children.find((child) => child.type === "element" && child.tagName === "pre");
    if (!pre) return root;
    const { title } = parseMeta(this.options.meta?.__raw);
    const language = this.options.lang;
    const label = title ?? languageLabels[language] ?? language;
    pre.properties.class = "docs-code-pre";
    delete pre.properties.style;
    const icon = element(
      "svg",
      {
        width: 14,
        height: 14,
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: 2,
        strokeLinecap: "round",
        strokeLinejoin: "round",
        ariaHidden: "true",
      },
      [element("path", { d: copyIcon })],
    );
    const head = element("div", { class: "docs-code-head" }, [
      element("span", { class: "docs-code-title" }, [text(label)]),
      element(
        "button",
        { type: "button", class: "docs-copy", dataCopy: "", ariaLabel: "Kopiuj kod" },
        [icon, element("span", { class: "docs-copy-label" }, [text("Kopiuj")])],
      ),
    ]);
    root.children = [
      element("figure", { class: "docs-code not-content", dataLanguage: language }, [head, pre]),
    ];
    return root;
  },
};
