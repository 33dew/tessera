import {
  Breadcrumbs,
  Button,
  IconButton,
  Menu,
  SearchField,
  Sidebar,
  Topbar,
} from "@tesseraui/react";
import { type ReactElement, type ReactNode, useEffect, useState } from "react";
import { Icon } from "../../components/Icon.tsx";
import "../navigation.css";
import "./dashboards.css";

export type DashboardRoute = "orders" | "analytics" | "settings";

type ThemeChoice = "system" | "light" | "dark";

function ThemeMenu(): ReactElement {
  const [initial] = useState(() => document.documentElement.getAttribute("data-theme"));
  const [theme, setTheme] = useState<ThemeChoice>(
    initial === "light" || initial === "dark" ? initial : "system",
  );
  useEffect(() => {
    const root = document.documentElement;
    if (theme === "system") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", theme);
  }, [theme]);
  useEffect(
    () => () => {
      if (initial === null) document.documentElement.removeAttribute("data-theme");
      else document.documentElement.setAttribute("data-theme", initial);
    },
    [initial],
  );
  return (
    <Menu.Root>
      <Menu.Trigger className="ts-sidebar-item nv-user">
        <span aria-hidden="true" className="nv-avatar">
          MK
        </span>
        <span className="nv-user-text ts-sidebar-rail-hidden">
          <span className="nv-user-name">Maja Kowalczyk</span>
          <span className="nv-user-mail">maja@northwind.io</span>
        </span>
      </Menu.Trigger>
      <Menu.Content side="top" align="start">
        <Menu.Label>Theme</Menu.Label>
        <Menu.RadioGroup value={theme} onValueChange={(value) => setTheme(value as ThemeChoice)}>
          <Menu.RadioItem value="system">System</Menu.RadioItem>
          <Menu.RadioItem value="light">Light</Menu.RadioItem>
          <Menu.RadioItem value="dark">Dark</Menu.RadioItem>
        </Menu.RadioGroup>
        <Menu.Separator />
        <Menu.Item icon={<Icon name="logout" />}>Sign out</Menu.Item>
      </Menu.Content>
    </Menu.Root>
  );
}

function DashboardSidebar({ route }: { route: DashboardRoute }): ReactElement {
  return (
    <Sidebar.Root aria-label="Main">
      <Sidebar.Header>
        <span className="ts-sidebar-item nv-workspace">
          <span aria-hidden="true" className="nv-workspace-logo">
            NW
          </span>
          <span className="ts-sidebar-label">Northwind Ltd.</span>
        </span>
      </Sidebar.Header>
      <Sidebar.Content>
        <Sidebar.Section>
          <Sidebar.Item
            href="#/dashboard/orders"
            icon={<Icon name="box" />}
            badge="132"
            active={route === "orders"}
            shortcut="G O"
          >
            Orders
          </Sidebar.Item>
          <Sidebar.Item href="#/dashboard/orders" icon={<Icon name="users" />}>
            Customers
          </Sidebar.Item>
          <Sidebar.Item
            href="#/dashboard/orders"
            icon={<Icon name="receipt" />}
            badge="3"
            badgeVariant="danger"
          >
            Invoices
          </Sidebar.Item>
        </Sidebar.Section>
        <Sidebar.Section label="Reports">
          <Sidebar.Item
            href="#/dashboard/analytics"
            icon={<Icon name="chart" />}
            active={route === "analytics"}
            shortcut="G R"
          >
            Analytics
          </Sidebar.Item>
          <Sidebar.Item href="#/dashboard/analytics" icon={<Icon name="export" />}>
            Exports
          </Sidebar.Item>
        </Sidebar.Section>
        <Sidebar.Section label="Workspace">
          <Sidebar.Item
            href="#/dashboard/settings"
            icon={<Icon name="settings" />}
            active={route === "settings"}
          >
            Settings
          </Sidebar.Item>
        </Sidebar.Section>
      </Sidebar.Content>
      <Sidebar.Footer>
        <ul className="ts-sidebar-list">
          <Sidebar.Item href="#/foundations" icon={<Icon name="help" />}>
            Playground
          </Sidebar.Item>
        </ul>
        <ThemeMenu />
      </Sidebar.Footer>
    </Sidebar.Root>
  );
}

const titles: Record<DashboardRoute, string> = {
  orders: "Orders",
  analytics: "Analytics",
  settings: "Settings",
};

export interface DashboardShellProps {
  route: DashboardRoute;
  actions?: ReactNode;
  children: ReactNode;
}

/** Sidebar, Topbar and a main area shared by the example dashboards. */
export function DashboardShell({ route, actions, children }: DashboardShellProps): ReactElement {
  return (
    <Sidebar.Provider className="nv-app">
      <DashboardSidebar route={route} />
      <Sidebar.Inset>
        <Topbar>
          <Sidebar.Trigger />
          <Breadcrumbs
            items={[
              { label: "Northwind Ltd.", href: "#/dashboard/orders" },
              { label: titles[route] },
            ]}
          />
          <Topbar.Spacer />
          <SearchField
            aria-label="Search"
            placeholder="Search…"
            shortcut="mod+k"
            className="nv-topbar-search"
          />
          <IconButton aria-label="Notifications, 3 unread" variant="ghost" tooltip="Notifications">
            <Icon name="bell" />
          </IconButton>
          {actions}
        </Topbar>
        <main className="db-main">{children}</main>
      </Sidebar.Inset>
    </Sidebar.Provider>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description: ReactNode;
  actions?: ReactNode;
}): ReactElement {
  return (
    <div className="db-header">
      <div className="db-header-text">
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {actions ? <div className="db-header-actions">{actions}</div> : null}
    </div>
  );
}

export function NewOrderButton(): ReactElement {
  return (
    <Button variant="primary" startIcon={<Icon name="plus" />} className="nv-hide-narrow">
      New order
    </Button>
  );
}
