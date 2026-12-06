import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Field, Textarea, TextField } from "../src/index.ts";

describe("Field", () => {
  it("labels the control and links description, error and counter", () => {
    render(
      <Field
        label="Billing email"
        description="Invoices are sent here."
        error="Enter a full address"
        maxLength={120}
      >
        <TextField defaultValue="finance@northwind" />
      </Field>,
    );
    const input = screen.getByRole("textbox", { name: "Billing email" });
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription(
      "Invoices are sent here. Enter a full address 17 / 120",
    );
  });

  it("marks required fields without announcing the asterisk", () => {
    render(
      <Field label="Project name" required>
        <TextField />
      </Field>,
    );
    const input = screen.getByRole("textbox", { name: "Project name" });
    expect(input).toBeRequired();
    expect(screen.getByText("*")).toHaveAttribute("aria-hidden", "true");
  });

  it("reads an optional hint with the label", () => {
    render(
      <Field label="Purchase order number" optional>
        <TextField />
      </Field>,
    );
    expect(screen.getByRole("textbox", { name: "Purchase order number Optional" })).toBeVisible();
  });

  it("hides the error until the field is invalid", () => {
    const { rerender } = render(
      <Field.Root>
        <Field.Label>Name</Field.Label>
        <TextField />
        <Field.Error>Too short</Field.Error>
      </Field.Root>,
    );
    expect(screen.queryByText("Too short")).toBeNull();
    expect(screen.getByRole("textbox")).not.toHaveAttribute("aria-describedby");
    rerender(
      <Field.Root invalid>
        <Field.Label>Name</Field.Label>
        <TextField />
        <Field.Error>Too short</Field.Error>
      </Field.Root>,
    );
    expect(screen.getByRole("textbox")).toHaveAccessibleDescription("Too short");
  });

  it("wires any control with Field.Control", () => {
    render(
      <Field label="Country" description="Used for tax" required invalid>
        <Field.Control>
          <select>
            <option>Poland</option>
          </select>
        </Field.Control>
      </Field>,
    );
    const select = screen.getByRole("combobox", { name: "Country" });
    expect(select).toHaveAttribute("aria-required", "true");
    expect(select).toHaveAttribute("aria-invalid", "true");
    expect(select).toHaveAccessibleDescription("Used for tax");
  });

  it("counts characters and turns invalid over the limit", async () => {
    const user = userEvent.setup();
    render(
      <Field label="Reason" maxLength={5}>
        <Textarea />
      </Field>,
    );
    const textarea = screen.getByRole("textbox", { name: "Reason" });
    await user.type(textarea, "abcd");
    expect(screen.getByText("4 / 5")).toBeVisible();
    expect(textarea).not.toHaveAttribute("aria-invalid");
    await user.type(textarea, "ef");
    expect(screen.getByText("6 / 5").closest(".ts-field-counter")).toHaveAttribute("data-over", "");
    expect(textarea).toHaveAttribute("aria-invalid", "true");
  });

  it("passes disabled and readOnly to the control", () => {
    render(
      <>
        <Field label="A" disabled>
          <TextField />
        </Field>
        <Field label="B" readOnly>
          <TextField />
        </Field>
      </>,
    );
    expect(screen.getByRole("textbox", { name: "A" })).toBeDisabled();
    expect(screen.getByRole("textbox", { name: "B" })).toHaveAttribute("readonly");
  });
});
