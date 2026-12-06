import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ScrollLock } from "../src/scroll-lock.ts";

describe("ScrollLock", () => {
  it("locks the document while any lock is mounted", () => {
    const root = document.documentElement;
    const first = render(<ScrollLock />);
    const second = render(<ScrollLock />);
    expect(root.style.overflow).toBe("hidden");
    expect(root).toHaveAttribute("data-scroll-locked");
    first.unmount();
    expect(root.style.overflow).toBe("hidden");
    second.unmount();
    expect(root.style.overflow).toBe("");
    expect(root).not.toHaveAttribute("data-scroll-locked");
  });

  it("does nothing when disabled", () => {
    render(<ScrollLock enabled={false} />);
    expect(document.documentElement.style.overflow).toBe("");
  });
});
