import type { CalendarDate, TimeValue } from "@tesseraui/core";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DateField, TimeField } from "../src/date-field.tsx";
import { Field } from "../src/field.tsx";
import { renderInForm } from "./helpers.tsx";

const d = (year: number, month: number, day: number): CalendarDate => ({ year, month, day });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 6, 12) });
});

afterEach(() => {
  vi.useRealTimers();
});

const segments = () => screen.getAllByRole("spinbutton") as [HTMLElement, ...HTMLElement[]];
const focused = () => document.activeElement as HTMLElement;
const text = () => segments().map((segment) => segment.textContent);
const focus = (element: HTMLElement) => act(() => element.focus());

function ControlledDateField() {
  const [value, setValue] = useState<CalendarDate | null>(d(2026, 12, 6));
  return (
    <>
      <DateField aria-label="Delivery" locale="pl-PL" value={value} onValueChange={setValue} />
      <button type="button" onClick={() => setValue(d(2027, 1, 2))}>
        Set
      </button>
      <button type="button" onClick={() => setValue(null)}>
        Clear
      </button>
    </>
  );
}

describe("DateField", () => {
  it("orders segments and separators by locale", () => {
    const { rerender } = render(
      <DateField aria-label="Delivery" locale="pl-PL" defaultValue={d(2026, 12, 6)} />,
    );
    expect(text()).toEqual(["06", "12", "2026"]);
    expect(screen.getByRole("group", { name: "Delivery" })).toHaveTextContent("06.12.2026");
    expect(segments()[0]).toHaveAccessibleName("Delivery dzień");
    rerender(<DateField aria-label="Delivery" locale="en-US" defaultValue={d(2026, 12, 6)} />);
    expect(text()).toEqual(["12", "06", "2026"]);
    expect(screen.getByRole("group")).toHaveTextContent("12/06/2026");
    expect(segments()[0]).toHaveAccessibleName("Delivery month");
    rerender(<DateField aria-label="Delivery" locale="ja-JP" defaultValue={d(2026, 12, 6)} />);
    expect(text()).toEqual(["2026", "12", "06"]);
  });

  it("exposes each segment as a spin button", () => {
    render(<DateField aria-label="Delivery" locale="en-US" defaultValue={d(2026, 12, 6)} />);
    const [month, day, year] = segments();
    expect(month).toHaveAttribute("aria-valuenow", "12");
    expect(month).toHaveAttribute("aria-valuetext", "12 – December");
    expect(month).toHaveAttribute("aria-valuemin", "1");
    expect(month).toHaveAttribute("aria-valuemax", "12");
    expect(day).toHaveAttribute("aria-valuemax", "31");
    expect(year).toHaveAttribute("aria-valuenow", "2026");
  });

  it("types digits, moves on and emits a date once complete", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<DateField aria-label="Delivery" locale="pl-PL" onValueChange={onValueChange} />);
    expect(text()).toEqual(["––", "––", "––––"]);
    expect(segments()[0]).toHaveAttribute("aria-valuetext", "Empty");
    await user.click(segments()[0] as HTMLElement);
    await user.keyboard("4");
    expect(focused()).toBe(segments()[1]);
    await user.keyboard("1");
    expect(focused()).toBe(segments()[1]);
    await user.keyboard("2");
    expect(focused()).toBe(segments()[2]);
    expect(onValueChange).not.toHaveBeenCalled();
    await user.keyboard("2027");
    expect(onValueChange).toHaveBeenLastCalledWith(d(2027, 12, 4));
    expect(text()).toEqual(["04", "12", "2027"]);
  });

  it("moves on after a separator and supports Backspace", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <DateField
        aria-label="Delivery"
        locale="pl-PL"
        defaultValue={d(2026, 12, 6)}
        onValueChange={onValueChange}
      />,
    );
    await user.click(segments()[0] as HTMLElement);
    await user.keyboard("1.");
    expect(focused()).toBe(segments()[1]);
    expect(onValueChange).toHaveBeenLastCalledWith(d(2026, 12, 1));
    await user.keyboard("{Backspace}");
    expect(segments()[1]).toHaveAttribute("data-placeholder");
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    await user.keyboard("{Backspace}");
    expect(focused()).toBe(segments()[0]);
  });

  it("steps with arrows, Page keys and Home/End, wrapping inside the segment", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <DateField
        aria-label="Delivery"
        locale="en-US"
        defaultValue={d(2026, 12, 31)}
        onValueChange={onValueChange}
      />,
    );
    const [month, day, year] = segments() as [HTMLElement, HTMLElement, HTMLElement];
    await focus(month);
    await user.keyboard("{ArrowUp}");
    expect(month).toHaveTextContent("01");
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(month).toHaveTextContent("11");
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    await focus(day);
    expect(day).toHaveAttribute("aria-valuemax", "30");
    await user.keyboard("{Home}");
    expect(onValueChange).toHaveBeenLastCalledWith(d(2026, 11, 1));
    await user.keyboard("{PageUp}");
    expect(day).toHaveTextContent("08");
    await user.keyboard("{End}");
    expect(day).toHaveTextContent("30");
    await focus(year);
    await user.keyboard("{PageDown}");
    expect(onValueChange).toHaveBeenLastCalledWith(d(2016, 11, 30));
    await user.keyboard("{ArrowLeft}");
    expect(focused()).toBe(day);
    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(focused()).toBe(year);
  });

  it("fills an empty segment from today with the arrows", async () => {
    const user = userEvent.setup();
    render(<DateField aria-label="Delivery" locale="pl-PL" />);
    await focus(segments()[2] as HTMLElement);
    await user.keyboard("{ArrowUp}");
    expect(segments()[2]).toHaveTextContent("2026");
  });

  it("reports a day that does not exist and dates out of range to Field", async () => {
    const user = userEvent.setup();
    render(
      <Field label="Delivery date">
        <DateField locale="pl-PL" min={d(2026, 12, 7)} />
      </Field>,
    );
    const [day] = segments();
    expect(day).toHaveAccessibleName("Delivery date dzień");
    await user.click(day);
    await user.keyboard("31022027");
    expect(screen.getByRole("group")).toHaveAttribute("data-invalid");
    expect(day).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("February 2027 has 28 days.")).toBeInTheDocument();
    expect(day).toHaveAccessibleDescription("February 2027 has 28 days.");
    await focus(day);
    await user.keyboard("01122026");
    expect(screen.getByText("Pick 07.12.2026 or later.")).toBeInTheDocument();
    await focus(day);
    await user.keyboard("10");
    expect(screen.queryByText(/Pick/)).not.toBeInTheDocument();
    expect(day).not.toHaveAttribute("aria-invalid");
  });

  it("marks a partly filled field incomplete after leaving it", async () => {
    const user = userEvent.setup();
    const onValidationChange = vi.fn();
    render(
      <>
        <Field label="Delivery date">
          <DateField locale="pl-PL" onValidationChange={onValidationChange} />
        </Field>
        <button type="button">Next</button>
      </>,
    );
    await user.click(segments()[0] as HTMLElement);
    await user.keyboard("12");
    expect(onValidationChange).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(onValidationChange).toHaveBeenLastCalledWith("incomplete");
    expect(screen.getByText("Fill in every part.")).toBeInTheDocument();
  });

  it("flags unavailable dates", async () => {
    const user = userEvent.setup();
    render(
      <Field label="Delivery date">
        <DateField locale="pl-PL" isDateUnavailable={(date) => date.day === 25} />
      </Field>,
    );
    await user.click(segments()[0] as HTMLElement);
    await user.keyboard("25122026");
    expect(screen.getByText("This date is not available.")).toBeInTheDocument();
  });

  it("follows a controlled value", async () => {
    const user = userEvent.setup();
    render(<ControlledDateField />);
    await user.click(screen.getByRole("button", { name: "Set" }));
    expect(text()).toEqual(["02", "01", "2027"]);
    await user.click(screen.getByRole("button", { name: "Clear" }));
    expect(text()).toEqual(["––", "––", "––––"]);
  });

  it("submits ISO, validates natively and resets", async () => {
    const user = userEvent.setup();
    const { data, reset, form } = renderInForm(
      <DateField
        aria-label="Delivery"
        locale="pl-PL"
        name="delivery"
        required
        defaultValue={d(2026, 12, 18)}
      />,
    );
    expect(data().get("delivery")).toBe("2026-12-18");
    expect(form.checkValidity()).toBe(true);
    await focus(segments()[0] as HTMLElement);
    await user.keyboard("{Backspace}");
    expect(data().get("delivery")).toBe("");
    expect(form.checkValidity()).toBe(false);
    reset();
    await vi.waitFor(() => expect(data().get("delivery")).toBe("2026-12-18"));
    expect(text()).toEqual(["18", "12", "2026"]);
  });

  it("ignores typing when read-only and is out of the tab order when disabled", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { rerender } = render(
      <DateField
        aria-label="Delivery"
        locale="pl-PL"
        readOnly
        defaultValue={d(2026, 12, 6)}
        onValueChange={onValueChange}
      />,
    );
    await focus(segments()[0] as HTMLElement);
    await user.keyboard("{ArrowUp}1");
    expect(onValueChange).not.toHaveBeenCalled();
    expect(segments()[0]).toHaveAttribute("aria-readonly", "true");
    rerender(
      <DateField aria-label="Delivery" locale="pl-PL" disabled defaultValue={d(2026, 12, 6)} />,
    );
    expect(segments()[0]).toHaveAttribute("tabindex", "-1");
    expect(segments()[0]).toHaveAttribute("aria-disabled", "true");
  });

  it("shows the locale's digits", () => {
    render(<DateField aria-label="Delivery" locale="ar-EG" defaultValue={d(2026, 12, 6)} />);
    expect(text()).toEqual(["٠٦", "١٢", "٢٠٢٦"]);
  });
});

