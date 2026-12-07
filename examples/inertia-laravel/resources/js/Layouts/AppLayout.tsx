import { Link } from "@inertiajs/react";
import { Breadcrumbs, Sidebar, ToastProvider, Tooltip, Topbar } from "@tesseraui/react";
import type { ReactNode } from "react";

export function AppLayout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Tooltip.Provider>
      <ToastProvider>
        <Sidebar.Provider>
          <Sidebar.Root aria-label="Main">
            <Sidebar.Content>
              <Sidebar.Section>
                <Sidebar.Item asChild active>
                  <Link href="/orders">Orders</Link>
                </Sidebar.Item>
              </Sidebar.Section>
            </Sidebar.Content>
          </Sidebar.Root>
          <Sidebar.Inset>
            <Topbar>
              <Sidebar.Trigger />
              <Breadcrumbs items={[{ label: "Northwind" }, { label: title }]} />
            </Topbar>
            <main style={{ padding: "var(--ts-space-6)" }}>{children}</main>
          </Sidebar.Inset>
        </Sidebar.Provider>
      </ToastProvider>
    </Tooltip.Provider>
  );
}
