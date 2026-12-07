import { ToastProvider, Tooltip } from "@tesseraui/react";
import { type ReactElement, useEffect, useState } from "react";
import { Segmented } from "./components/Segmented.tsx";
import { ActionsForms } from "./pages/ActionsForms.tsx";
import { AppShell } from "./pages/AppShell.tsx";
import { CommandPalettePage } from "./pages/CommandPalettePage.tsx";
import { DataDisplay } from "./pages/DataDisplay.tsx";
import { DataGridPage } from "./pages/DataGridPage.tsx";
import { DataGridProPage } from "./pages/DataGridProPage.tsx";
import { DatesPage } from "./pages/DatesPage.tsx";
import { AnalyticsDashboard } from "./pages/dashboards/AnalyticsDashboard.tsx";
import { OrdersDashboard } from "./pages/dashboards/OrdersDashboard.tsx";
import { SettingsDashboard } from "./pages/dashboards/SettingsDashboard.tsx";
import { Foundations } from "./pages/Foundations.tsx";
import { Navigation } from "./pages/Navigation.tsx";
import { Overlays } from "./pages/Overlays.tsx";
import { Primitives } from "./pages/Primitives.tsx";
import { SelectPage } from "./pages/SelectPage.tsx";
import { TreeViewPage } from "./pages/TreeViewPage.tsx";
import { type Settings, useApplySettings, useResolvedTheme } from "./settings.ts";

type Route =
  | "foundations"
  | "primitives"
  | "actions-forms"
  | "overlays"
  | "select"
  | "navigation"
  | "dates"
  | "data-display"
  | "data-grid"
  | "data-grid-pro"
  | "tree-view"
  | "command-palette"
  | "app"
  | "dashboard/orders"
  | "dashboard/analytics"
  | "dashboard/settings";

const fullScreen: Partial<Record<Route, () => ReactElement>> = {
  app: () => <AppShell />,
  "dashboard/orders": OrdersDashboard,
  "dashboard/analytics": AnalyticsDashboard,
  "dashboard/settings": SettingsDashboard,
};

const routes: readonly { route: Route; label: string }[] = [
  { route: "foundations", label: "Foundations" },
  { route: "primitives", label: "Primitives" },
  { route: "actions-forms", label: "Actions and forms" },
  { route: "overlays", label: "Overlays" },
  { route: "select", label: "Select" },
  { route: "navigation", label: "Navigation" },
  { route: "dates", label: "Dates" },
  { route: "data-display", label: "Data display" },
  { route: "data-grid", label: "DataGrid" },
  { route: "data-grid-pro", label: "DataGrid Pro" },
  { route: "tree-view", label: "TreeView" },
  { route: "command-palette", label: "CommandPalette" },
];

function routeFromHash(): Route {
  const hash = window.location.hash.slice(2);
  if (Object.hasOwn(fullScreen, hash)) return hash as Route;
  return routes.find((item) => item.route === hash)?.route ?? "foundations";
}

function useRoute(): Route {
  const [route, setRoute] = useState(routeFromHash);
  useEffect(() => {
    const onChange = () => setRoute(routeFromHash());
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return route;
}

export function App(): ReactElement {
  const route = useRoute();
  const [settings, setSettings] = useState<Settings>({
    theme: "system",
    density: "default",
    motion: "system",
  });
  useApplySettings(settings);
  const theme = useResolvedTheme(settings.theme);
  const update =
    <K extends keyof Settings>(key: K) =>
    (value: Settings[K]) =>
      setSettings((current) => ({ ...current, [key]: value }));

  const Screen = fullScreen[route];
  if (Screen) {
    return (
      <Tooltip.Provider>
        <ToastProvider>
          <Screen />
        </ToastProvider>
      </Tooltip.Provider>
    );
  }

  return (
    <Tooltip.Provider>
      <ToastProvider>
        <div className="pg-app">
          <header className="pg-topbar">
            <a className="pg-brand" href="#/">
              <svg width="20" height="20" viewBox="0 0 28 28" aria-hidden="true">
                <rect x="1" y="1" width="12" height="12" rx="3" fill="var(--ts-text)" />
                <rect x="15" y="1" width="12" height="12" rx="3" fill="var(--ts-border-strong)" />
                <rect x="1" y="15" width="12" height="12" rx="3" fill="var(--ts-border-strong)" />
                <rect x="15" y="15" width="12" height="12" rx="3" fill="var(--ts-accent)" />
              </svg>
              Tessera
            </a>
            <nav aria-label="Pages" className="pg-nav">
              {routes.map((item) => (
                <a
                  key={item.route}
                  href={`#/${item.route}`}
                  aria-current={route === item.route ? "page" : undefined}
                >
                  {item.label}
                </a>
              ))}
            </nav>
            <div className="pg-settings">
              <Segmented
                label="Theme"
                value={settings.theme}
                onValueChange={update("theme")}
                options={[
                  { value: "system", label: "System" },
                  { value: "light", label: "Light" },
                  { value: "dark", label: "Dark" },
                ]}
              />
              <Segmented
                label="Density"
                value={settings.density}
                onValueChange={update("density")}
                options={[
                  { value: "compact", label: "Compact" },
                  { value: "default", label: "Default" },
                  { value: "comfortable", label: "Comfortable" },
                ]}
              />
              <Segmented
                label="Motion"
                value={settings.motion}
                onValueChange={update("motion")}
                options={[
                  { value: "system", label: "System" },
                  { value: "reduce", label: "Reduced" },
                ]}
              />
            </div>
          </header>
          <main className="pg-main">
            {route === "foundations" ? (
              <Foundations theme={theme} />
            ) : route === "primitives" ? (
              <Primitives />
            ) : route === "actions-forms" ? (
              <ActionsForms />
            ) : route === "select" ? (
              <SelectPage />
            ) : route === "navigation" ? (
              <Navigation />
            ) : route === "dates" ? (
              <DatesPage />
            ) : route === "data-display" ? (
              <DataDisplay />
            ) : route === "data-grid" ? (
              <DataGridPage />
            ) : route === "data-grid-pro" ? (
              <DataGridProPage />
            ) : route === "tree-view" ? (
              <TreeViewPage />
            ) : route === "command-palette" ? (
              <CommandPalettePage />
            ) : (
              <Overlays />
            )}
          </main>
        </div>
      </ToastProvider>
    </Tooltip.Provider>
  );
}