describe("TimeField", () => {
  it("uses 24 hours for pl-PL and 12 hours with a day period for en-US", () => {
    const value: TimeValue = { hour: 14, minute: 30 };
    const { rerender } = render(
      <TimeField aria-label="Pickup" locale="pl-PL" defaultValue={value} />,
    );
    expect(text()).toEqual(["14", "30"]);
    rerender(<TimeField aria-label="Pickup" locale="en-US" defaultValue={value} />);
    expect(text()).toEqual(["2", "30", "PM"]);
    rerender(<TimeField aria-label="Pickup" locale="en-US" hourCycle={24} defaultValue={value} />);
    expect(text()).toEqual(["14", "30"]);
    rerender(<TimeField aria-label="Pickup" locale="pl-PL" hourCycle={12} defaultValue={value} />);
    expect(text()).toEqual(["2", "30", "PM"]);
  });

  it("types hours and minutes and switches the day period with A and P", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<TimeField aria-label="Pickup" locale="en-US" onValueChange={onValueChange} />);
    await user.click(segments()[0] as HTMLElement);
    await user.keyboard("230");
    expect(onValueChange).toHaveBeenLastCalledWith({ hour: 2, minute: 30, second: 0 });
    expect(focused()).toBe(segments()[2]);
    await user.keyboard("p");
    expect(onValueChange).toHaveBeenLastCalledWith({ hour: 14, minute: 30, second: 0 });
    await user.keyboard("a");
    expect(onValueChange).toHaveBeenLastCalledWith({ hour: 2, minute: 30, second: 0 });
    await user.keyboard("{ArrowUp}");
    expect(segments()[2]).toHaveTextContent("PM");
  });

  it("treats 12 AM as midnight and 12 PM as noon", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <TimeField
        aria-label="Pickup"
        locale="en-US"
        defaultValue={{ hour: 0, minute: 0 }}
        onValueChange={onValueChange}
      />,
    );
    expect(text()).toEqual(["12", "00", "AM"]);
    await focus(segments()[2] as HTMLElement);
    await user.keyboard("p");
    expect(onValueChange).toHaveBeenLastCalledWith({ hour: 12, minute: 0, second: 0 });
  });

  it("steps minutes by minuteStep and shows seconds", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <TimeField
        aria-label="Pickup"
        locale="pl-PL"
        granularity="second"
        minuteStep={15}
        defaultValue={{ hour: 9, minute: 7, second: 5 }}
        onValueChange={onValueChange}
      />,
    );
    expect(text()).toEqual(["09", "07", "05"]);
    await focus(segments()[1] as HTMLElement);
    await user.keyboard("{ArrowUp}");
    expect(onValueChange).toHaveBeenLastCalledWith({ hour: 9, minute: 15, second: 5 });
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(onValueChange).toHaveBeenLastCalledWith({ hour: 9, minute: 45, second: 5 });
  });

  it("validates min and max and submits HH:mm", async () => {
    const user = userEvent.setup();
    const { data } = renderInForm(
      <Field label="Pickup time">
        <TimeField locale="pl-PL" name="pickup" max={{ hour: 17, minute: 0 }} />
      </Field>,
    );
    await user.click(segments()[0] as HTMLElement);
    await user.keyboard("1845");
    expect(data().get("pickup")).toBe("18:45");
    expect(screen.getByText("Pick 17:00 or earlier.")).toBeInTheDocument();
  });
});
