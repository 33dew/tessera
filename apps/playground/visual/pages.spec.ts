import { expect, type Page, test } from "@playwright/test";

test.skip(process.env.TESSERA_VISUAL !== "1", "Run through pnpm test:visual");

type Theme = "light" | "dark";
type Density = "compact" | "default" | "comfortable";

const densityLabels: Record<Density, string> = {
  compact: "Compact",
  default: "Default",
  comfortable: "Comfortable",
};

const pages = [
  { slug: "foundations", heading: "Foundations" },
  { slug: "primitives", heading: "Primitives" },
  { slug: "actions-forms", heading: "Actions and forms" },
  { slug: "overlays", heading: "Overlays" },
  { slug: "select", heading: "Select" },
  { slug: "navigation", heading: "Navigation" },
  { slug: "dates", heading: "Dates" },
  { slug: "data-display", heading: "Data display" },
  { slug: "data-grid", heading: "DataGrid" },
  { slug: "data-grid-pro", heading: "DataGrid Pro" },
  { slug: "tree-view", heading: "TreeView" },
  { slug: "command-palette", heading: "CommandPalette" },
] as const;

const densityPages = new Set(["actions-forms", "data-display", "data-grid", "tree-view"]);

async function open(
  page: Page,
  slug: string,
  heading: string,
  theme: Theme,
  density: Density = "default",
) {
  await page.clock.install({ time: new Date(2026, 11, 6, 11, 59, 59) });
  await page.clock.pauseAt(new Date(2026, 11, 6, 12));
  await page.emulateMedia({ colorScheme: theme });
  await page.goto(`/#/${slug}`);
  await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
  if (density !== "default") {
    await page.getByRole("radio", { name: densityLabels[density], exact: true }).check();
  }
  await page.evaluate(() => document.fonts.ready);
}

async function dismiss(page: Page, times = 1) {
  for (let index = 0; index < times; index++) {
    await page.keyboard.press("Escape");
  }
  await page.clock.runFor(500);
  await expect(page.locator("[role=dialog], [role=alertdialog], [role=menu]")).toHaveCount(0);
}

async function reveal(page: Page, name: string) {
  await page.evaluate(() => window.scrollTo(0, 0));
  const trigger = page.getByRole("button", { name, exact: true });
  await trigger.scrollIntoViewIfNeeded();
  return trigger;
}

async function act(page: Page, action: () => Promise<void>) {
  await action();
  await page.clock.runFor(500);
}

for (const theme of ["light", "dark"] as const) {
  for (const { slug, heading } of pages) {
    test(`${heading} · ${theme}`, async ({ page }) => {
      await open(page, slug, heading, theme);
      await expect(page).toHaveScreenshot(`${slug}-${theme}.png`, { fullPage: true });
    });
  }

  test(`Overlays open · ${theme}`, async ({ page }) => {
    await open(page, "overlays", "Overlays", theme);

    const share = await reveal(page, "Share");
    await act(page, async () => {
      await share.click();
    });
    await expect(page.getByRole("dialog", { name: "Share invoice" })).toBeVisible();
    await expect(page).toHaveScreenshot(`overlays-popover-${theme}.png`);
    await dismiss(page);

    const actions = await reveal(page, "Actions");
    await actions.focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await act(page, async () => {
      await page.keyboard.press("ArrowRight");
    });
    await expect(page.getByRole("menu", { name: "Move to warehouse" })).toBeVisible();
    await expect(page).toHaveScreenshot(`overlays-menu-${theme}.png`);
    await dismiss(page, 2);

    const invite = await reveal(page, "Invite member");
    await act(page, async () => {
      await invite.click();
    });
    await expect(page.getByRole("dialog", { name: "Invite team member" })).toBeVisible();
    await expect(page).toHaveScreenshot(`overlays-dialog-${theme}.png`);
    await dismiss(page);

    const remove = await reveal(page, "Delete project");
    await act(page, async () => {
      await remove.click();
    });
    await expect(page.getByRole("alertdialog")).toBeVisible();
    await expect(page).toHaveScreenshot(`overlays-alert-${theme}.png`);
    await dismiss(page);

    const order = await reveal(page, "Open order #10492");
    await act(page, async () => {
      await order.click();
    });
    await expect(page.getByRole("dialog", { name: "Order #10492" })).toBeVisible();
    await expect(page).toHaveScreenshot(`overlays-drawer-${theme}.png`);
  });
}

