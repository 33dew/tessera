import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Switch } from "../src/index.ts";
import { renderInForm } from "./helpers.tsx";

describe("Switch", () => {
  it("is a described switch that toggles with Space and clicks", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    render(
      <Switch
        label="Weekly digest"
        description="A summary every Monday"
        onCheckedChange={onCheckedChange}
      />,
    );
    const toggle = screen.getByRole("switch", { name: "Weekly digest" });
    expect(toggle).toHaveAccessibleDescription("A summary every Monday");
    expect(toggle).not.toBeChecked();
    await user.click(toggle);
    expect(toggle).toBeChecked();
    expect(onCheckedChange).toHaveBeenLastCalledWith(true);
    await user.keyboard(" ");
    expect(toggle).not.toBeChecked();
  });

  it("ignores input while loading or read-only", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Switch label="2FA" defaultChecked loading />);
    const toggle = screen.getByRole("switch");
    expect(toggle).toHaveAttribute("aria-busy", "true");
    await user.click(toggle);
    expect(toggle).toBeChecked();
    rerender(<Switch label="2FA" defaultChecked readOnly />);
    await user.click(toggle);
    expect(toggle).toBeChecked();
    expect(toggle).toHaveAttribute("aria-readonly", "true");
  });

  it("can be disabled", () => {
    render(<Switch label="Auto-archive" disabled defaultChecked />);
    expect(screen.getByRole("switch")).toBeDisabled();
  });

  it("submits and resets with a native form", async () => {
    const user = userEvent.setup();
    const { data, reset } = renderInForm(<Switch label="Private" name="private" defaultChecked />);
    expect(data().get("private")).toBe("on");
    await user.click(screen.getByRole("switch"));
    expect(data().get("private")).toBeNull();
    act(() => reset());
    expect(screen.getByRole("switch")).toBeChecked();
  });
});
