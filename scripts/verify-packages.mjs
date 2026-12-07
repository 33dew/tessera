import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repo = resolve(fileURLToPath(import.meta.url), "../..");
const packages = ["tokens", "core", "react", "tailwind"];
const cssEntrypoints = ["./styles.css", "./tokens.css", "./theme.css", "./package.json"];
const keep = process.argv.includes("--keep");

function run(command, args, cwd = repo) {
  console.log(`\n$ ${command} ${args.join(" ")}`);
  const result = spawnSync(command, args, { cwd, stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    console.error(`\n✘ ${command} ${args.join(" ")} exited with ${result.status}`);
    process.exit(result.status ?? 1);
  }
}

const work = mkdtempSync(join(tmpdir(), "tessera-verify-"));
const packs = join(work, "packs");
const app = join(work, "app");
mkdirSync(packs);
mkdirSync(app);

run("pnpm", ["--filter", "./packages/*", "build"]);

for (const name of packages) {
  const dir = join(repo, "packages", name);
  run("pnpm", ["exec", "publint", "--pack", "pnpm", "--strict", dir]);
  run("pnpm", ["pack", "--pack-destination", packs], dir);
}

const tarballs = Object.fromEntries(
  readdirSync(packs).map((file) => {
    const name = file.replace(/^tesseraui-/, "").replace(/-\d+\.\d+\.\d+.*\.tgz$/, "");
    return [`@tesseraui/${name}`, join(packs, file)];
  }),
);

for (const tarball of Object.values(tarballs)) {
  run("pnpm", [
    "exec",
    "attw",
    tarball,
    "--profile",
    "esm-only",
    "--exclude-entrypoints",
    ...cssEntrypoints,
  ]);
}

const local = Object.fromEntries(
  Object.entries(tarballs).map(([name, path]) => [name, `file:${path}`]),
);

writeFileSync(
  join(app, "package.json"),
  JSON.stringify(
    {
      name: "tessera-consumer",
      private: true,
      type: "module",
      dependencies: { ...local, react: "^19.0.0", "react-dom": "^19.0.0" },
      devDependencies: {
        "@types/react": "^19.0.0",
        "@types/react-dom": "^19.0.0",
        esbuild: "^0.25.0",
        typescript: "^5.9.0",
      },
      overrides: Object.fromEntries(Object.keys(local).map((name) => [name, `$${name}`])),
    },
    null,
    2,
  ),
);

writeFileSync(
  join(app, "check.mjs"),
  `import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import * as core from "@tesseraui/core";
import * as react from "@tesseraui/react";
import * as tokens from "@tesseraui/tokens";
import tailwindPreset, { buildThemeCss } from "@tesseraui/tailwind";

const assert = (condition, message) => {
  if (!condition) {
    console.error("✘ " + message);
    process.exit(1);
  }
  console.log("✔ " + message);
};

assert(typeof core.useControllableState === "function", "@tesseraui/core exports hooks");
assert(core.toISODate(core.addDays({ year: 2026, month: 12, day: 31 }, 1)) === "2027-01-01", "date utilities work");
assert(typeof react.DataGrid === "function" && typeof react.Button === "function", "@tesseraui/react exports components");
assert(tokens.generateTheme({ accent: "#0E7C66", appearance: "light" }).passesAA, "@tesseraui/tokens generates themes");
assert(tailwindPreset.theme.extend.colors.surface === "var(--ts-surface)", "@tesseraui/tailwind exports the v3 preset");
assert(buildThemeCss().includes("@theme inline"), "@tesseraui/tailwind builds the v4 theme");

const html = renderToString(
  createElement(react.Field, { label: "E-mail" }, createElement(react.TextField, { type: "email" })),
);
assert(html.includes("ts-field"), "components render on the server from dist");

const dist = (file) => readFileSync(fileURLToPath(import.meta.resolve("@tesseraui/react").replace(/index\\.js$/, file)), "utf8");
assert(dist("button.js").startsWith('"use client";'), "client modules keep the use client directive");
assert(dist("data-grid/data-grid-view.js").startsWith('"use client";'), "nested client modules keep the directive");
assert(!dist("card.js").includes('"use client"'), "Card stays server-safe");

for (const name of ["core", "react", "tokens", "tailwind"]) {
  const root = fileURLToPath(new URL("node_modules/@tesseraui/" + name + "/", import.meta.url));
  assert(existsSync(root + "README.md") && existsSync(root + "LICENSE"), "@tesseraui/" + name + " ships README and LICENSE");
}

for (const specifier of [
  "@tesseraui/react/styles.css",
  "@tesseraui/react/styles/data-grid.css",
  "@tesseraui/tokens/tokens.css",
  "@tesseraui/tailwind/theme.css",
]) {
  assert(existsSync(fileURLToPath(import.meta.resolve(specifier))), specifier + " resolves to a file");
}
`,
);

writeFileSync(
  join(app, "app.tsx"),
  `import { useControllableState } from "@tesseraui/core";
import { Button, DataGrid, type DataGridColumn, Field, Select, TextField } from "@tesseraui/react";
import { cssVar, generateTheme, type ThemeName } from "@tesseraui/tokens";
import { preset, type TailwindPreset } from "@tesseraui/tailwind";

interface Row {
  id: string;
  total: number;
}

const columns: DataGridColumn<Row>[] = [{ id: "total", header: "Total", accessor: (row) => row.total, type: "number" }];
const appearance: ThemeName = "dark";
const theme = generateTheme({ accent: "#5B43D6", appearance });
const tailwind: TailwindPreset = preset;

export function App() {
  const [value, setValue] = useControllableState<string | null>({ defaultValue: "a" });
  return (
    <main style={{ color: cssVar("text") }} data-pass={theme.passesAA} data-tw={tailwind.darkMode[0]}>
      <Field label="Plan">
        <Select value={value} onValueChange={setValue} options={[{ value: "a", label: "A" }]} />
      </Field>
      <Field label="Name">
        <TextField defaultValue="x" />
      </Field>
      <DataGrid aria-label="Rows" columns={columns} rows={[{ id: "1", total: 1 }]} getRowId={(row) => row.id} />
      <Button variant="primary">Save</Button>
    </main>
  );
}
`,
);

writeFileSync(
  join(app, "app-error.tsx"),
  `import { Button } from "@tesseraui/react";

// @ts-expect-error the variant does not exist
export const wrong = <Button variant="nope">Save</Button>;
`,
);

const compilerOptions = {
  strict: true,
  jsx: "react-jsx",
  target: "ES2022",
  noEmit: true,
  skipLibCheck: false,
  types: [],
};
writeFileSync(
  join(app, "tsconfig.bundler.json"),
  JSON.stringify({
    compilerOptions: { ...compilerOptions, module: "ESNext", moduleResolution: "bundler" },
    files: ["app.tsx", "app-error.tsx"],
  }),
);
writeFileSync(
  join(app, "tsconfig.node.json"),
  JSON.stringify({
    compilerOptions: { ...compilerOptions, module: "NodeNext", moduleResolution: "NodeNext" },
    files: ["app.tsx", "app-error.tsx"],
  }),
);
writeFileSync(join(app, "styles.css"), '@import "@tesseraui/react/styles.css";\n');

run("npm", ["install", "--no-audit", "--no-fund", "--loglevel=error"], app);
run("node", ["check.mjs"], app);
run("npx", ["tsc", "-p", "tsconfig.bundler.json"], app);
run("npx", ["tsc", "-p", "tsconfig.node.json"], app);
run("npx", ["esbuild", "styles.css", "--bundle", "--outfile=out.css", "--log-level=warning"], app);

const css = readFileSync(join(app, "out.css"), "utf8");
for (const needle of ["@layer tessera.tokens", "--ts-accent:", ".ts-button", ".ts-data-grid"]) {
  if (!css.includes(needle)) {
    console.error(`✘ bundled styles.css is missing ${needle}`);
    process.exit(1);
  }
}
console.log("✔ styles.css bundles with tokens and component styles");

if (keep) {
  console.log(`\nKept ${work}`);
} else {
  rmSync(work, { recursive: true, force: true });
}
console.log("\n✔ All packages verified.");
