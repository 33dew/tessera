import { writeFileSync } from "node:fs";
import { buildThemeCss } from "../src/theme.ts";

const target = new URL("../src/theme.css", import.meta.url);
writeFileSync(target, buildThemeCss());
console.log(`Wrote ${target.pathname}`);
