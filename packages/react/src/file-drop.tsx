"use client";

import { composeEventHandlers, useCallbackRef, useId } from "@tesseraui/core";
import {
  type ChangeEvent,
  createContext,
  type DragEvent,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type LabelHTMLAttributes,
  type LiHTMLAttributes,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefObject,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import { IconButton } from "./button.tsx";
import { type FormControlProps, useFieldControl } from "./field.tsx";
import { cx, flag, joinIds } from "./internal/cx.ts";
import { Icon } from "./internal/icons.tsx";

export type FileRejectionCode = "file-invalid-type" | "file-too-large" | "too-many-files";

export interface FileRejection {
  file: File;
  errors: FileRejectionCode[];
}

const sizeUnits = ["byte", "kilobyte", "megabyte", "gigabyte"] as const;

function sizeUnit(bytes: number): number {
  let unit = 0;
  let value = bytes;
  while (value >= 1000 && unit < sizeUnits.length - 1) {
    value /= 1000;
    unit += 1;
  }
  return unit;
}

function sizeFormat(unit: number, locale: string | undefined, withUnit: boolean) {
  return new Intl.NumberFormat(locale, {
    style: withUnit ? "unit" : "decimal",
    unit: withUnit ? sizeUnits[unit] : undefined,
    unitDisplay: "short",
    maximumFractionDigits: unit === 0 ? 0 : 1,
  });
}

/** Formats a byte count with `Intl.NumberFormat`, such as `1.2 MB` or `14 kB`. */
export function formatFileSize(bytes: number, locale?: string): string {
  const unit = sizeUnit(bytes);
  return sizeFormat(unit, locale, true).format(bytes / 1000 ** unit);
}

function formatProgress(loaded: number, total: number, of: string, locale?: string): string {
  const unit = sizeUnit(total);
  return `${sizeFormat(unit, locale, false).format(loaded / 1000 ** unit)} ${of} ${formatFileSize(total, locale)}`;
}

/** Whether a file matches an `accept` list such as `.pdf,image/*,text/csv`. */
export function fileMatchesAccept(file: File, accept: string | undefined): boolean {
  if (!accept) return true;
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return accept
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean)
    .some((entry) => {
      if (entry.startsWith(".")) return name.endsWith(entry);
      if (entry.endsWith("/*")) return type.startsWith(entry.slice(0, -1));
      return type === entry;
    });
}

interface FileDropContextValue {
  inputId: string;
  inputRef: RefObject<HTMLInputElement | null>;
  dragging: boolean;
  dragCount: number;
  disabled: boolean;
  invalid: boolean;
  accept: string | undefined;
  multiple: boolean;
  name: string | undefined;
  required: boolean;
  describedBy: string | undefined;
  addFiles: (files: readonly File[]) => void;
  setDragging: (dragging: boolean, count?: number) => void;
}

const FileDropContext = createContext<FileDropContextValue | null>(null);

function useFileDrop(part: string): FileDropContextValue {
  const context = useContext(FileDropContext);
  if (context === null) throw new Error(`FileDrop.${part} must be rendered inside FileDrop.Root`);
  return context;
}

export interface FileDropRootProps extends HTMLAttributes<HTMLDivElement>, FormControlProps {
  /** Accepted types, as in the native `accept` attribute: `.pdf,image/*,text/csv`. */
  accept?: string;
  /** Allow more than one file. */
  multiple?: boolean;
  /** Largest file size in bytes. */
  maxSize?: number;
  /** Most files accepted in one go. */
  maxFiles?: number;
  /** Name of the native file input, so the chosen files are submitted with the form. */
  name?: string;
  /**
   * Called with the files that passed `accept`, `maxSize` and `maxFiles`, and the rejected ones with
   * their reasons. The component does not upload anything: start the upload here and render the
   * progress with `FileDrop.Item`.
   */
  onFilesAdded?: (accepted: File[], rejected: FileRejection[]) => void;
  ref?: Ref<HTMLDivElement>;
}

