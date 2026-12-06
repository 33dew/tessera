import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const pages = [
  { name: "Foundations", path: "/#/foundations" },
  { name: "Primitives", path: "/#/primitives" },
  { name: "Actions and forms", path: "/#/actions-forms" },
  { name: "Overlays", path: "/#/overlays" },
];

for (const theme of ["light", "dark"] as const) {
  for (const page of pages) {
    test(`${page.name} has no axe violations in the ${theme} theme`, async ({ page: browser }) => {
      await browser.emulateMedia({ colorScheme: theme });
      await browser.goto(page.path);
      await expect(browser.getByRole("heading", { level: 1, name: page.name })).toBeVisible();
      const results = await new AxeBuilder({ page: browser }).exclude(".pg-focus-demo").analyze();
      expect(results.violations).toEqual([]);
    });
  }
}

test("theme follows the OS until forced with data-theme", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(await background()).toBe("rgb(17, 19, 21)");
  await page.getByRole("radio", { name: "Light" }).check();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  expect(await background()).toBe("rgb(246, 247, 249)");
});

test("density switches control heights without re-rendering components", async ({ page }) => {
  await page.goto("/");
  const height = () =>
    page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue("--ts-control-height"),
    );
  expect(await height()).toBe("32px");
  await page.getByRole("radio", { name: "Compact" }).check();
  await expect(page.locator("html")).toHaveAttribute("data-density", "compact");
  expect(await height()).toBe("28px");
  await page.getByRole("radio", { name: "Comfortable" }).check();
  expect(await height()).toBe("40px");
});

test("reduced motion caps durations and removes movement", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const resolved = await page.evaluate(() => {
    const probe = document.createElement("div");
    probe.style.transitionDuration = "var(--ts-duration-slow)";
    probe.style.opacity = "var(--ts-motion-factor)";
    document.body.append(probe);
    const style = getComputedStyle(probe);
    const result = { duration: style.transitionDuration, factor: style.opacity };
    probe.remove();
    return result;
  });
  expect(resolved).toEqual({ duration: "0.12s", factor: "0" });
});
