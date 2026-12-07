import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const densityLabels = { compact: "Compact", default: "Default", comfortable: "Comfortable" };
const portaled = ["region"];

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

async function axe(page: Page, disabledRules: string[] = []) {
  await settle(page);
  const results = await new AxeBuilder({ page }).disableRules(disabledRules).analyze();
  const violations = results.violations.map((violation) => ({
    id: violation.id,
    nodes: violation.nodes.map((node) => `${node.target.join(" ")} · ${node.failureSummary ?? ""}`),
  }));
  expect(violations).toEqual([]);
}

async function openDates(page: Page, locale: "pl-PL" | "en-US" = "pl-PL") {
  await page.clock.setFixedTime(new Date(2026, 11, 6, 12));
  await page.goto("/#/dates");
  await expect(page.getByRole("heading", { level: 1, name: "Dates" })).toBeVisible();
  if (locale !== "pl-PL") await page.getByRole("radio", { name: locale, exact: true }).check();
}

const trigger = (page: Page, index: number) =>
  page.getByRole("button", { name: "Otwórz kalendarz" }).nth(index);
const focusedName = (page: Page) =>
  page.evaluate(() => {
    const active = document.activeElement;
    return active?.getAttribute("aria-label") ?? active?.textContent ?? null;
  });

for (const theme of ["light", "dark"] as const) {
  for (const density of ["compact", "default", "comfortable"] as const) {
    test(`Dates page has no axe violations with pickers open (${theme}, ${density})`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: theme });
      await openDates(page);
      await page.getByRole("radio", { name: densityLabels[density], exact: true }).check();
      await axe(page);

      await trigger(page, 1).click();
      await expect(page.getByRole("dialog", { name: "Wybierz datę" })).toBeVisible();
      await axe(page, portaled);
      await page.keyboard.press("Escape");

      await trigger(page, 6).click();
      await expect(page.getByRole("dialog", { name: "Wybierz daty" })).toBeVisible();
      await axe(page, portaled);
      await page.keyboard.press("Escape");

      await trigger(page, 10).click();
      await expect(page.getByRole("dialog", { name: "Wybierz datę" })).toBeVisible();
      await axe(page, portaled);
      await page.keyboard.press("Escape");
    });
  }
}

test("Calendar follows the APG grid keyboard model", async ({ page }) => {
  await openDates(page);
  const card = page.locator(".pg-card", { hasText: "month view" });
  await card
    .getByRole("grid", { name: "Miesiące 2026" })
    .getByRole("button", { name: /grudzień/ })
    .click();
  const grid = card.getByRole("grid");
  await expect(grid).toHaveAccessibleName("grudzień 2026");
  expect(await focusedName(page)).toMatch(/18 grudnia 2026/);
  await page.keyboard.press("ArrowRight");
  expect(await focusedName(page)).toMatch(/19 grudnia 2026/);
  await page.keyboard.press("ArrowDown");
  expect(await focusedName(page)).toMatch(/26 grudnia 2026/);
  await page.keyboard.press("Home");
  expect(await focusedName(page)).toMatch(/21 grudnia 2026/);
  await page.keyboard.press("End");
  expect(await focusedName(page)).toMatch(/27 grudnia 2026/);
  await page.keyboard.press("PageUp");
  expect(await focusedName(page)).toMatch(/27 listopada 2026/);
  await expect(grid).toHaveAccessibleName("listopad 2026");
  await page.keyboard.press("Shift+PageDown");
  expect(await focusedName(page)).toMatch(/27 listopada 2027/);
  await page.keyboard.press("Enter");
  await expect(grid.getByRole("gridcell", { name: /27 listopada 2027/ })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(grid.locator("[aria-current=date]")).toHaveCount(0);
});

test("DatePicker types into segments and picks from the calendar", async ({ page }) => {
  await openDates(page);
  const field = page.getByRole("group", { name: "Data wysyłki" });
  await field.getByRole("spinbutton").first().click();
  await page.keyboard.type("31022027");
  await expect(page.getByText("luty 2027 ma 28 dni.")).toBeVisible();
  await expect(field).toHaveAttribute("data-invalid", "");

  await trigger(page, 2).click();
  const dialog = page.getByRole("dialog", { name: "Wybierz datę" });
  await expect(dialog).toBeVisible();
  expect(await focusedName(page)).toMatch(/grudnia 2026|lutego 2027/);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();

  const filled = page.getByRole("group", { name: "Data dostawy" }).nth(1);
  await trigger(page, 1).click();
  expect(await focusedName(page)).toMatch(/18 grudnia 2026/);
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "Wybierz datę" })).toBeHidden();
  await expect(filled.getByRole("spinbutton").first()).toHaveAttribute("aria-valuenow", "17");
  expect(await focusedName(page)).toBe("Otwórz kalendarz");

  const day = filled.getByRole("spinbutton").first();
  await day.focus();
  await page.keyboard.press("ArrowUp");
  await expect(day).toHaveAttribute("aria-valuenow", "18");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowUp");
  await expect(filled.getByRole("spinbutton").nth(1)).toHaveAttribute("aria-valuenow", "1");
});

