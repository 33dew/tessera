import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ActionCard,
  Avatar,
  AvatarGroup,
  Badge,
  Card,
  Chip,
  Code,
  CopyButton,
  DescriptionList,
  EmptyState,
  FilterChip,
  getAvatarColor,
  getInitials,
  getMeterZone,
  getSparklinePath,
  Heading,
  Link,
  Meter,
  Progress,
  ProgressCircle,
  Separator,
  Skeleton,
  SkeletonGroup,
  Sparkline,
  Stat,
  Text,
  Timeline,
} from "../src/index.ts";

describe("Typography", () => {
  it("renders text with its size, tone and numeric flags", () => {
    render(
      <Text as="p" size="sm" tone="muted" numeric>
        1,284 orders
      </Text>,
    );
    const text = screen.getByText("1,284 orders");
    expect(text.tagName).toBe("P");
    expect(text).toHaveAttribute("data-size", "sm");
    expect(text).toHaveAttribute("data-tone", "muted");
    expect(text).toHaveAttribute("data-numeric", "");
  });

  it("keeps the heading level separate from its size", () => {
    render(
      <Heading level={2} size="lg">
        Orders
      </Heading>,
    );
    const heading = screen.getByRole("heading", { level: 2, name: "Orders" });
    expect(heading).toHaveAttribute("data-size", "lg");
  });

  it("opens external links safely and says so", () => {
    render(
      <Link href="https://example.com" external>
        Docs
      </Link>,
    );
    const link = screen.getByRole("link", { name: /Docs/ });
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", expect.stringContaining("noopener"));
    expect(link).toHaveAccessibleName("Docs (opens in a new tab)");
  });

  it("renders code and separators with the right semantics", () => {
    const { container } = render(
      <>
        <Code>ORD-1042</Code>
        <Separator />
        <Separator orientation="vertical" decorative={false} />
      </>,
    );
    expect(screen.getByText("ORD-1042").tagName).toBe("CODE");
    expect(screen.getByRole("separator")).toHaveAttribute("aria-orientation", "vertical");
    expect(container.querySelectorAll(".ts-separator")).toHaveLength(2);
  });
});

