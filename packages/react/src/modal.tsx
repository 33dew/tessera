"use client";

import type { HTMLAttributes, ReactElement, ReactNode, Ref } from "react";
import { IconButton } from "./button.tsx";
import { cx } from "./internal/cx.ts";
import {
  DialogClose,
  type DialogCloseProps,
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
} from "./internal/dialog.tsx";
import { DialogBody } from "./internal/dialog-body.tsx";
import { Icon } from "./internal/icons.tsx";

const NAME = "Modal";

export type ModalRootProps = DialogRootProps;
export type ModalTriggerProps = DialogTriggerProps;
export type ModalCloseProps = DialogCloseProps;
export type ModalTitleProps = DialogTitleProps;
export type ModalDescriptionProps = DialogDescriptionProps;

export type ModalSize = "sm" | "md" | "lg";

export interface ModalContentProps extends DialogContentProps {
  /** Width: `sm` 400px, `md` 480px, `lg` 640px. Never wider than the viewport. */
  size?: ModalSize;
}

function ModalRoot(props: ModalRootProps): ReactElement {
  return <DialogRoot component={NAME} {...props} />;
}

function ModalTrigger(props: ModalTriggerProps): ReactElement {
  return <DialogTrigger component={NAME} {...props} />;
}

function ModalClose(props: ModalCloseProps): ReactElement {
  return <DialogClose component={NAME} {...props} />;
}

/**
 * The dialog on a scrim: `role="dialog"`, `aria-modal`, focus trapped and looped, page scroll
 * locked, closed with Escape or a click on the scrim, and focus returned to the trigger.
 */
function ModalContent({ size = "md", ...props }: ModalContentProps): ReactElement {
  return (
    <DialogContentBase
      component={NAME}
      role="dialog"
      kind="modal"
      baseClassName="ts-modal"
      data-size={size}
      {...props}
    />
  );
}

function ModalTitle(props: ModalTitleProps): ReactElement {
  return <DialogTitle component={NAME} baseClassName="ts-dialog-title" {...props} />;
}

function ModalDescription(props: ModalDescriptionProps): ReactElement {
  return <DialogDescription component={NAME} baseClassName="ts-dialog-description" {...props} />;
}

export interface ModalSectionProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement>;
}

/** Title, description and the close button in a row. */
function ModalHeader({ className, ...props }: ModalSectionProps): ReactElement {
  return <div className={cx("ts-dialog-header", className)} {...props} />;
}

/** The scrollable middle of the dialog. */
function ModalBody({ className, ...props }: ModalSectionProps): ReactElement {
  return <DialogBody className={cx("ts-dialog-body", className)} {...props} />;
}

/** Actions at the bottom, right-aligned, above a border. */
function ModalFooter({ className, ...props }: ModalSectionProps): ReactElement {
  return <div className={cx("ts-dialog-footer", className)} {...props} />;
}

export interface ModalCloseButtonProps {
  /** Accessible name. Defaults to "Close". */
  label?: string;
  className?: string;
}

/** The × icon button in the header. */
export function DialogCloseButton({
  label = "Close",
  className,
  component,
}: ModalCloseButtonProps & { component: string }): ReactElement {
  return (
    <DialogClose component={component} asChild>
      <IconButton aria-label={label} size="sm" className={cx("ts-dialog-close", className)}>
        <Icon name="x" />
      </IconButton>
    </DialogClose>
  );
}

function ModalCloseButton(props: ModalCloseButtonProps): ReactElement {
  return <DialogCloseButton component={NAME} {...props} />;
}

export interface ModalProps extends ModalRootProps, Omit<ModalContentProps, "title" | "children"> {
  /** The dialog title. Required: it is the dialog's accessible name. */
  title: ReactNode;
  /** A sentence under the title, linked with `aria-describedby`. */
  description?: ReactNode;
  /** An element that opens the dialog, such as a `Button`. */
  trigger?: ReactElement;
  /** The body. */
  children?: ReactNode;
  /** Actions in the footer. */
  footer?: ReactNode;
  /** Accessible name of the × button. Pass `null` to hide it. */
  closeLabel?: string | null;
}

function ModalComposed({
  open,
  defaultOpen,
  onOpenChange,
  title,
  description,
  trigger,
  children,
  footer,
  closeLabel = "Close",
  ...contentProps
}: ModalProps): ReactElement {
  return (
    <ModalRoot open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
      {trigger !== undefined ? <ModalTrigger asChild>{trigger}</ModalTrigger> : null}
      <ModalContent {...contentProps}>
        <ModalHeader>
          <div className="ts-dialog-heading">
            <ModalTitle>{title}</ModalTitle>
            {description !== undefined ? <ModalDescription>{description}</ModalDescription> : null}
          </div>
          {closeLabel !== null ? <ModalCloseButton label={closeLabel} /> : null}
        </ModalHeader>
        {children !== undefined ? <ModalBody>{children}</ModalBody> : null}
        {footer !== undefined ? <ModalFooter>{footer}</ModalFooter> : null}
      </ModalContent>
    </ModalRoot>
  );
}

/**
 * A dialog for a task, such as a short form, on a scrim. Focus starts in the first field, is
 * trapped and returns to the trigger; Escape and the scrim close it. Modals open from modals and
 * menus inside modals close one at a time.
 *
 * @example
 * <Modal title="Invite team member" trigger={<Button>Invite</Button>} footer={…}>
 *   <Field label="Work email"><TextField type="email" /></Field>
 * </Modal>
 */
export const Modal: typeof ModalComposed & {
  Root: typeof ModalRoot;
  Trigger: typeof ModalTrigger;
  Content: typeof ModalContent;
  Header: typeof ModalHeader;
  Title: typeof ModalTitle;
  Description: typeof ModalDescription;
  Body: typeof ModalBody;
  Footer: typeof ModalFooter;
  Close: typeof ModalClose;
  CloseButton: typeof ModalCloseButton;
} = Object.assign(ModalComposed, {
  Root: ModalRoot,
  Trigger: ModalTrigger,
  Content: ModalContent,
  Header: ModalHeader,
  Title: ModalTitle,
  Description: ModalDescription,
  Body: ModalBody,
  Footer: ModalFooter,
  Close: ModalClose,
  CloseButton: ModalCloseButton,
});
