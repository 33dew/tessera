import {
  Breadcrumbs,
  Button,
  IconButton,
  Menu,
  SearchField,
  Sidebar,
  type SidebarProviderProps,
  Topbar,
} from "@tesseraui/react";
import type { ReactElement } from "react";
import { Icon } from "../components/Icon.tsx";

function UserMenu(): ReactElement {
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
        <Menu.Label>maja@northwind.io · Admin</Menu.Label>
        <Menu.Item icon={<Icon name="user" />}>Profile</Menu.Item>
        <Menu.Item icon={<Icon name="moon" />} shortcut="⌘⇧L">
          Dark theme
        </Menu.Item>
        <Menu.Item icon={<Icon name="key" />} shortcut="?">
          Keyboard shortcuts
        </Menu.Item>
        <Menu.Separator />
        <Menu.Item icon={<Icon name="logout" />}>Sign out</Menu.Item>
      </Menu.Content>
    </Menu.Root>
  );
}

export function AppSidebar(): ReactElement {
  return (
    <Sidebar.Root>
      <Sidebar.Header>
        <Menu.Root>
          <Menu.Trigger className="ts-sidebar-item nv-workspace">
            <span aria-hidden="true" className="nv-workspace-logo">
              NW
            </span>
            <span className="ts-sidebar-label">Northwind Ltd.</span>
            <Icon name="chevron-down" className="ts-sidebar-chevron nv-workspace-chevron" />
          </Menu.Trigger>
          <Menu.Content align="start">
            <Menu.Item>Northwind Ltd.</Menu.Item>
            <Menu.Item>Contoso GmbH</Menu.Item>
          </Menu.Content>
        </Menu.Root>
      </Sidebar.Header>
      <Sidebar.Content>
        <Sidebar.Section>
          <Sidebar.Item href="#/app" icon={<Icon name="home" />}>
            Dashboard
          </Sidebar.Item>
          <Sidebar.Submenu label="Orders" icon={<Icon name="box" />} active defaultOpen>
            <Sidebar.Item href="#/app" badge="1,284">
              All orders
            </Sidebar.Item>
            <Sidebar.Item href="#/app" active badge="12">
              Returns
            </Sidebar.Item>
            <Sidebar.Item href="#/app">Drafts</Sidebar.Item>
          </Sidebar.Submenu>
          <Sidebar.Item href="#/app" icon={<Icon name="users" />} shortcut="G C">
            Customers
          </Sidebar.Item>
          <Sidebar.Item href="#/app" icon={<Icon name="receipt" />} badge="3" badgeVariant="danger">
            Invoices
          </Sidebar.Item>
          <Sidebar.Submenu label="Products" icon={<Icon name="tag" />}>
            <Sidebar.Item href="#/app">Catalogue</Sidebar.Item>
            <Sidebar.Item href="#/app">Price lists</Sidebar.Item>
          </Sidebar.Submenu>
        </Sidebar.Section>
        <Sidebar.Section label="Reports">
          <Sidebar.Item href="#/app" icon={<Icon name="chart" />} shortcut="G R">
            Revenue
          </Sidebar.Item>
          <Sidebar.Item href="#/app" icon={<Icon name="export" />}>
            Exports
          </Sidebar.Item>
        </Sidebar.Section>
        <Sidebar.Section label="Workspace">
          <Sidebar.Item href="#/app" icon={<Icon name="settings" />}>
            Settings
          </Sidebar.Item>
        </Sidebar.Section>
      </Sidebar.Content>
      <Sidebar.Footer>
        <ul className="ts-sidebar-list">
          <Sidebar.Item href="#/navigation" icon={<Icon name="help" />}>
            Help and docs
          </Sidebar.Item>
        </ul>
        <UserMenu />
      </Sidebar.Footer>
    </Sidebar.Root>
  );
}

export function AppTopbar(): ReactElement {
  return (
    <Topbar>
      <Sidebar.Trigger />
      <Breadcrumbs
        items={[
          { label: "Orders", href: "#/app" },
          { label: "Returns", href: "#/app" },
          { label: <span className="pg-mono">RMA-2291</span>, textValue: "RMA-2291" },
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
      <IconButton aria-label="Help" variant="ghost" tooltip className="nv-hide-narrow">
        <Icon name="help" />
      </IconButton>
      <Button variant="primary" startIcon={<Icon name="plus" />} className="nv-hide-narrow">
        New return
      </Button>
    </Topbar>
  );
}

function Placeholder(): ReactElement {
  return (
    <main className="nv-app-main" aria-label="Return RMA-2291">
      <h1 className="nv-app-title">Return RMA-2291</h1>
      <div className="nv-app-cards">
        <span />
        <span />
        <span />
      </div>
      <div className="nv-app-panel" />
    </main>
  );
}

/** The full app layout: Sidebar and Topbar around a page, used at every viewport width. */
export function AppShell(props: SidebarProviderProps): ReactElement {
  return (
    <Sidebar.Provider className="nv-app" {...props}>
      <AppSidebar />
      <Sidebar.Inset>
        <AppTopbar />
        <Placeholder />
      </Sidebar.Inset>
    </Sidebar.Provider>
  );
}
