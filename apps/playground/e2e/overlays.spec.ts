import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page, test } from "@playwright/test";

const portaled = ["region"];

const densityLabels = { compact: "Compact", default: "Default", comfortable: "Comfortable" };

async function open(page: Page) {
  await page.goto("/#/overlays");
  await expect(page.getByRole("heading", { level: 1, name: "Overlays" })).toBeVisible();
}

const section = (page: Page, name: RegExp) => page.getByRole("region", { name });

async function settle(page: Page) {
  await page.waitForFunction(() =>
    document.getAnimations().every((animation) => animation.playState !== "running"),
  );
}

async function axe(page: Page, disabledRules: string[] = []) {
  await settle(page);
  const results = await new AxeBuilder({ page }).disableRules(disabledRules).analyze();
  expect(results.violations).toEqual([]);
}

async function box(locator: Locator) {
  const result = await locator.boundingBox();
  if (result === null) throw new Error("Element has no box");
  return result;
}

for (const theme of ["light", "dark"] as const) {
  for (const density of ["compact", "default", "comfortable"] as const) {
    test(`Overlays have no axe violations while open (${theme}, ${density})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme });
      await open(page);
      await page.getByRole("radio", { name: densityLabels[density], exact: true }).check();
      await axe(page);

      await page.getByRole("button", { name: "Share", exact: true }).click();
      await expect(page.getByRole("dialog", { name: "Share invoice" })).toBeVisible();
      await axe(page, portaled);
      await page.keyboard.press("Escape");

      await page.getByRole("button", { name: "Duplicate", exact: true }).hover();
      await expect(page.getByRole("tooltip")).toBeVisible();
      await axe(page, portaled);
      expect(
        await page
          .getByRole("button", { name: "Duplicate", exact: true })
          .evaluate((node) => node.getAttribute("aria-describedby")),
      ).not.toBeNull();
      await page.mouse.move(0, 0);

      const actions = page.getByRole("button", { name: "Actions", exact: true });
      await actions.focus();
      await page.keyboard.press("Enter");
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("ArrowRight");
      await expect(page.getByRole("menu", { name: "Move to warehouse" })).toBeVisible();
      await axe(page, portaled);
      await page.keyboard.press("Escape");
      await page.keyboard.press("Escape");

      await page.getByRole("button", { name: "Invite member" }).click();
      await expect(page.getByRole("dialog", { name: "Invite team member" })).toBeVisible();
      await axe(page, portaled);
      await page.keyboard.press("Escape");

      await page.getByRole("button", { name: "Delete project" }).click();
      await expect(page.getByRole("alertdialog")).toBeVisible();
      await axe(page, portaled);
      await page.keyboard.press("Escape");

      await page.getByRole("button", { name: "Open order #10492" }).click();
      await expect(page.getByRole("dialog", { name: "Order #10492" })).toBeVisible();
      await axe(page, portaled);
      await page.keyboard.press("Escape");

      await page.getByRole("button", { name: "Success", exact: true }).click();
      await page.getByRole("button", { name: "Error", exact: true }).click();
      await expect(page.getByRole("region", { name: "Notifications (F8)" })).toContainText(
        "Couldn’t sync with Stripe",
      );
      await axe(page, portaled);
    });
  }
}

test("popover flips and shifts to stay in view at the viewport edges", async ({ page }) => {
  await open(page);
  const share = page.getByRole("button", { name: "Share", exact: true });
  const shareBox = await box(share);
  await page.setViewportSize({
    width: 1280,
    height: Math.round(shareBox.y + shareBox.height + 16),
  });
  await share.click();
  const dialog = page.getByRole("dialog", { name: "Share invoice" });
  await expect(dialog).toHaveAttribute("data-side", "top");
  await settle(page);
  const triggerBox = await box(share);
  const dialogBox = await box(dialog);
  expect(dialogBox.y + dialogBox.height).toBeLessThanOrEqual(triggerBox.y);
  await page.keyboard.press("Escape");

  await page.setViewportSize({ width: 420, height: 720 });
  const left = page.getByRole("button", { name: "left start" });
  await left.scrollIntoViewIfNeeded();
  await left.click();
  const placed = page.getByRole("dialog", { name: "left start" });
  await expect(placed).toBeVisible();
  await settle(page);
  const placedBox = await box(placed);
  expect(placedBox.x).toBeGreaterThanOrEqual(0);
  expect(placedBox.x + placedBox.width).toBeLessThanOrEqual(420);
});

test("modal traps focus, restores it and closes nested layers one at a time", async ({ page }) => {
  await open(page);
  const trigger = page.getByRole("button", { name: "Invite member" });
  await trigger.click();
  const modal = page.getByRole("dialog", { name: "Invite team member" });
  await expect(page.getByRole("textbox", { name: "Work email" })).toBeFocused();
  for (let i = 0; i < 12; i += 1) {
    await page.keyboard.press("Tab");
    expect(await modal.evaluate((node) => node.contains(document.activeElement))).toBe(true);
  }
  await page.getByRole("button", { name: "Use an invite link instead" }).click();
  const nested = page.getByRole("dialog", { name: "Invite link" });
  await expect(nested).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(nested).toBeHidden();
  await expect(modal).toBeVisible();
  await expect(page.getByRole("button", { name: "Use an invite link instead" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(modal).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(page.locator("html")).not.toHaveAttribute("data-scroll-locked", /.*/);
});

test("a menu inside a drawer closes before the drawer", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Open order #10492" }).click();
  const drawer = page.getByRole("dialog", { name: "Order #10492" });
  await expect(drawer).toHaveAttribute("data-side", "right");
  await drawer.getByRole("button", { name: "More order actions" }).click();
  await expect(page.getByRole("menu")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toBeHidden();
  await expect(drawer).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();
});

test("alert dialog needs the exact project name", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Delete project" }).click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
  const confirm = dialog.getByRole("button", { name: "Delete project" });
  await expect(confirm).toBeDisabled();
  await dialog.getByRole("textbox").fill("northwind-billing");
  await expect(confirm).toBeEnabled();
  await confirm.click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("region", { name: "Notifications (F8)" })).toContainText(
    "Project northwind-billing deleted",
  );
});

test("menu opens a submenu from the keyboard and selects in it", async ({ page }) => {
  await open(page);
  const trigger = page.getByRole("button", { name: "Actions", exact: true });
  await trigger.focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("menuitem", { name: /Edit details/ })).toBeFocused();
  await page.keyboard.press("m");
  const sub = page.getByRole("menuitem", { name: "Move to warehouse" });
  await expect(sub).toBeFocused();
  await page.keyboard.press("ArrowRight");
  const submenu = page.getByRole("menu", { name: "Move to warehouse" });
  await expect(submenu).toBeVisible();
  const subBox = await box(submenu);
  const parentBox = await box(page.getByRole("menu", { name: "Actions" }));
  expect(subBox.x).toBeGreaterThanOrEqual(parentBox.x + parentBox.width - 8);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("menuitemradio", { name: /Berlin/ })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await expect(section(page, /Menu and ContextMenu/)).toContainText("Warehouse BER-1");
});

test("submenu stays open while the pointer crosses other items toward it", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Actions", exact: true }).click();
  const sub = page.getByRole("menuitem", { name: "Move to warehouse" });
  await sub.hover();
  const submenu = page.getByRole("menu", { name: "Move to warehouse" });
  await expect(submenu).toBeVisible();
  const from = await box(sub);
  const target = await box(page.getByRole("menuitemradio", { name: /Hamburg/ }));
  await page.mouse.move(from.x + from.width - 10, from.y + from.height / 2);
  await page.mouse.move(target.x + 20, target.y + target.height / 2, { steps: 8 });
  await expect(submenu).toBeVisible();
  await expect(page.getByRole("menuitemradio", { name: /Hamburg/ })).toBeFocused();
});

test("context menu opens on right-click and from the keyboard on a file row", async ({ page }) => {
  await open(page);
  const row = page.getByRole("row", { name: "orders-q3.csv" });
  await row.click({ button: "right" });
  const menu = page.getByRole("menu", { name: "orders-q3.csv" });
  await expect(menu).toBeVisible();
  await expect(row).toHaveAttribute("data-state", "open");
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await row.focus();
  await page.keyboard.press("Shift+F10");
  await expect(page.getByRole("menuitem", { name: /Open/ })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(row).toBeFocused();
});

test.describe("toasts", () => {
  test("queue behind a visible limit of three and expand on hover", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Send 5 invoices" }).click();
    const region = page.getByRole("region", { name: "Notifications (F8)" });
    const toasts = region.locator(".ts-toast");
    await expect(toasts).toHaveCount(3);
    await expect(toasts.first()).toContainText("Invoice 5 of 5 sent");
    await expect(toasts.first()).toContainText("+2 more");
    await toasts.first().hover();
    await expect(region.locator("ol")).toHaveAttribute("data-expanded", "");
    await expect(toasts.first()).toHaveAttribute("data-paused", "");
  });

  test("undo shows a countdown, pauses on hover and cancels the action", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Delete with undo" }).click();
    const region = page.getByRole("region", { name: "Notifications (F8)" });
    const item = region.locator(".ts-toast", { hasText: "Order #10488 deleted" });
    await expect(item).toBeVisible();
    await item.evaluate((node) =>
      Promise.all(node.getAnimations().map((animation) => animation.finished)),
    );
    await item.hover();
    await expect(item).toHaveAttribute("data-paused", "");
    await page.waitForTimeout(5500);
    await expect(item).toBeVisible();
    await item.getByRole("button", { name: /Undo/ }).click();
    await expect(region).toContainText("Order #10488 restored");
  });

  test("loading resolves in place and F8 moves focus to the region", async ({ page }) => {
    await open(page);
    const trigger = page.getByRole("button", { name: "Export (loading → success)" });
    await trigger.click();
    const region = page.getByRole("region", { name: "Notifications (F8)" });
    await expect(region.locator(".ts-toast")).toHaveCount(1);
    await expect(region.locator(".ts-toast")).toHaveAttribute("data-variant", "loading");
    await expect(region.locator(".ts-toast")).toHaveAttribute("data-variant", "success", {
      timeout: 4000,
    });
    await expect(region.locator(".ts-toast")).toHaveCount(1);
    await expect(page.getByRole("status")).toContainText("Export ready");
    await page.keyboard.press("F8");
    await expect(region.locator("ol")).toBeFocused();
  });

  test("swipe to dismiss", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Error", exact: true }).click();
    const item = page.locator(".ts-toast", { hasText: "Couldn’t sync with Stripe" });
    await expect(item).toBeVisible();
    const start = await box(item);
    await page.mouse.move(start.x + 40, start.y + 12);
    await page.mouse.down();
    await page.mouse.move(start.x + 200, start.y + 12, { steps: 6 });
    await page.mouse.up();
    await expect(item).toHaveCount(0);
  });
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test("the drawer becomes a bottom sheet that snaps and drags to close", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Open order #10492" }).click();
    const sheet = page.getByRole("dialog", { name: "Order #10492" });
    await expect(sheet).toHaveAttribute("data-sheet", "");
    await expect(sheet).toHaveAttribute("data-side", "bottom");
    await settle(page);
    const full = await box(sheet);
    expect(full.width).toBe(390);
    expect(full.y + full.height).toBeCloseTo(844, 0);
    const handle = sheet.getByRole("button", { name: "Resize sheet" });
    const handleBox = await box(handle);
    expect(handleBox.height).toBeGreaterThanOrEqual(44);
    await handle.focus();
    await page.keyboard.press("ArrowDown");
    await expect.poll(async () => (await box(sheet)).height).toBeLessThan(full.height);
    await axe(page);

    const x = handleBox.x + handleBox.width / 2;
    const y = handleBox.y + handleBox.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + 80, { steps: 5 });
    await page.mouse.move(x, y + 200, { steps: 5 });
    await page.mouse.up();
    await expect(sheet).toBeHidden();
    await expect(page.getByRole("button", { name: "Open order #10492" })).toBeFocused();
  });

  test("toasts span the width at the bottom", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Info", exact: true }).click();
    const item = page.locator(".ts-toast", { hasText: "Maintenance on Sunday" });
    await expect(item).toBeVisible();
    const toastBox = await box(item);
    expect(toastBox.width).toBeGreaterThan(330);
    expect(toastBox.y + toastBox.height).toBeGreaterThan(780);
  });
});
