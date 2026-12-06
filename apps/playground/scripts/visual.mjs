import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const playground = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repo = resolve(playground, "../..");
const { version } = JSON.parse(
  readFileSync(resolve(playground, "node_modules/@playwright/test/package.json"), "utf8"),
);
const image = `mcr.microsoft.com/playwright:v${version}-noble`;
const platform = process.env.TESSERA_VISUAL_PLATFORM ?? "linux/arm64";
const args = process.argv.slice(2);
const skipBuild = args.includes("--no-build");
const playwrightArgs = args.filter((arg) => arg !== "--no-build");

function run(command, commandArgs, options = {}) {
  const result = spawnSync(command, commandArgs, { stdio: "inherit", ...options });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

if (!skipBuild) run("pnpm", ["build"], { cwd: playground });

if (process.env.TESSERA_VISUAL_IN_CONTAINER === "1") {
  run(
    process.execPath,
    [
      resolve(playground, "node_modules/@playwright/test/cli.js"),
      "test",
      "--project=visual",
      ...playwrightArgs,
    ],
    { cwd: playground, env: { ...process.env, TESSERA_VISUAL: "1" } },
  );
} else {
  const workdir = `/work/${relative(repo, playground)}`;
  run("docker", [
    "run",
    "--rm",
    "--init",
    "--ipc=host",
    `--platform=${platform}`,
    "--tmpfs=/tmp:size=2g,exec",
    `--volume=${repo}:/work`,
    `--workdir=${workdir}`,
    "--env=TESSERA_VISUAL_IN_CONTAINER=1",
    "--env=HOME=/tmp",
    ...(process.env.CI ? ["--env=CI=1"] : []),
    image,
    "node",
    "scripts/visual.mjs",
    "--no-build",
    ...playwrightArgs,
  ]);
}
