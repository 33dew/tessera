import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const densityLabels = { compact: "Compact", default: "Default", comfortable: "Comfortable" };

async function settle(page: Page) {
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .every(
        (animation) =>
          animation.playState !== "running" ||
          animation.effect?.getTiming().iterations === Number.POSITIVE_INFINITY,
      ),
  );
}

const portaled = ["region"];

async function axe(page: Page, disabledRules: string[] = []) {
  await settle(page);
  const results = await new AxeBuilder({ page }).disableRules(disabledRules).analyze();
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

const activeOption = (combobox: ReturnType<Page["getByRole"]>) =>
  combobox.evaluate((node) => {
    const id = node.getAttribute("aria-activedescendant");
    return id ? (document.getElementById(id)?.textContent ?? null) : null;
  });

for (const theme of ["light", "dark"] as const) {
  for (const density of ["compact", "default", "comfortable"] as const) {
    test(`Select page has no axe violations with lists open (${theme}, ${density})`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: theme });
      await openPage(page, "/#/select", "Select");
      await page.getByRole("radio", { name: densityLabels[density], exact: true }).check();
      await axe(page);

      await page.getByRole("combobox", { name: "Ship from warehouse" }).click();
      await expect(page.getByRole("listbox", { name: "Ship from warehouse" })).toBeVisible();
      await axe(page, portaled);
      await page.keyboard.press("Escape");

      const customer = page.getByRole("combobox", { name: "Customer", exact: true });
      await customer.fill("berg");
      await expect(page.getByRole("listbox", { name: "Customer", exact: true })).toBeVisible();
      await axe(page, portaled);
      await page.keyboard.press("Escape");

      const labels = page.getByRole("combobox", { name: "Labels" });
      await labels.fill("bug");
      await expect(page.getByRole("option", { name: /Create label/ })).toBeVisible();
      await axe(page, portaled);
      await page.keyboard.press("Escape");
    });

    test(`Navigation page has no axe violations (${theme}, ${density})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme });
      await openPage(page, "/#/navigation", "Navigation");
      await page.getByRole("radio", { name: densityLabels[density], exact: true }).check();
      await axe(page);
      await page.getByRole("button", { name: "Show 3 hidden levels" }).click();
      await expect(page.getByRole("menu")).toBeVisible();
      await axe(page, portaled);
    });
  }

  test(`App layout has no axe violations (${theme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/#/app");
    await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();
    await axe(page);
  });
}

test("Select works with the keyboard and submits through the hidden select", async ({ page }) => {
  await openPage(page, "/#/select", "Select");
  const trigger = page.getByRole("combobox", { name: "Warehouse" }).first();
  await trigger.focus();
  await page.keyboard.press("ArrowDown");
  const listbox = page.getByRole("listbox");
  await expect(listbox).toBeVisible();
  expect(await activeOption(trigger)).toContain("Warsaw");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  expect(await activeOption(trigger)).toContain("Berlin");
  await page.keyboard.press("End");
  expect(await activeOption(trigger)).toContain("Hamburg");
  await page.keyboard.press("Home");
  await page.keyboard.type("g");
  expect(await activeOption(trigger)).toContain("Gdańsk");
  await page.keyboard.press("Enter");
  await expect(listbox).toBeHidden();
  await expect(trigger).toHaveText(/Gdańsk/);
  await expect(trigger).toBeFocused();
  expect(
    await page
      .locator('select[name="w-empty"]')
      .evaluate((node) => (node as HTMLSelectElement).value),
  ).toBe("gdn");
});

test("Select listbox matches the trigger width and stays in view", async ({ page }) => {
  await openPage(page, "/#/select", "Select");
  const trigger = page.getByRole("combobox", { name: "Ship from warehouse" });
  await trigger.click();
  const listbox = page.getByRole("listbox", { name: "Ship from warehouse" });
  await expect(listbox).toBeVisible();
  await settle(page);
  const [triggerBox, listBox] = await Promise.all([trigger.boundingBox(), listbox.boundingBox()]);
  expect(listBox?.width).toBeGreaterThanOrEqual((triggerBox?.width ?? 0) - 1);
  expect(Math.abs((listBox?.x ?? 0) - (triggerBox?.x ?? 0))).toBeLessThan(2);
});

