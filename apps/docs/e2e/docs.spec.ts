import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const pages = [
  {
    name: "landing",
    path: "",
    heading: "Komponenty do aplikacji, w których pracuje się na danych.",
  },
  { name: "guide", path: "start/pierwsze-kroki/", heading: "Pierwsze kroki" },
  { name: "component", path: "formularze/select/", heading: "Select" },
];

async function audit(page: Page): Promise<void> {
  await page.waitForLoadState("networkidle");
  const results = await new AxeBuilder({ page }).analyze();
  expect(
    results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
  ).toEqual([]);
}

for (const theme of ["light", "dark"] as const) {
  for (const entry of pages) {
    test(`${entry.name} has no axe violations in the ${theme} theme`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme });
      await page.goto(entry.path);
      await expect(page.getByRole("heading", { level: 1, name: entry.heading })).toBeVisible();
      await audit(page);
    });
  }
}

test("search opens with the keyboard, lists results and returns focus", async ({ page }) => {
  await page.goto("formularze/select/");
  const trigger = page.locator(".docs-header-mid .docs-search-trigger");
  await trigger.focus();
  await page.keyboard.press("ControlOrMeta+k");
  const dialog = page.getByRole("dialog", { name: "Szukaj w dokumentacji" });
  await expect(dialog).toBeVisible();
  const input = dialog.getByRole("combobox");
  await expect(input).toBeFocused();
  await input.fill("datagrid");
  const options = dialog.getByRole("option");
  await expect(options.first()).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await expect(input).toHaveAttribute("aria-activedescendant", /.+/);
  await audit(page);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("search navigates to the highlighted result with Enter", async ({ page }) => {
  await page.goto("start/wprowadzenie/");
  await page.keyboard.press("/");
  const input = page.getByRole("dialog", { name: "Szukaj w dokumentacji" }).getByRole("combobox");
  await input.fill("TreeView");
  await expect(page.getByRole("option").first()).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/dane\/tree-view\//);
});

test("theme select switches and remembers the theme", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("start/pierwsze-kroki/");
  const group = page.locator(".docs-header-theme").getByRole("radiogroup");
  await group.getByRole("radio", { name: "Motyw ciemny" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(group.getByRole("radio", { name: "Motyw ciemny" })).toHaveAttribute(
    "aria-checked",
    "true",
  );
  await group.getByRole("radio", { name: "Motyw ciemny" }).focus();
  await page.keyboard.press("ArrowLeft");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("package manager tabs follow the APG tabs pattern and stay in sync", async ({ page }) => {
  await page.goto("start/pierwsze-kroki/");
  const lists = page.getByRole("tablist", { name: "Menedżer pakietów" });
  await expect(lists).toHaveCount(3);
  const first = lists.first();
  await first.getByRole("tab", { name: "pnpm" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(first.getByRole("tab", { name: "yarn" })).toBeFocused();
  await expect(first.getByRole("tab", { name: "yarn" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel").first()).toContainText("yarn add @tesseraui/react");
  await expect(lists.nth(2).getByRole("tab", { name: "yarn" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await page.keyboard.press("End");
  await expect(first.getByRole("tab", { name: "bun" })).toBeFocused();
  await page.reload();
  await expect(page.getByRole("tabpanel").first()).toContainText("bun add @tesseraui/react");
});

test("copy button copies the code and announces it", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("start/pierwsze-kroki/");
  const button = page.getByRole("tabpanel").first().getByRole("button", { name: "Kopiuj kod" });
  await button.click();
  await expect(button).toContainText("Skopiowano");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    "pnpm add @tesseraui/react",
  );
});

test.describe("mobile", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("navigation drawer opens, traps the page and closes with Escape", async ({ page }) => {
    await page.goto("start/pierwsze-kroki/");
    const toggle = page.locator("[data-drawer-open]");
    await toggle.click();
    const drawer = page.locator("#docs-drawer");
    await expect(drawer).toBeVisible();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(drawer.getByRole("link", { name: "Pierwsze kroki" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await audit(page);
    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(toggle).toBeFocused();
  });

  test("table of contents collapses into a disclosure", async ({ page }) => {
    await page.goto("start/pierwsze-kroki/");
    const button = page.locator(".docs-tocbar-button");
    await button.click();
    await expect(button).toHaveAttribute("aria-expanded", "true");
    await page.locator(".docs-tocbar-list").getByRole("link", { name: "Style" }).click();
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await expect(page).toHaveURL(/#style$/);
  });

  for (const path of ["", "start/pierwsze-kroki/", "dane/data-grid/"]) {
    test(`page "${path || "landing"}" does not scroll horizontally`, async ({ page }) => {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBe(0);
    });
  }
});

test("landing workbench reacts to theme and density", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("");
  const stage = page.locator(".lp-wb-stage");
  await expect(stage).toHaveAttribute("data-theme", "light");
  const bar = page.locator(".lp-wb-bar");
  await bar.getByRole("button", { name: "Ciemny" }).click();
  await expect(stage).toHaveAttribute("data-theme", "dark");
  await bar.getByRole("button", { name: "Compact" }).click();
  await expect(stage).toHaveAttribute("data-density", "compact");
  await page.locator(".lp-command-trigger").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
});
