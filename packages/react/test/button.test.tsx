import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Button, ButtonGroup, IconButton, Kbd, Spinner } from "../src/index.ts";

describe("Button", () => {
  it("renders a type=button with variant and size data attributes", () => {
    render(
      <Button variant="primary" size="lg">
        Create invoice
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Create invoice" });
    expect(button).toHaveAttribute("type", "button");
    expect(button).toHaveAttribute("data-variant", "primary");
    expect(button).toHaveAttribute("data-size", "lg");
  });

  it("defaults to the secondary variant and md size", () => {
    render(<Button>Export</Button>);
    const button = screen.getByRole("button");
    expect(button).toHaveAttribute("data-variant", "secondary");
    expect(button).toHaveAttribute("data-size", "md");
  });

  it("activates with Enter and Space", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Save</Button>);
    await user.tab();
    await user.keyboard("{Enter}");
    await user.keyboard(" ");
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it("keeps the label, sets aria-busy and blocks clicks while loading", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        Create invoice
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Create invoice" });
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(button).not.toBeDisabled();
    expect(button.querySelector(".ts-spinner")).not.toBeNull();
    await user.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("replaces the start icon with the spinner while loading", () => {
    render(
      <Button loading startIcon={<svg data-testid="icon" />}>
        Save
      </Button>,
    );
    expect(screen.queryByTestId("icon")).toBeNull();
    expect(screen.getByRole("button").querySelector(".ts-spinner")).not.toBeNull();
  });

  it("does not submit a form while loading", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
    render(
      <form onSubmit={(event) => onSubmit(event.nativeEvent as SubmitEvent)}>
        <Button type="submit" loading>
          Send
        </Button>
      </form>,
    );
    await user.click(screen.getByRole("button"));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("is disabled natively", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Delete
      </Button>,
    );
    const button = screen.getByRole("button");
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("data-disabled", "");
    await user.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("renders the child element with asChild", () => {
    render(
      <Button asChild variant="link">
        <a href="/invoices/1">View invoice</a>
      </Button>,
    );
    const link = screen.getByRole("link", { name: "View invoice" });
    expect(link).toHaveClass("ts-button");
    expect(link).toHaveAttribute("data-variant", "link");
  });

  it("stretches with fullWidth", () => {
    render(<Button fullWidth>Continue</Button>);
    expect(screen.getByRole("button")).toHaveAttribute("data-full-width", "");
  });
});

describe("IconButton", () => {
  it("is named by aria-label and hides the icon", () => {
    render(
      <IconButton aria-label="Refresh">
        <svg data-testid="icon" />
      </IconButton>,
    );
    const button = screen.getByRole("button", { name: "Refresh" });
    expect(button).toHaveAttribute("data-variant", "ghost");
    expect(screen.getByTestId("icon").parentElement).toHaveAttribute("aria-hidden", "true");
  });
});

describe("ButtonGroup", () => {
  it("is a labelled group", () => {
    render(
      <ButtonGroup aria-label="Actions" attached={false}>
        <Button>One</Button>
        <Button>Two</Button>
      </ButtonGroup>,
    );
    expect(screen.getByRole("group", { name: "Actions" })).not.toHaveAttribute("data-attached");
  });

  it("selects a single item with aria-pressed (uncontrolled)", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <ButtonGroup aria-label="Date range" defaultValue="week" onValueChange={onValueChange}>
        <ButtonGroup.Item value="day">Day</ButtonGroup.Item>
        <ButtonGroup.Item value="week">Week</ButtonGroup.Item>
        <ButtonGroup.Item value="quarter" disabled>
          Quarter
        </ButtonGroup.Item>
      </ButtonGroup>,
    );
    const day = screen.getByRole("button", { name: "Day" });
    const week = screen.getByRole("button", { name: "Week" });
    expect(week).toHaveAttribute("aria-pressed", "true");
    expect(day).toHaveAttribute("aria-pressed", "false");
    await user.click(day);
    expect(onValueChange).toHaveBeenCalledWith("day");
    expect(day).toHaveAttribute("aria-pressed", "true");
    expect(week).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: "Quarter" })).toBeDisabled();
  });

  it("follows a controlled value", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <ButtonGroup aria-label="View" value="list" onValueChange={onValueChange}>
        <ButtonGroup.Item value="list" aria-label="List view" startIcon={<svg />} />
        <ButtonGroup.Item value="board" aria-label="Board view" startIcon={<svg />} />
      </ButtonGroup>,
    );
    await user.click(screen.getByRole("button", { name: "Board view" }));
    expect(onValueChange).toHaveBeenCalledWith("board");
    expect(screen.getByRole("button", { name: "List view" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "List view" })).toHaveAttribute("data-icon-only", "");
  });
});

describe("Spinner and Kbd", () => {
  it("is decorative without a label and a status with one", () => {
    const { rerender, container } = render(<Spinner />);
    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
    rerender(<Spinner label="Loading orders" />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading orders");
  });

  it("renders a kbd element", () => {
    render(<Kbd>⌘K</Kbd>);
    expect(screen.getByText("⌘K").tagName).toBe("KBD");
  });
});