function FileDropRoot({
  accept,
  multiple = true,
  maxSize,
  maxFiles,
  name,
  onFilesAdded,
  disabled,
  readOnly,
  invalid,
  required,
  className,
  ...props
}: FileDropRootProps): ReactElement {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const control = useFieldControl({ disabled, readOnly, invalid, required }, "ts-file-drop");
  const [drag, setDrag] = useState({ dragging: false, count: 0 });
  const handleFiles = useCallbackRef(onFilesAdded);
  const blocked = control.disabled || control.readOnly;

  const context = useMemo<FileDropContextValue>(
    () => ({
      inputId: control.id,
      inputRef,
      dragging: drag.dragging,
      dragCount: drag.count,
      disabled: blocked,
      invalid: control.invalid,
      accept,
      multiple,
      name,
      required: control.required,
      describedBy: control.describedBy,
      setDragging: (dragging, count = 0) => setDrag({ dragging, count }),
      addFiles: (files) => {
        if (blocked) return;
        const limit = multiple ? (maxFiles ?? Number.POSITIVE_INFINITY) : 1;
        const accepted: File[] = [];
        const rejected: FileRejection[] = [];
        for (const file of files) {
          const errors: FileRejectionCode[] = [];
          if (!fileMatchesAccept(file, accept)) errors.push("file-invalid-type");
          if (maxSize !== undefined && file.size > maxSize) errors.push("file-too-large");
          if (errors.length === 0 && accepted.length >= limit) errors.push("too-many-files");
          if (errors.length === 0) accepted.push(file);
          else rejected.push({ file, errors });
        }
        handleFiles(accepted, rejected);
      },
    }),
    [control, drag, blocked, accept, multiple, maxFiles, maxSize, name, handleFiles],
  );

  return (
    <FileDropContext.Provider value={context}>
      <div
        className={cx("ts-file-drop", className)}
        data-dragging={flag(drag.dragging)}
        data-disabled={flag(blocked)}
        data-invalid={flag(control.invalid)}
        {...props}
      />
    </FileDropContext.Provider>
  );
}

const hasFiles = (event: DragEvent) =>
  Array.from(event.dataTransfer?.types ?? []).includes("Files");

export interface FileDropZoneProps extends Omit<LabelHTMLAttributes<HTMLLabelElement>, "children"> {
  /** Content, or a function of the drag state for “Release to upload 3 files”. */
  children?: ReactNode | ((state: { dragging: boolean; count: number }) => ReactNode);
  /** Props for the native file input. */
  inputProps?: Omit<
    InputHTMLAttributes<HTMLInputElement>,
    "type" | "accept" | "multiple" | "name" | "disabled"
  >;
  ref?: Ref<HTMLLabelElement>;
}

/**
 * The drop target. It is a `<label>` around a visually hidden native file input, so it opens the
 * file picker on click, Enter and Space, and keyboard users focus a real control.
 */
function FileDropZone({
  children,
  inputProps,
  className,
  onDragEnter,
  onDragOver,
  onDragLeave,
  onDrop,
  ...props
}: FileDropZoneProps): ReactElement {
  const context = useFileDrop("Zone");
  const depth = useRef(0);

  const assignToInput = (files: readonly File[]) => {
    const input = context.inputRef.current;
    if (!input || context.name === undefined || typeof DataTransfer === "undefined") return;
    try {
      const transfer = new DataTransfer();
      for (const file of files) transfer.items.add(file);
      input.files = transfer.files;
    } catch {
      return;
    }
  };

  return (
    <label
      htmlFor={context.inputId}
      className={cx("ts-file-drop-zone", className)}
      data-dragging={flag(context.dragging)}
      data-disabled={flag(context.disabled)}
      data-invalid={flag(context.invalid)}
      {...props}
      onDragEnter={composeEventHandlers(onDragEnter, (event) => {
        if (context.disabled || !hasFiles(event)) return;
        event.preventDefault();
        depth.current += 1;
        context.setDragging(true, event.dataTransfer.items?.length ?? 0);
      })}
      onDragOver={composeEventHandlers(onDragOver, (event) => {
        if (context.disabled || !hasFiles(event)) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "copy";
      })}
      onDragLeave={composeEventHandlers(onDragLeave, () => {
        if (!context.dragging) return;
        depth.current = Math.max(0, depth.current - 1);
        if (depth.current === 0) context.setDragging(false);
      })}
      onDrop={composeEventHandlers(onDrop, (event) => {
        if (context.disabled) return;
        event.preventDefault();
        depth.current = 0;
        context.setDragging(false);
        const files = Array.from(event.dataTransfer.files);
        assignToInput(files);
        context.addFiles(files);
      })}
    >
      <input
        id={context.inputId}
        type="file"
        className="ts-file-drop-input"
        accept={context.accept}
        multiple={context.multiple}
        name={context.name}
        disabled={context.disabled}
        required={context.required}
        aria-invalid={context.invalid || undefined}
        {...inputProps}
        aria-describedby={joinIds(context.describedBy, inputProps?.["aria-describedby"])}
        ref={context.inputRef}
        onChange={composeEventHandlers(
          inputProps?.onChange,
          (event: ChangeEvent<HTMLInputElement>) => {
            context.addFiles(Array.from(event.target.files ?? []));
            if (context.name === undefined) event.target.value = "";
          },
        )}
      />
      {typeof children === "function"
        ? children({ dragging: context.dragging, count: context.dragCount })
        : children}
    </label>
  );
}

