"use client";

import { composeEventHandlers, useId } from "@tesseraui/core";
import {
  type HTMLAttributes,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  useState,
} from "react";
import { Button, type ButtonProps } from "./button.tsx";
import { Field } from "./field.tsx";
import { cx } from "./internal/cx.ts";
import {
  DialogContentBase,
  type DialogContentProps,
  DialogDescription,
  type DialogDescriptionProps,
  DialogRoot,
  type DialogRootProps,
  DialogTitle,
  type DialogTitleProps,
  DialogTrigger,
  type DialogTriggerProps,
  useDialog,
} from "./internal/dialog.tsx";
import { DialogBody } from "./internal/dialog-body.tsx";
import { Icon } from "./internal/icons.tsx";
import { TextField } from "./text-field.tsx";

const NAME = "AlertDialog";

export type AlertDialogRootProps = DialogRootProps;
export type AlertDialogTriggerProps = DialogTriggerProps;
export type AlertDialogTitleProps = DialogTitleProps;
export type AlertDialogDescriptionProps = DialogDescriptionProps;
export interface AlertDialogContentProps extends Omit<DialogContentProps, "onPointerDownOutside"> {}

function AlertDialogRoot(props: AlertDialogRootProps): ReactElement {
  return <DialogRoot component={NAME} {...props} />;
}

function AlertDialogTrigger(props: AlertDialogTriggerProps): ReactElement {
  return <DialogTrigger component={NAME} {...props} />;
}

/**
 * `role="alertdialog"` on a scrim. A click on the scrim does nothing; Escape and Cancel close it.
 * Focus starts on `AlertDialog.Cancel`, the safe choice.
 */
function AlertDialogContent(props: AlertDialogContentProps): ReactElement {
  return (
    <DialogContentBase
      component={NAME}
      role="alertdialog"
      kind="modal"
      baseClassName="ts-modal ts-alert-dialog"
      dismissOnOutside={false}
      initialFocus={(panel) => panel.querySelector<HTMLElement>("[data-ts-alert-cancel]")}
      {...props}
    />
  );
}

function AlertDialogTitle(props: AlertDialogTitleProps): ReactElement {
  return <DialogTitle component={NAME} baseClassName="ts-dialog-title" {...props} />;
}

function AlertDialogDescription(props: AlertDialogDescriptionProps): ReactElement {
  return <DialogDescription component={NAME} baseClassName="ts-dialog-description" {...props} />;
}

export interface AlertDialogCancelProps extends ButtonProps {}

/** Closes without acting. Receives focus when the dialog opens. */
function AlertDialogCancel({
  variant = "outline",
  onClick,
  ...props
}: AlertDialogCancelProps): ReactElement {
  const context = useDialog("Cancel", NAME);
  return (
    <Button
      variant={variant}
      data-ts-alert-cancel=""
      {...props}
      onClick={composeEventHandlers(onClick, () => context.setOpen(false))}
    />
  );
}

export interface AlertDialogActionProps extends Omit<ButtonProps, "onClick"> {
  /**
   * Runs the action. Return a promise to show a spinner until it settles; the dialog closes when
   * it resolves and stays open when it rejects. Call `event.preventDefault()` to keep it open.
   */
  onClick?: (event: MouseEvent<HTMLButtonElement>) => unknown;
}

/** Confirms the action. A danger button by default. */
function AlertDialogAction({
  variant = "danger",
  onClick,
  loading,
  ...props
}: AlertDialogActionProps): ReactElement {
  const context = useDialog("Action", NAME);
  const [pending, setPending] = useState(false);
  return (
    <Button
      variant={variant}
      loading={loading ?? pending}
      {...props}
      onClick={async (event) => {
        if (pending) return;
        const result = onClick?.(event);
        if (event.defaultPrevented) return;
        if (result instanceof Promise) {
          setPending(true);
          try {
            await result;
            context.setOpen(false);
          } catch {
            return;
          } finally {
            setPending(false);
          }
          return;
        }
        context.setOpen(false);
      }}
    />
  );
}

export interface AlertDialogSectionProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement>;
}

function AlertDialogHeader({ className, ...props }: AlertDialogSectionProps): ReactElement {
  return <div className={cx("ts-dialog-header", "ts-alert-dialog-header", className)} {...props} />;
}

function AlertDialogBody({ className, ...props }: AlertDialogSectionProps): ReactElement {
  return <DialogBody className={cx("ts-dialog-body", className)} {...props} />;
}

function AlertDialogFooter({ className, ...props }: AlertDialogSectionProps): ReactElement {
  return <div className={cx("ts-dialog-footer", className)} {...props} />;
}

/** The round warning icon before the title. */
function AlertDialogIcon({ className, children, ...props }: AlertDialogSectionProps): ReactElement {
  return (
    <div className={cx("ts-alert-dialog-icon", className)} aria-hidden="true" {...props}>
      {children ?? <Icon name="alert" />}
    </div>
  );
}

