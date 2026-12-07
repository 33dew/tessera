import type { RoleName, StatusName, ThemeName } from "@tesseraui/tokens";
import type { IconName } from "../components/Icon.tsx";

export const sections = [
  "Colour scales",
  "Semantic roles",
  "Data visualisation",
  "Typography",
  "Spacing",
  "Radius",
  "Elevation and layers",
  "Focus ring",
  "Motion",
  "Icon size grid",
  "Densities",
] as const;

export const stepRoles = [
  { span: 2, steps: "1–2", title: "Backgrounds", description: "App and subtle backgrounds" },
  {
    span: 3,
    steps: "3–5",
    title: "Component fills",
    description: "Rest, hover and selected states, soft badges",
  },
  {
    span: 3,
    steps: "6–8",
    title: "Borders",
    description: "Dividers, strong borders, hover outlines",
  },
  {
    span: 2,
    steps: "9–10",
    title: "Solids",
    description: "9 control border and solid fill, 10 hover",
  },
  { span: 2, steps: "11–12", title: "Text", description: "11 muted / accent text, 12 primary" },
] as const;

export const roleUses: Partial<Record<RoleName, string>> = {
  bg: "App canvas behind cards",
  surface: "Cards, tables, inputs",
  "surface-raised": "Popovers, menus, modals",
  "surface-sunken": "Table headers, wells, code",
  border: "Card and row dividers",
  "border-strong": "Secondary buttons, emphasis",
  "border-control": "Input, checkbox borders (3:1)",
  "border-hover": "Control border on hover",
  fill: "Secondary buttons, selected segments",
  "fill-hover": "Hover and pressed on fills",
  text: "Primary text",
  "text-muted": "Labels, hints, placeholders",
  "text-faint": "Disabled and decorative only",
  accent: "Primary actions, selection",
  "accent-hover": "Hover on accent fills",
  "on-accent": "Text and icons on accent",
  "accent-soft": "Selected rows, active nav",
  "accent-text": "Links, accent text on surface",
  focus: "Focus ring outline",
  "danger-hover": "Hover on danger buttons",
};

export const statusRows: readonly {
  key: StatusName;
  label: string;
  badge: string;
  icon: IconName;
  subject: string;
  detail: string;
}[] = [
  {
    key: "success",
    label: "Success",
    badge: "Deployed",
    icon: "check",
    subject: "api-gateway v2.14.0",
    detail: "deployed to production · 2 min ago",
  },
  {
    key: "warning",
    label: "Warning",
    badge: "Overdue",
    icon: "alert",
    subject: "INV-2026-0388",
    detail: "payment 3 days overdue · € 4,120.00",
  },
  {
    key: "danger",
    label: "Danger",
    badge: "Failed",
    icon: "x-circle",
    subject: "Build #4821",
    detail: "failed at step test:e2e",
  },
  {
    key: "info",
    label: "Info",
    badge: "Scheduled",
    icon: "info",
    subject: "Maintenance window",
    detail: "Sun 13 Dec, 03:00–04:00 CET",
  },
  {
    key: "neutral",
    label: "Neutral",
    badge: "Draft",
    icon: "minus-circle",
    subject: "Order #10492",
    detail: "not yet submitted by Ola Nowak",
  },
];

export const typeSamples = {
  "3xl": { sample: "€ 1,284,930.00", use: "Hero numbers on KPI pages" },
  "2xl": { sample: "Revenue this quarter", use: "Stat card values, empty-state titles" },
  xl: { sample: "Orders", use: "Page titles" },
  lg: { sample: "Billing details", use: "Modal and drawer titles, section headings" },
  md: { sample: "Invoice INV-2026-0412 for Northwind Ltd.", use: "Card titles, emphasised body" },
  base: {
    sample: "Maja Kowalczyk approved the deployment to production.",
    use: "Body, controls (default density)",
  },
  sm: {
    sample: "Last synced 4 minutes ago · 1,204 rows · 3 filters applied",
    use: "Table cells, labels, compact controls",
  },
  xs: { sample: "Paid · Due 12 Dec 2026 · Net 30", use: "Hints, badges, captions, kbd" },
  "2xs": {
    sample: "Amount (EUR) · Customer · Status",
    use: "Table headers, overlines (sparingly)",
  },
} as const;

