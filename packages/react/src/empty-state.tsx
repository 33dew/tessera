import type { HTMLAttributes, ReactElement, ReactNode, Ref } from "react";
import { cx } from "./internal/cx.ts";

export interface EmptyStateProps extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  /** A decorative icon in a tinted tile. */
  icon?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  /** Buttons: one primary action and at most one secondary. */
  actions?: ReactNode;
  /** A help link under the actions. */
  footer?: ReactNode;
  /** `md` for a page or card section, `sm` inside a table or a small card. */
  size?: "sm" | "md";
  /** Heading level of the title. Defaults to 3. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** Announce the title politely, for states that appear after a user action such as filtering. */
  live?: boolean;
  ref?: Ref<HTMLDivElement>;
}

/**
 * What to show when there is nothing yet, nothing matches or access is missing: an icon, a title
 * that says what happened, a description that says what to do, and the action that does it.
 *
 * @example
 * <EmptyState icon={<ReceiptIcon />} title="No invoices yet"
 *   description="Invoices you create or import from Stripe appear here."
 *   actions={<Button variant="primary">Create invoice</Button>} />
 */
export function EmptyState({
  icon,
  title,
  description,
  actions,
  footer,
  size = "md",
  headingLevel = 3,
  live = false,
  className,
  ...props
}: EmptyStateProps): ReactElement {
  const Heading = `h${headingLevel}` as const;
  return (
    <div className={cx("ts-empty-state", className)} data-size={size} {...props}>
      {icon === undefined ? null : (
        <span className="ts-empty-state-icon" aria-hidden="true">
          {icon}
        </span>
      )}
      <Heading className="ts-empty-state-title">
        {live ? <span role="status">{title}</span> : title}
      </Heading>
      {description === undefined ? null : (
        <p className="ts-empty-state-description">{description}</p>
      )}
      {actions === undefined ? null : <div className="ts-empty-state-actions">{actions}</div>}
      {footer === undefined ? null : <div className="ts-empty-state-footer">{footer}</div>}
    </div>
  );
}
