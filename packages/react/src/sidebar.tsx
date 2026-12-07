"use client";

import { Slot, useControllableState, useId, VisuallyHidden } from "@tesseraui/core";
import {
  type AnchorHTMLAttributes,
  type ButtonHTMLAttributes,
  cloneElement,
  createContext,
  type HTMLAttributes,
  isValidElement,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  useContext,
  useMemo,
  useState,
} from "react";
import { Drawer } from "./drawer.tsx";
import { cx, flag } from "./internal/cx.ts";
import { Icon } from "./internal/icons.tsx";
import { belowBreakpoint, useMediaQuery } from "./internal/use-media-query.ts";
import { Tooltip } from "./tooltip.tsx";

type SidebarMode = "expanded" | "rail" | "drawer";

interface SidebarContextValue {
  mode: SidebarMode;
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
  sidebarId: string;
}

const SidebarContext = createContext<SidebarContextValue | null>(null);

function useSidebar(part: string): SidebarContextValue {
  const context = useContext(SidebarContext);
  if (context === null) throw new Error(`Sidebar.${part} must be rendered inside Sidebar.Provider`);
  return context;
}

/** The sidebar's layout state, for custom triggers and layouts. */
export function useSidebarState(): Pick<
  SidebarContextValue,
  "mode" | "collapsed" | "setCollapsed" | "mobileOpen" | "setMobileOpen"
> {
  const { mode, collapsed, setCollapsed, mobileOpen, setMobileOpen } =
    useSidebar("useSidebarState");
  return { mode, collapsed, setCollapsed, mobileOpen, setMobileOpen };
}

export interface SidebarProviderProps extends HTMLAttributes<HTMLDivElement> {
  /** Controlled rail state on wide screens. */
  collapsed?: boolean;
  /** Initial rail state. When omitted the sidebar is a rail below the `lg` breakpoint. */
  defaultCollapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  /** Controlled open state of the drawer on narrow screens. */
  mobileOpen?: boolean;
  defaultMobileOpen?: boolean;
  onMobileOpenChange?: (open: boolean) => void;
  ref?: Ref<HTMLDivElement>;
}

/**
 * The app shell: lays out `Sidebar.Root` next to `Sidebar.Inset` and holds their state, so a
 * `Sidebar.Trigger` in the `Topbar` can collapse the sidebar or open it as a drawer on mobile.
 */
function SidebarProvider({
  collapsed: collapsedProp,
  defaultCollapsed,
  onCollapsedChange,
  mobileOpen: mobileOpenProp,
  defaultMobileOpen = false,
  onMobileOpenChange,
  className,
  ...props
}: SidebarProviderProps): ReactElement {
  const [queries] = useState(() => ({
    narrow: belowBreakpoint("--ts-bp-md", "768px"),
    medium: belowBreakpoint("--ts-bp-lg", "1024px"),
  }));
  const narrow = useMediaQuery(queries.narrow);
  const medium = useMediaQuery(queries.medium);
  const [preference, setPreference] = useControllableState<boolean | null>({
    value: collapsedProp,
    defaultValue: defaultCollapsed ?? null,
    onChange: (next) => {
      if (next !== null) onCollapsedChange?.(next);
    },
  });
  const [mobileOpen, setMobileOpen] = useControllableState({
    value: mobileOpenProp,
    defaultValue: defaultMobileOpen,
    onChange: onMobileOpenChange,
  });
  const collapsed = preference ?? medium;
  const mode: SidebarMode = narrow ? "drawer" : collapsed ? "rail" : "expanded";
  const sidebarId = useId(undefined, "ts-sidebar");
  const context = useMemo<SidebarContextValue>(
    () => ({
      mode,
      collapsed,
      setCollapsed: setPreference,
      mobileOpen,
      setMobileOpen,
      sidebarId,
    }),
    [mode, collapsed, setPreference, mobileOpen, setMobileOpen, sidebarId],
  );
  return (
    <SidebarContext.Provider value={context}>
      <div className={cx("ts-app-shell", className)} data-sidebar={mode} {...props} />
    </SidebarContext.Provider>
  );
}

