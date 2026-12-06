import { act, createEvent, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PinInput } from "../src/index.ts";
import { renderInForm } from "./helpers.tsx";

const cells = () => screen.getAllByRole("textbox") as HTMLInputElement[];
const cell = (index: number) => cells()[index] as HTMLInputElement;

describe("PinInput", () => {
  it("renders labelled cells in a group with one-time-code autocomplete", () => {
    render(<PinInput aria-label="Verification code" length={6} groupSize={3} />);
    expect(screen.getByRole("group", { name: "Verification code" })).toBeVisible();
    expect(cells()).toHaveLength(6);
    expect(cell(0)).toHaveAttribute("autocomplete", "one-time-code");
    expect(cell(1)).toHaveAttribute("autocomplete", "off");
    expect(cell(2)).toHaveAccessibleName("Character 3 of 6");
    expect(cell(0)).toHaveAttribute("inputmode", "numeric");
    expect(document.querySelectorAll(".ts-pin-input-separator")).toHaveLength(1);
  });

  it("moves forward while typing and calls onComplete", async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    render(<PinInput aria-label="PIN" length={4} onComplete={onComplete} />);
    await user.click(cell(0));
    await user.keyboard("12a34");
    expect(cells().map((input) => input.value)).toEqual(["1", "2", "3", "4"]);
    expect(onComplete).toHaveBeenCalledWith("1234");
    expect(cell(3)).toHaveFocus();
  });

  it("moves back with Backspace and navigates with arrows, Home and End", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <PinInput aria-label="PIN" length={4} defaultValue="12" onValueChange={onValueChange} />,
    );
    await user.click(cell(2));
    await user.keyboard("{Backspace}");
    expect(cell(1)).toHaveFocus();
    expect(onValueChange).toHaveBeenLastCalledWith("1");
    await user.keyboard("{Backspace}");
    expect(cell(0)).toHaveFocus();
    expect(onValueChange).toHaveBeenLastCalledWith("");
    await user.keyboard("{End}");
    expect(cell(0)).toHaveFocus();
    await user.keyboard("9{ArrowLeft}");
    expect(cell(0)).toHaveFocus();
    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(cell(2)).toHaveFocus();
    await user.keyboard("{Home}");
    expect(cell(0)).toHaveFocus();
  });

  it("fills every cell from a pasted code", async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    render(<PinInput aria-label="Code" length={6} onComplete={onComplete} />);
    await user.click(cell(2));
    await user.paste("482-913");
    expect(
      cells()
        .map((input) => input.value)
        .join(""),
    ).toBe("482913");
    expect(onComplete).toHaveBeenCalledWith("482913");
  });

  it("accepts a whole code from autofill into the first cell", () => {
    const onComplete = vi.fn();
    render(<PinInput aria-label="Code" length={4} onComplete={onComplete} />);
    fireEvent.change(cell(0), { target: { value: "5678" } });
    expect(onComplete).toHaveBeenCalledWith("5678");
  });

  it("ignores input when disabled and marks invalid cells", () => {
    render(<PinInput aria-label="Code" length={4} disabled invalid />);
    for (const input of cells()) {
      expect(input).toBeDisabled();
      expect(input).toHaveAttribute("aria-invalid", "true");
    }
  });

  it("blocks paste when read-only", () => {
    render(<PinInput aria-label="Code" length={4} readOnly />);
    const event = createEvent.paste(cell(0), { clipboardData: { getData: () => "1234" } });
    fireEvent(cell(0), event);
    expect(cell(0)).toHaveValue("");
  });

  it("submits the code through a hidden input and resets", async () => {
    const user = userEvent.setup();
    const { data, reset } = renderInForm(<PinInput aria-label="PIN" length={4} name="pin" />);
    await user.click(cell(0));
    await user.keyboard("4821");
    expect(data().get("pin")).toBe("4821");
    act(() => reset());
    expect(data().get("pin")).toBe("");
    expect(cell(0)).toHaveValue("");
  });

  it("uppercases alphanumeric codes", async () => {
    const user = userEvent.setup();
    render(<PinInput aria-label="Code" length={3} type="alphanumeric" />);
    await user.click(cell(0));
    await user.keyboard("a1b");
    expect(
      cells()
        .map((input) => input.value)
        .join(""),
    ).toBe("A1B");
  });
});
