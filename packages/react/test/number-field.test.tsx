import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { createNumberFormatter, Field, NumberField } from "../src/index.ts";
import { renderInForm } from "./helpers.tsx";

const spaces = (text: string | null) => text?.replace(/[  ]/g, " ");

describe("createNumberFormatter", () => {
  it("formats and parses with the locale", () => {
    const formatter = createNumberFormatter("pl-PL", {
      style: "currency",
      currency: "PLN",
      useGrouping: "always",
    });
    expect(spaces(formatter.format(1250))).toBe("1 250,00 zł");
    expect(formatter.formatForEditing(1250.5)).toBe("1250,5");
    expect(formatter.parse("1 250,00 zł")).toBe(1250);
    expect(formatter.parse("1250,5")).toBe(1250.5);
    expect(formatter.parse("1250.5")).toBe(1250.5);
    expect(formatter.parse("-3")).toBe(-3);
    expect(formatter.parse("")).toBeNull();
    expect(formatter.parse("abc")).toBeNull();
  });

  it("handles percent and en-US grouping", () => {
    expect(createNumberFormatter("en-US").parse("4,120.50")).toBe(4120.5);
    const percent = createNumberFormatter("en-US", { style: "percent" });
    expect(percent.format(0.8)).toBe("80%");
    expect(percent.formatForEditing(0.8)).toBe("80");
    expect(percent.parse("80")).toBe(0.8);
  });
});

function Budget(props: Partial<Parameters<typeof NumberField>[0]>) {
  return (
    <Field label="Monthly budget">
      <NumberField
        step={50}
        min={0}
        max={50000}
        locale="pl-PL"
        formatOptions={{ style: "currency", currency: "PLN", useGrouping: "always" }}
        defaultValue={1250}
        {...props}
      />
    </Field>
  );
}

describe("NumberField", () => {
  it("is a labelled spinbutton with formatted value text", () => {
    render(<Budget />);
    const input = screen.getByRole("spinbutton", { name: "Monthly budget" });
    expect(input).toHaveAttribute("aria-valuenow", "1250");
    expect(input).toHaveAttribute("aria-valuemin", "0");
    expect(input).toHaveAttribute("aria-valuemax", "50000");
    expect(spaces((input as HTMLInputElement).value)).toBe("1 250,00 zł");
  });

  it("shows the raw number while focused and formats on blur", async () => {
    const user = userEvent.setup();
    render(<Budget />);
    const input = screen.getByRole("spinbutton");
    await user.click(input);
    expect(input).toHaveValue("1250");
    await user.clear(input);
    await user.type(input, "2000,5");
    await user.tab();
    expect(spaces((input as HTMLInputElement).value)).toBe("2 000,50 zł");
    expect(input).toHaveAttribute("aria-valuenow", "2000.5");
  });

  it("steps with the arrows, Shift, Page keys, Home and End", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Budget onValueChange={onValueChange} />);
    const input = screen.getByRole("spinbutton");
    await user.click(input);
    await user.keyboard("{ArrowUp}");
    expect(onValueChange).toHaveBeenLastCalledWith(1300);
    expect(input).toHaveValue("1300");
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(onValueChange).toHaveBeenLastCalledWith(1200);
    await user.keyboard("{Shift>}{ArrowUp}{/Shift}");
    expect(onValueChange).toHaveBeenLastCalledWith(1700);
    await user.keyboard("{PageDown}");
    expect(onValueChange).toHaveBeenLastCalledWith(1200);
    await user.keyboard("{End}");
    expect(onValueChange).toHaveBeenLastCalledWith(50000);
    await user.keyboard("{Home}");
    expect(onValueChange).toHaveBeenLastCalledWith(0);
  });

  it("steps from a value typed but not yet committed", async () => {
    const user = userEvent.setup();
    render(<Budget />);
    const input = screen.getByRole("spinbutton");
    await user.click(input);
    await user.clear(input);
    await user.type(input, "100{ArrowUp}");
    expect(input).toHaveValue("150");
  });

  it("commits a typed value before a stepper click", async () => {
    const user = userEvent.setup();
    render(
      <Field label="Seats">
        <NumberField defaultValue={1} min={1} max={500} incrementLabel="Increase seats" />
      </Field>,
    );
    const input = screen.getByRole("spinbutton");
    await user.click(input);
    await user.clear(input);
    await user.type(input, "40");
    await user.click(screen.getByRole("button", { name: "Increase seats" }));
    expect(input).toHaveAttribute("aria-valuenow", "41");
    expect(input).toHaveValue("41");
    expect(input).toHaveFocus();
  });

  it("clamps typed values to min and max", async () => {
    const user = userEvent.setup();
    render(<Budget />);
    const input = screen.getByRole("spinbutton");
    await user.click(input);
    await user.clear(input);
    await user.type(input, "99999{Enter}");
    expect(input).toHaveAttribute("aria-valuenow", "50000");
  });

  it("disables the decrement stepper at the minimum", async () => {
    const user = userEvent.setup();
    render(
      <Field label="Seats">
        <NumberField
          min={1}
          defaultValue={1}
          decrementLabel="Decrease seats"
          incrementLabel="Increase seats"
        />
      </Field>,
    );
    expect(screen.getByRole("button", { name: "Decrease seats" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Increase seats" }));
    expect(screen.getByRole("spinbutton")).toHaveAttribute("aria-valuenow", "2");
    expect(screen.getByRole("button", { name: "Decrease seats" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Increase seats" })).toHaveAttribute(
      "tabindex",
      "-1",
    );
  });

  it("starts from the minimum when empty", async () => {
    const user = userEvent.setup();
    render(
      <Field label="Quantity">
        <NumberField min={5} />
      </Field>,
    );
    await user.click(screen.getByRole("button", { name: "Increase" }));
    expect(screen.getByRole("spinbutton")).toHaveAttribute("aria-valuenow", "5");
  });

  it("ignores keys when read-only", async () => {
    const user = userEvent.setup();
    render(<Budget readOnly />);
    const input = screen.getByRole("spinbutton");
    await user.click(input);
    await user.keyboard("{ArrowUp}");
    expect(input).toHaveAttribute("aria-valuenow", "1250");
    expect(screen.getByRole("button", { name: "Increase" })).toBeDisabled();
  });

  it("submits the raw number and resets", async () => {
    const user = userEvent.setup();
    const { data, reset } = renderInForm(<Budget name="budget" />);
    expect(data().get("budget")).toBe("1250");
    await user.click(screen.getByRole("button", { name: "Increase" }));
    expect(data().get("budget")).toBe("1300");
    act(() => reset());
    expect(data().get("budget")).toBe("1250");
  });
});