export interface AlertDialogProps
  extends AlertDialogRootProps,
    Omit<AlertDialogContentProps, "title" | "children"> {
  /** The question, for example “Delete project “northwind-billing”?”. */
  title: ReactNode;
  /** What happens and what cannot be undone. */
  description?: ReactNode;
  trigger?: ReactElement;
  /** Label of the action button. */
  confirmLabel: ReactNode;
  /** Icon of the action button. */
  confirmIcon?: ReactNode;
  cancelLabel?: ReactNode;
  /** Runs the action; may return a promise. */
  onConfirm?: () => unknown;
  /** `danger` (default) for destructive actions, `primary` otherwise. */
  variant?: "danger" | "primary";
  /**
   * Text the user must type to enable the action, such as the project name. Comparison is
   * case-sensitive; pasting is allowed.
   */
  confirmationText?: string;
  /** Extra content between the description and the buttons. */
  children?: ReactNode;
}

function ConfirmationField({
  text,
  value,
  onValueChange,
}: {
  text: string;
  value: string;
  onValueChange: (value: string) => void;
}): ReactElement {
  const remaining = text.startsWith(value) ? text.length - value.length : null;
  const id = useId(undefined, "ts-alert-confirm");
  return (
    <Field
      controlId={id}
      label={
        <>
          Type <code className="ts-alert-dialog-code">{text}</code> to confirm
        </>
      }
      description={
        value === text
          ? "Matches."
          : remaining === null
            ? "Doesn’t match. Case-sensitive, pasting is allowed."
            : `${remaining} more ${remaining === 1 ? "character" : "characters"}. Case-sensitive, pasting is allowed.`
      }
    >
      <TextField
        value={value}
        onValueChange={onValueChange}
        autoComplete="off"
        spellCheck={false}
        inputClassName="ts-alert-dialog-input"
      />
    </Field>
  );
}

function AlertDialogComposed({
  open,
  defaultOpen,
  onOpenChange,
  title,
  description,
  trigger,
  confirmLabel,
  confirmIcon,
  cancelLabel = "Cancel",
  onConfirm,
  variant = "danger",
  confirmationText,
  children,
  ...contentProps
}: AlertDialogProps): ReactElement {
  const [typed, setTyped] = useState("");
  const confirmed = confirmationText === undefined || typed === confirmationText;
  return (
    <AlertDialogRoot
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={(next) => {
        if (!next) setTyped("");
        onOpenChange?.(next);
      }}
    >
      {trigger !== undefined ? <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger> : null}
      <AlertDialogContent {...contentProps}>
        <AlertDialogHeader>
          {variant === "danger" ? <AlertDialogIcon /> : null}
          <div className="ts-dialog-heading">
            <AlertDialogTitle>{title}</AlertDialogTitle>
            {description !== undefined ? (
              <AlertDialogDescription>{description}</AlertDialogDescription>
            ) : null}
          </div>
        </AlertDialogHeader>
        {confirmationText !== undefined || children !== undefined ? (
          <AlertDialogBody>
            {children}
            {confirmationText !== undefined ? (
              <ConfirmationField text={confirmationText} value={typed} onValueChange={setTyped} />
            ) : null}
          </AlertDialogBody>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel>{cancelLabel}</AlertDialogCancel>
          <AlertDialogAction
            variant={variant}
            disabled={!confirmed}
            startIcon={confirmIcon}
            onClick={() => onConfirm?.()}
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialogRoot>
  );
}

/**
 * Confirms an irreversible decision. Focus starts on Cancel, the scrim does not close it, and with
 * `confirmationText` the action stays disabled until the user types the exact text.
 *
 * @example
 * <AlertDialog
 *   title="Delete project “northwind-billing”?"
 *   description="This permanently deletes 1,284 orders. This can't be undone."
 *   confirmLabel="Delete project"
 *   confirmationText="northwind-billing"
 *   onConfirm={deleteProject}
 *   trigger={<Button variant="danger">Delete project</Button>}
 * />
 */
export const AlertDialog: typeof AlertDialogComposed & {
  Root: typeof AlertDialogRoot;
  Trigger: typeof AlertDialogTrigger;
  Content: typeof AlertDialogContent;
  Header: typeof AlertDialogHeader;
  Icon: typeof AlertDialogIcon;
  Title: typeof AlertDialogTitle;
  Description: typeof AlertDialogDescription;
  Body: typeof AlertDialogBody;
  Footer: typeof AlertDialogFooter;
  Cancel: typeof AlertDialogCancel;
  Action: typeof AlertDialogAction;
} = Object.assign(AlertDialogComposed, {
  Root: AlertDialogRoot,
  Trigger: AlertDialogTrigger,
  Content: AlertDialogContent,
  Header: AlertDialogHeader,
  Icon: AlertDialogIcon,
  Title: AlertDialogTitle,
  Description: AlertDialogDescription,
  Body: AlertDialogBody,
  Footer: AlertDialogFooter,
  Cancel: AlertDialogCancel,
  Action: AlertDialogAction,
});
