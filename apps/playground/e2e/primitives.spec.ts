import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/#/primitives");
});

test("dialog traps focus, closes on Escape and restores focus", async ({ page }) => {
  const trigger = page.getByRole("button", { name: "Open dialog" });
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "Rename project" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("textbox", { name: "Project name" })).toBeFocused();
  await expect(page.locator("html")).toHaveAttribute("data-scroll-locked", "");

  await page.keyboard.press("Shift+Tab");
  await expect(dialog.getByRole("button", { name: "Close" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(dialog.getByRole("textbox", { name: "Project name" })).toBeFocused();

  const stateDuringExit = await page.evaluate(async () => {
    document.activeElement?.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
    await new Promise((resolve) => setTimeout(resolve, 60));
    return document.querySelector(".pg-dialog")?.getAttribute("data-state");
  });
  expect(stateDuringExit).toBe("closed");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(page.locator("html")).not.toHaveAttribute("data-scroll-locked", "");
});

test("dialog closes on a click outside", async ({ page }) => {
  await page.getByRole("button", { name: "Open dialog" }).click();
  const dialog = page.getByRole("dialog", { name: "Rename project" });
  await expect(dialog).toBeVisible();
  await page.mouse.click(8, 8);
  await expect(dialog).toBeHidden();
});

test("nested layers close from the top", async ({ page }) => {
  await page.getByRole("button", { name: "Filters" }).click();
  const filters = page.getByRole("group", { name: "Filters" });
  await filters.getByRole("button", { name: "Status" }).click();
  const status = page.getByRole("group", { name: "Status filter" });
  await status.getByRole("checkbox", { name: "Overdue" }).check();
  await expect(filters).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(status).toBeHidden();
  await expect(filters).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(filters).toBeHidden();
});

test("toolbar uses a roving tabindex", async ({ page }) => {
  const toolbar = page.getByRole("toolbar", { name: "Text formatting" });
  await toolbar.getByRole("button", { name: "Bold" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(toolbar.getByRole("button", { name: "Italic" })).toBeFocused();
  await page.keyboard.press("End");
  await expect(toolbar.getByRole("button", { name: "Underline" })).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(toolbar.getByRole("button", { name: "Bold" })).toBeFocused();
  await expect(toolbar.locator('[tabindex="0"]')).toHaveCount(1);
});

test("listbox typeahead jumps and cycles", async ({ page }) => {
  const listbox = page.getByRole("listbox", { name: "Country" });
  await listbox.focus();
  await page.keyboard.press("f");
  await expect(listbox.getByRole("option", { selected: true })).toHaveText("Finland");
  await page.waitForTimeout(600);
  await page.keyboard.press("p");
  await expect(listbox.getByRole("option", { selected: true })).toHaveText("Poland");
  await page.keyboard.press("p");
  await expect(listbox.getByRole("option", { selected: true })).toHaveText("Portugal");
});

test("controllable state works in both modes", async ({ page }) => {
  await expect(page.getByText("Content of the uncontrolled disclosure.")).toBeVisible();
  await page.getByRole("button", { name: "Controlled", exact: true }).click();
  await expect(page.getByText("Controlled open: true")).toBeVisible();
  await expect(page.getByText("Content of the controlled disclosure.")).toBeVisible();
});
