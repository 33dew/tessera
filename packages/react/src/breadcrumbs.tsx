"use client";

import { Slot } from "@tesseraui/core";
import type {
  AnchorHTMLAttributes,
  HTMLAttributes,
  LiHTMLAttributes,
  MouseEvent,
  ReactElement,
  ReactNode,
  Ref,
} from "react";
import { cx } from "./internal/cx.ts";
import { Icon } from "./internal/icons.tsx";
import { Menu } from "./menu.tsx";

export interface BreadcrumbsRootProps extends HTMLAttributes<HTMLElement> {
  /** Name of the `nav` landmark. Defaults to “Breadcrumb”. */
  "aria-label"?: string;
  ref?: Ref<HTMLElement>;
}

/** The `nav` landmark with an ordered list of levels. */
function BreadcrumbsRoot({
  "aria-label": ariaLabel = "Breadcrumb",
  className,
  children,
  ...props
}: BreadcrumbsRootProps): ReactElement {
  return (
    <nav aria-label={ariaLabel} className={cx("ts-breadcrumbs", className)} {...props}>
      <ol className="ts-breadcrumbs-list">{children}</ol>
    </nav>
  );
}

export interface BreadcrumbsItemProps extends LiHTMLAttributes<HTMLLIElement> {
  ref?: Ref<HTMLLIElement>;
}

/** One level. */
function BreadcrumbsItem({ className, ...props }: BreadcrumbsItemProps): ReactElement {
  return <li className={cx("ts-breadcrumbs-item", className)} {...props} />;
}

export interface BreadcrumbsLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  /** The current page: rendered as emphasised text with `aria-current="page"`. */
  current?: boolean;
  /** Render the child element, such as a router's `Link`, instead of an `<a>`. */
  asChild?: boolean;
  ref?: Ref<HTMLAnchorElement>;
}

/** A link to a level, or the current page. */
function BreadcrumbsLink({
  current = false,
  asChild = false,
  className,
  ...props
}: BreadcrumbsLinkProps): ReactElement {
  const Component = asChild ? Slot : "a";
  return (
    <Component
      aria-current={current ? "page" : undefined}
      className={cx("ts-breadcrumbs-link", className)}
      data-current={current ? "" : undefined}
      {...props}
    />
  );
}

/** The “/” between levels, hidden from assistive technology. */
function BreadcrumbsSeparator({
  className,
  children = "/",
  ...props
}: BreadcrumbsItemProps): ReactElement {
  return (
    <li aria-hidden="true" className={cx("ts-breadcrumbs-separator", className)} {...props}>
      {children}
    </li>
  );
}

/** One level of the composed `Breadcrumbs`. */
export interface BreadcrumbItem {
  label: ReactNode;
  /** Text for the menu of collapsed levels when `label` is not plain text. */
  textValue?: string;
  href?: string;
  icon?: ReactNode;
}

export interface BreadcrumbsProps extends Omit<BreadcrumbsRootProps, "children"> {
  /** Levels from the root to the current page. The last one is the current page. */
  items: BreadcrumbItem[];
  /** Above this many levels the middle collapses into “…”. Defaults to 4. */
  maxItems?: number;
  /** Levels kept before the “…”. Defaults to 1. */
  itemsBefore?: number;
  /** Levels kept after the “…”, the current page included. Defaults to 2. */
  itemsAfter?: number;
  /** Renders a level's link, for example with a router's `Link`. */
  renderLink?: (item: BreadcrumbItem, props: BreadcrumbsLinkProps) => ReactElement;
  /** Called when a level is chosen, from a link or from the menu of collapsed levels. */
  onNavigate?: (item: BreadcrumbItem, event: MouseEvent | Event) => void;
  /** Accessible name of the “…” button. */
  collapsedLabel?: (count: number) => string;
}

function BreadcrumbsComposed({
  items,
  maxItems = 4,
  itemsBefore = 1,
  itemsAfter = 2,
  renderLink,
  onNavigate,
  collapsedLabel = (count) => `Show ${count} hidden ${count === 1 ? "level" : "levels"}`,
  ...props
}: BreadcrumbsProps): ReactElement {
  const collapse = items.length > maxItems && itemsBefore + itemsAfter < items.length;
  const before = collapse ? items.slice(0, itemsBefore) : items;
  const hidden = collapse ? items.slice(itemsBefore, items.length - itemsAfter) : [];
  const after = collapse ? items.slice(items.length - itemsAfter) : [];
  const lastIndex = items.length - 1;

  const renderItem = (item: BreadcrumbItem, index: number) => {
    const current = index === lastIndex;
    const linkProps: BreadcrumbsLinkProps = {
      href: current ? undefined : item.href,
      current,
      onClick: onNavigate
        ? (event) => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
            event.preventDefault();
            onNavigate(item, event);
          }
        : undefined,
      children: (
        <>
          {item.icon === undefined ? null : (
            <span aria-hidden="true" className="ts-breadcrumbs-icon">
              {item.icon}
            </span>
          )}
          {item.label}
        </>
      ),
    };
    return (
      <BreadcrumbsItemWithSeparator key={index} separator={index > 0}>
        {renderLink && !current ? renderLink(item, linkProps) : <BreadcrumbsLink {...linkProps} />}
      </BreadcrumbsItemWithSeparator>
    );
  };

  return (
    <BreadcrumbsRoot {...props}>
      {before.map((item, index) => renderItem(item, index))}
      {collapse ? (
        <BreadcrumbsItemWithSeparator separator>
          <Menu.Root>
            <Menu.Trigger
              className="ts-breadcrumbs-ellipsis"
              aria-label={collapsedLabel(hidden.length)}
            >
              <Icon name="moreHorizontal" />
            </Menu.Trigger>
            <Menu.Content align="start">
              {hidden.map((item, index) => (
                <Menu.Item
                  // biome-ignore lint/suspicious/noArrayIndexKey: levels keep their order
                  key={index}
                  icon={item.icon}
                  textValue={item.textValue}
                  onSelect={(event) => {
                    if (onNavigate) onNavigate(item, event);
                    else if (item.href !== undefined) window.location.assign(item.href);
                  }}
                >
                  {item.label}
                </Menu.Item>
              ))}
            </Menu.Content>
          </Menu.Root>
        </BreadcrumbsItemWithSeparator>
      ) : null}
      {after.map((item, index) => renderItem(item, items.length - itemsAfter + index))}
    </BreadcrumbsRoot>
  );
}

function BreadcrumbsItemWithSeparator({
  separator,
  children,
}: {
  separator: boolean;
  children: ReactNode;
}): ReactElement {
  return (
    <>
      {separator ? <BreadcrumbsSeparator /> : null}
      <BreadcrumbsItem>{children}</BreadcrumbsItem>
    </>
  );
}

/**
 * Where the current page sits in the hierarchy. Over `maxItems` levels the middle collapses into a
 * “…” menu; the current page gets `aria-current="page"`. Links work with any router through
 * `renderLink` or `Breadcrumbs.Link asChild`.
 *
 * @example
 * <Breadcrumbs items={[{ label: "Orders", href: "/orders" }, { label: "#10492" }]} />
 */
export const Breadcrumbs: typeof BreadcrumbsComposed & {
  Root: typeof BreadcrumbsRoot;
  Item: typeof BreadcrumbsItem;
  Link: typeof BreadcrumbsLink;
  Separator: typeof BreadcrumbsSeparator;
} = Object.assign(BreadcrumbsComposed, {
  Root: BreadcrumbsRoot,
  Item: BreadcrumbsItem,
  Link: BreadcrumbsLink,
  Separator: BreadcrumbsSeparator,
});
