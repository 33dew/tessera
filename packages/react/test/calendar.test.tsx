import { type CalendarDate, getDayOfWeek } from "@tesseraui/core";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Calendar, RangeCalendar } from "../src/calendar.tsx";
import { renderInForm } from "./helpers.tsx";

const d = (year: number, month: number, day: number): CalendarDate => ({ year, month, day });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 6, 12) });
});

afterEach(() => {
  vi.useRealTimers();
});

const focused = () => document.activeElement as HTMLElement;
const day = (name: RegExp | string) => screen.getByRole("button", { name });
const focusTabbableDay = () =>
  act(() => (document.querySelector('.ts-calendar-day[tabindex="0"]') as HTMLElement).focus());

function ControlledCalendar() {
  const [value, setValue] = useState<CalendarDate | null>(d(2026, 12, 1));
  return (
    <>
      <Calendar locale="en-US" value={value} onValueChange={setValue} />
      <output>{value ? `${value.month}/${value.day}` : "none"}</output>
      <button type="button" onClick={() => setValue(null)}>
        Clear
      </button>
    </>
  );
}

describe("Calendar", () => {
  it("renders the month with Intl names, Monday first and week numbers", () => {
    render(<Calendar locale="pl-PL" defaultValue={d(2026, 12, 18)} showWeekNumbers />);
    const grid = screen.getByRole("grid", { name: "grudzień 2026" });
    const headers = within(grid).getAllByRole("columnheader");
    expect(headers[1]).toHaveAccessibleName("poniedziałek");
    expect(headers[7]).toHaveAccessibleName("niedziela");
    expect(within(grid).getAllByRole("rowheader")[0]).toHaveTextContent("49");
    const selected = day(/18 grudnia 2026/);
    expect(selected).toHaveAttribute("tabindex", "0");
    expect(selected.closest("td")).toHaveAttribute("aria-selected", "true");
    const today = day(/niedziela, 6 grudnia 2026/);
    expect(today).toHaveAttribute("aria-current", "date");
    expect(today).toHaveAccessibleName("Dzisiaj, niedziela, 6 grudnia 2026");
    expect(day(/30 listopada 2026/)).toHaveAttribute("data-outside-month");
  });

  it("starts weeks on the locale's first day", () => {
    render(<Calendar locale="en-US" defaultValue={d(2026, 12, 18)} />);
    const headers = screen.getAllByRole("columnheader");
    expect(headers[0]).toHaveAccessibleName("Sunday");
    expect(screen.getAllByRole("row")[1]?.querySelector("button")).toHaveAccessibleName(
      /November 29, 2026/,
    );
  });

  it("lets firstDayOfWeek override the locale", () => {
    render(<Calendar locale="en-US" firstDayOfWeek={1} defaultValue={d(2026, 12, 18)} />);
    expect(screen.getAllByRole("columnheader")[0]).toHaveAccessibleName("Monday");
    expect(screen.getAllByRole("row")[1]?.querySelector("button")).toHaveAccessibleName(
      /November 30, 2026/,
    );
  });

  it("moves focus with the APG keys and selects with Enter and Space", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Calendar
        locale="en-US"
        defaultFocusedDate={d(2026, 12, 16)}
        onValueChange={onValueChange}
      />,
    );
    focusTabbableDay();
    expect(focused()).toHaveAccessibleName("Wednesday, December 16, 2026");
    await user.keyboard("{ArrowRight}");
    expect(focused()).toHaveAccessibleName(/December 17/);
    await user.keyboard("{ArrowDown}");
    expect(focused()).toHaveAccessibleName(/December 24/);
    await user.keyboard("{ArrowLeft}{ArrowUp}");
    expect(focused()).toHaveAccessibleName(/December 16/);
    await user.keyboard("{Home}");
    expect(focused()).toHaveAccessibleName(/Sunday, December 13/);
    await user.keyboard("{End}");
    expect(focused()).toHaveAccessibleName(/Saturday, December 19/);
    await user.keyboard("{PageDown}");
    expect(focused()).toHaveAccessibleName(/January 19, 2027/);
    expect(screen.getByRole("grid", { name: "January 2027" })).toBeInTheDocument();
    await user.keyboard("{Shift>}{PageUp}{/Shift}");
    expect(focused()).toHaveAccessibleName(/January 19, 2026/);
    await user.keyboard("{PageUp}");
    expect(focused()).toHaveAccessibleName(/December 19, 2025/);
    await user.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith(d(2025, 12, 19));
    await user.keyboard("{ArrowRight} ");
    expect(onValueChange).toHaveBeenLastCalledWith(d(2025, 12, 20));
    expect(focused().closest("td")).toHaveAttribute("aria-selected", "true");
  });

  it("crosses month ends by day and clamps month moves to the month length", async () => {
    const user = userEvent.setup();
    render(<Calendar locale="en-US" defaultFocusedDate={d(2027, 1, 31)} />);
    focusTabbableDay();
    await user.keyboard("{PageDown}");
    expect(focused()).toHaveAccessibleName(/February 28, 2027/);
    await user.keyboard("{ArrowRight}");
    expect(focused()).toHaveAccessibleName(/March 1, 2027/);
    await user.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(focused()).toHaveAccessibleName(/February 27, 2027/);
  });

  it("swaps left and right in RTL", async () => {
    const user = userEvent.setup();
    render(
      <div dir="rtl">
        <Calendar locale="ar-EG" defaultFocusedDate={d(2026, 12, 16)} />
      </div>,
    );
    focusTabbableDay();
    await user.keyboard("{ArrowLeft}");
    expect(focused().textContent).toBe("١٧");
    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(focused().textContent).toBe("١٥");
  });

  it("skips unavailable days and keeps them unselectable", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Calendar
        locale="en-US"
        defaultFocusedDate={d(2026, 12, 18)}
        isDateUnavailable={(date) => getDayOfWeek(date) === 0 || getDayOfWeek(date) === 6}
        onValueChange={onValueChange}
      />,
    );
    const saturday = day(/December 19, 2026, unavailable/);
    expect(saturday).toHaveAttribute("aria-disabled", "true");
    await user.click(saturday);
    expect(onValueChange).not.toHaveBeenCalled();
    await user.click(day(/December 18, 2026/));
    await user.keyboard("{ArrowRight}");
    expect(focused()).toHaveAccessibleName(/Monday, December 21/);
    await user.keyboard("{ArrowLeft}");
    expect(focused()).toHaveAccessibleName(/Friday, December 18/);
  });

  it("limits navigation and selection to min and max", async () => {
    const user = userEvent.setup();
    render(
      <Calendar
        locale="en-US"
        min={d(2026, 12, 7)}
        max={d(2027, 1, 15)}
        defaultFocusedDate={d(2026, 12, 9)}
      />,
    );
    expect(screen.getByRole("button", { name: "Previous month" })).toBeDisabled();
    expect(day(/December 6, 2026/)).toHaveAttribute("aria-disabled", "true");
    focusTabbableDay();
    expect(focused()).toHaveAccessibleName(/December 9/);
    await user.keyboard("{ArrowUp}");
    expect(focused()).toHaveAccessibleName(/December 7/);
    await user.keyboard("{Shift>}{PageDown}{/Shift}");
    expect(focused()).toHaveAccessibleName(/January 15, 2027/);
    expect(screen.getByRole("button", { name: "Next month" })).toBeDisabled();
  });

  it("works controlled and uncontrolled", async () => {
    const user = userEvent.setup();
    render(<ControlledCalendar />);
    await user.click(day(/December 10, 2026/));
    expect(screen.getByText("12/10")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clear" }));
    expect(screen.getByText("none")).toBeInTheDocument();
    expect(day(/December 10, 2026/).closest("td")).toHaveAttribute("aria-selected", "false");
  });

  it("ignores clicks when read-only and disables everything when disabled", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { rerender } = render(<Calendar locale="en-US" readOnly onValueChange={onValueChange} />);
    await user.click(day(/December 10, 2026/));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.getByRole("grid")).toHaveAttribute("aria-readonly", "true");
    rerender(<Calendar locale="en-US" disabled onValueChange={onValueChange} />);
    expect(day(/December 10, 2026/)).toBeDisabled();
    expect(screen.getByRole("button", { name: "Next month" })).toBeDisabled();
  });

  it("submits ISO and resets with the form", async () => {
    const user = userEvent.setup();
    const { data, reset } = renderInForm(
      <Calendar locale="en-US" name="delivery" defaultValue={d(2026, 12, 18)} />,
    );
    expect(data().get("delivery")).toBe("2026-12-18");
    await user.click(day(/December 22, 2026/));
    expect(data().get("delivery")).toBe("2026-12-22");
    reset();
    await vi.waitFor(() => expect(data().get("delivery")).toBe("2026-12-18"));
  });

  it("switches to month and year views from the heading", async () => {
    const user = userEvent.setup();
    render(<Calendar locale="en-US" defaultValue={d(2026, 10, 14)} />);
    await user.click(screen.getByRole("button", { name: /October 2026, Choose month and year/ }));
    const months = screen.getByRole("grid", { name: "Months of 2026" });
    expect(focused()).toHaveAccessibleName("October 2026");
    expect(focused().closest("td")).toHaveAttribute("aria-selected", "true");
    expect(within(months).getByRole("button", { name: "December 2026" })).toHaveAttribute(
      "aria-current",
      "date",
    );
    await user.keyboard("{ArrowDown}");
    expect(focused()).toHaveAccessibleName("January 2027");
    await user.keyboard("{PageUp}{ArrowUp}");
    expect(focused()).toHaveAccessibleName("October 2025");
    await user.keyboard("{Escape}");
    expect(screen.getByRole("grid", { name: "October 2025" })).toBeInTheDocument();
    expect(focused()).toHaveAccessibleName(/October 14, 2025/);

    await user.click(screen.getByRole("button", { name: /Choose month and year/ }));
    await user.click(screen.getByRole("button", { name: /2025, Choose year/ }));
    expect(screen.getByText("2020 – 2031")).toBeInTheDocument();
    expect(focused()).toHaveAccessibleName("2025");
    await user.keyboard("{PageDown}");
    expect(screen.getByText("2032 – 2043")).toBeInTheDocument();
    expect(focused()).toHaveAccessibleName("2037");
    await user.keyboard("{Enter}");
    expect(screen.getByRole("grid", { name: "Months of 2037" })).toBeInTheDocument();
    await user.keyboard("{ArrowLeft}{Enter}");
    expect(screen.getByRole("grid", { name: "September 2037" })).toBeInTheDocument();
    expect(focused()).toHaveAccessibleName(/September 14, 2037/);
  });

  it("disables months and years outside min and max", async () => {
    const user = userEvent.setup();
    render(<Calendar locale="en-US" min={d(2026, 3, 1)} defaultValue={d(2026, 10, 14)} />);
    await user.click(screen.getByRole("button", { name: /Choose month and year/ }));
    expect(screen.getByRole("button", { name: "February 2026" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(screen.getByRole("button", { name: "Previous year" })).toBeDisabled();
  });

  it("selects today from the footer", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Calendar
        locale="pl-PL"
        defaultValue={d(2026, 10, 1)}
        showTodayButton
        onValueChange={onValueChange}
      />,
    );
    expect(screen.getByText("1 października 2026")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Dzisiaj" }));
    expect(onValueChange).toHaveBeenCalledWith(d(2026, 12, 6));
    expect(screen.getByRole("grid", { name: "grudzień 2026" })).toBeInTheDocument();
  });
});