export interface FileDropListProps extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  /** Heading of the list, such as “Uploading 4 files”. */
  title?: ReactNode;
  /** Summary on the right of the heading, such as “1 done · 1 failed”. */
  summary?: ReactNode;
  ref?: Ref<HTMLDivElement>;
}

/** A list of files with a heading and a summary. */
function FileDropList({
  title,
  summary,
  className,
  children,
  ...props
}: FileDropListProps): ReactElement {
  const titleId = useId(undefined, "ts-file-list");
  return (
    <div className={cx("ts-file-list", className)} {...props}>
      {title !== undefined || summary !== undefined ? (
        <div className="ts-file-list-header">
          <span id={titleId} className="ts-file-list-title">
            {title}
          </span>
          {summary !== undefined ? <span className="ts-file-list-summary">{summary}</span> : null}
        </div>
      ) : null}
      <ul
        className="ts-file-list-items"
        aria-labelledby={title !== undefined ? titleId : undefined}
      >
        {children}
      </ul>
    </div>
  );
}

export type FileStatus = "queued" | "uploading" | "done" | "error";

export interface FileDropItemProps extends Omit<LiHTMLAttributes<HTMLLIElement>, "onError"> {
  /** File name. */
  name: string;
  /** Size in bytes, shown in the status. */
  size?: number;
  status?: FileStatus;
  /** Upload progress from 0 to 100. */
  progress?: number;
  /** Error message shown under the name when `status` is `error`. */
  error?: ReactNode;
  /** Status text on the right. Built from status, progress and size when omitted. */
  statusText?: ReactNode;
  /** Shows a remove button. */
  onRemove?: () => void;
  /** Shows a cancel button while uploading. */
  onCancel?: () => void;
  /** Shows a retry button after an error. */
  onRetry?: () => void;
  /** Words for the generated status and button labels. */
  labels?: Partial<FileDropItemLabels>;
  /** BCP 47 locale for sizes and percentages. */
  locale?: string;
  ref?: Ref<HTMLLIElement>;
}

export interface FileDropItemLabels {
  queued: string;
  uploaded: string;
  failed: string;
  of: string;
  remove: string;
  cancel: string;
  retry: string;
}

const defaultLabels: FileDropItemLabels = {
  queued: "Queued",
  uploaded: "Uploaded",
  failed: "Failed",
  of: "of",
  remove: "Remove",
  cancel: "Cancel upload of",
  retry: "Retry",
};

