import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const dashboards = [
  { name: "Orders", path: "/#/dashboard/orders" },
  { name: "Analytics", path: "/#/dashboard/analytics" },
  { name: "Settings", path: "/#/dashboard/settings" },
];

for (const theme of ["light", "dark"] as const) {
  for (const dashboard of dashboards) {
    test(`${dashboard.name} dashboard has no axe violations in the ${theme} theme`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: theme });
      await page.goto(dashboard.path);
      await expect(page.getByRole("heading", { level: 1, name: dashboard.name })).toBeVisible();
      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations).toEqual([]);
    });
  }
}

for (const dashboard of dashboards) {
  test(`${dashboard.name} dashboard fits a 390px screen`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(dashboard.path);
    await expect(page.getByRole("heading", { level: 1, name: dashboard.name })).toBeVisible();
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(390);
  });
}

test("Orders tabs filter the grid and Open shows the order panel", async ({ page }) => {
  await page.goto("/#/dashboard/orders");
  const grid = page.getByRole("grid", { name: "Orders" });
  await page.getByRole("tab", { name: /^Returns/ }).click();
  await expect(grid.getByText("Delivered", { exact: true })).toHaveCount(0);
  await expect(grid.getByText(/Refunded|Cancelled/).first()).toBeVisible();
  await page.getByRole("button", { name: "Close order details" }).click();
  await expect(page.getByRole("article", { name: /^#104/ })).toHaveCount(0);
  const first = grid.getByRole("button", { name: /^Open order / }).first();
  const label = await first.getAttribute("aria-label");
  await first.click();
  await expect(
    page.getByRole("article", { name: label?.replace("Open order ", "") ?? "" }),
  ).toBeVisible();
});

test("Analytics switches between the chart and its table", async ({ page }) => {
  await page.goto("/#/dashboard/analytics");
  await expect(page.getByRole("img", { name: /Revenue by channel/ })).toBeVisible();
  await page.getByRole("tab", { name: "Table" }).click();
  const table = page.getByRole("table", { name: "Revenue by channel and week" });
  await expect(table.getByRole("rowheader", { name: "W49" })).toBeVisible();
});

test("Settings validates the portal address before saving", async ({ page }) => {
  await page.goto("/#/dashboard/settings");
  const portal = page.getByRole("textbox", { name: "Portal address" });
  await expect(portal).toHaveAttribute("aria-invalid", "true");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Workspace settings saved")).toHaveCount(0);
  await portal.fill("north-wind");
  await expect(portal).not.toHaveAttribute("aria-invalid", "true");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("status").getByText("Workspace settings saved")).toBeVisible();
  await page.getByRole("tab", { name: /^Members/ }).click();
  await expect(page.getByRole("table", { name: "Workspace members" })).toBeVisible();
});

test("Theme menu forces a theme", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/#/dashboard/orders");
  await page.getByRole("button", { name: /Maja Kowalczyk/ }).click();
  await page.getByRole("menuitemradio", { name: "Dark" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("Settings Cancel restores the saved values", async ({ page }) => {
  await page.goto("/#/dashboard/settings");
  const name = page.getByRole("textbox", { name: "Workspace name" });
  const portal = page.getByRole("textbox", { name: "Portal address" });
  await name.fill("Contoso");
  await portal.fill("contoso");
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(name).toHaveValue("Northwind Ltd.");
  await expect(portal).toHaveValue("north_wind");
});

test("Leaving a dashboard keeps the playground theme", async ({ page }) => {
  await page.goto("/#/foundations");
  await page.getByRole("radio", { name: "Dark" }).check();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.goto("/#/dashboard/orders");
  await expect(page.getByRole("heading", { level: 1, name: "Orders" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: /Maja Kowalczyk/ }).click();
  await page.getByRole("menuitemradio", { name: "Light" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.goto("/#/foundations");
  await expect(page.getByRole("heading", { level: 1, name: "Foundations" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});