export interface SidebarRootProps extends HTMLAttributes<HTMLElement> {
  /** Name of the `nav` landmark. Defaults to “Main”. */
  "aria-label"?: string;
  /** Title of the drawer on narrow screens, read by screen readers. */
  drawerTitle?: string;
  ref?: Ref<HTMLElement>;
}

/** The navigation landmark: a 248px column, a 56px icon rail, or a drawer on narrow screens. */
function SidebarRoot({
  "aria-label": ariaLabel = "Main",
  drawerTitle = "Navigation",
  className,
  children,
  ...props
}: SidebarRootProps): ReactElement {
  const context = useSidebar("Root");
  const nav = (
    <nav
      id={context.sidebarId}
      aria-label={ariaLabel}
      className={cx("ts-sidebar", className)}
      data-mode={context.mode}
      {...props}
    >
      {children}
    </nav>
  );
  if (context.mode !== "drawer") return nav;
  return (
    <Drawer.Root open={context.mobileOpen} onOpenChange={context.setMobileOpen}>
      <Drawer.Content side="left" size="sm" sheet="never" className="ts-sidebar-drawer">
        <VisuallyHidden>
          <Drawer.Title>{drawerTitle}</Drawer.Title>
        </VisuallyHidden>
        {nav}
      </Drawer.Content>
    </Drawer.Root>
  );
}

export interface SidebarSectionProps extends HTMLAttributes<HTMLDivElement> {
  /** Heading of the section, such as “Reports”. Hidden in the rail. */
  label?: ReactNode;
  ref?: Ref<HTMLDivElement>;
}

/** The header slot at the top, such as a workspace switcher. */
function SidebarHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>): ReactElement {
  return <div className={cx("ts-sidebar-header", className)} {...props} />;
}

/** The scrolling middle with the sections. */
function SidebarContent({ className, ...props }: HTMLAttributes<HTMLDivElement>): ReactElement {
  return <div className={cx("ts-sidebar-content", className)} {...props} />;
}

/** The bottom slot, such as help links and the user menu. */
function SidebarFooter({ className, ...props }: HTMLAttributes<HTMLDivElement>): ReactElement {
  return <div className={cx("ts-sidebar-footer", className)} {...props} />;
}

/** A group of items with an optional heading. */
function SidebarSection({
  label,
  className,
  children,
  ...props
}: SidebarSectionProps): ReactElement {
  const context = useSidebar("Section");
  const labelId = useId(undefined, "ts-sidebar-section");
  const hasLabel = label !== undefined && label !== null;
  return (
    <div
      {...(hasLabel ? { role: "group", "aria-labelledby": labelId } : {})}
      className={cx("ts-sidebar-section", className)}
      {...props}
    >
      {hasLabel ? (
        context.mode === "rail" ? (
          <VisuallyHidden id={labelId}>{label}</VisuallyHidden>
        ) : (
          <div id={labelId} className="ts-sidebar-section-label">
            {label}
          </div>
        )
      ) : null}
      <ul className="ts-sidebar-list">{children}</ul>
    </div>
  );
}

const NestedContext = createContext(false);

export interface SidebarItemProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  /** Leading icon; the only thing visible in the rail. */
  icon?: ReactNode;
  /** The page this item links to is open: `aria-current="page"`, fill and an accent marker. */
  active?: boolean;
  /** A count after the label, such as unread items. */
  badge?: ReactNode;
  /** Shows the badge in the danger colour. */
  badgeVariant?: "default" | "danger";
  /** A shortcut shown in the rail tooltip, such as `G O`. */
  shortcut?: ReactNode;
  /** Render the child element, such as a router's `Link`, instead of an `<a>`. */
  asChild?: boolean;
  ref?: Ref<HTMLAnchorElement>;
}

