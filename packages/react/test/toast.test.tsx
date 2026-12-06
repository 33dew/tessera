import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createToaster, defaultToaster, ToastProvider, toast } from "../src/index.ts";

afterEach(() => {
  act(() => {
    for (const record of defaultToaster.getSnapshot()) defaultToaster.remove(record.id);
  });
});

const wait = (ms: number) => act(() => new Promise<void>((resolve) => setTimeout(resolve, ms)));

function region() {
  return screen.getByRole("region", { name: "Notifications (F8)" });
}

function items() {
  return within(region()).queryAllByRole("listitem", { hidden: true });
}

describe("ToastProvider", () => {
  it("shows toasts from toast() in a labelled region and announces them politely", () => {
    render(<ToastProvider />);
    act(() => {
      toast.success("Invoice sent", { description: "INV-2026-0412 was emailed." });
    });
    const [item] = items();
    expect(item).toHaveAttribute("data-variant", "success");
    expect(item).toHaveTextContent("Invoice sent");
    expect(screen.getByRole("status")).toHaveTextContent(
      "Invoice sent. INV-2026-0412 was emailed.",
    );
    expect(screen.getByRole("alert")).toBeEmptyDOMElement();
  });

  it("announces errors assertively and keeps them until dismissed", async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();
    render(<ToastProvider duration={30} />);
    act(() => {
      toast.error("Payment failed", { onDismiss });
    });
    expect(screen.getByRole("alert")).toHaveTextContent("Payment failed");
    await wait(80);
    expect(items()).toHaveLength(1);
    await user.click(screen.getByRole("button", { name: "Dismiss notification" }));
    await waitFor(() => expect(items()).toHaveLength(0));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("closes after its duration and calls onAutoClose", async () => {
    const onAutoClose = vi.fn();
    render(<ToastProvider />);
    act(() => {
      toast("Saved", { duration: 40, onAutoClose });
    });
    expect(items()).toHaveLength(1);
    await waitFor(() => expect(items()).toHaveLength(0));
    expect(onAutoClose).toHaveBeenCalledTimes(1);
  });

  it("queues toasts beyond the limit and shows the newest in front", async () => {
    const toaster = createToaster();
    render(<ToastProvider toaster={toaster} limit={2} />);
    act(() => {
      toaster.show({ title: "First", duration: Number.POSITIVE_INFINITY });
      toaster.show({ title: "Second", duration: Number.POSITIVE_INFINITY });
      toaster.show({ title: "Third", duration: Number.POSITIVE_INFINITY });
    });
    const [front, back] = items();
    expect(items()).toHaveLength(2);
    expect(front).toHaveTextContent("Third");
    expect(front).toHaveTextContent("+1 more");
    expect(back).toHaveTextContent("Second");
    expect(back).toHaveAttribute("aria-hidden", "true");
    act(() => toaster.dismiss(toaster.getSnapshot().at(-1)?.id));
    await waitFor(() =>
      expect(items().map((item) => item.textContent)).toEqual(["Second", "First"]),
    );
  });

  it("pauses while hovered or focused", async () => {
    const user = userEvent.setup();
    const toaster = createToaster();
    render(<ToastProvider toaster={toaster} />);
    act(() => {
      toaster.show({ title: "Saved", duration: 120 });
    });
    const list = region().querySelector("ol") as HTMLElement;
    await user.hover(list);
    expect(items()[0]).toHaveAttribute("data-paused");
    expect(list).toHaveAttribute("data-expanded");
    await wait(200);
    expect(items()).toHaveLength(1);
    await user.unhover(list);
    expect(items()[0]).not.toHaveAttribute("data-paused");
    await waitFor(() => expect(items()).toHaveLength(0));
  });

  it("runs the undo callback instead of the delayed action", async () => {
    const user = userEvent.setup();
    const onUndo = vi.fn();
    const onAutoClose = vi.fn();
    render(<ToastProvider />);
    act(() => {
      toast("Order #10488 deleted", { undo: { onUndo }, onAutoClose, duration: 3000 });
    });
    const undo = screen.getByRole("button", { name: "Undo" });
    expect(within(undo).getByText("3", { selector: ".ts-toast-seconds" })).toBeInTheDocument();
    await user.click(undo);
    expect(onUndo).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(items()).toHaveLength(0));
    expect(onAutoClose).not.toHaveBeenCalled();
  });

  it("runs an action and closes", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<ToastProvider />);
    act(() => {
      toast.error("Export failed", { action: { label: "Retry", onClick } });
    });
    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(onClick).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(items()).toHaveLength(0));
  });

  it("updates a loading toast in place when the promise settles", async () => {
    render(<ToastProvider />);
    let resolve: (value: number) => void = () => {};
    const promise = new Promise<number>((done) => {
      resolve = done;
    });
    act(() => {
      toast.promise(promise, {
        loading: "Exporting 1,284 orders…",
        success: (count) => ({ title: "Export ready", description: `${count} rows` }),
        error: "Export failed",
      });
    });
    expect(items()[0]).toHaveAttribute("data-variant", "loading");
    await act(async () => {
      resolve(1284);
      await promise;
    });
    expect(items()).toHaveLength(1);
    expect(items()[0]).toHaveAttribute("data-variant", "success");
    expect(items()[0]).toHaveTextContent("Export ready1284 rows");
    expect(screen.getByRole("status")).toHaveTextContent("Export ready. 1284 rows");
  });

  it("moves focus to the region with F8, dismisses with Escape and gives focus back", async () => {
    const user = userEvent.setup();
    render(
      <ToastProvider>
        <button type="button">Save</button>
      </ToastProvider>,
    );
    const save = screen.getByRole("button", { name: "Save" });
    save.focus();
    act(() => {
      toast("Saved", { duration: Number.POSITIVE_INFINITY });
    });
    await user.keyboard("{F8}");
    const list = region().querySelector("ol") as HTMLElement;
    expect(list).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("button", { name: "Dismiss notification" })).toHaveFocus();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(items()).toHaveLength(0));
    expect(save).toHaveFocus();
  });

  it("dismisses when swiped sideways", async () => {
    render(<ToastProvider />);
    act(() => {
      toast("Saved", { duration: Number.POSITIVE_INFINITY });
    });
    const [item] = items() as [HTMLElement];
    fireEvent.pointerDown(item, { button: 0, pointerId: 1, clientX: 0 });
    fireEvent.pointerMove(item, { pointerId: 1, clientX: 120 });
    expect(item).toHaveAttribute("data-swiping");
    expect(item.style.getPropertyValue("--ts-toast-swipe")).toBe("120px");
    fireEvent.pointerUp(item, { pointerId: 1, clientX: 120 });
    await waitFor(() => expect(items()).toHaveLength(0));
  });
});