for (const theme of ["light", "dark"] as const) {
  test(`DataGrid Pro states · ${theme}`, async ({ page }) => {
    await open(page, "data-grid-pro", "DataGrid Pro", theme);
    const grid = page.getByRole("treegrid", { name: "Orders, grouped" });
    await grid.locator('[data-cell="2:6"]').click();
    await page.keyboard.press("Enter");
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.type("-12");
    await act(page, async () => {
      await page.keyboard.press("Enter");
    });
    await expect(grid.getByText("Total can’t be negative.")).toBeVisible();
    await expect(grid).toHaveScreenshot(`data-grid-pro-invalid-${theme}.png`);
    await page.keyboard.press("Escape");

    await act(page, async () => {
      await grid.getByRole("button", { name: "Customer column menu" }).click({ force: true });
    });
    await expect(page.getByRole("menu", { name: "Customer column menu" })).toBeVisible();
    await expect(page).toHaveScreenshot(`data-grid-pro-menu-${theme}.png`);
    await dismiss(page);

    await act(page, async () => {
      await grid.getByRole("button", { name: "Edit filter on Channel" }).click();
    });
    await expect(page.getByRole("dialog", { name: "Filter Channel" })).toBeVisible();
    await expect(page).toHaveScreenshot(`data-grid-pro-filter-${theme}.png`);
  });

  test(`CommandPalette open · ${theme}`, async ({ page }) => {
    await open(page, "command-palette", "CommandPalette", theme);
    await act(page, async () => {
      await page.keyboard.press("Control+k");
    });
    await page.keyboard.type("inv");
    await page.clock.runFor(500);
    await expect(page.getByRole("dialog", { name: "Command palette" })).toBeVisible();
    await expect(page).toHaveScreenshot(`command-palette-open-${theme}.png`);
    await page.keyboard.type("qwrt");
    await page.clock.runFor(500);
    await expect(page).toHaveScreenshot(`command-palette-empty-${theme}.png`);
  });

  test(`TreeView loading and error · ${theme}`, async ({ page }) => {
    await open(page, "tree-view", "TreeView", theme);
    const tree = page.getByRole("tree", { name: "Northwind Drive" });
    await tree.getByRole("treeitem", { name: /^Archive/ }).focus();
    await act(page, async () => {
      await page.keyboard.press("ArrowRight");
    });
    await tree.getByRole("treeitem", { name: /^Exports/ }).focus();
    await act(page, async () => {
      await page.keyboard.press("ArrowRight");
    });
    await expect(tree.getByText("Couldn’t load")).toBeVisible();
    await expect(tree.getByText("Loading…")).toBeVisible();
    await expect(tree).toHaveScreenshot(`tree-view-lazy-${theme}.png`);
  });
}

for (const density of ["compact", "comfortable"] as const) {
  for (const { slug, heading } of pages.filter((item) => densityPages.has(item.slug))) {
    test(`${heading} · light · ${density}`, async ({ page }) => {
      await open(page, slug, heading, "light", density);
      await expect(page).toHaveScreenshot(`${slug}-light-${density}.png`, { fullPage: true });
    });
  }
}

test("DataGrid with a selection · dark", async ({ page }) => {
  await open(page, "data-grid", "DataGrid", "dark");
  const grid = page.getByRole("grid", { name: "Orders", exact: true });
  await grid.locator('[data-cell="1:0"] input').click();
  await grid.locator('[data-cell="3:0"] input').click({ modifiers: ["Shift"] });
  await page.clock.runFor(500);
  await expect(page.getByRole("group", { name: "3 selected" })).toBeVisible();
  await grid.locator('[data-cell="2:3"]').focus();
  await expect(grid).toHaveScreenshot("data-grid-selection-dark.png");
});

const dashboards = [
  { slug: "dashboard/orders", heading: "Orders" },
  { slug: "dashboard/analytics", heading: "Analytics" },
  { slug: "dashboard/settings", heading: "Settings" },
] as const;

for (const theme of ["light", "dark"] as const) {
  for (const { slug, heading } of dashboards) {
    const name = slug.replace("/", "-");
    test(`Dashboard ${heading} · ${theme}`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 1200 });
      await open(page, slug, heading, theme);
      await expect(page).toHaveScreenshot(`${name}-${theme}.png`);
    });

    test(`Dashboard ${heading} · ${theme} · 390px`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await open(page, slug, heading, theme);
      await expect(page).toHaveScreenshot(`${name}-${theme}-mobile.png`);
    });
  }
}