/** One file with its progress, status, error and actions. */
function FileDropItem({
  name,
  size,
  status = "queued",
  progress = 0,
  error,
  statusText,
  onRemove,
  onCancel,
  onRetry,
  labels: labelOverrides,
  locale,
  className,
  ...props
}: FileDropItemProps): ReactElement {
  const labels = { ...defaultLabels, ...labelOverrides };
  const percent = Math.round(Math.min(100, Math.max(0, status === "done" ? 100 : progress)));
  const percentText = new Intl.NumberFormat(locale, { style: "percent" }).format(percent / 100);
  const generated =
    status === "done"
      ? [labels.uploaded, size !== undefined ? formatFileSize(size, locale) : null]
          .filter(Boolean)
          .join(" · ")
      : status === "error"
        ? labels.failed
        : status === "uploading"
          ? [
              percentText,
              size !== undefined
                ? formatProgress((size * percent) / 100, size, labels.of, locale)
                : null,
            ]
              .filter(Boolean)
              .join(" · ")
          : labels.queued;
  const icon = status === "done" ? "check" : status === "error" ? "alert" : "file";
  return (
    <li className={cx("ts-file-item", className)} data-status={status} {...props}>
      <span className="ts-file-item-icon" aria-hidden="true">
        <Icon name={icon} strokeWidth={2} />
      </span>
      <span className="ts-file-item-body">
        <span className="ts-file-item-row">
          <span className="ts-file-item-name">{name}</span>
          <span className="ts-file-item-status">{statusText ?? generated}</span>
        </span>
        {status !== "error" ? (
          <span
            role="progressbar"
            aria-label={name}
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuetext={status === "queued" ? labels.queued : percentText}
            className="ts-file-item-progress"
          >
            <span className="ts-file-item-bar" style={{ inlineSize: `${percent}%` }} />
          </span>
        ) : null}
        {status === "error" && error !== undefined ? (
          <span className="ts-file-item-error">{error}</span>
        ) : null}
      </span>
      <span className="ts-file-item-actions">
        {status === "error" && onRetry ? (
          <IconButton size="sm" aria-label={`${labels.retry} ${name}`} onClick={onRetry}>
            <Icon name="refresh" />
          </IconButton>
        ) : null}
        {status === "uploading" && onCancel ? (
          <IconButton size="sm" aria-label={`${labels.cancel} ${name}`} onClick={onCancel}>
            <Icon name="x" />
          </IconButton>
        ) : onRemove ? (
          <IconButton size="sm" aria-label={`${labels.remove} ${name}`} onClick={onRemove}>
            <Icon name={status === "queued" ? "x" : "trash"} />
          </IconButton>
        ) : null}
      </span>
    </li>
  );
}

export interface FileDropProps extends Omit<FileDropRootProps, "title"> {
  /** Main text in the zone. */
  label?: ReactNode;
  /** Text of the browse link. */
  browseLabel?: ReactNode;
  /** Accepted types and limits, in words. */
  hint?: ReactNode;
  /** Text while files are dragged over the zone. */
  draggingLabel?: (count: number) => ReactNode;
  /** Props for the native file input, such as `aria-label`. */
  inputProps?: FileDropZoneProps["inputProps"];
}

function FileDropComposed({
  label = "Drop files here",
  browseLabel = "browse files",
  hint,
  draggingLabel = (count) =>
    count > 0
      ? `Release to add ${count} ${count === 1 ? "file" : "files"}`
      : "Release to add files",
  inputProps,
  children,
  ...props
}: FileDropProps): ReactElement {
  const hintId = useId(undefined, "ts-file-drop-hint");
  return (
    <FileDropRoot {...props}>
      <FileDropZone
        inputProps={{
          ...inputProps,
          "aria-describedby": joinIds(
            hint !== undefined && hintId,
            inputProps?.["aria-describedby"],
          ),
        }}
      >
        {({ dragging, count }) => (
          <>
            <span className="ts-file-drop-icon" aria-hidden="true">
              <Icon name="upload" strokeWidth={2} />
            </span>
            {dragging ? (
              <span className="ts-file-drop-title">{draggingLabel(count)}</span>
            ) : (
              <span className="ts-file-drop-title">
                <span className="ts-file-drop-strong">{label}</span>{" "}
                <span className="ts-file-drop-browse">{browseLabel}</span>
              </span>
            )}
            {hint !== undefined ? (
              <span id={hintId} className="ts-file-drop-hint">
                {hint}
              </span>
            ) : null}
          </>
        )}
      </FileDropZone>
      {children}
    </FileDropRoot>
  );
}

/**
 * A drop zone backed by a real file input, plus a list that shows each file's progress. Validates
 * type, size and count; uploading and progress stay in your code.
 *
 * @example
 * <FileDrop accept=".pdf,.png,.csv" maxSize={25e6} hint="PDF, PNG or CSV · up to 25 MB"
 *   onFilesAdded={(files) => upload(files)}>
 *   <FileDrop.List title="Uploading 1 file">
 *     <FileDrop.Item name="invoice.pdf" size={1.2e6} status="uploading" progress={64} />
 *   </FileDrop.List>
 * </FileDrop>
 */
export const FileDrop: typeof FileDropComposed & {
  Root: typeof FileDropRoot;
  Zone: typeof FileDropZone;
  List: typeof FileDropList;
  Item: typeof FileDropItem;
} = Object.assign(FileDropComposed, {
  Root: FileDropRoot,
  Zone: FileDropZone,
  List: FileDropList,
  Item: FileDropItem,
});