export const amounts = [
  { id: "INV-0412", value: "€ 12,480.00" },
  { id: "INV-0413", value: "€ 1,111.10" },
  { id: "INV-0414", value: "€ 9,804.55" },
  { id: "INV-0415", value: "€ 310.00" },
] as const;

export const spaceUses: Record<string, string> = {
  "0.5": "Icon to badge text, hairline gaps",
  "1": "Menu padding, chip internals",
  "1.5": "Label to control, icon to text",
  "2": "Button groups, inline items",
  "3": "Control padding-x, compact field gap",
  "4": "Card padding (compact), field gap",
  "5": "Card padding (default)",
  "6": "Card padding (comfortable), modal body",
  "8": "Between card groups",
  "10": "Page gutters on desktop",
  "12": "Between page sections",
  "16": "Empty states, page top margin",
};

export const radiusUses: Record<string, string> = {
  none: "Table cells, full-bleed bars",
  sm: "Checkbox, badge, kbd, menu item",
  md: "Buttons, inputs, selects, tabs",
  lg: "Cards, popovers, menus, toasts",
  xl: "Modals, drawers, command palette",
  full: "Avatars, switches, pills, chips",
};

export const elevations = [
  {
    level: "e0",
    title: "Flat",
    raised: false,
    radius: "lg",
    use: "Cards, tables and panels resting on the page.",
  },
  {
    level: "e1",
    title: "Raised",
    raised: true,
    radius: "lg",
    use: "Draggable cards, sticky table header, pinned columns.",
  },
  {
    level: "e2",
    title: "Floating",
    raised: true,
    radius: "lg",
    use: "Popovers, menus, tooltips, select and combobox lists.",
  },
  {
    level: "e3",
    title: "Overlay",
    raised: true,
    radius: "xl",
    use: "Modals, drawers, command palette, over a scrim.",
  },
] as const;

export const zIndexUses: Record<string, string> = {
  base: "Content",
  sticky: "Table header, pinned cols",
  nav: "Topbar, sidebar",
  popover: "Menus, popovers",
  overlay: "Scrim, modal, drawer",
  toast: "Toast stack",
  tooltip: "Tooltips",
};

export const breakpointUses: Record<string, string> = {
  base: "Phone, stacked",
  sm: "Large phone",
  md: "Tablet, rail nav",
  lg: "Sidebar expands",
  xl: "Wide grids",
};

export const motionUses: Record<string, string> = {
  fast: "Hover, press, toggle, checkbox, colour changes",
  base: "Popover, menu, tooltip, accordion, toast in",
  slow: "Modal, drawer, sheet, command palette",
};

export const iconUses: Record<string, string> = {
  xs: "Badges, chips, inline trend",
  sm: "Compact controls, grid actions",
  md: "Default controls, menus, nav",
  lg: "Comfortable controls, toolbars",
  xl: "Toasts, empty states, alerts",
};

export const gridIcons: readonly IconName[] = [
  "search",
  "filter",
  "chevron-down",
  "plus",
  "check",
  "calendar",
  "more",
  "user",
  "alert",
  "info",
];

export const densityUses: Record<string, string> = {
  "control-height": "Button, input, select, tabs, segmented, pagination",
  "control-padding-x": "Horizontal padding inside controls",
  "control-font": "Text size inside controls and table cells",
  "icon-size": "Leading and trailing icons in controls",
  "field-gap": "Vertical gap between form fields",
  "row-height": "Table, DataGrid and TreeView rows; leaves 4px around an inline-edit control",
  "cell-padding-x": "Table and DataGrid cell padding",
  "item-height": "Menu, listbox, combobox options, sidebar items",
  "check-size": "Checkbox and radio box; switch 24×14 / 28×16 / 36×20",
  "card-padding": "Card, popover and modal body padding",
  "label-font": "Field labels",
};

export const team = [
  { initials: "OK", name: "Ola Nowak", role: "Owner", last: "2m ago" },
  { initials: "JW", name: "Jonas Weber", role: "Admin", last: "1h ago" },
  { initials: "PS", name: "Priya Shah", role: "Viewer", last: "3d ago" },
] as const;

export const themeLabels: Record<ThemeName, string> = { light: "Light theme", dark: "Dark theme" };
