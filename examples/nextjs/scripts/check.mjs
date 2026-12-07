import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const port = 4310;
const next = fileURLToPath(import.meta.resolve("next/dist/bin/next"));
const server = spawn(process.execPath, [next, "start", "-p", String(port)], { stdio: "inherit" });
const stop = () => server.kill("SIGTERM");
process.on("exit", stop);

async function waitForServer() {
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      const response = await fetch(`http://localhost:${port}/`);
      if (response.ok) return response.text();
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error("next start did not respond");
}

const html = await waitForServer();
const failures = [];
if (!html.includes("ts-table")) failures.push("the server HTML has no table");
if (!html.includes("ts-stat")) failures.push("the server HTML has no Stat");

const browser = await chromium.launch();
const page = await browser.newPage();
const messages = [];
page.on("console", (message) => {
  if (message.type() === "error" || message.type() === "warning") messages.push(message.text());
});
page.on("pageerror", (error) => messages.push(String(error)));
await page.goto(`http://localhost:${port}/`, { waitUntil: "networkidle" });
await page.getByRole("checkbox", { name: "INV-2041" }).check();
await page.getByRole("button", { name: "Send reminder" }).click();
await page.getByText("Reminder sent for 1").first().waitFor();
await page.getByRole("combobox", { name: "Currency" }).click();
await page.getByRole("option", { name: "Polish złoty" }).click();
await page.getByText("Selected: PLN").waitFor();
await browser.close();

failures.push(...messages.map((message) => `console: ${message}`));
if (failures.length > 0) {
  console.error(failures.join("\n"));
  process.exit(1);
}
console.log("✔ Next.js example renders on the server and hydrates without errors");
process.exit(0);
