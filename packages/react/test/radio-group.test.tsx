import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { RadioCards, RadioGroup } from "../src/index.ts";
import { renderInForm } from "./helpers.tsx";

function Cycle(props: Partial<Parameters<typeof RadioGroup>[0]>) {
  return (
    <RadioGroup label="Billing cycle" name="cycle" defaultValue="annual" {...props}>
      <RadioGroup.Item value="monthly" label="Monthly" description="Billed on the 1st" />
      <RadioGroup.Item value="annual" label="Annually" />
      <RadioGroup.Item value="custom" label="Custom terms" disabled />
      <RadioGroup.Item value="weekly" label="Weekly" />
    </RadioGroup>
  );
}

describe("RadioGroup", () => {
  it("is a labelled radiogroup with the orientation", () => {
    render(<Cycle orientation="horizontal" required />);
    const group = screen.getByRole("radiogroup", { name: "Billing cycle" });
    expect(group).toHaveAttribute("aria-orientation", "horizontal");
    expect(group).toHaveAttribute("aria-required", "true");
    expect(screen.getByRole("radio", { name: "Monthly" })).toHaveAccessibleDescription(
      "Billed on the 1st",
    );
  });

  it("enters at the checked radio and moves with the arrows, skipping disabled ones", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Cycle onValueChange={onValueChange} />);
    await user.tab();
    expect(screen.getByRole("radio", { name: "Annually" })).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("radio", { name: "Weekly" })).toHaveFocus();
    expect(screen.getByRole("radio", { name: "Weekly" })).toBeChecked();
    expect(onValueChange).toHaveBeenLastCalledWith("weekly");
    await user.keyboard("{ArrowUp}");
    expect(screen.getByRole("radio", { name: "Annually" })).toBeChecked();
    await user.keyboard("{ArrowLeft}");
    expect(screen.getByRole("radio", { name: "Monthly" })).toBeChecked();
  });

  it("selects with a click on the label", async () => {
    const user = userEvent.setup();
    render(<Cycle />);
    await user.click(screen.getByText("Monthly"));
    expect(screen.getByRole("radio", { name: "Monthly" })).toBeChecked();
  });

  it("keeps the selection when read-only", async () => {
    const user = userEvent.setup();
    render(<Cycle readOnly />);
    await user.click(screen.getByText("Monthly"));
    expect(screen.getByRole("radio", { name: "Annually" })).toBeChecked();
    expect(screen.getByRole("radiogroup")).toHaveAttribute("aria-readonly", "true");
  });

  it("follows a controlled value", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Cycle value="monthly" onValueChange={onValueChange} />);
    await user.click(screen.getByText("Weekly"));
    expect(onValueChange).toHaveBeenCalledWith("weekly");
    expect(screen.getByRole("radio", { name: "Monthly" })).toBeChecked();
  });

  it("submits and resets with a native form", async () => {
    const user = userEvent.setup();
    const { data, reset } = renderInForm(<Cycle />);
    expect(data().get("cycle")).toBe("annual");
    await user.click(screen.getByText("Weekly"));
    expect(data().get("cycle")).toBe("weekly");
    act(() => reset());
    expect(data().get("cycle")).toBe("annual");
    expect(screen.getByRole("radio", { name: "Annually" })).toBeChecked();
  });

  it("shows the group error", () => {
    render(<Cycle error="Choose a billing cycle" />);
    const group = screen.getByRole("radiogroup");
    expect(group).toHaveAttribute("aria-invalid", "true");
    expect(group).toHaveAccessibleDescription("Choose a billing cycle");
  });
});

describe("RadioCards", () => {
  it("names each card by its title and describes it with the rest", async () => {
    const user = userEvent.setup();
    const { data } = renderInForm(
      <RadioCards label="Plan" name="plan" defaultValue="team" columns={3}>
        <RadioCards.Item value="starter" label="Starter" description="Up to 3 members">
          €0
        </RadioCards.Item>
        <RadioCards.Item value="team" label="Team" description="Unlimited projects">
          €12
        </RadioCards.Item>
        <RadioCards.Item value="enterprise" label="Enterprise" disabled />
      </RadioCards>,
    );
    const starter = screen.getByRole("radio", { name: "Starter" });
    expect(starter).toHaveAccessibleDescription("€0Up to 3 members");
    expect(screen.getByRole("radio", { name: "Team" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Enterprise" })).toBeDisabled();
    await user.click(screen.getByText("Up to 3 members"));
    expect(starter).toBeChecked();
    expect(data().get("plan")).toBe("starter");
    expect(starter.closest(".ts-radio-card")).toHaveAttribute("data-state", "checked");
  });
});