function ItemBody({
  icon,
  label,
  badge,
  badgeVariant,
  trailing,
}: {
  icon: ReactNode;
  label: ReactNode;
  badge: ReactNode;
  badgeVariant: "default" | "danger";
  trailing?: ReactNode;
}): ReactElement {
  return (
    <>
      {icon === undefined ? null : (
        <span aria-hidden="true" className="ts-sidebar-icon">
          {icon}
        </span>
      )}
      <span className="ts-sidebar-label">{label}</span>
      {badge === undefined || badge === null ? null : (
        <span className="ts-sidebar-badge" data-variant={badgeVariant}>
          {badge}
        </span>
      )}
      {trailing}
    </>
  );
}

/** A link. In the rail it shows only its icon; the label stays as visually hidden text and in a tooltip. */
function SidebarItem({
  icon,
  active = false,
  badge,
  badgeVariant = "default",
  shortcut,
  asChild = false,
  className,
  children,
  onClick,
  ...props
}: SidebarItemProps): ReactElement {
  const context = useSidebar("Item");
  const nested = useContext(NestedContext);
  const rail = context.mode === "rail" && !nested;
  const child = asChild && isValidElement<{ children?: ReactNode }>(children) ? children : null;
  const label = child ? child.props.children : children;
  const body = <ItemBody icon={icon} label={label} badge={badge} badgeVariant={badgeVariant} />;
  const linkProps = {
    "aria-current": active ? ("page" as const) : undefined,
    className: cx("ts-sidebar-item", className),
    "data-active": flag(active),
    "data-nested": flag(nested),
    ...props,
    onClick: (event: MouseEvent<HTMLAnchorElement>) => {
      onClick?.(event);
      if (context.mode === "drawer" && !event.defaultPrevented) context.setMobileOpen(false);
    },
  };
  const link = child ? (
    <Slot {...linkProps}>{cloneElement(child, undefined, body)}</Slot>
  ) : (
    <a {...linkProps}>{body}</a>
  );
  return (
    <li className="ts-sidebar-list-item">
      {rail ? (
        <Tooltip content={label} shortcut={shortcut} side="right">
          {link}
        </Tooltip>
      ) : (
        link
      )}
    </li>
  );
}

export interface SidebarSubmenuProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  label: ReactNode;
  icon?: ReactNode;
  badge?: ReactNode;
  /** Controlled open state. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Marks the group as holding the active page, for the rail. */
  active?: boolean;
  /** The nested `Sidebar.Item`s. */
  children?: ReactNode;
}

/**
 * An item that expands to nested items. In the rail, choosing it expands the sidebar and opens it.
 */
function SidebarSubmenu({
  label,
  icon,
  badge,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  active = false,
  className,
  children,
  onClick,
  ...props
}: SidebarSubmenuProps): ReactElement {
  const context = useSidebar("Submenu");
  const [open, setOpen] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });
  const listId = useId(undefined, "ts-sidebar-submenu");
  const rail = context.mode === "rail";
  const expanded = open && !rail;
  const button = (
    <button
      type="button"
      aria-expanded={expanded}
      aria-controls={expanded ? listId : undefined}
      className={cx("ts-sidebar-item", "ts-sidebar-submenu-trigger", className)}
      data-active={flag(active && !expanded)}
      data-state={expanded ? "open" : "closed"}
      {...props}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        if (rail) {
          context.setCollapsed(false);
          setOpen(true);
        } else setOpen(!open);
      }}
    >
      <ItemBody
        icon={icon}
        label={label}
        badge={badge}
        badgeVariant="default"
        trailing={<Icon name="chevronDown" className="ts-icon ts-sidebar-chevron" />}
      />
    </button>
  );
  return (
    <li className="ts-sidebar-list-item">
      {rail ? (
        <Tooltip content={label} side="right">
          {button}
        </Tooltip>
      ) : (
        button
      )}
      {expanded ? (
        <NestedContext.Provider value={true}>
          <ul id={listId} className="ts-sidebar-list ts-sidebar-nested">
            {children}
          </ul>
        </NestedContext.Provider>
      ) : null}
    </li>
  );
}

export interface SidebarTriggerProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Accessible names for each state. */
  labels?: { collapse: string; expand: string; open: string };
  ref?: Ref<HTMLButtonElement>;
}

