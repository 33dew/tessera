import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Field, PasswordField, SearchField, TextField } from "../src/index.ts";
import { renderInForm } from "./helpers.tsx";

function Controlled() {
  const [value, setValue] = useState("");
  return (
    <>
      <TextField
        aria-label="Company"
        value={value}
        onValueChange={(v) => setValue(v.toUpperCase())}
      />
      <output>{value}</output>
    </>
  );
}

describe("TextField", () => {
  it("works uncontrolled and reports changes", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<TextField aria-label="Company" defaultValue="North" onValueChange={onValueChange} />);
    await user.type(screen.getByRole("textbox"), "wind");
    expect(screen.getByRole("textbox")).toHaveValue("Northwind");
    expect(onValueChange).toHaveBeenLastCalledWith("Northwind");
  });

  it("follows a controlled value", async () => {
    const user = userEvent.setup();
    render(<Controlled />);
    await user.type(screen.getByRole("textbox"), "ab");
    expect(screen.getByRole("textbox")).toHaveValue("AB");
  });

  it("renders prefix, suffix and addons inside the box", () => {
    render(<TextField aria-label="Amount" startAddon="€" endAddon="EUR" suffix="kg" prefix="~" />);
    const box = screen.getByRole("textbox").parentElement as HTMLElement;
    expect(box).toHaveClass("ts-input");
    expect(box.textContent).toBe("€~kgEUR");
  });

  it("clears with the button and with Escape, keeping focus", async () => {
    const user = userEvent.setup();
    render(<TextField aria-label="Customer" defaultValue="Northwind" clearable />);
    const input = screen.getByRole("textbox");
    await user.click(screen.getByRole("button", { name: "Clear" }));
    expect(input).toHaveValue("");
    expect(input).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Clear" })).toBeNull();
    await user.type(input, "abc");
    await user.keyboard("{Escape}");
    expect(input).toHaveValue("");
  });

  it("shows loading and read-only states", () => {
    const { rerender, container } = render(<TextField aria-label="Name" loading />);
    expect(screen.getByRole("textbox")).toHaveAttribute("aria-busy", "true");
    expect(container.querySelector(".ts-spinner")).not.toBeNull();
    rerender(<TextField aria-label="Name" readOnly clearable defaultValue="x" />);
    expect(screen.getByRole("textbox")).toHaveAttribute("readonly");
    expect(container.querySelector(".ts-input")).toHaveAttribute("data-readonly", "");
    expect(screen.queryByRole("button", { name: "Clear" })).toBeNull();
  });

  it("submits and resets with a native form", async () => {
    const user = userEvent.setup();
    const { data, reset } = renderInForm(
      <TextField aria-label="Company" name="company" defaultValue="Northwind" clearable />,
    );
    const input = screen.getByRole("textbox");
    await user.clear(input);
    await user.type(input, "Contoso");
    expect(data().get("company")).toBe("Contoso");
    act(() => reset());
    expect(input).toHaveValue("Northwind");
    expect(data().get("company")).toBe("Northwind");
  });

  it("composes with parts", () => {
    render(
      <Field label="Weight">
        <TextField.Root defaultValue="12.5">
          <TextField.Input inputMode="decimal" />
          <TextField.Slot>kg</TextField.Slot>
        </TextField.Root>
      </Field>,
    );
    expect(screen.getByRole("textbox", { name: "Weight" })).toHaveValue("12.5");
  });
});

describe("PasswordField", () => {
  it("toggles visibility with a pressed button", async () => {
    const user = userEvent.setup();
    render(
      <Field label="Password">
        <PasswordField defaultValue="Tr4vel-Oak-91" />
      </Field>,
    );
    const input = screen.getByLabelText("Password", { selector: "input" });
    expect(input).toHaveAttribute("type", "password");
    expect(input).toHaveAttribute("autocomplete", "current-password");
    const toggle = screen.getByRole("button", { name: "Show password" });
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    expect(toggle).toHaveAttribute("aria-controls", input.id);
    await user.click(toggle);
    expect(input).toHaveAttribute("type", "text");
    expect(toggle).toHaveAttribute("aria-pressed", "true");
  });
});

describe("SearchField", () => {
  it("is a searchbox with a shortcut hint that focuses it", () => {
    render(<SearchField aria-label="Search" shortcut="mod+k" />);
    const input = screen.getByRole("searchbox", { name: "Search" });
    expect(input).toHaveAttribute("aria-keyshortcuts", "Control+K");
    expect(document.querySelector(".ts-kbd")).toHaveTextContent("Ctrl+K");
    fireEvent.keyDown(document, { key: "k", ctrlKey: true });
    expect(input).toHaveFocus();
  });

  it("matches mod to Ctrl only outside Apple platforms, like CommandPalette", () => {
    render(<SearchField aria-label="Search" shortcut="mod+shift+f" />);
    const input = screen.getByRole("searchbox", { name: "Search" });
    expect(input).toHaveAttribute("aria-keyshortcuts", "Control+Shift+F");
    fireEvent.keyDown(document, { key: "F", code: "KeyF", metaKey: true, shiftKey: true });
    expect(input).not.toHaveFocus();
    fireEvent.keyDown(document, { key: "F", code: "KeyF", ctrlKey: true, shiftKey: true });
    expect(input).toHaveFocus();
  });

  it("hides the hint once there is a query and calls onSearch on Enter", async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn();
    render(<SearchField aria-label="Search" shortcut="mod+k" onSearch={onSearch} />);
    await user.type(screen.getByRole("searchbox"), "INV-2026{Enter}");
    expect(onSearch).toHaveBeenCalledWith("INV-2026");
    expect(document.querySelector(".ts-kbd")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Clear search" }));
    expect(screen.getByRole("searchbox")).toHaveValue("");
    expect(document.querySelector(".ts-kbd")).not.toBeNull();
  });
});
