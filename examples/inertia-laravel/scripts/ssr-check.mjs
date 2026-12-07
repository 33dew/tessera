import { spawn } from "node:child_process";

const server = spawn(process.execPath, ["bootstrap/ssr/ssr.js"], { stdio: "inherit" });
process.on("exit", () => server.kill("SIGTERM"));

const page = {
  component: "Orders/Index",
  props: {
    errors: {},
    orders: [
      { id: 10471, customer: "Bergmann Logistik GmbH", status: "open", total: 4120 },
      { id: 10472, customer: "Marine Supply BV", status: "shipped", total: 1890.5 },
    ],
  },
  url: "/orders",
  version: "",
};

let body = null;
for (let attempt = 0; attempt < 40 && body === null; attempt++) {
  try {
    const response = await fetch("http://127.0.0.1:13714/render", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(page),
    });
    body = await response.json();
  } catch {
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
}

const html = body?.body ?? "";
const checks = [
  ["the DataGrid", "ts-data-grid"],
  ["the first order", "Bergmann Logistik GmbH"],
  ["the sidebar", "ts-sidebar"],
];
const missing = checks.filter(([, needle]) => !html.includes(needle)).map(([name]) => name);
if (missing.length > 0) {
  console.error(`✘ SSR output is missing ${missing.join(", ")}`);
  process.exit(1);
}
console.log("✔ Inertia SSR renders the orders page");
process.exit(0);
