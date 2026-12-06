import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Breadcrumbs, Pagination, Sidebar, Stepper, Topbar } from "../src/index.ts";

describe("Breadcrumbs", () => {
  it("renders a labelled nav with the current page", () => {
    render(
      <Breadcrumbs
        items={[
          { label: "Northwind Ltd.", href: "/" },
          { label: "Orders", href: "/orders" },
          { label: "#10492" },
        ]}
      />,
    );
    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
    const links = within(nav).getAllByRole("link");
    expect(links.map((link) => link.getAttribute("href"))).toEqual(["/", "/orders"]);
    expect(within(nav).getByText("#10492")).toHaveAttribute("aria-current", "page");
    expect(within(nav).getAllByRole("listitem")).toHaveLength(3);
  });

  it("collapses the middle into a menu of hidden levels", async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    render(
      <Breadcrumbs
        onNavigate={onNavigate}
        items={[
          { label: "Northwind Ltd.", href: "/" },
          { label: "Reports", href: "/reports" },
          { label: "Finance", href: "/reports/finance" },
          { label: "2026", href: "/reports/finance/2026" },
          { label: "Exports", href: "/exports" },
          { label: "orders-2026-11.csv" },
        ]}
      />,
    );
    expect(screen.queryByRole("link", { name: "Finance" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Show 3 hidden levels" }));
    await user.click(screen.getByRole("menuitem", { name: "Finance" }));
    expect(onNavigate).toHaveBeenCalledWith(
      expect.objectContaining({ href: "/reports/finance" }),
      expect.anything(),
    );
    await user.click(screen.getByRole("link", { name: "Exports" }));
    expect(onNavigate).toHaveBeenLastCalledWith(
      expect.objectContaining({ href: "/exports" }),
      expect.anything(),
    );
  });

  it("supports router links through asChild", () => {
    render(
      <Breadcrumbs.Root>
        <Breadcrumbs.Item>
          <Breadcrumbs.Link asChild>
            <a href="/home" data-router="">
              Home
            </a>
          </Breadcrumbs.Link>
        </Breadcrumbs.Item>
      </Breadcrumbs.Root>,
    );
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("data-router");
  });
});

describe("Pagination", () => {
  it("shows the range, pages with gaps and disables previous on the first page", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(<Pagination total={1284} locale="en-US" variant="full" onPageChange={onPageChange} />);
    const nav = screen.getByRole("navigation", { name: "Pagination" });
    expect(nav).toHaveTextContent("1–20 of 1,284");
    expect(screen.getByRole("button", { name: "Previous page" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Page 1" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("button", { name: "Page 65" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Next page" }));
    expect(onPageChange).toHaveBeenCalledWith(2);
    expect(nav).toHaveTextContent("21–40 of 1,284");
  });

  it("changes the page size and keeps the first visible row", async () => {
    const user = userEvent.setup();
    const onPageSizeChange = vi.fn();
    const onPageChange = vi.fn();
    render(
      <Pagination
        total={1284}
        locale="en-US"
        variant="full"
        defaultPage={7}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />,
    );
    expect(screen.getByRole("navigation")).toHaveTextContent("121–140 of 1,284");
    const size = screen.getByRole("combobox", { name: "Rows per page" });
    expect(size).toHaveTextContent("20 per page");
    await user.click(size);
    await user.click(screen.getByRole("option", { name: "50" }));
    expect(onPageSizeChange).toHaveBeenCalledWith(50);
    expect(onPageChange).toHaveBeenCalledWith(3);
    expect(screen.getByRole("navigation")).toHaveTextContent("101–150 of 1,284");
  });

  it("has a compact variant", () => {
    render(<Pagination total={1284} page={7} variant="compact" locale="en-US" />);
    expect(screen.getByRole("navigation")).toHaveTextContent("Page 7 of 65");
    expect(screen.queryByRole("button", { name: "Page 7" })).not.toBeInTheDocument();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  });
});

describe("Stepper", () => {
  const steps = [
    { label: "Account", description: "Done" },
    { label: "Billing", description: "Card declined", status: "error" as const },
    { label: "Warehouses" },
    { label: "Review", disabled: true },
  ];

  it("marks the current step and announces each status", () => {
    render(<Stepper aria-label="Workspace setup" value={2} steps={steps} />);
    const list = screen.getByRole("list", { name: "Workspace setup" });
    const items = within(list).getAllByRole("listitem");
    expect(items[2]).toHaveAttribute("aria-current", "step");
    expect(items[0]).toHaveTextContent("Account, completed");
    expect(items[1]).toHaveTextContent("Billing, has an error");
    expect(items[3]).toHaveTextContent("Review, not started");
    expect(within(list).queryByRole("button")).not.toBeInTheDocument();
  });

  it("is clickable up to the current step", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Stepper
        aria-label="Setup"
        value={2}
        steps={steps}
        onValueChange={onValueChange}
        orientation="vertical"
      />,
    );
    expect(screen.getAllByRole("button")).toHaveLength(3);
    await user.click(screen.getByRole("button", { name: /Account/ }));
    expect(onValueChange).toHaveBeenCalledWith(0);
  });
});

