import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page, test } from "@playwright/test";

const densityLabels = { compact: "Compact", default: "Default", comfortable: "Comfortable" };

async function axe(page: Page) {
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .every(
        (animation) =>
          animation.playState !== "running" ||
          animation.effect?.getTiming().iterations === Number.POSITIVE_INFINITY,
      ),
  );
  const results = await new AxeBuilder({ page }).analyze();
  const violations = results.violations.map((violation) => ({
    id: violation.id,
    nodes: violation.nodes.map((node) => `${node.target.join(" ")} · ${node.failureSummary ?? ""}`),
  }));
  expect(violations).toEqual([]);
}

async function openPage(page: Page, path: string, heading: string) {
  await page.goto(path);
  await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
}

const focusedCell = (page: Page) =>
  page.evaluate(() => document.activeElement?.getAttribute("data-cell") ?? null);

for (const theme of ["light", "dark"] as const) {
  for (const density of ["compact", "default", "comfortable"] as const) {
    test(`Data display has no axe violations (${theme}, ${density})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme });
      await openPage(page, "/#/data-display", "Data display");
      await page.getByRole("radio", { name: densityLabels[density], exact: true }).check();
      await axe(page);
    });

    test(`DataGrid has no axe violations (${theme}, ${density})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme });
      await openPage(page, "/#/data-grid", "DataGrid");
      await page.getByRole("radio", { name: densityLabels[density], exact: true }).check();
      await page.getByRole("checkbox", { name: "Select order #10475" }).first().check();
      await axe(page);
    });
  }
}

test("Data display popovers and states have no axe violations", async ({ page }) => {
  await openPage(page, "/#/data-display", "Data display");
  await page.getByRole("button", { name: "Show 5 more people" }).first().click();
  await expect(page.getByRole("dialog", { name: "Project members: 9 people" })).toBeVisible();
  await axe(page);
  await page.keyboard.press("Escape");
  const table = page.getByRole("table", { name: "Recent orders" });
  await page.getByRole("checkbox", { name: "Select order #10471" }).check();
  await expect(page.getByRole("group", { name: "1 selected" })).toBeVisible();
  await page.getByRole("button", { name: "Loading", exact: true }).click();
  await expect(table).toHaveAttribute("aria-busy", "true");
  await axe(page);
  await page.getByRole("button", { name: "Empty", exact: true }).click();
  await expect(page.getByRole("heading", { name: "No orders yet" })).toBeVisible();
  await axe(page);
});

test("Table sorts from its header buttons and selects ranges with Shift", async ({ page }) => {
  await openPage(page, "/#/data-display", "Data display");
  const table = page.getByRole("table", { name: "Recent orders" });
  const total = table.getByRole("columnheader", { name: "Total" });
  await expect(table.getByRole("columnheader", { name: "Date" })).toHaveAttribute(
    "aria-sort",
    "descending",
  );
  await table.getByRole("button", { name: "Total" }).focus();
  await page.keyboard.press("Enter");
  await expect(total).toHaveAttribute("aria-sort", "ascending");
  await page.keyboard.press("Space");
  await expect(total).toHaveAttribute("aria-sort", "descending");
  const amounts = await table
    .locator("tbody td:last-child")
    .evaluateAll((cells) => cells.map((cell) => Number(cell.textContent?.replace(/[^\d.]/g, ""))));
  expect(amounts).toEqual([...amounts].sort((a, b) => b - a));

  await page.getByRole("checkbox", { name: "Select order #10471" }).focus();
  await page.keyboard.press("Space");
  const rows = table.locator("tbody tr");
  const third = await rows.nth(2).getByRole("checkbox").getAttribute("aria-label");
  await rows
    .nth(2)
    .getByRole("checkbox")
    .click({ modifiers: ["Shift"] });
  await expect(page.getByRole("group", { name: /selected/ })).toBeVisible();
  expect(third).toBeTruthy();
  const head = table.getByRole("columnheader", { name: "Customer" });
  const header = await head.boundingBox();
  const scrolled = await table.locator("..").evaluate((node) => {
    node.scrollTop = 200;
    return node.scrollTop;
  });
  expect(scrolled).toBeGreaterThan(0);
  expect((await head.boundingBox())?.y).toBeCloseTo(header?.y ?? 0, 0);
});

test("DataGrid follows the APG grid keyboard pattern", async ({ page }) => {
  await openPage(page, "/#/data-grid", "DataGrid");
  const grid = page.getByRole("grid", { name: "Orders", exact: true });
  await page.getByRole("button", { name: "Clear all", exact: true }).focus();
  await page.keyboard.press("Tab");
  await expect.poll(() => focusedCell(page)).toBe("0:0");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => focusedCell(page)).toBe("1:1");
  await expect(grid.locator('[data-cell="1:1"]')).toBeFocused();
  await page.keyboard.press("End");
  await expect.poll(() => focusedCell(page)).toBe("1:11");
  await page.keyboard.press("Enter");
  await expect(page.locator(":focus")).toHaveAccessibleName(/Open order/);
  await page.keyboard.press("Escape");
  await expect.poll(() => focusedCell(page)).toBe("1:11");
  await page.keyboard.press("Home");
  await page.keyboard.press("PageDown");
  await expect
    .poll(async () => Number((await focusedCell(page))?.split(":")[0]))
    .toBeGreaterThan(5);
  await page.keyboard.press("Control+End");
  await expect.poll(() => focusedCell(page)).toMatch(/^\d{3,}:11$/);
  const last = await grid
    .locator(":focus")
    .evaluate((node) => node.closest("[role=row]")?.getAttribute("aria-rowindex"));
  expect(Number(last)).toBe(Number(await grid.getAttribute("aria-rowcount")));
  await page.keyboard.press("Control+Home");
  await expect.poll(() => focusedCell(page)).toBe("0:0");

  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  const customer = grid.getByRole("columnheader", { name: "Customer" });
  await expect(customer).toHaveAttribute("aria-sort", "ascending");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Shift+Space");
  await expect(page.getByRole("group", { name: "3 selected" })).toBeVisible();
  await expect(grid.locator('[role="row"][aria-selected="true"]')).toHaveCount(3);
  await page.keyboard.press("Escape");
  await expect(grid.locator('[role="row"][aria-selected="true"]')).toHaveCount(0);
  await page.keyboard.press("/");
  await expect(page.getByRole("searchbox", { name: "Search orders" })).toBeFocused();
});

