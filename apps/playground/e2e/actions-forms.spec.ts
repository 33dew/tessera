import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const densityLabels = { compact: "Compact", default: "Default", comfortable: "Comfortable" };

async function open(page: Page) {
  await page.goto("/#/actions-forms");
  await expect(page.getByRole("heading", { level: 1, name: "Actions and forms" })).toBeVisible();
}

const section = (page: Page, name: RegExp) => page.getByRole("region", { name });

for (const theme of ["light", "dark"] as const) {
  for (const density of ["compact", "default", "comfortable"] as const) {
    test(`Actions and forms has no axe violations (${theme}, ${density})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme });
      await open(page);
      await page.getByRole("radio", { name: densityLabels[density], exact: true }).check();
      if (density === "default") {
        await expect(page.locator("html")).not.toHaveAttribute("data-density", /./);
      } else {
        await expect(page.locator("html")).toHaveAttribute("data-density", density);
      }
      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations).toEqual([]);
    });
  }
}

test("slider follows the APG keyboard model", async ({ page }) => {
  await open(page);
  const thumb = page.getByRole("slider", { name: "Volume discount" });
  await thumb.focus();
  await expect(thumb).toHaveAttribute("aria-valuenow", "25");
  await page.keyboard.press("ArrowRight");
  await expect(thumb).toHaveAttribute("aria-valuenow", "26");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowLeft");
  await expect(thumb).toHaveAttribute("aria-valuenow", "24");
  await page.keyboard.press("PageUp");
  await expect(thumb).toHaveAttribute("aria-valuenow", "29");
  await page.keyboard.press("End");
  await expect(thumb).toHaveAttribute("aria-valuenow", "50");
  await page.keyboard.press("Home");
  await expect(thumb).toHaveAttribute("aria-valuenow", "0");
  await expect(thumb).toHaveAttribute("aria-valuetext", "0%");

  const min = page.getByRole("slider", { name: "Minimum order value" });
  const max = page.getByRole("slider", { name: "Maximum order value" });
  await min.focus();
  await page.keyboard.press("Shift+ArrowRight");
  await expect(min).toHaveAttribute("aria-valuenow", "90");
  await page.keyboard.press("End");
  await expect(min).toHaveAttribute("aria-valuenow", "180");
  await expect(max).toHaveAttribute("aria-valuemin", "180");

  const vertical = section(page, /Slider and PinInput/).getByRole("slider", { name: "Alert at" });
  await expect(vertical).toHaveAttribute("aria-orientation", "vertical");
  await vertical.focus();
  await page.keyboard.press("ArrowUp");
  await expect(vertical).toHaveAttribute("aria-valuenow", "81");
});

test("slider mirrors horizontal arrows in RTL", async ({ page }) => {
  await open(page);
  await page.evaluate(() => document.documentElement.setAttribute("dir", "rtl"));
  const thumb = page.getByRole("slider", { name: "Volume discount" });
  await thumb.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(thumb).toHaveAttribute("aria-valuenow", "26");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(thumb).toHaveAttribute("aria-valuenow", "24");
});

test("radio group uses one tab stop and arrow keys move the selection", async ({ page }) => {
  await open(page);
  const group = page.getByRole("radiogroup", { name: "Billing cycle" });
  const monthly = group.getByRole("radio", { name: /Monthly/ });
  const annually = group.getByRole("radio", { name: /Annually/ });
  await monthly.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(annually).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(monthly).toBeFocused();
  await expect(monthly).toBeChecked();
  await page.keyboard.press("ArrowUp");
  await expect(annually).toBeChecked();
  await page.keyboard.press("Tab");
  await expect(group.getByRole("radio", { name: /Custom terms/ })).not.toBeFocused();
  await expect(
    page.getByRole("radiogroup", { name: "Default currency" }).getByRole("radio", { name: "PLN" }),
  ).toBeFocused();
});

test("number field steps, clamps and formats with the locale", async ({ page }) => {
  await open(page);
  const input = section(page, /Text inputs/).getByRole("spinbutton", { name: "Monthly budget" });
  await expect(input).toHaveValue(/^1\s250,00\szł$/);
  await input.focus();
  await expect(input).toHaveValue("1250");
  await page.keyboard.press("ArrowUp");
  await expect(input).toHaveAttribute("aria-valuenow", "1300");
  await page.keyboard.press("Shift+ArrowDown");
  await expect(input).toHaveAttribute("aria-valuenow", "800");
  await page.keyboard.press("PageUp");
  await expect(input).toHaveAttribute("aria-valuenow", "1300");
  await page.keyboard.press("Home");
  await expect(input).toHaveAttribute("aria-valuenow", "0");
  await page.keyboard.press("End");
  await expect(input).toHaveAttribute("aria-valuenow", "50000");
  await input.fill("2500,5");
  await page.keyboard.press("Tab");
  await expect(input).toHaveValue(/^2\s500,50\szł$/);

  const seats = section(page, /Text inputs/).getByRole("spinbutton", { name: "Seats" });
  await expect(
    section(page, /Text inputs/).getByRole("button", { name: "Decrease seats" }),
  ).toBeDisabled();
  await seats.fill("900");
  await page.keyboard.press("Enter");
  await expect(seats).toHaveAttribute("aria-valuenow", "500");
});

test("pin input moves between cells, pastes and goes back with Backspace", async ({ page }) => {
  await open(page);
  const group = page.getByRole("group", { name: "Verification code" });
  const cell = (n: number) => group.getByRole("textbox", { name: `Character ${n} of 6` });
  await expect(cell(1)).toHaveAttribute("autocomplete", "one-time-code");
  await cell(4).focus();
  await page.keyboard.type("91");
  await expect(cell(6)).toBeFocused();
  await expect(cell(5)).toHaveValue("1");
  await page.keyboard.press("Backspace");
  await expect(cell(5)).toBeFocused();
  await expect(cell(5)).toHaveValue("");
  await page.keyboard.press("ArrowLeft");
  await expect(cell(4)).toBeFocused();

  await cell(1).focus();
  await page.evaluate(() => {
    const data = new DataTransfer();
    data.setData("text/plain", "135 790");
    document.activeElement?.dispatchEvent(
      new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }),
    );
  });
  for (const [index, digit] of ["1", "3", "5", "7", "9", "0"].entries()) {
    await expect(cell(index + 1)).toHaveValue(digit);
  }
});

test("colour picker area, hue strip and hex input work from the keyboard", async ({ page }) => {
  await open(page);
  const picker = page.getByRole("group", { name: "Label colour" });
  const area = picker.getByRole("slider", { name: "Saturation and brightness" });
  const hue = picker.getByRole("slider", { name: "Hue" });
  const hex = picker.getByRole("textbox", { name: "Hex colour" });

  await area.focus();
  const before = await area.getAttribute("aria-valuetext");
  await page.keyboard.press("Shift+ArrowLeft");
  await expect(area).not.toHaveAttribute("aria-valuetext", before ?? "");
  await page.keyboard.press("Home");
  await expect(area).toHaveAttribute("aria-valuetext", /^Saturation 0%/);
  await page.keyboard.press("PageDown");
  await expect(hex).toHaveValue("BFBFBF");

  await hex.fill("1f9d74");
  await page.keyboard.press("Enter");
  await expect(hex).toHaveValue("1F9D74");
  await expect(hue).toHaveAttribute("aria-valuenow", "160");
  await hue.focus();
  await page.keyboard.press("Home");
  await expect(hue).toHaveAttribute("aria-valuenow", "0");
  await page.keyboard.press("ArrowRight");
  await expect(hue).toHaveAttribute("aria-valuenow", "1");

  await hex.fill("nope");
  await page.keyboard.press("Tab");
  await expect(hex).not.toHaveValue("nope");
});

test("create project validates inline and summarises errors on submit", async ({ page }) => {
  await open(page);
  const form = page.getByRole("form", { name: "Create project" });
  const name = form.getByRole("textbox", { name: /Project name/ });
  await name.focus();
  await page.keyboard.press("Tab");
  await expect(name).toHaveAttribute("aria-invalid", "true");

  await form.getByRole("button", { name: "Create project" }).click();
  const summary = form.getByRole("alert");
  await expect(summary).toBeFocused();
  await expect(summary).toContainText("5 fields need attention");
  await summary.getByRole("link", { name: /Billing email/ }).click();
  await expect(form.getByRole("textbox", { name: /Billing email/ })).toBeFocused();

  await name.fill("Q4 Revenue");
  await expect(form.getByRole("textbox", { name: /Project URL/ })).toHaveValue("q4-revenue");
  await form.getByRole("radio", { name: /Team/ }).check();
  const budget = form.getByRole("spinbutton", { name: /Monthly budget/ });
  await budget.fill("1250");
  await page.keyboard.press("Tab");
  await expect(budget).toHaveValue(/^1\s250,00\szł$/);
  await form.getByRole("textbox", { name: /Billing email/ }).fill("finance@northwind.dev");
  await expect(summary).toBeHidden();
  await page.keyboard.press("ControlOrMeta+Enter");
  await expect(form.getByRole("status").filter({ hasText: "created" })).toContainText(
    "tessera.app/q4-revenue",
  );

  await form.getByRole("button", { name: "Cancel" }).click();
  await expect(name).toHaveValue("");
});
