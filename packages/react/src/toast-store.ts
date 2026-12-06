import { isValidElement, type MouseEvent, type ReactNode } from "react";

export type ToastVariant = "default" | "success" | "error" | "warning" | "info" | "loading";

export interface ToastAction {
  label: ReactNode;
  /** Runs the action. The toast closes afterwards unless the handler calls `preventDefault()`. */
  onClick: (event: MouseEvent<HTMLButtonElement>) => void;
}

export interface ToastOptions {
  /** Reuse an id to update a toast in place instead of adding a new one. */
  id?: string;
  title?: ReactNode;
  description?: ReactNode;
  /** `error` toasts are announced assertively and stay until dismissed. */
  variant?: ToastVariant;
  /**
   * Time on screen in ms. Defaults to the provider's duration (5s), 8s with an action and
   * `Infinity` for errors and loading toasts. Paused on hover, focus and while the tab is hidden.
   */
  duration?: number;
  /** A button such as Retry or View invoice. */
  action?: ToastAction;
  /** A quieter second button such as Details. */
  secondaryAction?: ToastAction;
  /**
   * An Undo button with a countdown. Run the destructive action in `onAutoClose`, when the
   * countdown ends; `onUndo` runs instead when the user clicks Undo.
   */
  undo?: { label?: ReactNode; onUndo: () => void };
  /** Replaces the variant's icon. */
  icon?: ReactNode;
  /** Called when the timer ends, not when the user dismisses the toast. */
  onAutoClose?: (id: string) => void;
  /** Called whenever the toast closes, by the user or the timer. */
  onDismiss?: (id: string) => void;
}

export interface ToastRecord extends ToastOptions {
  id: string;
  variant: ToastVariant;
  /** Increments on every update, so timers restart and the new text is announced. */
  version: number;
  createdAt: number;
  dismissed: boolean;
}

/** A store of toasts. `toast()` uses the default one; create more for separate regions. */
export interface Toaster {
  subscribe(listener: () => void): () => void;
  getSnapshot(): readonly ToastRecord[];
  /** Adds a toast, or updates the one with the same `id`. Returns its id. */
  show(options: ToastOptions): string;
  /** Changes a toast in place; the reader hears the new text once. */
  update(id: string, options: ToastOptions): void;
  /** Closes one toast, or all of them without an id. */
  dismiss(id?: string): void;
  /** Removes a closed toast after its exit animation. */
  remove(id: string): void;
}

let counter = 0;

/** Creates a toast store for a `ToastProvider`. */
export function createToaster(): Toaster {
  let toasts: readonly ToastRecord[] = [];
  const listeners = new Set<() => void>();
  const emit = () => {
    for (const listener of listeners) listener();
  };
  const update = (id: string, options: ToastOptions) => {
    toasts = toasts.map((toast) =>
      toast.id === id
        ? {
            ...toast,
            ...options,
            id,
            variant: options.variant ?? toast.variant,
            version: toast.version + 1,
          }
        : toast,
    );
    emit();
  };
  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot: () => toasts,
    show(options) {
      const existing =
        options.id === undefined ? undefined : toasts.find((t) => t.id === options.id);
      if (existing && !existing.dismissed) {
        update(existing.id, options);
        return existing.id;
      }
      counter += 1;
      const id = options.id ?? `ts-toast-${counter}`;
      toasts = [
        ...toasts.filter((toast) => toast.id !== id),
        {
          ...options,
          id,
          variant: options.variant ?? "default",
          version: 0,
          createdAt: counter,
          dismissed: false,
        },
      ];
      emit();
      return id;
    },
    update,
    dismiss(id) {
      const closing = toasts.filter(
        (toast) => !toast.dismissed && (id === undefined || toast.id === id),
      );
      if (closing.length === 0) return;
      toasts = toasts.map((toast) =>
        closing.includes(toast) ? { ...toast, dismissed: true } : toast,
      );
      emit();
      for (const toast of closing) toast.onDismiss?.(toast.id);
    },
    remove(id) {
      toasts = toasts.filter((toast) => toast.id !== id);
      emit();
    },
  };
}

/** The store behind `toast()` and the default `ToastProvider`. */
export const defaultToaster: Toaster = createToaster();

type Message = ReactNode | ToastOptions;
type PromiseMessage<T> = Message | ((value: T) => Message);

export interface ToastPromiseMessages<T> {
  loading: Message;
  success: PromiseMessage<T>;
  error: PromiseMessage<unknown>;
}

function isOptions(message: Message): message is ToastOptions {
  return (
    typeof message === "object" &&
    message !== null &&
    !isValidElement(message) &&
    !Array.isArray(message) &&
    !(Symbol.iterator in message)
  );
}

function toOptions(message: Message): ToastOptions {
  return isOptions(message) ? message : { title: message };
}

type Shortcut = (title: ReactNode, options?: Omit<ToastOptions, "title" | "variant">) => string;

export interface ToastFunction {
  (title: ReactNode, options?: Omit<ToastOptions, "title">): string;
  success: Shortcut;
  error: Shortcut;
  warning: Shortcut;
  info: Shortcut;
  loading: Shortcut;
  /**
   * Shows a loading toast and updates it in place to success or error when `promise` settles.
   * Returns the same promise.
   */
  promise<T>(promise: Promise<T>, messages: ToastPromiseMessages<T>): Promise<T>;
  update(id: string, options: ToastOptions): void;
  dismiss(id?: string): void;
}

const shortcut =
  (variant: ToastVariant): Shortcut =>
  (title, options) =>
    defaultToaster.show({ ...options, title, variant });

/**
 * Shows a toast in the nearest default `ToastProvider` and returns its id.
 *
 * @example
 * toast.success("Invoice sent", { description: "INV-2026-0412 was emailed." });
 * toast("Order #10488 deleted", { undo: { onUndo: restore }, onAutoClose: purge });
 * toast.promise(exportOrders(), { loading: "Exporting…", success: "Export ready", error: "Export failed" });
 */
export const toast: ToastFunction = Object.assign(
  (title: ReactNode, options?: Omit<ToastOptions, "title">) =>
    defaultToaster.show({ ...options, title }),
  {
    success: shortcut("success"),
    error: shortcut("error"),
    warning: shortcut("warning"),
    info: shortcut("info"),
    loading: shortcut("loading"),
    promise<T>(promise: Promise<T>, messages: ToastPromiseMessages<T>): Promise<T> {
      const id = defaultToaster.show({ ...toOptions(messages.loading), variant: "loading" });
      const settle = (variant: ToastVariant, message: Message) => {
        defaultToaster.update(id, {
          title: undefined,
          description: undefined,
          icon: undefined,
          action: undefined,
          duration: undefined,
          ...toOptions(message),
          variant,
        });
      };
      promise.then(
        (value) => {
          const message = messages.success;
          settle("success", typeof message === "function" ? message(value) : message);
        },
        (error: unknown) => {
          const message = messages.error;
          settle("error", typeof message === "function" ? message(error) : message);
        },
      );
      return promise;
    },
    update: (id: string, options: ToastOptions) => defaultToaster.update(id, options),
    dismiss: (id?: string) => defaultToaster.dismiss(id),
  },
);