test("Combobox filters, creates tags and removes the last with Backspace", async ({ page }) => {
  await openPage(page, "/#/select", "Select");
  const customer = page.getByRole("combobox", { name: "Customer", exact: true });
  await customer.fill("lodz");
  await expect(page.getByRole("option")).toHaveCount(1);
  await expect(page.getByRole("option")).toContainText("Łódź Textile Works");
  await page.keyboard.press("Enter");
  await expect(customer).toHaveValue("Łódź Textile Works");

  const labels = page.getByRole("combobox", { name: "Labels" });
  await labels.fill("bug");
  await page.getByRole("option", { name: /Create label/ }).waitFor();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: /^Show 4 more: .*, bug$/ })).toHaveText("+4");
  await expect(labels).toHaveValue("");
  await page.keyboard.press("Backspace");
  await expect(page.getByRole("button", { name: /^Show 3 more: .*priority-b$/ })).toBeAttached();
});

test("Combobox with 12,480 options stays virtualised and responsive", async ({ page }) => {
  await openPage(page, "/#/select", "Select");
  const billTo = page.getByRole("combobox", { name: "Bill to" });
  await billTo.click();
  const listbox = page.getByRole("listbox", { name: "Bill to" });
  await expect(listbox).toBeVisible();
  const rendered = await listbox.getByRole("option").count();
  expect(rendered).toBeGreaterThan(5);
  expect(rendered).toBeLessThan(40);
  await expect(listbox.getByRole("option").first()).toHaveAttribute("aria-setsize", "12480");
  await page.keyboard.press("End");
  for (let index = 0; index < 20; index += 1) await page.keyboard.press("PageDown");
  const position = await billTo.evaluate((node) => {
    const id = node.getAttribute("aria-activedescendant");
    return id ? document.getElementById(id)?.getAttribute("aria-posinset") : null;
  });
  expect(Number(position)).toBeGreaterThan(200);
  const started = Date.now();
  await billTo.selectText();
  await billTo.pressSequentially("9999", { delay: 0 });
  await expect(listbox.getByRole("option", { name: /9999/ }).first()).toBeVisible();
  expect(Date.now() - started).toBeLessThan(2000);
  await listbox.evaluate((node) => {
    node.scrollTop = node.scrollHeight;
  });
  expect(await listbox.getByRole("option").count()).toBeLessThan(40);
});

test("Combobox loads remote options and drops stale responses", async ({ page }) => {
  await openPage(page, "/#/select", "Select");
  const remote = page.getByRole("combobox", { name: "Customer (remote)" });
  await remote.pressSequentially("Mar", { delay: 50 });
  await expect(remote).toHaveAttribute("aria-busy", "true");
  await expect(remote).not.toHaveAttribute("aria-busy", "true", { timeout: 5000 });
  const options = page.getByRole("listbox").getByRole("option");
  await expect(options.first()).toContainText("Mar");
  expect(await options.allTextContents()).toEqual(
    expect.arrayContaining([expect.stringContaining("Mar")]),
  );
});

