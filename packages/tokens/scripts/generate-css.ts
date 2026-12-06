import { writeFileSync } from "node:fs";
import { buildCss } from "../src/css.ts";

const target = new URL("../src/tokens.css", import.meta.url);
writeFileSync(target, buildCss());
console.log(`Wrote ${target.pathname}`);
