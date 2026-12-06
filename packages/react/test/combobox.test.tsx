import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Combobox, type ComboboxOption, type ComboboxProps, Field } from "../src/index.ts";
import { renderInForm } from "./helpers.tsx";

const customers: ComboboxOption[] = [
  { value: "bergmann", label: "Bergmann Logistik GmbH", meta: "Berlin" },
  { value: "rosenberg", label: "Rosenberg & Söhne KG", meta: "Hamburg" },
  { value: "bergen", label: "Bergen Sjømat AS", meta: "Bergen" },
  { value: "lodz", label: "Łódź Transport", meta: "Łódź" },
  { value: "closed", label: "Bergwerk AG", disabled: true },
];

function Customer(props: Partial<ComboboxProps>) {
  return (
    <Field label="Customer">
      <Combobox name="customer" options={customers} {...(props as ComboboxProps)} />
    </Field>
  );
}

const activeOption = () => {
  const id = screen.getByRole("combobox").getAttribute("aria-activedescendant");
  return id ? document.getElementById(id) : null;
};

describe("Combobox", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("filters ignoring case and accents, highlights the match and the first option", async () => {
    const user = userEvent.setup();
    render(<Customer />);
    const input = screen.getByRole("combobox", { name: "Customer" });
    expect(input).toHaveAttribute("aria-autocomplete", "list");
    await user.type(input, "BERG");
    expect(input).toHaveAttribute("aria-expanded", "true");
    const options = screen.getAllByRole("option");
    expect(options).toHaveLength(4);
    expect(options[1]?.querySelector("mark")).toHaveTextContent("berg");
    expect(activeOption()).toHaveTextContent("Bergmann");
    await user.clear(input);
    await user.type(input, "lodz");
    expect(screen.getByRole("option")).toHaveTextContent("Łódź Transport");
    expect(screen.getByRole("listbox", { name: "Customer" })).toBeInTheDocument();
  });

  it("selects with the keyboard and restores the label on blur", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <>
        <Customer onValueChange={onValueChange} />
        <button type="button">Next</button>
      </>,
    );
    const input = screen.getByRole("combobox");
    await user.type(input, "berg");
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onValueChange).toHaveBeenCalledWith("rosenberg");
    expect(input).toHaveValue("Rosenberg & Söhne KG");
    expect(input).toHaveAttribute("aria-expanded", "false");
    await user.clear(input);
    await user.type(input, "xyz");
    expect(screen.getByRole("status")).toHaveTextContent("No results for “xyz”");
    await user.tab();
    expect(input).toHaveValue("Rosenberg & Söhne KG");
  });

  it("opens with arrows, skips disabled options and closes with Escape", async () => {
    const user = userEvent.setup();
    render(<Customer />);
    const input = screen.getByRole("combobox");
    input.focus();
    await user.keyboard("{ArrowUp}");
    expect(activeOption()).toHaveTextContent("Łódź");
    await user.keyboard("{ArrowDown}");
    expect(activeOption()).toHaveTextContent("Łódź");
    expect(screen.getByRole("option", { name: /Bergwerk/ })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    await user.keyboard("{PageUp}");
    expect(activeOption()).toHaveTextContent("Bergmann");
    await user.keyboard("{Escape}");
    expect(input).toHaveAttribute("aria-expanded", "false");
  });

  it("clears with Escape when closed", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Customer defaultValue="bergen" onValueChange={onValueChange} />);
    const input = screen.getByRole("combobox");
    expect(input).toHaveValue("Bergen Sjømat AS");
    input.focus();
    await user.keyboard("{Escape}");
    expect(input).toHaveValue("");
    expect(onValueChange).toHaveBeenCalledWith(null);
  });

  it("manages tags in multiple mode with Backspace and +N overflow", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Customer
        multiple
        defaultValue={["bergmann", "rosenberg", "bergen", "lodz"]}
        maxVisibleTags={2}
        onValueChange={onValueChange}
      />,
    );
    expect(
      screen.getByRole("button", { name: "Remove Bergmann Logistik GmbH" }),
    ).toBeInTheDocument();
    const more = screen.getByRole("button", {
      name: "Show 2 more: Bergen Sjømat AS, Łódź Transport",
    });
    expect(more).toHaveTextContent("+2");
    await user.click(more);
    expect(screen.getByRole("button", { name: "Remove Łódź Transport" })).toBeInTheDocument();
    const input = screen.getByRole("combobox");
    input.focus();
    await user.keyboard("{Backspace}");
    expect(onValueChange).toHaveBeenLastCalledWith(["bergmann", "rosenberg", "bergen"]);
    await user.click(screen.getByRole("button", { name: "Remove Bergmann Logistik GmbH" }));
    expect(onValueChange).toHaveBeenLastCalledWith(["rosenberg", "bergen"]);
    await user.type(input, "łódź");
    expect(screen.getByRole("listbox")).toHaveAttribute("aria-multiselectable", "true");
    await user.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith(["rosenberg", "bergen", "lodz"]);
    expect(input).toHaveValue("");
    expect(input).toHaveAttribute("aria-expanded", "true");
  });

  it("creates an option from the typed text", async () => {
    const user = userEvent.setup();
    const onCreate = vi.fn((query: string) => ({ value: `new-${query}`, label: query }));
    const onValueChange = vi.fn();
    render(<Customer multiple creatable onCreate={onCreate} onValueChange={onValueChange} />);
    const input = screen.getByRole("combobox");
    await user.type(input, "bug");
    const create = screen.getByRole("option", { name: "Create “bug”" });
    expect(activeOption()).toBe(create);
    await user.keyboard("{Enter}");
    expect(onCreate).toHaveBeenCalledWith("bug");
    expect(onValueChange).toHaveBeenLastCalledWith(["new-bug"]);
    expect(screen.getByRole("button", { name: "Remove bug" })).toBeInTheDocument();
    await user.type(input, "bergen sjømat as");
    expect(screen.queryByRole("option", { name: /Create/ })).not.toBeInTheDocument();
  });

  it("loads options with debounce and aborts stale requests", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const signals: AbortSignal[] = [];
    const resolvers: ((options: ComboboxOption[]) => void)[] = [];
    const loadOptions = vi.fn(
      (_query: string, { signal }: { signal: AbortSignal }) =>
        new Promise<ComboboxOption[]>((resolve) => {
          signals.push(signal);
          resolvers.push(resolve);
        }),
    );
    render(<Customer options={undefined} loadOptions={loadOptions} debounce={200} />);
    const input = screen.getByRole("combobox");
    await user.type(input, "no");
    expect(input).toHaveAttribute("aria-busy", "true");
    await act(() => vi.advanceTimersByTimeAsync(200));
    expect(loadOptions).toHaveBeenCalledTimes(1);
    expect(loadOptions).toHaveBeenLastCalledWith("no", expect.anything());
    await user.type(input, "r");
    expect(signals[0]?.aborted).toBe(true);
    await act(() => vi.advanceTimersByTimeAsync(200));
    expect(loadOptions).toHaveBeenLastCalledWith("nor", expect.anything());
    await act(async () => {
      resolvers[0]?.([{ value: "stale", label: "Stale result" }]);
      resolvers[1]?.([{ value: "nordic", label: "Nordic Freight" }]);
    });
    expect(screen.queryByText("Stale result")).not.toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Nordic Freight" })).toBeInTheDocument();
    expect(input).not.toHaveAttribute("aria-busy");
    vi.useRealTimers();
  });

  it("shows an error with retry when loading fails", async () => {
    const user = userEvent.setup();
    const loadOptions = vi
      .fn()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue([{ value: "a", label: "Alpha" }]);
    render(<Customer options={undefined} loadOptions={loadOptions} debounce={0} />);
    await user.click(screen.getByRole("combobox"));
    const retry = await screen.findByRole("option", { name: "Retry" });
    expect(retry).toHaveAccessibleDescription("Couldn’t load options.");
    expect(screen.getByRole("status")).toHaveTextContent("Couldn’t load options.");
    await user.click(retry);
    expect(await screen.findByRole("option", { name: "Alpha" })).toBeInTheDocument();
  });

  it("reaches and runs Retry from the keyboard after a failed load", async () => {
    const user = userEvent.setup();
    const loadOptions = vi
      .fn()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue([{ value: "a", label: "Alpha" }]);
    render(<Customer options={undefined} loadOptions={loadOptions} debounce={0} />);
    const input = screen.getByRole("combobox");
    await user.click(input);
    const retry = await screen.findByRole("option", { name: "Retry" });
    await user.keyboard("{ArrowDown}");
    expect(input).toHaveAttribute("aria-activedescendant", retry.id);
    expect(retry).toHaveAttribute("data-highlighted");
    await user.keyboard("{Enter}");
    expect(await screen.findByRole("option", { name: "Alpha" })).toBeInTheDocument();
    expect(loadOptions).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("option", { name: "Retry" })).not.toBeInTheDocument();
  });

  it("virtualises long lists and keeps the true position", async () => {
    const user = userEvent.setup();
    const many = Array.from({ length: 10_000 }, (_, index) => ({
      value: String(index),
      label: `Customer ${index + 1}`,
    }));
    render(<Customer options={many} />);
    const input = screen.getByRole("combobox");
    input.focus();
    await user.keyboard("{ArrowDown}");
    const rendered = screen.getAllByRole("option");
    expect(rendered.length).toBeLessThan(40);
    expect(rendered[0]).toHaveAttribute("aria-setsize", "10000");
    expect(rendered[0]).toHaveAttribute("aria-posinset", "1");
    await user.keyboard("{End}");
    await user.keyboard("{PageDown}{PageDown}");
    expect(activeOption()).toHaveAttribute("aria-posinset", "21");
    await user.type(input, "9999");
    expect(screen.getByRole("option", { name: "Customer 9999" })).toHaveAttribute(
      "aria-setsize",
      "1",
    );
  });

  it("submits and resets with a native form", async () => {
    const user = userEvent.setup();
    const { data, reset } = renderInForm(<Customer defaultValue="bergen" />);
    expect(data().get("customer")).toBe("bergen");
    const input = screen.getByRole("combobox");
    await user.clear(input);
    await user.type(input, "rosen");
    await user.keyboard("{Enter}");
    expect(data().get("customer")).toBe("rosenberg");
    reset();
    await vi.waitFor(() => expect(input).toHaveValue("Bergen Sjømat AS"));
    expect(data().get("customer")).toBe("bergen");
  });

  it("respects disabled and readOnly", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Customer readOnly defaultValue="bergen" />);
    const input = screen.getByRole("combobox");
    await user.click(input);
    await user.keyboard("{ArrowDown}");
    expect(input).toHaveAttribute("aria-expanded", "false");
    rerender(<Customer disabled />);
    expect(screen.getByRole("combobox")).toBeDisabled();
  });

  it("selects with the pointer", async () => {
    const user = userEvent.setup();
    render(<Customer />);
    await user.click(screen.getByRole("button", { name: "Show options" }));
    await user.click(screen.getByRole("option", { name: /Bergen Sjømat/ }));
    expect(screen.getByRole("combobox")).toHaveValue("Bergen Sjømat AS");
    await user.click(screen.getByRole("button", { name: "Clear" }));
    expect(screen.getByRole("combobox")).toHaveValue("");
  });
});
