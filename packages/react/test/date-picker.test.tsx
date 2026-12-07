import { type CalendarDate, type DateRange, getDayOfWeek } from "@tesseraui/core";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DatePicker, DateTimePicker } from "../src/date-picker.tsx";
import { DateRangePicker } from "../src/date-range-picker.tsx";
import { Field } from "../src/field.tsx";
import { renderInForm } from "./helpers.tsx";

const d = (year: number, month: number, day: number): CalendarDate => ({ year, month, day });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 6, 12) });
});

afterEach(() => {
  vi.useRealTimers();
});

const focused = () => document.activeElement as HTMLElement;
const segmentTexts = (container: HTMLElement = document.body) =>
  within(container)
    .getAllByRole("spinbutton")
    .map((segment) => segment.textContent);

function ControlledRange() {
  const [value, setValue] = useState<DateRange | null>(null);
  return (
    <>
      <Field label="Report period">
        <DateRangePicker locale="en-US" value={value} onValueChange={setValue} months={2} />
      </Field>
      <output>
        {value === null
          ? "none"
          : `${value.start.month}/${value.start.day}-${value.end.month}/${value.end.day}`}
      </output>
    </>
  );
}

describe("DatePicker", () => {
  it("opens a calendar dialog with focus on the selected day and closes on pick", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Field label="Delivery date">
        <DatePicker locale="en-US" defaultValue={d(2026, 12, 18)} onValueChange={onValueChange} />
      </Field>,
    );
    const trigger = screen.getByRole("button", { name: "Open calendar" });
    expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    await user.click(trigger);
    const dialog = screen.getByRole("dialog", { name: "Choose date" });
    expect(trigger).toHaveAccessibleName("Close calendar");
    expect(focused()).toHaveAccessibleName("Friday, December 18, 2026");
    await user.keyboard("{ArrowRight}{Enter}");
    expect(onValueChange).toHaveBeenCalledWith(d(2026, 12, 19));
    expect(dialog).not.toBeInTheDocument();
    expect(segmentTexts()).toEqual(["12", "19", "2026"]);
    expect(trigger).toHaveFocus();
  });

  it("closes when the already selected day is picked again", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Field label="Delivery date">
        <DatePicker locale="en-US" defaultValue={d(2026, 12, 18)} onValueChange={onValueChange} />
      </Field>,
    );
    await user.click(screen.getByRole("button", { name: "Open calendar" }));
    await user.keyboard("{Enter}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Open calendar" })).toHaveFocus();
  });

  it("focuses the first segment when the Field label is clicked", async () => {
    const user = userEvent.setup();
    render(
      <Field label="Delivery date">
        <DatePicker locale="en-US" />
      </Field>,
    );
    await user.click(screen.getByText("Delivery date"));
    expect(screen.getAllByRole("spinbutton")[0]).toHaveFocus();
  });

  it("focuses today when empty and closes with Escape without changing the value", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<DatePicker aria-label="Delivery" locale="pl-PL" onValueChange={onValueChange} />);
    await user.click(screen.getByRole("button", { name: "Open calendar" }));
    expect(focused()).toHaveAccessibleName(/Dzisiaj, niedziela, 6 grudnia 2026/);
    await user.keyboard("{ArrowRight}{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("keeps the calendar open and in sync while typing in the field", async () => {
    const user = userEvent.setup();
    render(<DatePicker aria-label="Delivery" locale="pl-PL" defaultValue={d(2026, 12, 18)} />);
    await user.click(screen.getByRole("button", { name: "Open calendar" }));
    const [day] = screen.getAllByRole("spinbutton") as [HTMLElement];
    await user.click(day);
    await user.keyboard("{ArrowUp}");
    const dialog = screen.getByRole("dialog");
    expect(
      within(dialog)
        .getByRole("button", { name: /19 grudnia 2026/ })
        .closest("td"),
    ).toHaveAttribute("aria-selected", "true");
    await user.keyboard(
      "{PageUp}{PageUp}{PageUp}{PageUp}{PageUp}{PageUp}{PageUp}{PageUp}{PageUp}{PageUp}{PageUp}{PageUp}",
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("shows typed errors in Field and leaves unavailable days unpickable", async () => {
    const user = userEvent.setup();
    render(
      <Field label="Delivery date">
        <DatePicker
          locale="pl-PL"
          min={d(2026, 12, 7)}
          isDateUnavailable={(date) => getDayOfWeek(date) === 0}
          calendarFooter="No Sunday deliveries"
        />
      </Field>,
    );
    await user.click(screen.getByRole("spinbutton", { name: "Delivery date dzień" }));
    await user.keyboard("01122026");
    expect(screen.getByText("Pick 07.12.2026 or later.")).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Delivery date" })).toHaveAttribute("data-invalid");
    await user.click(screen.getByRole("button", { name: "Open calendar" }));
    expect(screen.getByText("No Sunday deliveries")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /13 grudnia 2026, unavailable/ })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("submits ISO, resets and cannot open when read-only or disabled", async () => {
    const user = userEvent.setup();
    const { data, reset } = renderInForm(
      <DatePicker
        aria-label="Delivery"
        locale="en-US"
        name="delivery"
        defaultValue={d(2026, 12, 18)}
      />,
    );
    expect(data().get("delivery")).toBe("2026-12-18");
    await user.click(screen.getByRole("button", { name: "Open calendar" }));
    await user.click(screen.getByRole("button", { name: /December 24, 2026/ }));
    expect(data().get("delivery")).toBe("2026-12-24");
    act(() => reset());
    await vi.waitFor(() => expect(data().get("delivery")).toBe("2026-12-18"));

    const { rerender } = render(<DatePicker aria-label="Other" readOnly />);
    expect(screen.getAllByRole("button", { name: "Open calendar" })[1]).toBeDisabled();
    rerender(<DatePicker aria-label="Other" disabled />);
    expect(screen.getAllByRole("button", { name: "Open calendar" })[1]).toBeDisabled();
  });
});

describe("DateRangePicker", () => {
  it("labels both segment groups inside one field", () => {
    render(
      <Field label="Report period">
        <DateRangePicker
          locale="en-US"
          defaultValue={{ start: d(2026, 11, 23), end: d(2026, 12, 4) }}
        />
      </Field>,
    );
    expect(screen.getByRole("group", { name: "Report period" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Report period Start date" })).toBeInTheDocument();
    expect(
      screen.getByRole("spinbutton", { name: "Report period End date day" }),
    ).toHaveTextContent("04");
    expect(segmentTexts()).toEqual(["11", "23", "2026", "12", "04", "2026"]);
  });

  it("picks a range in two months and commits it with Apply", async () => {
    const user = userEvent.setup();
    render(<ControlledRange />);
    await user.click(screen.getByRole("button", { name: "Open calendar" }));
    const dialog = screen.getByRole("dialog", { name: "Choose dates" });
    expect(within(dialog).getAllByRole("grid")).toHaveLength(2);
    await user.click(within(dialog).getByRole("button", { name: "Previous month" }));
    await user.click(within(dialog).getByRole("button", { name: /November 23, 2026/ }));
    expect(dialog).toHaveTextContent("Select end date");
    expect(within(dialog).getByRole("button", { name: "Apply" })).toBeDisabled();
    await user.click(within(dialog).getByRole("button", { name: /December 4, 2026/ }));
    expect(dialog).toHaveTextContent(/Nov 23\s–\sDec 4, 2026/);
    expect(dialog).toHaveTextContent("12 days");
    expect(within(dialog).getByRole("option", { name: /Custom/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByText("none")).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Apply" }));
    expect(screen.getByText("11/23-12/4")).toBeInTheDocument();
    expect(segmentTexts()).toEqual(["11", "23", "2026", "12", "04", "2026"]);
  });

  it("applies presets from the keyboard and Cancel keeps the old range", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<DateRangePicker aria-label="Period" locale="en-US" onValueChange={onValueChange} />);
    await user.click(screen.getByRole("button", { name: "Open calendar" }));
    const presets = screen.getByRole("listbox", { name: "Presets" });
    expect(within(presets).getByRole("option", { name: /Last 7 days/ })).toHaveTextContent(
      "11/30 – 12/06",
    );
    act(() => presets.focus());
    await user.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}");
    expect(presets.getAttribute("aria-activedescendant")).toBe(
      within(presets).getByRole("option", { name: /This month/ }).id,
    );
    await user.keyboard("{Enter}");
    expect(within(presets).getByRole("option", { name: /This month/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onValueChange).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Open calendar" }));
    await user.click(screen.getByRole("option", { name: /Last quarter/ }));
    await user.click(screen.getByRole("button", { name: "Apply" }));
    expect(onValueChange).toHaveBeenLastCalledWith({ start: d(2026, 7, 1), end: d(2026, 9, 30) });
  });

  it("commits on the end pick with closeOnSelect", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <DateRangePicker
        aria-label="Period"
        locale="en-US"
        closeOnSelect
        presets={false}
        months={1}
        onValueChange={onValueChange}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Open calendar" }));
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    await user.keyboard("{Enter}{ArrowRight}{ArrowRight}{Enter}");
    expect(onValueChange).toHaveBeenCalledWith({ start: d(2026, 12, 6), end: d(2026, 12, 8) });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("limits the length with maxDays and reports a reversed typed range", async () => {
    const user = userEvent.setup();
    render(
      <Field label="Report period">
        <DateRangePicker locale="pl-PL" maxDays={7} months={1} />
      </Field>,
    );
    await user.click(screen.getByRole("button", { name: "Open calendar" }));
    await user.click(screen.getByRole("button", { name: /10 grudnia 2026/ }));
    expect(screen.getByRole("dialog")).toHaveTextContent("Up to 7 dni.");
    expect(screen.getByRole("button", { name: /18 grudnia 2026/ })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("spinbutton", { name: "Report period Start date dzień" }));
    await user.keyboard("10122026");
    await user.click(screen.getByRole("spinbutton", { name: "Report period End date dzień" }));
    await user.keyboard("01122026");
    expect(screen.getByText("The end date is before the start date.")).toBeInTheDocument();
  });

  it("submits two hidden inputs and resets", async () => {
    const user = userEvent.setup();
    const { data, reset } = renderInForm(
      <DateRangePicker
        aria-label="Period"
        locale="en-US"
        name="period"
        defaultValue={{ start: d(2026, 12, 1), end: d(2026, 12, 3) }}
      />,
    );
    expect(data().get("period[start]")).toBe("2026-12-01");
    expect(data().get("period[end]")).toBe("2026-12-03");
    await user.click(screen.getByRole("button", { name: "Open calendar" }));
    await user.click(screen.getByRole("option", { name: /Today/ }));
    await user.click(screen.getByRole("button", { name: "Apply" }));
    expect(data().get("period[start]")).toBe("2026-12-06");
    act(() => reset());
    await vi.waitFor(() => expect(data().get("period[end]")).toBe("2026-12-03"));
    expect(data().get("period[start]")).toBe("2026-12-01");
    expect(screen.getByRole("group", { name: "Period" })).not.toHaveAttribute("data-invalid");
  });

  it("does not commit a one-day range by picking the start twice under minDays", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <DateRangePicker
        aria-label="Period"
        locale="en-US"
        minDays={3}
        presets={false}
        closeOnSelect
        onValueChange={onValueChange}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Open calendar" }));
    const dialog = screen.getByRole("dialog", { name: "Choose dates" });
    const tenth = within(dialog).getByRole("button", { name: /December 10, 2026/ });
    await user.click(tenth);
    await user.click(tenth);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getByRole("status")).toHaveTextContent("");
  });
});

describe("DateTimePicker", () => {
  it("types a local datetime and submits it like datetime-local", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { data } = renderInForm(
      <DateTimePicker
        aria-label="Publish at"
        locale="pl-PL"
        name="publishAt"
        onValueChange={onValueChange}
      />,
    );
    expect(segmentTexts()).toEqual(["––", "––", "––––", "––", "––"]);
    await user.click(screen.getAllByRole("spinbutton")[0] as HTMLElement);
    await user.keyboard("181220261430");
    expect(onValueChange).toHaveBeenLastCalledWith({
      year: 2026,
      month: 12,
      day: 18,
      hour: 14,
      minute: 30,
      second: 0,
    });
    expect(data().get("publishAt")).toBe("2026-12-18T14:30");
  });

  it("keeps Apply disabled while the chosen time is unavailable on the picked day", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <DateTimePicker
        aria-label="Publish at"
        locale="pl-PL"
        min={{ year: 2026, month: 12, day: 10, hour: 12, minute: 0 }}
        defaultValue={{ year: 2026, month: 12, day: 11, hour: 9, minute: 0 }}
        onValueChange={onValueChange}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Open date and time picker" }));
    const dialog = screen.getByRole("dialog", { name: "Choose date and time" });
    await user.click(within(dialog).getByRole("button", { name: /10 grudnia 2026/ }));
    const slots = within(dialog).getByRole("listbox", { name: "Time" });
    expect(within(slots).getByRole("option", { name: "9:00" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(within(dialog).getByRole("button", { name: "Apply" })).toBeDisabled();
    act(() => slots.focus());
    await user.keyboard("{Enter}");
    expect(within(slots).getByRole("option", { name: "9:00" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await user.click(within(slots).getByRole("option", { name: "12:00" }));
    await user.click(within(dialog).getByRole("button", { name: "Apply" }));
    expect(onValueChange).toHaveBeenCalledWith({
      year: 2026,
      month: 12,
      day: 10,
      hour: 12,
      minute: 0,
      second: 0,
    });
  });

  it("uses a 12-hour clock for en-US", () => {
    render(
      <DateTimePicker
        aria-label="Publish at"
        locale="en-US"
        defaultValue={{ year: 2026, month: 12, day: 18, hour: 14, minute: 30 }}
      />,
    );
    expect(segmentTexts()).toEqual(["12", "18", "2026", "2", "30", "PM"]);
  });

  it("picks a day and a time slot and commits with Apply", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <DateTimePicker
        aria-label="Publish at"
        locale="pl-PL"
        defaultValue={{ year: 2026, month: 12, day: 18, hour: 14, minute: 30 }}
        isTimeUnavailable={(time) => time.hour > 17 || (time.hour === 17 && time.minute > 0)}
        onValueChange={onValueChange}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Open date and time picker" }));
    const dialog = screen.getByRole("dialog", { name: "Choose date and time" });
    const slots = within(dialog).getByRole("listbox", { name: "Time" });
    expect(within(slots).getByRole("option", { name: "14:30" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(within(slots).getByRole("option", { name: "17:30" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    await user.click(within(dialog).getByRole("button", { name: /21 grudnia 2026/ }));
    expect(dialog).toBeInTheDocument();
    act(() => slots.focus());
    await user.keyboard("{ArrowDown}{ArrowDown}{Enter}");
    expect(onValueChange).not.toHaveBeenCalled();
    await user.click(within(dialog).getByRole("button", { name: "Apply" }));
    expect(onValueChange).toHaveBeenCalledWith({
      year: 2026,
      month: 12,
      day: 21,
      hour: 15,
      minute: 30,
      second: 0,
    });
    expect(segmentTexts()).toEqual(["21", "12", "2026", "15", "30"]);
  });
});
