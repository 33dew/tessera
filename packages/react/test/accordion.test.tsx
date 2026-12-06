import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Accordion, type AccordionItemData, type AccordionProps } from "../src/index.ts";

const items: AccordionItemData[] = [
  {
    value: "shipping",
    title: "Shipping rules",
    meta: "4 rules",
    content: "Orders over 500 ship free.",
  },
  { value: "tax", title: "Tax settings", content: "OSS rates." },
  { value: "customs", title: "Customs", disabled: true, content: "Business plan only." },
  { value: "returns", title: "Returns policy", content: "30 days." },
];

function Settings(props: Partial<AccordionProps>) {
  return <Accordion {...({ items, ...props } as AccordionProps)} />;
}

describe("Accordion", () => {
  it("renders headings with buttons that control labelled regions", () => {
    render(<Settings defaultValue="shipping" />);
    const trigger = screen.getByRole("button", { name: /Shipping rules/ });
    expect(trigger.parentElement?.tagName).toBe("H3");
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    const region = screen.getByRole("region", { name: /Shipping rules/ });
    expect(trigger).toHaveAttribute("aria-controls", region.id);
    expect(region).toHaveTextContent("Orders over 500 ship free.");
    expect(screen.getByRole("button", { name: /Tax settings/ })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("keeps one item open in single mode and locks it unless collapsible", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Settings defaultValue="shipping" onValueChange={onValueChange} />);
    const shipping = screen.getByRole("button", { name: /Shipping rules/ });
    expect(shipping).toHaveAttribute("aria-disabled", "true");
    await user.click(shipping);
    expect(shipping).toHaveAttribute("aria-expanded", "true");
    await user.click(screen.getByRole("button", { name: /Tax settings/ }));
    expect(onValueChange).toHaveBeenLastCalledWith("tax");
    expect(shipping).toHaveAttribute("aria-expanded", "false");
  });

  it("closes the open item when collapsible", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Settings collapsible defaultValue="shipping" onValueChange={onValueChange} />);
    const shipping = screen.getByRole("button", { name: /Shipping rules/ });
    expect(shipping).not.toHaveAttribute("aria-disabled");
    await user.click(shipping);
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
  });

  it("opens any number of items in multiple mode", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Settings type="multiple" defaultValue={["shipping"]} onValueChange={onValueChange} />);
    await user.click(screen.getByRole("button", { name: /Tax settings/ }));
    expect(onValueChange).toHaveBeenLastCalledWith(["shipping", "tax"]);
    expect(screen.getAllByRole("region")).toHaveLength(2);
  });

  it("moves between triggers with arrows, Home and End, skipping disabled ones", async () => {
    const user = userEvent.setup();
    render(<Settings />);
    await user.tab();
    expect(screen.getByRole("button", { name: /Shipping rules/ })).toHaveFocus();
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(screen.getByRole("button", { name: /Returns policy/ })).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("button", { name: /Shipping rules/ })).toHaveFocus();
    await user.keyboard("{ArrowUp}");
    expect(screen.getByRole("button", { name: /Returns policy/ })).toHaveFocus();
    await user.keyboard("{Home}");
    expect(screen.getByRole("button", { name: /Shipping rules/ })).toHaveFocus();
    await user.keyboard("{End}{Enter}");
    expect(screen.getByRole("region", { name: /Returns policy/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Customs/ })).toBeDisabled();
  });

  it("works controlled", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Settings value="tax" onValueChange={onValueChange} />);
    await user.click(screen.getByRole("button", { name: /Returns policy/ }));
    expect(onValueChange).toHaveBeenCalledWith("returns");
    expect(screen.getByRole("region", { name: /Tax settings/ })).toBeInTheDocument();
  });
});