test("Tabs follow the APG keyboard model", async ({ page }) => {
  await openPage(page, "/#/navigation", "Navigation");
  const overview = page.getByRole("tab", { name: "Overview" });
  await overview.focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: /Orders/ })).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("End");
  await expect(page.getByRole("tab", { name: "Activity" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("tabpanel", { name: "Activity" })).toBeFocused();

  const range = page.getByRole("tab", { name: "30 days" });
  await range.focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Quarter" })).toBeFocused();
  await expect(range).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("Space");
  await expect(page.getByRole("tab", { name: "Quarter" })).toHaveAttribute("aria-selected", "true");

  const settings = page.getByRole("tablist", { name: "Settings" });
  await settings.getByRole("tab", { name: /Members/ }).focus();
  await page.keyboard.press("ArrowDown");
  await expect(settings.getByRole("tab", { name: "Billing" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
});

test("Overflowing tabs scroll with buttons and keep the selected tab in view", async ({ page }) => {
  await openPage(page, "/#/navigation", "Navigation");
  const list = page.getByRole("tablist", { name: "Warehouses" });
  const frame = list.locator("..");
  await expect(frame).toHaveAttribute("data-overflow-end", "");
  await page.getByRole("tab", { name: /Bratislava/ }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("tab", { name: /Bratislava/ })).toBeInViewport();
  await expect(frame).toHaveAttribute("data-overflow-start", "");
});

test("Accordion opens, collapses and moves with the arrows", async ({ page }) => {
  await openPage(page, "/#/navigation", "Navigation");
  const shipping = page.getByRole("button", { name: /Shipping rules/ });
  await expect(shipping).toHaveAttribute("aria-expanded", "true");
  await shipping.focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("button", { name: /Tax settings/ })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("region", { name: /Tax settings/ })).toBeVisible();
  await expect(shipping).toHaveAttribute("aria-expanded", "false");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("region", { name: /Tax settings/ })).toHaveCount(0);
});

test("Sidebar is a drawer at 390px", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#/app");
  await expect(page.getByRole("navigation", { name: "Main" })).toHaveCount(0);
  await page.getByRole("button", { name: "Open navigation" }).click();
  const drawer = page.getByRole("dialog", { name: "Navigation" });
  await expect(drawer).toBeVisible();
  await settle(page);
  const box = await drawer.boundingBox();
  expect(box?.x).toBe(0);
  expect(box?.width).toBeLessThanOrEqual(390);
  await axe(page);
  await expect(page.locator("#root")).toHaveAttribute("inert");
  await drawer.getByRole("link", { name: "Dashboard" }).click();
  await expect(drawer).toBeHidden();
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(scrollWidth).toBeLessThanOrEqual(390);
});

test("Sidebar is an icon rail with tooltips at 1024px and expands on demand", async ({ page }) => {
  await page.setViewportSize({ width: 1023, height: 800 });
  await page.goto("/#/app");
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect(nav).toHaveAttribute("data-mode", "rail");
  expect((await nav.boundingBox())?.width).toBe(56);
  await nav.getByRole("link", { name: "Customers" }).focus();
  await expect(page.getByRole("tooltip")).toContainText("Customers");

  await page.setViewportSize({ width: 1024, height: 800 });
  await expect(nav).toHaveAttribute("data-mode", "expanded");
  await settle(page);
  expect((await nav.boundingBox())?.width).toBe(248);
  await page.getByRole("button", { name: "Collapse sidebar" }).click();
  await expect(nav).toHaveAttribute("data-mode", "rail");
  await page.getByRole("button", { name: "Expand sidebar" }).click();
  await expect(nav).toHaveAttribute("data-mode", "expanded");
  await expect(nav.getByRole("link", { name: /Returns/ })).toHaveAttribute("aria-current", "page");

  await nav.getByRole("button", { name: /Maja Kowalczyk/ }).click();
  await expect(page.getByRole("menu")).toBeVisible();
  await axe(page, portaled);
});

test("Modal makes the page inert and the role field is a Select", async ({ page }) => {
  await openPage(page, "/#/overlays", "Overlays");
  await page.getByRole("button", { name: "Invite member" }).click();
  const dialog = page.getByRole("dialog", { name: /Invite/ });
  await expect(dialog).toBeVisible();
  await expect(page.locator("#root")).toHaveAttribute("inert");
  const role = dialog.getByRole("combobox", { name: "Role" });
  await expect(role).toHaveText(/Editor/);
  await role.click();
  await page.getByRole("option", { name: /Admin/ }).click();
  await expect(role).toHaveText(/Admin/);
  await expect(dialog).toBeVisible();
  await settle(page);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page.locator("#root")).not.toHaveAttribute("inert");
});
