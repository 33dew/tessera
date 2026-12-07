import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Field, Select, type SelectOptionGroup, type SelectProps } from "../src/index.ts";
import { renderInForm } from "./helpers.tsx";

const warehouses: SelectOptionGroup[] = [
  {
    label: "Poland",
    options: [
      { value: "waw", label: "Warsaw", code: "WAW-1", description: "Main hub" },
      { value: "gdn", label: "Gdańsk", code: "GDN-2" },
      { value: "poz", label: "Poznań", disabled: true, description: "Closed for stocktake" },
    ],
  },
  {
    label: "Germany",
    options: [
      { value: "ber", label: "Berlin" },
      { value: "ham", label: "Hamburg" },
    ],
  },
];

function Warehouse(props: Partial<SelectProps>) {
  return (
    <Field label="Warehouse" description="Stock is reserved here.">
      <Select
        {...({
          name: "warehouse",
          placeholder: "Choose a warehouse",
          options: warehouses,
          ...props,
        } as SelectProps)}
      />
    </Field>
  );
}

function Controlled() {
  const [value, setValue] = useState<string | null>("waw");
  return (
    <>
      <Warehouse value={value} onValueChange={setValue} />
      <output>{value ?? "none"}</output>
      <button type="button" onClick={() => setValue(null)}>
        Reset
      </button>
    </>
  );
}

const highlightedOption = () => {
  const id = screen.getByRole("combobox").getAttribute("aria-activedescendant");
  return id ? document.getElementById(id) : null;
};

