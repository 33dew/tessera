import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Field, Textarea } from "../src/index.ts";
import { renderInForm } from "./helpers.tsx";

describe("Textarea", () => {
  it("is labelled by Field and reports changes", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Field label="Delivery notes">
        <Textarea onValueChange={onValueChange} />
      </Field>,
    );
    await user.type(screen.getByRole("textbox", { name: "Delivery notes" }), "Gate B");
    expect(onValueChange).toHaveBeenLastCalledWith("Gate B");
  });

  it("sizes itself between minRows and maxRows", () => {
    render(<Textarea aria-label="Notes" minRows={3} maxRows={8} />);
    const textarea = screen.getByRole("textbox");
    expect(textarea).toHaveAttribute("rows", "3");
    expect(textarea).toHaveAttribute("data-auto-resize", "");
    expect(textarea.style.height).not.toBe("");
  });

  it("can opt out of auto resize", () => {
    render(<Textarea aria-label="Notes" autoResize={false} />);
    const textarea = screen.getByRole("textbox");
    expect(textarea).not.toHaveAttribute("data-auto-resize");
    expect(textarea.style.height).toBe("");
  });

  it("submits and resets with a native form", async () => {
    const user = userEvent.setup();
    const { data, reset } = renderInForm(
      <Textarea aria-label="Notes" name="notes" defaultValue="A" />,
    );
    await user.type(screen.getByRole("textbox"), "B");
    expect(data().get("notes")).toBe("AB");
    act(() => reset());
    expect(screen.getByRole("textbox")).toHaveValue("A");
  });

  it("marks invalid and read-only states", () => {
    render(
      <>
        <Textarea aria-label="A" invalid />
        <Textarea aria-label="B" readOnly />
      </>,
    );
    expect(screen.getByRole("textbox", { name: "A" })).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("textbox", { name: "B" })).toHaveAttribute("readonly");
  });
});
