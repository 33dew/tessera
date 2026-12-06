import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Checkbox, CheckboxGroup, Field } from "../src/index.ts";
import { renderInForm } from "./helpers.tsx";

function Parent() {
  const [checked, setChecked] = useState<boolean | "indeterminate">("indeterminate");
  return <Checkbox label="All" checked={checked} onCheckedChange={setChecked} />;
}

describe("Checkbox", () => {
  it("toggles with a click on the label and with Space", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    render(
      <Checkbox label="Deployments" description="Every deploy" onCheckedChange={onCheckedChange} />,
    );
    const checkbox = screen.getByRole("checkbox", { name: "Deployments" });
    expect(checkbox).toHaveAccessibleDescription("Every deploy");
    await user.click(screen.getByText("Deployments"));
    expect(checkbox).toBeChecked();
    expect(onCheckedChange).toHaveBeenLastCalledWith(true);
    await user.keyboard(" ");
    expect(checkbox).not.toBeChecked();
    expect(checkbox.closest(".ts-checkbox")).toHaveAttribute("data-state", "unchecked");
  });

  it("shows the indeterminate state and checks from it", async () => {
    const user = userEvent.setup();
    render(<Parent />);
    const checkbox = screen.getByRole("checkbox") as HTMLInputElement;
    expect(checkbox.indeterminate).toBe(true);
    expect(checkbox).toBePartiallyChecked();
    await user.click(checkbox);
    expect(checkbox.indeterminate).toBe(false);
    expect(checkbox).toBeChecked();
  });

  it("does not change when read-only", async () => {
    const user = userEvent.setup();
    render(<Checkbox label="Synced" readOnly defaultChecked />);
    const checkbox = screen.getByRole("checkbox");
    expect(checkbox).toHaveAttribute("aria-readonly", "true");
    await user.click(checkbox);
    expect(checkbox).toBeChecked();
  });

  it("supports disabled, invalid and required", () => {
    render(
      <>
        <Checkbox label="A" disabled />
        <Checkbox label="B" invalid required />
      </>,
    );
    expect(screen.getByRole("checkbox", { name: "A" })).toBeDisabled();
    const b = screen.getByRole("checkbox", { name: "B" });
    expect(b).toBeRequired();
    expect(b).toHaveAttribute("aria-invalid", "true");
  });

  it("joins a Field's error", () => {
    render(
      <Field error="You must accept the terms">
        <Checkbox label="I accept the terms" />
      </Field>,
    );
    expect(screen.getByRole("checkbox")).toHaveAccessibleDescription("You must accept the terms");
  });

  it("submits its value and resets", async () => {
    const user = userEvent.setup();
    const { data, reset } = renderInForm(<Checkbox label="Terms" name="terms" value="yes" />);
    expect(data().get("terms")).toBeNull();
    await user.click(screen.getByRole("checkbox"));
    expect(data().get("terms")).toBe("yes");
    act(() => reset());
    expect(screen.getByRole("checkbox")).not.toBeChecked();
  });
});

function Notifications(props: Partial<Parameters<typeof CheckboxGroup>[0]>) {
  return (
    <CheckboxGroup label="Notify me about" name="events" defaultValue={["deploys"]} {...props}>
      <CheckboxGroup.SelectAll label="All events" />
      <CheckboxGroup.Items>
        <Checkbox value="deploys" label="Deployments" />
        <Checkbox value="builds" label="Failed builds" />
        <Checkbox value="invoices" label="Invoices paid" />
      </CheckboxGroup.Items>
    </CheckboxGroup>
  );
}

describe("CheckboxGroup", () => {
  it("is a labelled group with a tri-state parent", async () => {
    const user = userEvent.setup();
    render(<Notifications />);
    expect(screen.getByRole("group", { name: "Notify me about" })).toBeVisible();
    const all = screen.getByRole("checkbox", { name: "All events" });
    expect(all).toBePartiallyChecked();
    await user.click(all);
    expect(all).toBeChecked();
    for (const name of ["Deployments", "Failed builds", "Invoices paid"]) {
      expect(screen.getByRole("checkbox", { name })).toBeChecked();
    }
    await user.click(all);
    expect(all).not.toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Deployments" })).not.toBeChecked();
  });

  it("reports the array value", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Notifications onValueChange={onValueChange} />);
    await user.click(screen.getByRole("checkbox", { name: "Failed builds" }));
    expect(onValueChange).toHaveBeenLastCalledWith(["deploys", "builds"]);
    await user.click(screen.getByRole("checkbox", { name: "Deployments" }));
    expect(onValueChange).toHaveBeenLastCalledWith(["builds"]);
  });

  it("disables the remaining items at the limit", async () => {
    const user = userEvent.setup();
    render(<Notifications max={2} />);
    await user.click(screen.getByRole("checkbox", { name: "Failed builds" }));
    expect(screen.getByRole("checkbox", { name: "Invoices paid" })).toBeDisabled();
    expect(screen.getByRole("checkbox", { name: "Deployments" })).toBeEnabled();
  });

  it("submits one entry per checked item and resets", async () => {
    const user = userEvent.setup();
    const { data, reset } = renderInForm(<Notifications />);
    await user.click(screen.getByRole("checkbox", { name: "Invoices paid" }));
    expect(data().getAll("events")).toEqual(["deploys", "invoices"]);
    act(() => reset());
    expect(data().getAll("events")).toEqual(["deploys"]);
  });

  it("shows the error and describes the group", () => {
    render(<Notifications error="Pick at least one" description="Sent by email" />);
    const group = screen.getByRole("group", { name: "Notify me about" });
    expect(group).toHaveAccessibleDescription("Sent by email Pick at least one");
    expect(group).toHaveAttribute("aria-invalid", "true");
  });
});