test("DataGrid sorts by several columns, filters and selects all", async ({ page }) => {
  await openPage(page, "/#/data-grid", "DataGrid");
  const grid = page.getByRole("grid", { name: "Orders", exact: true });
  const status = grid.getByRole("columnheader", { name: /Status/ });
  const total = grid.getByRole("columnheader", { name: /Total/ });
  await expect(status).toHaveAttribute("aria-sort", "ascending");
  await expect(total).toContainText("2");
  await grid.getByRole("columnheader", { name: /Items/ }).click({ modifiers: ["Shift"] });
  await expect(grid.getByRole("columnheader", { name: /Items/ })).toContainText("3");
  await grid.getByRole("columnheader", { name: /Date/ }).click();
  await expect(grid.getByRole("columnheader", { name: /Date/ })).toHaveAttribute(
    "aria-sort",
    "ascending",
  );
  await expect(status).toHaveAttribute("aria-sort", "none");

  await page.getByRole("button", { name: /^Overdue/ }).click();
  await expect(page.getByRole("button", { name: /Remove filter Status/ })).toBeVisible();
  const footer = page.locator(".ts-dg-count").first();
  await expect(footer).toContainText(/Showing \d+ of 1,284 rows/);
  const before = await footer.textContent();
  await page.getByRole("searchbox", { name: "Search orders" }).fill("zurich");
  await expect(footer).not.toHaveText(before ?? "");
  const customers = await grid
    .locator(".ts-dg-body [data-cell$=':2']")
    .evaluateAll((cells) => cells.map((cell) => cell.textContent));
  expect(customers.length).toBeGreaterThan(0);
  expect(customers.every((text) => text?.includes("Café Zürich"))).toBe(true);

  await page.getByRole("searchbox", { name: "Search orders" }).fill("no such order");
  await expect(page.getByText("No rows match these filters")).toBeVisible();
  await page.getByRole("button", { name: "Clear all filters" }).click();
  await expect(footer).toContainText("Showing 1,284 rows");

  await grid.locator('[data-cell="1:0"] input').click();
  await expect(page.getByRole("group", { name: "1 selected" })).toBeVisible();
  await page.getByRole("button", { name: "Select all 1,284" }).click();
  await expect(page.getByRole("group", { name: "1,284 selected" })).toBeVisible();
  await page.getByRole("button", { name: "Clear selection (Esc)" }).click();
  await grid.getByRole("checkbox", { name: "Select all rows" }).check();
  await expect(page.getByRole("group", { name: "1,284 selected" })).toBeVisible();
});

test("DataGrid renders 100 000 rows fast and scrolls without long frames", async ({ page }) => {
  test.setTimeout(60_000);
  await openPage(page, "/#/data-grid", "DataGrid");
  await page.getByRole("button", { name: "Render 100 000 rows" }).click();
  await expect(page.locator("[data-bench-status]")).toHaveAttribute(
    "data-bench-status",
    "Rendered",
    { timeout: 15_000 },
  );
  const grid = page.getByRole("grid", { name: "100 000 orders" });
  await expect(grid).toHaveAttribute("aria-rowcount", "100001");
  expect(await grid.getByRole("row").count()).toBeLessThan(60);
  await page.getByRole("button", { name: "Scroll top to bottom" }).click();
  await expect(page.locator("[data-bench-status]")).toHaveAttribute("data-bench-status", "Done", {
    timeout: 20_000,
  });
  const results = page.getByRole("definition");
  const read = async (index: number) =>
    Number((await results.nth(index).textContent())?.replace(/[^\d.]/g, ""));
  const firstRender = await read(0);
  const average = await read(1);
  const max = await read(2);
  console.log(`100k rows: first render ${firstRender} ms, frame avg ${average} ms, max ${max} ms`);
  expect(firstRender).toBeLessThan(1500);
  expect(average).toBeLessThan(50);
  expect(max).toBeLessThan(250);
  const lastRow = grid.locator('[role="row"][aria-rowindex="100001"]');
  await expect(lastRow).toBeAttached();
});

test("Data pages fit 390px without horizontal page scroll", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [path, heading] of [
    ["/#/data-display", "Data display"],
    ["/#/data-grid", "DataGrid"],
  ] as const) {
    await openPage(page, path, heading);
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(390);
  }
  const grid: Locator = page.getByRole("grid", { name: "Orders", exact: true });
  const box = await grid.boundingBox();
  expect(box?.width).toBeLessThanOrEqual(390);
  const select = grid.locator('[data-cell="1:0"]');
  const before = await select.boundingBox();
  await grid.evaluate((node) => {
    node.scrollLeft = 300;
  });
  expect((await select.boundingBox())?.x).toBeCloseTo(before?.x ?? 0, 0);
});