describe("Card", () => {
  it("renders an article with its parts and elevation", () => {
    render(
      <Card.Root elevation={2} aria-labelledby="card-title">
        <Card.Header>
          <Card.Eyebrow>ORD-1042</Card.Eyebrow>
          <Card.Title id="card-title">Bergmann Logistik</Card.Title>
          <Card.Description>Net 30</Card.Description>
        </Card.Header>
        <Card.Body>Body</Card.Body>
        <Card.Footer>Updated 2 min ago</Card.Footer>
      </Card.Root>,
    );
    const card = screen.getByRole("article", { name: "Bergmann Logistik" });
    expect(card).toHaveAttribute("data-elevation", "2");
    expect(screen.getByRole("heading", { level: 3, name: "Bergmann Logistik" })).toBeVisible();
  });

  it("makes an action card a link or a toggle button", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const { rerender } = render(
      <ActionCard href="/billing" title="Billing" description="Invoices and VAT" />,
    );
    expect(screen.getByRole("link", { name: /Billing/ })).toHaveAttribute("href", "/billing");
    rerender(<ActionCard href="/billing" title="Billing" disabled />);
    const disabled = screen.getByText("Billing").closest("a");
    expect(disabled).not.toHaveAttribute("href");
    expect(disabled).toHaveAttribute("aria-disabled", "true");
    rerender(<ActionCard title="Standard plan" selected onClick={onClick} />);
    const button = screen.getByRole("button", { name: /Standard plan/ });
    expect(button).toHaveAttribute("aria-pressed", "true");
    await user.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe("Badge and chips", () => {
  it("renders a badge with its tone and variant", () => {
    render(
      <Badge tone="success" variant="dot">
        Paid
      </Badge>,
    );
    const badge = screen.getByText("Paid").closest(".ts-badge");
    expect(badge).toHaveAttribute("data-tone", "success");
    expect(badge).toHaveAttribute("data-variant", "dot");
    expect(badge?.querySelector(".ts-badge-dot")).toHaveAttribute("aria-hidden", "true");
  });

  it("removes a chip with its button or with Delete", async () => {
    const user = userEvent.setup();
    const onRemove = vi.fn();
    render(
      <Chip label="Status" onRemove={onRemove}>
        Paid
      </Chip>,
    );
    const remove = screen.getByRole("button", { name: "Remove Status Paid" });
    await user.click(remove);
    expect(onRemove).toHaveBeenCalledTimes(1);
    remove.focus();
    await user.keyboard("{Delete}");
    expect(onRemove).toHaveBeenCalledTimes(2);
  });

  it("toggles a filter chip with aria-pressed, controlled or not", async () => {
    const user = userEvent.setup();
    const onPressedChange = vi.fn();
    render(
      <FilterChip count={12} onPressedChange={onPressedChange}>
        Overdue
      </FilterChip>,
    );
    const chip = screen.getByRole("button", { name: /Overdue/ });
    expect(chip).toHaveAttribute("aria-pressed", "false");
    await user.click(chip);
    expect(chip).toHaveAttribute("aria-pressed", "true");
    expect(onPressedChange).toHaveBeenLastCalledWith(true);
    await user.keyboard(" ");
    expect(chip).toHaveAttribute("aria-pressed", "false");
  });

  it("keeps a controlled filter chip at its value", async () => {
    const user = userEvent.setup();
    render(<FilterChip pressed>Overdue</FilterChip>);
    const chip = screen.getByRole("button", { name: /Overdue/ });
    await user.click(chip);
    expect(chip).toHaveAttribute("aria-pressed", "true");
  });
});

describe("Avatar", () => {
  const OriginalImage = globalThis.Image;
  afterEach(() => {
    globalThis.Image = OriginalImage;
  });

  it("derives initials and a stable colour", () => {
    expect(getInitials("Anna Kowalska")).toBe("AK");
    expect(getInitials("Jan Maria Rokita", 1)).toBe("J");
    expect(getInitials("  ")).toBe("");
    expect(getAvatarColor("ord-1")).toBe(getAvatarColor("ord-1"));
    expect(getAvatarColor("ord-1")).toBeGreaterThanOrEqual(1);
    expect(getAvatarColor("ord-1")).toBeLessThanOrEqual(8);
  });

  it("names the person and their status, and falls back to initials", () => {
    render(<Avatar name="Anna Kowalska" status="busy" />);
    const avatar = screen.getByRole("img", { name: "Anna Kowalska, Do not disturb" });
    expect(avatar).toHaveAttribute("data-fallback", "initials");
    expect(avatar).toHaveTextContent("AK");
  });

  it("falls back to initials when the image fails and shows it when it loads", () => {
    const images: { onload: (() => void) | null; onerror: (() => void) | null; src: string }[] = [];
    globalThis.Image = class {
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      src = "";
      constructor() {
        images.push(this);
      }
    } as unknown as typeof Image;
    const { rerender } = render(<Avatar name="Anna Kowalska" src="/broken.png" />);
    act(() => images.at(-1)?.onerror?.());
    expect(screen.getByRole("img", { name: "Anna Kowalska" })).toHaveAttribute(
      "data-fallback",
      "initials",
    );
    rerender(<Avatar name="Anna Kowalska" src="/anna.png" />);
    act(() => images.at(-1)?.onload?.());
    const avatar = screen.getByRole("img", { name: "Anna Kowalska" });
    expect(avatar).toHaveAttribute("data-fallback", "image");
    expect(avatar.querySelector("img")).toHaveAttribute("alt", "");
  });

  it("shows an icon for an unknown person", () => {
    render(<Avatar />);
    expect(screen.getByRole("img", { name: "Unknown user" })).toHaveAttribute(
      "data-fallback",
      "icon",
    );
  });

  it("collapses a group into +N that lists the hidden people", async () => {
    const user = userEvent.setup();
    const names = ["Anna K", "Ben L", "Cleo M", "Dan N", "Eva O", "Finn P", "Gia R"];
    render(
      <AvatarGroup aria-label="Reviewers" max={3}>
        {names.map((name) => (
          <Avatar key={name} name={name} />
        ))}
      </AvatarGroup>,
    );
    const group = screen.getByRole("group", { name: "Reviewers" });
    expect(within(group).getAllByRole("img")).toHaveLength(3);
    const more = screen.getByRole("button", { name: "Show 4 more people" });
    expect(more).toHaveTextContent("+4");
    await user.click(more);
    const list = await screen.findByRole("dialog", { name: "Reviewers" });
    expect(
      within(list)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["DNDan N", "EOEva O", "FPFinn P", "GRGia R"]);
  });
});

describe("Stat and Sparkline", () => {
  it("draws a sparkline path and hides an unlabelled one", () => {
    expect(getSparklinePath([1], 40)).toBeNull();
    expect(getSparklinePath([0, 10], 40)).toEqual({
      line: "M0 38 L200 2",
      area: "M0 38 L200 2 L200 40 L0 40 Z",
    });
    const { container, rerender } = render(<Sparkline data={[1, 2, 3]} />);
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    rerender(<Sparkline data={[1, 2, 3]} label="Revenue rising" />);
    expect(screen.getByRole("img", { name: "Revenue rising" })).toBeInTheDocument();
  });

  it("tells the trend with words, not only colour", () => {
    render(
      <Stat
        label="Revenue"
        period="Nov 2026"
        value="€ 482,910"
        trend={{ direction: "up", value: "+12.4%", note: "vs October" }}
      />,
    );
    const stat = screen.getByRole("group", { name: "Revenue" });
    expect(stat).toHaveTextContent("€ 482,910");
    expect(stat).toHaveTextContent("Up +12.4%, good");
    expect(stat.querySelector(".ts-stat-delta")).toHaveAttribute("data-tone", "success");
  });

  it("lets lower be better", () => {
    render(
      <Stat
        label="Fulfilment time"
        value="2.1 d"
        trend={{ direction: "down", value: "−0.4 d", sentiment: "positive" }}
      />,
    );
    const stat = screen.getByRole("group", { name: "Fulfilment time" });
    expect(stat).toHaveTextContent("Down −0.4 d, good");
    expect(stat.querySelector(".ts-stat-delta")).toHaveAttribute("data-tone", "success");
  });

  it("shows loading, empty and error states", () => {
    const { rerender } = render(<Stat label="Orders" loading />);
    expect(screen.getByRole("group", { name: "Orders" })).toHaveAttribute("aria-busy", "true");
    rerender(<Stat label="Orders" value={null} description="No data for this period" />);
    expect(screen.getByRole("group", { name: "Orders" })).toHaveTextContent("—");
    rerender(<Stat label="Orders" error="Could not load" />);
    expect(screen.getByRole("group", { name: "Orders" })).toHaveTextContent("Could not load");
  });
});

describe("Meter and Progress", () => {
  it("finds the zone of a value", () => {
    expect(getMeterZone(10, 80, 95)).toBe("normal");
    expect(getMeterZone(80, 80, 95)).toBe("warning");
    expect(getMeterZone(99, 80, 95)).toBe("danger");
    expect(getMeterZone(99, undefined, undefined)).toBe("normal");
  });

  it("exposes a meter with its range and zone", () => {
    render(
      <Meter
        label="Storage"
        value={43}
        max={50}
        warningAt={40}
        dangerAt={47.5}
        valueLabel="43 GB of 50 GB"
        valueText="43 of 50 gigabytes, warning"
        status="Above 80%"
      />,
    );
    const meter = screen.getByRole("meter", { name: "Storage" });
    expect(meter).toHaveAttribute("aria-valuenow", "43");
    expect(meter).toHaveAttribute("aria-valuemax", "50");
    expect(meter).toHaveAttribute("aria-valuetext", "43 of 50 gigabytes, warning");
    expect(meter.closest(".ts-meter")).toHaveAttribute("data-zone", "warning");
    expect(meter.querySelectorAll(".ts-meter-tick")).toHaveLength(2);
    expect(screen.getByText("86%")).toBeInTheDocument();
  });

  it("renders determinate, indeterminate and segmented progress", () => {
    const { rerender } = render(<Progress label="Uploading" value={64} />);
    const bar = screen.getByRole("progressbar", { name: "Uploading" });
    expect(bar).toHaveAttribute("aria-valuenow", "64");
    rerender(<Progress label="Uploading" />);
    const busy = screen.getByRole("progressbar", { name: "Uploading" });
    expect(busy).not.toHaveAttribute("aria-valuenow");
    expect(busy.closest(".ts-progress")).toHaveAttribute("data-state", "indeterminate");
    rerender(<Progress label="Setup" steps={5} value={3} />);
    const steps = screen.getByRole("progressbar", { name: "Setup" });
    expect(steps).toHaveAttribute("aria-valuetext", "Step 3 of 5");
    expect(
      [...steps.querySelectorAll(".ts-progress-segment")].map((item) =>
        item.getAttribute("data-state"),
      ),
    ).toEqual(["complete", "complete", "current", "upcoming", "upcoming"]);
    rerender(<Progress label="Setup" steps={5} max={100} value={60} />);
    expect(screen.getByRole("progressbar", { name: "Setup" })).toHaveAttribute(
      "aria-valuetext",
      "Step 3 of 5",
    );
  });

  it("renders a progress ring", () => {
    render(<ProgressCircle value={72} label="Profile complete" valueLabel="72%" />);
    expect(screen.getByRole("progressbar", { name: "Profile complete" })).toHaveAttribute(
      "aria-valuenow",
      "72",
    );
  });
});

describe("DescriptionList", () => {
  it("renders terms and details and copies values", async () => {
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    render(
      <DescriptionList
        columns={2}
        items={[
          { term: "Customer", description: "Bergmann Logistik GmbH" },
          { term: "VAT ID", description: "DE 298 471 556", mono: true, copyValue: "DE298471556" },
        ]}
      />,
    );
    expect(screen.getAllByRole("term").map((term) => term.textContent)).toEqual([
      "Customer",
      "VAT ID",
    ]);
    expect(screen.getByText("DE 298 471 556")).toHaveAttribute("data-mono", "");
    fireEvent.click(screen.getByRole("button", { name: "Copy VAT ID" }));
    expect(writeText).toHaveBeenCalledWith("DE298471556");
    expect(await screen.findByText("Copied")).toBeInTheDocument();
  });

  it("copies with a standalone button", async () => {
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    render(<CopyButton value="ORD-1042" aria-label="Copy order ID" />);
    fireEvent.click(screen.getByRole("button", { name: "Copy order ID" }));
    expect(await screen.findByText("Copied")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copy order ID" })).toHaveAttribute(
      "data-state",
      "copied",
    );
  });

  it("announces a failed copy instead of throwing", async () => {
    const writeText = vi.fn(() => Promise.reject(new DOMException("Denied", "NotAllowedError")));
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    render(<CopyButton value="ORD-1042" aria-label="Copy order ID" />);
    fireEvent.click(screen.getByRole("button", { name: "Copy order ID" }));
    expect(await screen.findByText("Couldn't copy")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copy order ID" })).toHaveAttribute(
      "data-state",
      "failed",
    );
  });
});

describe("Timeline", () => {
  it("renders an ordered feed with times and changes", () => {
    render(
      <Timeline aria-label="Activity">
        <Timeline.Item tone="success" time="2 min ago" dateTime="2026-12-06T11:58">
          Payment received
        </Timeline.Item>
        <Timeline.Item content={<Timeline.Change from="Pending" to="Paid" />}>
          Status changed
        </Timeline.Item>
      </Timeline>,
    );
    const list = screen.getByRole("list", { name: "Activity" });
    expect(list.tagName).toBe("OL");
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByText("2 min ago").closest("time")).toHaveAttribute(
      "datetime",
      "2026-12-06T11:58",
    );
    expect(list).toHaveTextContent("Pending changed to Paid");
  });
});

describe("EmptyState", () => {
  it("renders a heading, description and actions", () => {
    render(
      <EmptyState
        title="No invoices yet"
        description="Invoices you create appear here."
        actions={<button type="button">Create invoice</button>}
        headingLevel={2}
        live
      />,
    );
    expect(screen.getByRole("heading", { level: 2, name: "No invoices yet" })).toBeVisible();
    expect(screen.getByRole("status")).toHaveTextContent("No invoices yet");
    expect(screen.getByRole("button", { name: "Create invoice" })).toBeVisible();
  });
});

describe("Skeleton", () => {
  it("hides placeholders and announces the group", () => {
    const { container } = render(
      <SkeletonGroup label="Loading customer" delay={300}>
        <Skeleton shape="circle" width={40} />
        <Skeleton width="60%" />
      </SkeletonGroup>,
    );
    const group = container.querySelector(".ts-skeleton-group");
    expect(group).toHaveAttribute("aria-busy", "true");
    expect(group).toHaveStyle({ "--ts-skeleton-delay": "300ms" });
    expect(screen.getByRole("status")).toHaveTextContent("Loading customer");
    const [circle] = container.querySelectorAll(".ts-skeleton");
    expect(circle).toHaveAttribute("aria-hidden", "true");
    expect(circle).toHaveStyle({ inlineSize: "40px", blockSize: "40px" });
  });
});