function mockViewport(width: number) {
  vi.stubGlobal("matchMedia", (query: string) => {
    const match = /width < (\d+)px/.exec(query);
    return {
      matches: match ? width < Number(match[1]) : false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    };
  });
}

function Shell({ children }: { children?: ReactNode }) {
  return (
    <Sidebar.Provider>
      <Sidebar.Root>
        <Sidebar.Content>
          <Sidebar.Section>
            <Sidebar.Item href="#dashboard" icon={<svg />}>
              Dashboard
            </Sidebar.Item>
            <Sidebar.Submenu label="Orders" icon={<svg />} defaultOpen>
              <Sidebar.Item href="/orders" badge="1,284">
                All orders
              </Sidebar.Item>
              <Sidebar.Item asChild active badge="12">
                <a href="/returns" data-router="">
                  Returns
                </a>
              </Sidebar.Item>
            </Sidebar.Submenu>
          </Sidebar.Section>
          <Sidebar.Section label="Reports">
            <Sidebar.Item href="/revenue" icon={<svg />} shortcut="G R">
              Revenue
            </Sidebar.Item>
          </Sidebar.Section>
        </Sidebar.Content>
      </Sidebar.Root>
      <Sidebar.Inset>
        <Topbar>
          <Sidebar.Trigger />
          <Topbar.Spacer />
          {children}
        </Topbar>
      </Sidebar.Inset>
    </Sidebar.Provider>
  );
}

describe("Sidebar", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders the expanded sidebar with sections, nested items and the active page", async () => {
    mockViewport(1440);
    const user = userEvent.setup();
    render(<Shell />);
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(within(nav).getByRole("group", { name: "Reports" })).toBeInTheDocument();
    const returns = within(nav).getByRole("link", { name: /Returns/ });
    expect(returns).toHaveAttribute("aria-current", "page");
    expect(returns).toHaveAttribute("data-router");
    expect(returns).toHaveAttribute("href", "/returns");
    const orders = within(nav).getByRole("button", { name: "Orders" });
    expect(orders).toHaveAttribute("aria-expanded", "true");
    await user.click(orders);
    expect(within(nav).queryByRole("link", { name: /Returns/ })).not.toBeInTheDocument();
    expect(screen.getByRole("banner")).toBeInTheDocument();
  });

  it("collapses into a rail with labels kept for assistive technology", async () => {
    mockViewport(1440);
    const user = userEvent.setup();
    render(<Shell />);
    const trigger = screen.getByRole("button", { name: "Collapse sidebar" });
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    await user.click(trigger);
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(nav).toHaveAttribute("data-mode", "rail");
    expect(screen.getByRole("button", { name: "Expand sidebar" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(within(nav).getByRole("link", { name: "Dashboard" })).toBeInTheDocument();
    await user.click(within(nav).getByRole("button", { name: "Orders" }));
    expect(nav).toHaveAttribute("data-mode", "expanded");
  });

  it("is a rail by default below lg", () => {
    mockViewport(1000);
    render(<Shell />);
    expect(screen.getByRole("navigation", { name: "Main" })).toHaveAttribute("data-mode", "rail");
  });

  it("opens as a drawer on narrow screens and closes after navigation", async () => {
    mockViewport(390);
    const user = userEvent.setup();
    render(<Shell />);
    expect(screen.queryByRole("navigation", { name: "Main" })).not.toBeInTheDocument();
    const trigger = screen.getByRole("button", { name: "Open navigation" });
    await user.click(trigger);
    const dialog = screen.getByRole("dialog", { name: "Navigation" });
    await user.click(within(dialog).getByRole("link", { name: "Dashboard" }));
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });
});
