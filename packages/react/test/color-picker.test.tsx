import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ColorPicker, hexToHsv, hsvToHex, normalizeHex } from "../src/index.ts";
import { renderInForm } from "./helpers.tsx";

describe("colour helpers", () => {
  it("normalises hex and converts to and from HSV", () => {
    expect(normalizeHex("2f7fd8")).toBe("#2F7FD8");
    expect(normalizeHex("#abc")).toBe("#AABBCC");
    expect(normalizeHex("xyz")).toBeNull();
    expect(hexToHsv("#FF0000")).toEqual({ h: 0, s: 100, v: 100 });
    expect(hexToHsv("#000000")).toEqual({ h: 0, s: 0, v: 0 });
    expect(hsvToHex({ h: 120, s: 100, v: 100 })).toBe("#00FF00");
    expect(hsvToHex(hexToHsv("#2F7FD8"))).toBe("#2F7FD8");
  });
});

describe("ColorPicker", () => {
  it("exposes the area and hue as sliders", () => {
    render(<ColorPicker aria-label="Project colour" defaultValue="#FF0000" />);
    expect(screen.getByRole("group", { name: "Project colour" })).toBeVisible();
    const area = screen.getByRole("slider", { name: "Saturation and brightness" });
    expect(area).toHaveAttribute("aria-valuetext", "Saturation 100%, brightness 100%");
    expect(area).toHaveAttribute("aria-roledescription", "2D slider");
    expect(screen.getByRole("slider", { name: "Hue" })).toHaveAttribute("aria-valuenow", "0");
  });

  it("changes saturation and brightness with the arrows", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<ColorPicker defaultValue="#FF0000" onValueChange={onValueChange} />);
    const area = screen.getByRole("slider", { name: "Saturation and brightness" });
    area.focus();
    await user.keyboard("{ArrowDown}");
    expect(area).toHaveAttribute("aria-valuetext", "Saturation 100%, brightness 99%");
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(area).toHaveAttribute("aria-valuetext", "Saturation 90%, brightness 99%");
    expect(onValueChange).toHaveBeenLastCalledWith(hsvToHex({ h: 0, s: 90, v: 99 }));
  });

  it("changes the hue with the arrows, Home and End", async () => {
    const user = userEvent.setup();
    render(<ColorPicker defaultValue="#FF0000" />);
    const hue = screen.getByRole("slider", { name: "Hue" });
    hue.focus();
    await user.keyboard("{ArrowRight}");
    expect(hue).toHaveAttribute("aria-valuenow", "1");
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(hue).toHaveAttribute("aria-valuenow", "11");
    await user.keyboard("{End}");
    expect(hue).toHaveAttribute("aria-valuenow", "360");
    await user.keyboard("{Home}");
    expect(hue).toHaveAttribute("aria-valuenow", "0");
  });

  it("applies a valid hex on Enter and reverts an invalid one on blur", async () => {
    const user = userEvent.setup();
    const onValueCommit = vi.fn();
    render(<ColorPicker defaultValue="#2F7FD8" onValueCommit={onValueCommit} />);
    const hex = screen.getByRole("textbox", { name: "Hex colour" });
    expect(hex).toHaveValue("2F7FD8");
    await user.clear(hex);
    await user.type(hex, "#abc{Enter}");
    expect(onValueCommit).toHaveBeenLastCalledWith("#AABBCC");
    expect(hex).toHaveValue("AABBCC");
    await user.clear(hex);
    await user.type(hex, "zz");
    expect(hex).toHaveAttribute("aria-invalid", "true");
    await user.tab();
    expect(hex).toHaveValue("AABBCC");
  });

  it("selects swatches with aria-pressed", async () => {
    const user = userEvent.setup();
    render(<ColorPicker defaultValue="#2F7FD8" />);
    expect(screen.getByRole("button", { name: "Azure" })).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("button", { name: "Teal" }));
    expect(screen.getByRole("button", { name: "Teal" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("textbox", { name: "Hex colour" })).toHaveValue("00897B");
  });

  it("follows a controlled value", () => {
    const { rerender } = render(<ColorPicker value="#FF0000" />);
    rerender(<ColorPicker value="#00FF00" />);
    expect(screen.getByRole("slider", { name: "Hue" })).toHaveAttribute("aria-valuenow", "120");
  });

  it("submits the hex value and resets", async () => {
    const user = userEvent.setup();
    const { data, reset } = renderInForm(<ColorPicker name="color" defaultValue="#2F7FD8" />);
    expect(data().get("color")).toBe("#2F7FD8");
    await user.click(screen.getByRole("button", { name: "Rose" }));
    expect(data().get("color")).toBe("#E0609A");
    act(() => reset());
    expect(data().get("color")).toBe("#2F7FD8");
  });
});