test("DateRangePicker picks with the keyboard and commits with Apply", async ({ page }) => {
  await openDates(page);
  await trigger(page, 6).click();
  const dialog = page.getByRole("dialog", { name: "Wybierz daty" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("grid")).toHaveCount(2);

  const presets = dialog.getByRole("listbox", { name: "Gotowe zakresy" });
  await presets.focus();
  await page.keyboard.press("Home");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(dialog.getByRole("option", { name: /Ostatnie 7 dni/ })).toHaveAttribute(
    "aria-selected",
    "true",
  );

  await dialog.getByRole("button", { name: /10 grudnia 2026/ }).click();
  await expect(dialog.getByRole("status")).toHaveText("Wybierz datę końcową");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(dialog.getByRole("gridcell", { name: /12 grudnia 2026/ })).toHaveAttribute(
    "data-preview-end",
    "",
  );
  await page.keyboard.press("Enter");
  await expect(dialog.getByRole("option", { name: /Niestandardowy/ })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await dialog.getByRole("button", { name: "Zastosuj" }).click();
  await expect(dialog).toBeHidden();
  const range = page.getByRole("group", { name: "Okres raportu", exact: true }).first();
  await expect(range.getByRole("spinbutton").first()).toHaveAttribute("aria-valuenow", "10");
  await expect(range.getByRole("spinbutton").nth(3)).toHaveAttribute("aria-valuenow", "12");
});

test("DateRangePicker shows one month and fits a 390px screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openDates(page);
  await trigger(page, 6).click();
  const dialog = page.getByRole("dialog", { name: "Wybierz daty" });
  await expect(dialog).toBeVisible();
  await settle(page);
  await expect(dialog.getByRole("grid")).toHaveCount(1);
  const box = await dialog.boundingBox();
  expect(box).not.toBeNull();
  expect((box?.x ?? -1) >= 0).toBe(true);
  expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(390);
  const overflow = await dialog.evaluate((node) => node.scrollWidth > node.clientWidth);
  expect(overflow).toBe(false);
  await axe(page, portaled);
});

test("TimeField steps, types and switches the day period", async ({ page }) => {
  await openDates(page);
  const empty = page.getByRole("group", { name: "Godzina odbioru" }).first();
  const hour = empty.getByRole("spinbutton").first();
  await hour.click();
  await page.keyboard.type("9");
  await expect(hour).toHaveAttribute("aria-valuenow", "9");
  const minute = empty.getByRole("spinbutton").nth(1);
  await expect(minute).toBeFocused();
  await page.keyboard.type("5");
  await page.keyboard.press("ArrowUp");
  await expect(minute).toHaveAttribute("aria-valuenow", "6");

  const stepped = page.getByRole("group", { name: "Godzina odbioru" }).nth(1);
  const steppedMinute = stepped.getByRole("spinbutton").nth(1);
  await steppedMinute.focus();
  await page.keyboard.press("ArrowUp");
  await expect(steppedMinute).toHaveAttribute("aria-valuenow", "45");

  const twelve = page.getByRole("group", { name: "Pickup time" });
  const period = twelve.getByRole("spinbutton").nth(2);
  await expect(period).toHaveAttribute("aria-valuetext", "PM");
  await period.focus();
  await page.keyboard.type("a");
  await expect(period).toHaveAttribute("aria-valuetext", "AM");
});

test("segments follow the locale: pl-PL and en-US", async ({ page }) => {
  await openDates(page);
  const pl = page.getByRole("group", { name: "Data dostawy" }).nth(1);
  await expect(pl).toHaveText("18.12.2026");
  await expect(page.getByRole("grid", { name: "grudzień 2026" }).first()).toBeVisible();

  await page.getByRole("radio", { name: "en-US", exact: true }).check();
  const us = page.getByRole("group", { name: "Delivery date" }).nth(1);
  await expect(us).toHaveText("12/18/2026");
  await expect(page.getByRole("grid", { name: "December 2026" }).first()).toBeVisible();
  await expect(us.getByRole("spinbutton").first()).toHaveAttribute("aria-valuenow", "12");
});

test("weeks start on the locale's first day unless overridden", async ({ page }) => {
  await openDates(page);
  const firstHeader = () =>
    page.locator(".pg-card", { hasText: "day view" }).getByRole("columnheader").nth(1);
  await expect(firstHeader()).toHaveAccessibleName("poniedziałek");

  await page.getByRole("radio", { name: "en-US", exact: true }).check();
  await expect(firstHeader()).toHaveAccessibleName("Sunday");

  await page.getByRole("radio", { name: "Monday", exact: true }).check();
  await expect(firstHeader()).toHaveAccessibleName("Monday");

  await page.getByRole("radio", { name: "From locale", exact: true }).check();
  await page.getByRole("radio", { name: "de-DE", exact: true }).check();
  await expect(firstHeader()).toHaveAccessibleName("Montag");
});

test("Calendar keeps its own width in a wide container", async ({ page }) => {
  await page.goto("/#/dates");
  await expect(page.getByRole("heading", { level: 1, name: "Dates" })).toBeVisible();
  const widths = await page.evaluate(() => {
    const calendar = document.querySelector<HTMLElement>(".ts-calendar:has(.ts-calendar-footer)");
    const host = document.createElement("div");
    host.style.inlineSize = "1200px";
    calendar?.parentElement?.replaceChild(host, calendar);
    if (calendar) host.append(calendar);
    const months = calendar?.querySelector(".ts-calendar-months")?.getBoundingClientRect().width;
    const footer = calendar?.querySelector(".ts-calendar-footer")?.getBoundingClientRect().width;
    return { calendar: calendar?.getBoundingClientRect().width, months, footer };
  });
  expect(widths.calendar).toBeDefined();
  expect(widths.calendar).toBeLessThan(600);
  expect(widths.footer).toBeCloseTo(widths.months ?? 0, 0);
});
