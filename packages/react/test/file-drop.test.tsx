import { createEvent, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FileDrop, fileMatchesAccept, formatFileSize } from "../src/index.ts";

const file = (name: string, type: string, size = 10) => {
  const result = new File(["x"], name, { type });
  Object.defineProperty(result, "size", { value: size });
  return result;
};

function dataTransfer(files: File[]) {
  return {
    files,
    items: files.map(() => ({ kind: "file" })),
    types: ["Files"],
    dropEffect: "none",
  };
}

describe("file helpers", () => {
  it("matches extensions, wildcards and exact types", () => {
    expect(fileMatchesAccept(file("a.PDF", "application/pdf"), ".pdf")).toBe(true);
    expect(fileMatchesAccept(file("a.png", "image/png"), "image/*")).toBe(true);
    expect(fileMatchesAccept(file("a.csv", "text/csv"), ".pdf, text/csv")).toBe(true);
    expect(fileMatchesAccept(file("a.heic", "image/heic"), ".pdf,.png")).toBe(false);
    expect(fileMatchesAccept(file("a.heic", "image/heic"), undefined)).toBe(true);
  });

  it("formats sizes", () => {
    expect(formatFileSize(512, "en-US")).toBe("512 byte");
    expect(formatFileSize(14_000, "en-US")).toBe("14 kB");
    expect(formatFileSize(1_200_000, "en-US")).toBe("1.2 MB");
  });
});

describe("FileDrop", () => {
  it("is a labelled file input that accepts and rejects files", async () => {
    const user = userEvent.setup({ applyAccept: false });
    const onFilesAdded = vi.fn();
    render(
      <FileDrop
        label="Drop invoices here"
        hint="PDF or CSV · up to 25 MB"
        accept=".pdf,.csv"
        maxSize={25_000_000}
        onFilesAdded={onFilesAdded}
      />,
    );
    const input = screen.getByLabelText(/Drop invoices here/);
    expect(input).toHaveAttribute("type", "file");
    expect(input).toHaveAttribute("accept", ".pdf,.csv");
    expect(input).toHaveAccessibleDescription("PDF or CSV · up to 25 MB");
    const ok = file("invoice.pdf", "application/pdf", 1000);
    const big = file("huge.csv", "text/csv", 30_000_000);
    const wrong = file("scan.heic", "image/heic");
    await user.upload(input, [ok, big, wrong]);
    expect(onFilesAdded).toHaveBeenCalledWith(
      [ok],
      [
        { file: big, errors: ["file-too-large"] },
        { file: wrong, errors: ["file-invalid-type"] },
      ],
    );
  });

  it("is reachable with Tab", async () => {
    const user = userEvent.setup();
    render(<FileDrop />);
    await user.tab();
    expect(screen.getByLabelText(/Drop files here/)).toHaveFocus();
  });

  it("shows the drag state and adds dropped files", () => {
    const onFilesAdded = vi.fn();
    render(<FileDrop maxFiles={2} onFilesAdded={onFilesAdded} />);
    const zone = document.querySelector(".ts-file-drop-zone") as HTMLElement;
    const files = [
      file("a.pdf", "application/pdf"),
      file("b.pdf", "application/pdf"),
      file("c.pdf", "application/pdf"),
    ];
    fireEvent(
      zone,
      Object.assign(createEvent.dragEnter(zone), { dataTransfer: dataTransfer(files) }),
    );
    expect(zone).toHaveAttribute("data-dragging", "");
    expect(zone).toHaveTextContent("Release to add 3 files");
    fireEvent(zone, Object.assign(createEvent.drop(zone), { dataTransfer: dataTransfer(files) }));
    expect(zone).not.toHaveAttribute("data-dragging");
    expect(onFilesAdded).toHaveBeenCalledWith(
      [files[0], files[1]],
      [{ file: files[2], errors: ["too-many-files"] }],
    );
  });

  it("ignores files when disabled", async () => {
    const user = userEvent.setup();
    const onFilesAdded = vi.fn();
    render(<FileDrop disabled onFilesAdded={onFilesAdded} />);
    const input = screen.getByLabelText(/Drop files here/);
    expect(input).toBeDisabled();
    await user.upload(input, file("a.pdf", "application/pdf"));
    expect(onFilesAdded).not.toHaveBeenCalled();
  });

  it("lists files with progress, status and actions", async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    const onRetry = vi.fn();
    const onRemove = vi.fn();
    render(
      <FileDrop.List title="Uploading 3 files" summary="1 done · 1 failed">
        <FileDrop.Item
          name="invoice.pdf"
          size={1_200_000}
          status="uploading"
          progress={64}
          onCancel={onCancel}
          locale="en-US"
        />
        <FileDrop.Item
          name="receipts.zip"
          size={18_400_000}
          status="done"
          onRemove={onRemove}
          locale="en-US"
        />
        <FileDrop.Item
          name="scan.heic"
          status="error"
          error="HEIC isn’t supported."
          onRetry={onRetry}
          onRemove={onRemove}
        />
      </FileDrop.List>,
    );
    expect(screen.getByRole("list", { name: "Uploading 3 files" })).toBeVisible();
    const progress = screen.getByRole("progressbar", { name: "invoice.pdf" });
    expect(progress).toHaveAttribute("aria-valuenow", "64");
    expect(screen.getByText("64% · 0.8 of 1.2 MB")).toBeVisible();
    expect(screen.getByText("Uploaded · 18.4 MB")).toBeVisible();
    expect(screen.getByText("HEIC isn’t supported.")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Cancel upload of invoice.pdf" }));
    await user.click(screen.getByRole("button", { name: "Retry scan.heic" }));
    await user.click(screen.getByRole("button", { name: "Remove receipts.zip" }));
    expect(onCancel).toHaveBeenCalledOnce();
    expect(onRetry).toHaveBeenCalledOnce();
    expect(onRemove).toHaveBeenCalledOnce();
  });
});
