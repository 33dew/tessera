import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Tabs, type TabsProps } from "../src/index.ts";

const items: TabsProps["items"] = [
  { value: "overview", label: "Overview", content: "Overview panel" },
  { value: "orders", label: "Orders", count: "1,284", content: "Orders panel" },
  { value: "contracts", label: "Contracts", disabled: true, content: "Contracts panel" },
  { value: "activity", label: "Activity", content: "Activity panel" },
];

function CustomerTabs(props: Partial<TabsProps>) {
  return <Tabs aria-label="Customer" items={items} {...props} />;
}

describe("Tabs", () => {
  it("links tabs and panels and makes the selected tab the only tab stop", () => {
    render(<CustomerTabs />);
    const list = screen.getByRole("tablist", { name: "Customer" });
    expect(list).toHaveAttribute("aria-orientation", "horizontal");
    const overview = screen.getByRole("tab", { name: "Overview" });
    expect(overview).toHaveAttribute("aria-selected", "true");
    expect(overview).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("tab", { name: /Orders/ })).toHaveAttribute("tabindex", "-1");
    const panel = screen.getByRole("tabpanel", { name: "Overview" });
    expect(overview).toHaveAttribute("aria-controls", panel.id);
    expect(panel).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("tab", { name: /Orders/ })).toHaveTextContent("1,284");
  });

  it("selects on focus with automatic activation, skipping disabled tabs and wrapping", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<CustomerTabs onValueChange={onValueChange} />);
    await user.tab();
    expect(screen.getByRole("tab", { name: "Overview" })).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(onValueChange).toHaveBeenLastCalledWith("orders");
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Orders panel");
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Activity" })).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Overview" })).toHaveFocus();
    await user.keyboard("{End}");
    expect(screen.getByRole("tab", { name: "Activity" })).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{Home}");
    expect(screen.getByRole("tab", { name: "Overview" })).toHaveAttribute("aria-selected", "true");
    await user.tab();
    expect(screen.getByRole("tabpanel")).toHaveFocus();
  });

  it("moves focus without selecting in manual mode", async () => {
    const user = userEvent.setup();
    render(<CustomerTabs activationMode="manual" />);
    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: /Orders/ })).toHaveFocus();
    expect(screen.getByRole("tab", { name: "Overview" })).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{Enter}");
    expect(screen.getByRole("tab", { name: /Orders/ })).toHaveAttribute("aria-selected", "true");
  });

  it("uses Up and Down when vertical", async () => {
    const user = userEvent.setup();
    render(<CustomerTabs orientation="vertical" />);
    expect(screen.getByRole("tablist")).toHaveAttribute("aria-orientation", "vertical");
    await user.tab();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("tab", { name: /Orders/ })).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: /Orders/ })).toHaveFocus();
  });

  it("swaps the arrows in RTL", async () => {
    const user = userEvent.setup();
    render(<CustomerTabs dir="rtl" />);
    await user.tab();
    await user.keyboard("{ArrowLeft}");
    expect(screen.getByRole("tab", { name: /Orders/ })).toHaveAttribute("aria-selected", "true");
  });

  it("works controlled and selects with the pointer", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { rerender } = render(<CustomerTabs value="orders" onValueChange={onValueChange} />);
    await user.click(screen.getByRole("tab", { name: "Activity" }));
    expect(onValueChange).toHaveBeenCalledWith("activity");
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Orders panel");
    rerender(<CustomerTabs value="activity" onValueChange={onValueChange} />);
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Activity panel");
    await user.click(screen.getByRole("tab", { name: "Contracts" }));
    expect(onValueChange).not.toHaveBeenCalledWith("contracts");
  });

  it("scrolls only the tab list to the selected tab, never the page", () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    const rect = (left: number, width: number) =>
      ({ left, right: left + width, top: 0, bottom: 32, width, height: 32 }) as DOMRect;
    const original = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function (this: Element) {
      if (this.getAttribute("role") === "tablist") return rect(0, 200);
      if (this.textContent === "Activity") return rect(260, 80);
      return rect(0, 80);
    };
    Object.defineProperty(HTMLElement.prototype, "scrollWidth", {
      configurable: true,
      get(this: HTMLElement) {
        return this.getAttribute("role") === "tablist" ? 400 : 0;
      },
    });
    Object.defineProperty(HTMLElement.prototype, "clientWidth", {
      configurable: true,
      get(this: HTMLElement) {
        return this.getAttribute("role") === "tablist" ? 200 : 0;
      },
    });
    try {
      render(<CustomerTabs defaultValue="activity" />);
      expect(scrollIntoView).not.toHaveBeenCalled();
      expect(screen.getByRole("tablist").scrollLeft).toBe(140);
    } finally {
      Element.prototype.getBoundingClientRect = original;
      Reflect.deleteProperty(HTMLElement.prototype, "scrollWidth");
      Reflect.deleteProperty(HTMLElement.prototype, "clientWidth");
      Reflect.deleteProperty(Element.prototype, "scrollIntoView");
    }
  });
});
