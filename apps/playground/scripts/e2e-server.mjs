import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { serve } from "./serve.mjs";

const playground = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const port = Number(process.argv[2] ?? 4173);
const parent = process.ppid;

const build = spawnSync(
  process.execPath,
  [resolve(playground, "node_modules/vite/bin/vite.js"), "build"],
  {
    cwd: playground,
    stdio: "inherit",
  },
);
if (build.status !== 0) process.exit(build.status ?? 1);

if (process.ppid !== parent) process.exit(0);

const server = serve(resolve(playground, "dist"), port);

setInterval(() => {
  if (process.ppid !== parent) {
    server.close();
    process.exit(0);
  }
}, 500).unref();

for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
  process.on(signal, () => {
    server.close();
    process.exit(0);
  });
}