describe("RangeCalendar", () => {
  it("picks start then end, previewing the range on hover", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <RangeCalendar
        locale="en-US"
        months={2}
        defaultFocusedDate={d(2026, 11, 20)}
        showOutsideDays={false}
        onValueChange={onValueChange}
      />,
    );
    expect(screen.getByRole("grid", { name: "November 2026" })).toBeInTheDocument();
    expect(screen.getByRole("grid", { name: "December 2026" })).toBeInTheDocument();
    await user.click(day(/November 23, 2026/));
    expect(screen.getByRole("status")).toHaveTextContent("Select end date");
    fireEvent.pointerEnter(day(/December 4, 2026/));
    expect(day(/November 30, 2026/)).toHaveAttribute("data-in-range");
    expect(day(/November 30, 2026/)).toHaveAttribute("data-preview");
    expect(day(/December 4, 2026/)).toHaveAttribute("data-range-end");
    expect(onValueChange).not.toHaveBeenCalled();
    await user.click(day(/December 4, 2026/));
    expect(onValueChange).toHaveBeenCalledWith({ start: d(2026, 11, 23), end: d(2026, 12, 4) });
    expect(day(/November 23, 2026/)).toHaveAttribute("data-range-start");
    expect(day(/November 30, 2026/)).not.toHaveAttribute("data-preview");
    expect(screen.getByRole("status")).toHaveTextContent("");
  });

  it("orders a range picked backwards and extends with Shift and the arrows", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <RangeCalendar
        locale="en-US"
        defaultFocusedDate={d(2026, 12, 10)}
        onValueChange={onValueChange}
      />,
    );
    await user.click(day(/December 10, 2026/));
    await user.click(day(/December 3, 2026/));
    expect(onValueChange).toHaveBeenLastCalledWith({ start: d(2026, 12, 3), end: d(2026, 12, 10) });
    await user.keyboard("{Shift>}{ArrowRight}{ArrowRight}{/Shift}");
    expect(day(/December 4, 2026/)).toHaveAttribute("data-in-range");
    await user.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith({ start: d(2026, 12, 3), end: d(2026, 12, 5) });
  });

  it("disables days beyond maxDays while the start is set", async () => {
    const user = userEvent.setup();
    render(<RangeCalendar locale="en-US" maxDays={7} defaultFocusedDate={d(2026, 12, 10)} />);
    await user.click(day(/December 10, 2026/));
    expect(day(/December 16, 2026/)).not.toHaveAttribute("aria-disabled");
    expect(day(/December 17, 2026/)).toHaveAttribute("aria-disabled", "true");
    expect(day(/December 3, 2026/)).toHaveAttribute("aria-disabled", "true");
  });

  it("submits start and end and resets", async () => {
    const user = userEvent.setup();
    const { data, reset } = renderInForm(
      <RangeCalendar
        locale="en-US"
        name="period"
        defaultValue={{ start: d(2026, 12, 1), end: d(2026, 12, 3) }}
      />,
    );
    expect(data().get("period[start]")).toBe("2026-12-01");
    expect(data().get("period[end]")).toBe("2026-12-03");
    await user.click(day(/December 10, 2026/));
    await user.click(day(/December 12, 2026/));
    expect(data().get("period[end]")).toBe("2026-12-12");
    reset();
    await vi.waitFor(() => expect(data().get("period[end]")).toBe("2026-12-03"));
  });
});
