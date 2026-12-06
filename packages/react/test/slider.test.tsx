import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Field, Slider } from "../src/index.ts";
import { renderInForm } from "./helpers.tsx";

describe("Slider", () => {
  it("names the thumb from the Field label and exposes its value", () => {
    render(
      <Field label="Volume discount">
        <Slider max={50} defaultValue={[25]} getValueText={(value) => `${value}%`} />
      </Field>,
    );
    const thumb = screen.getByRole("slider", { name: "Volume discount" });
    expect(thumb).toHaveAttribute("aria-valuenow", "25");
    expect(thumb).toHaveAttribute("aria-valuemin", "0");
    expect(thumb).toHaveAttribute("aria-valuemax", "50");
    expect(thumb).toHaveAttribute("aria-valuetext", "25%");
    expect(thumb).toHaveAttribute("aria-orientation", "horizontal");
  });

  it("supports the full APG keyboard", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const onValueCommit = vi.fn();
    render(
      <Slider
        aria-label="Discount"
        defaultValue={[50]}
        step={1}
        largeStep={10}
        onValueChange={onValueChange}
        onValueCommit={onValueCommit}
      />,
    );
    const thumb = screen.getByRole("slider");
    await user.tab();
    expect(thumb).toHaveFocus();
    const expectValue = (value: number) =>
      expect(thumb).toHaveAttribute("aria-valuenow", String(value));
    await user.keyboard("{ArrowRight}");
    expectValue(51);
    await user.keyboard("{ArrowUp}");
    expectValue(52);
    await user.keyboard("{ArrowLeft}{ArrowDown}");
    expectValue(50);
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expectValue(60);
    await user.keyboard("{PageDown}");
    expectValue(50);
    await user.keyboard("{PageUp}");
    expectValue(60);
    await user.keyboard("{Home}");
    expectValue(0);
    await user.keyboard("{End}");
    expectValue(100);
    expect(onValueChange).toHaveBeenLastCalledWith([100]);
    expect(onValueCommit).toHaveBeenLastCalledWith([100]);
  });

  it("mirrors Left and Right in RTL", async () => {
    const user = userEvent.setup();
    render(
      <div dir="rtl">
        <Slider aria-label="Level" defaultValue={[50]} />
      </div>,
    );
    const thumb = screen.getByRole("slider");
    thumb.focus();
    await user.keyboard("{ArrowRight}");
    expect(thumb).toHaveAttribute("aria-valuenow", "49");
    await user.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(thumb).toHaveAttribute("aria-valuenow", "51");
  });

  it("keeps range thumbs from crossing", async () => {
    const user = userEvent.setup();
    render(<Slider aria-label="Order value" max={200} defaultValue={[40, 180]} />);
    const [min, max] = screen.getAllByRole("slider");
    if (!min || !max) throw new Error("expected two thumbs");
    expect(min).toHaveAccessibleName("Minimum");
    expect(max).toHaveAccessibleName("Maximum");
    expect(min).toHaveAttribute("aria-valuemax", "180");
    expect(max).toHaveAttribute("aria-valuemin", "40");
    min.focus();
    await user.keyboard("{End}");
    expect(min).toHaveAttribute("aria-valuenow", "180");
    max.focus();
    await user.keyboard("{Home}");
    expect(max).toHaveAttribute("aria-valuenow", "180");
  });

  it("works vertically", async () => {
    const user = userEvent.setup();
    render(<Slider aria-label="Alert at" orientation="vertical" defaultValue={[80]} />);
    const thumb = screen.getByRole("slider");
    expect(thumb).toHaveAttribute("aria-orientation", "vertical");
    thumb.focus();
    await user.keyboard("{ArrowUp}");
    expect(thumb).toHaveAttribute("aria-valuenow", "81");
  });

  it("ignores keys when disabled or read-only", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Slider aria-label="A" disabled defaultValue={[30]} />
        <Slider aria-label="B" readOnly defaultValue={[30]} />
      </>,
    );
    const a = screen.getByRole("slider", { name: "A" });
    expect(a).not.toHaveAttribute("tabindex");
    expect(a).toHaveAttribute("aria-disabled", "true");
    const b = screen.getByRole("slider", { name: "B" });
    b.focus();
    await user.keyboard("{ArrowRight}");
    expect(b).toHaveAttribute("aria-valuenow", "30");
    expect(b).toHaveAttribute("aria-readonly", "true");
  });

  it("renders marks and snaps to the step", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <Slider
        aria-label="Price"
        max={200}
        step={25}
        defaultValue={[50]}
        marks={[
          { value: 0, label: "€ 0" },
          { value: 100, label: "100" },
          { value: 200, label: "200" },
        ]}
      />,
    );
    expect(container.querySelectorAll(".ts-slider-mark")).toHaveLength(3);
    screen.getByRole("slider").focus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("slider")).toHaveAttribute("aria-valuenow", "75");
  });

  it("submits one value per thumb and resets", async () => {
    const user = userEvent.setup();
    const { data, reset } = renderInForm(
      <Slider aria-label="Range" name="range" defaultValue={[20, 80]} />,
    );
    expect(data().getAll("range")).toEqual(["20", "80"]);
    screen.getAllByRole("slider")[0]?.focus();
    await user.keyboard("{ArrowRight}");
    expect(data().getAll("range")).toEqual(["21", "80"]);
    act(() => reset());
    expect(data().getAll("range")).toEqual(["20", "80"]);
  });
});