/** Collapses the sidebar into the rail and back, or opens the drawer on narrow screens. */
function SidebarTrigger({
  labels = {
    collapse: "Collapse sidebar",
    expand: "Expand sidebar",
    open: "Open navigation",
  },
  className,
  onClick,
  children,
  ...props
}: SidebarTriggerProps): ReactElement {
  const context = useSidebar("Trigger");
  const drawer = context.mode === "drawer";
  const label = drawer ? labels.open : context.collapsed ? labels.expand : labels.collapse;
  return (
    <button
      type="button"
      aria-label={label}
      aria-expanded={drawer ? context.mobileOpen : !context.collapsed}
      aria-controls={drawer && !context.mobileOpen ? undefined : context.sidebarId}
      className={cx("ts-sidebar-trigger", className)}
      data-mode={context.mode}
      {...props}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        if (drawer) context.setMobileOpen(!context.mobileOpen);
        else context.setCollapsed(!context.collapsed);
      }}
    >
      {children ?? <Icon name={drawer ? "menu" : "panelLeft"} />}
    </button>
  );
}

/** The main column next to the sidebar: the topbar and the page. */
function SidebarInset({ className, ...props }: HTMLAttributes<HTMLDivElement>): ReactElement {
  return <div className={cx("ts-app-inset", className)} {...props} />;
}

/**
 * The app's main navigation: sections, nested items, counts, an active item marked without relying
 * on colour, a user menu at the bottom, a 56px icon rail with tooltips and a drawer on mobile.
 * Items take `asChild`, so they work with any router.
 *
 * @example
 * <Sidebar.Provider>
 *   <Sidebar.Root>
 *     <Sidebar.Content>
 *       <Sidebar.Section>
 *         <Sidebar.Item href="/" icon={<HomeIcon />} active>Dashboard</Sidebar.Item>
 *       </Sidebar.Section>
 *     </Sidebar.Content>
 *   </Sidebar.Root>
 *   <Sidebar.Inset>
 *     <Topbar><Sidebar.Trigger /></Topbar>
 *   </Sidebar.Inset>
 * </Sidebar.Provider>
 */
export const Sidebar: {
  Provider: typeof SidebarProvider;
  Root: typeof SidebarRoot;
  Header: typeof SidebarHeader;
  Content: typeof SidebarContent;
  Footer: typeof SidebarFooter;
  Section: typeof SidebarSection;
  Item: typeof SidebarItem;
  Submenu: typeof SidebarSubmenu;
  Trigger: typeof SidebarTrigger;
  Inset: typeof SidebarInset;
} = {
  Provider: SidebarProvider,
  Root: SidebarRoot,
  Header: SidebarHeader,
  Content: SidebarContent,
  Footer: SidebarFooter,
  Section: SidebarSection,
  Item: SidebarItem,
  Submenu: SidebarSubmenu,
  Trigger: SidebarTrigger,
  Inset: SidebarInset,
};

export interface TopbarProps extends HTMLAttributes<HTMLElement> {
  ref?: Ref<HTMLElement>;
}

/** The bar above the page: sidebar trigger, breadcrumbs, search and actions. A `banner` landmark. */
function TopbarRoot({ className, ...props }: TopbarProps): ReactElement {
  return <header className={cx("ts-topbar", className)} {...props} />;
}

/** Pushes the following items to the end of the bar. */
function TopbarSpacer(): ReactElement {
  return <span aria-hidden="true" className="ts-topbar-spacer" />;
}

/**
 * The app's top bar.
 *
 * @example
 * <Topbar>
 *   <Sidebar.Trigger />
 *   <Breadcrumbs items={crumbs} />
 *   <Topbar.Spacer />
 *   <SearchField aria-label="Search" shortcut="mod+k" />
 * </Topbar>
 */
export const Topbar: typeof TopbarRoot & { Spacer: typeof TopbarSpacer } = Object.assign(
  TopbarRoot,
  { Spacer: TopbarSpacer },
);