describe("Select", () => {
  it("renders a labelled select-only combobox with the placeholder", () => {
    render(<Warehouse />);
    const trigger = screen.getByRole("combobox", { name: "Warehouse" });
    expect(trigger).toHaveTextContent("Choose a warehouse");
    expect(trigger).toHaveAttribute("aria-haspopup", "listbox");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveAccessibleDescription("Stock is reserved here.");
    expect(trigger).toHaveAttribute("data-placeholder");
  });

  it("opens with the keyboard, skips disabled options and selects with Enter", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Warehouse onValueChange={onValueChange} />);
    const trigger = screen.getByRole("combobox");
    trigger.focus();
    await user.keyboard("{ArrowDown}");
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    const listbox = screen.getByRole("listbox", { name: "Warehouse" });
    expect(trigger).toHaveAttribute("aria-controls", listbox.id);
    expect(screen.getByRole("group", { name: "Poland" })).toBeInTheDocument();
    expect(highlightedOption()).toHaveTextContent("Warsaw");
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(highlightedOption()).toHaveTextContent("Berlin");
    expect(screen.getByRole("option", { name: /Poznań/ })).toHaveAttribute("aria-disabled", "true");
    await user.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenCalledWith("ber");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(trigger).toHaveTextContent("Berlin");
    expect(trigger).toHaveFocus();
  });

  it("supports Home, End, PageUp, PageDown and stops at the ends", async () => {
    const user = userEvent.setup();
    render(<Warehouse />);
    screen.getByRole("combobox").focus();
    await user.keyboard("{End}");
    expect(highlightedOption()).toHaveTextContent("Hamburg");
    await user.keyboard("{ArrowDown}");
    expect(highlightedOption()).toHaveTextContent("Hamburg");
    await user.keyboard("{Home}");
    expect(highlightedOption()).toHaveTextContent("Warsaw");
    await user.keyboard("{PageDown}");
    expect(highlightedOption()).toHaveTextContent("Hamburg");
    await user.keyboard("{PageUp}");
    expect(highlightedOption()).toHaveTextContent("Warsaw");
  });

  it("opens on the selected option and closes with Escape without changing it", async () => {
    const user = userEvent.setup();
    render(<Warehouse defaultValue="gdn" />);
    const trigger = screen.getByRole("combobox");
    expect(trigger).toHaveTextContent("Gdańsk");
    trigger.focus();
    await user.keyboard(" ");
    expect(highlightedOption()).toHaveTextContent("Gdańsk");
    expect(screen.getByRole("option", { name: /Gdańsk/ })).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{ArrowDown}{Escape}");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(trigger).toHaveTextContent("Gdańsk");
  });

  it("selects the highlighted option on Tab", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Warehouse />
        <button type="button">Next</button>
      </>,
    );
    screen.getByRole("combobox").focus();
    await user.keyboard("{ArrowDown}{ArrowDown}");
    await user.tab();
    expect(screen.getByRole("combobox")).toHaveTextContent("Gdańsk");
    expect(screen.getByRole("button", { name: "Next" })).toHaveFocus();
  });

  it("moves with typeahead while open and opens on typing", async () => {
    const user = userEvent.setup();
    render(<Warehouse />);
    screen.getByRole("combobox").focus();
    await user.keyboard("h");
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    expect(highlightedOption()).toHaveTextContent("Hamburg");
    await user.keyboard("{Enter}");
    expect(screen.getByRole("combobox")).toHaveTextContent("Hamburg");
  });

  it("selects with the pointer and toggles open on click", async () => {
    const user = userEvent.setup();
    render(<Warehouse />);
    const trigger = screen.getByRole("combobox");
    await user.click(trigger);
    await user.click(screen.getByRole("option", { name: /Poznań/ }));
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    await user.click(screen.getByRole("option", { name: /Warsaw/ }));
    expect(trigger).toHaveTextContent("Warsaw");
    await user.click(trigger);
    await user.click(trigger);
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("works controlled", async () => {
    const user = userEvent.setup();
    render(<Controlled />);
    await user.click(screen.getByRole("combobox"));
    await user.click(screen.getByRole("option", { name: /Hamburg/ }));
    expect(screen.getByText("ham")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reset" }));
    expect(screen.getByRole("combobox")).toHaveTextContent("Choose a warehouse");
  });

  it("selects several values and keeps the list open", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Warehouse multiple onValueChange={onValueChange} />);
    screen.getByRole("combobox").focus();
    await user.keyboard("{ArrowDown}{Enter}{ArrowDown}{Enter}");
    expect(screen.getByRole("listbox")).toHaveAttribute("aria-multiselectable", "true");
    expect(onValueChange).toHaveBeenLastCalledWith(["waw", "gdn"]);
    await user.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith(["waw"]);
    await user.keyboard("{Escape}");
    expect(screen.getByRole("combobox")).toHaveTextContent("Warsaw");
  });

  it("submits and resets with a native form", async () => {
    const user = userEvent.setup();
    const { data, reset } = renderInForm(<Warehouse defaultValue="ber" />);
    expect(data().get("warehouse")).toBe("ber");
    await user.click(screen.getByRole("combobox"));
    await user.click(screen.getByRole("option", { name: /Hamburg/ }));
    expect(data().get("warehouse")).toBe("ham");
    reset();
    await vi.waitFor(() => expect(screen.getByRole("combobox")).toHaveTextContent("Berlin"));
    expect(data().get("warehouse")).toBe("ber");
  });

  it("submits several values", async () => {
    const { data } = renderInForm(<Warehouse multiple defaultValue={["waw", "ham"]} />);
    expect(data().getAll("warehouse")).toEqual(["waw", "ham"]);
  });

  it("respects disabled, readOnly and invalid", async () => {
    const user = userEvent.setup();
    const { rerender, data } = renderInForm(<Warehouse readOnly defaultValue="waw" />);
    const trigger = screen.getByRole("combobox");
    expect(trigger).toHaveAttribute("aria-readonly", "true");
    await user.click(trigger);
    trigger.focus();
    await user.keyboard("{ArrowDown}");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(data().get("warehouse")).toBe("waw");
    rerender(
      <form aria-label="Test form">
        <Warehouse disabled defaultValue="waw" />
      </form>,
    );
    expect(screen.getByRole("combobox")).toBeDisabled();
    rerender(
      <form aria-label="Test form">
        <Warehouse invalid />
      </form>,
    );
    expect(screen.getByRole("combobox")).toHaveAttribute("aria-invalid", "true");
  });

  it("shows loading state", () => {
    render(<Warehouse loading />);
    expect(screen.getByRole("combobox")).toHaveAttribute("aria-busy", "true");
  });

  it("composes from parts", async () => {
    const user = userEvent.setup();
    render(
      <Select.Root defaultOpen defaultValue="b">
        <Select.Trigger aria-label="Letter">
          <Select.Value />
          <Select.Icon />
        </Select.Trigger>
        <Select.Content>
          <Select.Item value="a">
            <Select.ItemText>Alpha</Select.ItemText>
            <Select.ItemIndicator />
          </Select.Item>
          <Select.Item value="b" textValue="Beta">
            <Select.ItemText>Beta</Select.ItemText>
            <Select.ItemIndicator />
          </Select.Item>
        </Select.Content>
      </Select.Root>,
    );
    expect(screen.getByRole("listbox", { name: "Letter" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Beta" })).toHaveAttribute("data-state", "checked");
    await user.click(screen.getByRole("option", { name: "Alpha" }));
    expect(screen.getByRole("combobox")).toHaveTextContent("Alpha");
  });

  it("gives the portalled listbox the theme and density of the trigger's scope", async () => {
    const user = userEvent.setup();
    render(
      <div data-theme="dark">
        <div data-theme="light" data-density="compact">
          <Warehouse />
        </div>
      </div>,
    );
    await user.click(screen.getByRole("combobox"));
    const content = screen.getByRole("listbox");
    expect(content.closest("[data-theme='dark']")).toBeNull();
    expect(content).toHaveAttribute("data-theme", "light");
    expect(content).toHaveAttribute("data-density", "compact");
  });
});
