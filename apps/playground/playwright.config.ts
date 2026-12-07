import { defineConfig, devices } from "@playwright/test";

const visual = process.env.TESSERA_VISUAL === "1";
const port = visual ? 4174 : 4173;

export default defineConfig({
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI && !visual ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  snapshotPathTemplate: "{testDir}/__screenshots__/{testFileName}/{arg}{ext}",
  expect: {
    toHaveScreenshot: { animations: "disabled", caret: "hide", scale: "css", maxDiffPixels: 0 },
  },
  use: {
    baseURL: `http://localhost:${port}`,
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      testDir: "e2e",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "visual",
      testDir: "visual",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 900 },
        deviceScaleFactor: 1,
        locale: "en-US",
        timezoneId: "Europe/Warsaw",
        colorScheme: "light",
      },
    },
  ],
  webServer: visual
    ? { command: "node scripts/serve.mjs dist 4174", port, reuseExistingServer: false }
    : {
        command: "node scripts/e2e-server.mjs 4173",
        port,
        reuseExistingServer: false,
        timeout: 180_000,
      },
});
