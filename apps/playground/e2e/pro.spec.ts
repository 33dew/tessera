import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

async function axe(page: Page, disabled: string[] = []) {
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .every(
        (animation) =>
          animation.playState !== "running" ||
          animation.effect?.getTiming().iterations === Number.POSITIVE_INFINITY,
      ),
  );
  const results = await new AxeBuilder({ page }).disableRules(disabled).analyze();
  const violations = results.violations.map((violation) => ({
    id: violation.id,
    nodes: violation.nodes.map((node) => `${node.target.join(" ")} · ${node.failureSummary ?? ""}`),
  }));
  expect(violations).toEqual([]);
}

const portaled = ["region"];

async function openPage(page: Page, path: string, heading: string) {
  await page.goto(path);
  await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
}

const focused = (page: Page) => page.evaluate(() => document.activeElement?.textContent ?? null);

for (const theme of ["light", "dark"] as const) {
  test(`DataGrid Pro has no axe violations (${theme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme });
    await openPage(page, "/#/data-grid-pro", "DataGrid Pro");
    await expect(page.getByText(/^1–25 of 5,000/)).toBeVisible({ timeout: 5000 });
    await axe(page);
    const grid = page.getByRole("treegrid", { name: "Orders, grouped" });
    await grid.getByRole("button", { name: "Customer column menu" }).click({ force: true });
    await expect(page.getByRole("menu", { name: "Customer column menu" })).toBeVisible();
    await axe(page, portaled);
    await page.keyboard.press("Escape");
    await grid.getByRole("button", { name: /Edit filter on Channel/ }).click();
    await expect(page.getByRole("dialog", { name: /Filter Channel/ })).toBeVisible();
    await axe(page, portaled);
  });

  test(`TreeView has no axe violations (${theme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme });
    await openPage(page, "/#/tree-view", "TreeView");
    await axe(page);
  });

  test(`CommandPalette has no axe violations (${theme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme });
    await openPage(page, "/#/command-palette", "CommandPalette");
    await axe(page);
    await page.keyboard.press("Control+k");
    await expect(page.getByRole("dialog", { name: "Command palette" })).toBeVisible();
    await page.keyboard.type("inv");
    await axe(page, portaled);
    await page.keyboard.type("qwrt");
    await expect(page.getByText("No results for “invqwrt”")).toBeVisible();
    await axe(page, portaled);
  });
}

test("DataGrid Pro edits, validates, pins, resizes and reorders", async ({ page }) => {
  await openPage(page, "/#/data-grid-pro", "DataGrid Pro");
  const grid = page.getByRole("treegrid", { name: "Orders, grouped" });
  const header = (name: string) => grid.getByRole("columnheader", { name: new RegExp(`^${name}`) });

  await grid.locator('[data-cell="2:2"]').click();
  await page.keyboard.press("Enter");
  const editor = grid.getByRole("textbox", { name: /^Customer for/ });
  await expect(editor).toBeFocused();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("Northwind Wholesale");
  await page.keyboard.press("Enter");
  await expect(page.getByText(/Customer saved/)).toBeVisible();
  await expect(grid.locator('[data-cell="3:2"]')).toBeFocused();

  await grid.locator('[data-cell="2:6"]').click();
  await page.keyboard.press("Enter");
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("-12");
  await page.keyboard.press("Enter");
  const total = grid.getByRole("textbox", { name: /^Total for/ });
  await expect(total).toHaveAttribute("aria-invalid", "true");
  await expect(grid.getByText("Total can’t be negative.")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(total).toHaveCount(0);

  await grid.getByRole("button", { name: "Country column menu" }).click({ force: true });
  await page.getByRole("menuitem", { name: "Pin to left" }).click();
  await expect(header("Country")).toHaveAttribute("aria-sort", "none");
  expect(
    await header("Country").evaluate((node) =>
      node.closest("[data-zone]")?.getAttribute("data-zone"),
    ),
  ).toBe("start");

  const before = (await header("Customer").boundingBox())?.width ?? 0;
  const handle = grid.getByRole("separator", { name: "Resize Customer" });
  const box = await handle.boundingBox();
  if (box === null) throw new Error("no resize handle");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + 60, box.y + box.height / 2, { steps: 5 });
  await page.mouse.up();
  expect((await header("Customer").boundingBox())?.width ?? 0).toBeGreaterThan(before + 40);

  await header("Total").focus();
  await page.keyboard.press("Control+Shift+ArrowLeft");
  const order = await grid
    .getByRole("columnheader")
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("data-col-id")));
  expect(order.indexOf("total")).toBeLessThan(order.indexOf("items"));
  await expect(page.getByText(/^Moved Total\./)).toBeAttached();
});

test("DataGrid Pro server demo recovers from a failed request", async ({ page }) => {
  await openPage(page, "/#/data-grid-pro", "DataGrid Pro");
  await expect(page.getByRole("grid", { name: "Orders from the server" })).toBeVisible();
  await expect(page.getByText(/^1–25 of 5,000/)).toBeVisible({ timeout: 5000 });
  await page.getByRole("switch", { name: "Fail the next requests" }).click();
  await page.getByRole("button", { name: "Page 2", exact: true }).click();
  const retry = page.getByRole("button", { name: "Retry" });
  await expect(retry).toBeVisible({ timeout: 5000 });
  await retry.click();
  await expect(retry).toBeVisible({ timeout: 5000 });
  await page.getByRole("switch", { name: "Fail the next requests" }).click();
  await expect(retry).toHaveCount(0, { timeout: 5000 });
  await expect(page.getByText(/^26–50 of 5,000/)).toBeVisible();
});

test("TreeView follows the APG tree keyboard pattern and loads lazily", async ({ page }) => {
  await openPage(page, "/#/tree-view", "TreeView");
  const tree = page.getByRole("tree", { name: "Northwind Drive" });
  await tree.getByRole("treeitem", { name: /Northwind Drive/ }).focus();
  await page.keyboard.press("ArrowDown");
  expect(await focused(page)).toContain("Invoices");
  await page.keyboard.press("ArrowLeft");
  await expect(tree.getByRole("treeitem", { name: /^2026/ })).toHaveCount(0);
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  expect(await focused(page)).toContain("2026");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  expect(await focused(page)).toContain("Invoices");

  const contracts = tree.getByRole("treeitem", { name: /Contracts/ });
  await contracts.focus();
  await page.keyboard.press("Space");
  await expect(contracts).toHaveAttribute("aria-checked", "false");
  await page.keyboard.press("Space");
  await expect(contracts).toHaveAttribute("aria-checked", "true");

  const exports = tree.getByRole("treeitem", { name: /^Exports/ });
  await exports.focus();
  await page.keyboard.press("ArrowRight");
  await expect(exports).toHaveAttribute("aria-busy", "true");
  await expect(tree.getByRole("treeitem", { name: /export-2019\.csv/ })).toBeVisible({
    timeout: 5000,
  });
  await expect(exports).not.toHaveAttribute("aria-busy");

  const archive = tree.getByRole("treeitem", { name: /^Archive/ });
  await archive.focus();
  await page.keyboard.press("ArrowRight");
  await expect(
    page.getByRole("status").filter({ hasText: "Couldn’t load the contents of Archive" }),
  ).toBeAttached({
    timeout: 5000,
  });
  await page.keyboard.press("ArrowRight");
  await expect(tree.getByRole("treeitem", { name: /archive-2019\.csv/ })).toBeVisible({
    timeout: 5000,
  });
});

test("TreeView renders a 50 000-node tree virtually", async ({ page }) => {
  await openPage(page, "/#/tree-view", "TreeView");
  await page.getByRole("button", { name: "Expand all" }).click();
  const tree = page.getByRole("tree", { name: "Warehouses" });
  expect(await tree.getByRole("treeitem").count()).toBeLessThan(60);
  await tree.getByRole("treeitem").first().focus();
  const started = Date.now();
  await page.keyboard.press("End");
  expect(await focused(page)).toContain("Bin 4");
  await expect(page.locator(":focus")).toHaveAttribute("aria-level", "4");
  expect(Date.now() - started).toBeLessThan(1000);
});

test("CommandPalette opens with the hotkey, ranks results and runs commands", async ({ page }) => {
  await openPage(page, "/#/command-palette", "CommandPalette");
  await page.keyboard.press("Control+k");
  const input = page.getByRole("combobox", { name: /Search commands/ });
  await expect(input).toBeFocused();
  await expect(page.getByRole("group", { name: "Recent" })).toBeVisible();
  await page.keyboard.type("crin");
  const active = page.locator('[role="option"][aria-selected="true"]');
  await expect(active).toContainText("Create invoice");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "Command palette" })).toHaveCount(0);
  await expect(page.getByRole("log", { name: "Command log" })).toContainText("Created an invoice");

  await page.keyboard.press("g");
  await page.keyboard.press("i");
  await expect(page.getByRole("log", { name: "Command log" })).toContainText("Opened Invoices");

  await page.getByRole("button", { name: /Search…/ }).click();
  await page.keyboard.type("#");
  await expect(
    page.getByRole("dialog", { name: "Command palette" }).getByRole("group"),
  ).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: /Search…/ })).toBeFocused();
});

test("New pages fit 390px without horizontal page scroll", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [path, heading] of [
    ["/#/data-grid-pro", "DataGrid Pro"],
    ["/#/tree-view", "TreeView"],
    ["/#/command-palette", "CommandPalette"],
  ] as const) {
    await openPage(page, path, heading);
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(390);
  }
  await page.keyboard.press("Control+k");
  const box = await page.getByRole("dialog", { name: "Command palette" }).boundingBox();
  expect(box?.width).toBeLessThanOrEqual(390);
});
