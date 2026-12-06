# Prompty do Claude Design

Najpierw wklej **Brief**, potem kolejne plansze po jednej. Duży system lepiej generować etapami niż jednym promptem.

## Brief (pierwsza wiadomość)

```
Design a complete, original component library called "Tessera": a free, open-source React UI kit for data-heavy apps (admin panels, dashboards, internal tools, SaaS back offices). It must look like its own product, not like Material UI, shadcn/ui or Ant Design.

Visual direction
- Calm, precise and information-dense. Built for people who work in it 8 hours a day.
- Neutral gray surfaces, one accent colour, crisp 1px borders, small radii (6px controls, 10px cards), restrained shadows used only for elevation.
- Typography: Inter for UI, JetBrains Mono for code, numbers in tables and keyboard hints. Tabular numerals in data.
- Status colours: success, warning, danger, info, neutral, each with a solid and a soft (tinted background) variant.
- Every component must exist in light AND dark theme, and in three densities: compact (28px controls), default (32px) and comfortable (40px).
- Accessible by default: visible focus ring (2px accent outline with offset), AA contrast, states never conveyed by colour alone.

Design tokens (show them on a Foundations board and use only these everywhere)
- Colour: 12-step gray scale and 12-step accent scale for each theme, plus semantic roles: bg, surface, surface-raised, surface-sunken, border, border-strong, text, text-muted, text-faint, accent, accent-hover, on-accent, accent-soft, success/warning/danger/info (solid + soft + text).
- Spacing: 4px base scale (2, 4, 6, 8, 12, 16, 20, 24, 32, 40, 48, 64).
- Radius: none, sm 4, md 6, lg 10, xl 14, full.
- Elevation: 0 flat, 1 raised, 2 floating (popovers, menus), 3 overlay (modals, drawers).
- Motion: 120ms for hover/press, 180ms for popovers, 240ms for modals and drawers, one standard easing; reduced-motion variant without movement.
- Type scale: 11, 12, 13, 14 (base), 16, 18, 22, 28, 36 with line heights and weights 400/500/600.

For every interactive component show all states side by side: default, hover, focus-visible, active/pressed, selected/checked, disabled, read-only, invalid (with error message), loading. Show sizes sm / md / lg where it makes sense, and the anatomy (named parts) of complex components.

Lay each board out as a documentation page: section title, one-line description, then the component variants on a light gray page background inside white cards (dark theme: dark surfaces). Use realistic product content (team members, invoices, deployments, orders), never lorem ipsum.

Full component inventory (the whole library you will design, board by board; keep it in mind from the start so the foundations fit every component):
1. Foundations: colours, typography, spacing, radii, elevation, focus ring, motion, densities, icon size grid.
2. Actions and forms: Button (primary, secondary, outline, ghost, danger, link; icon-only; loading), ButtonGroup, SplitButton, Field (label, hint, description, error, counter), TextField with prefix/suffix and clear, PasswordField, SearchField, Textarea, NumberField, Checkbox (tri-state), CheckboxGroup with select-all, RadioGroup, RadioCards, Switch, Slider (single, range, marks, vertical), PinInput, FileDrop with upload progress, ColorPicker, and an example "Create project" form.
3. Select and dates: Select, Combobox (filtering, multiple values as tags, free-form entry, async loading, empty state, long virtualized list), Calendar (day, month and year views), DatePicker, DateRangePicker with presets, TimeField, DateTimePicker.
4. Overlays and navigation: Popover, Tooltip, HoverCard, Menu (groups, shortcuts, checkbox and radio items, submenu, destructive item), ContextMenu, Modal, AlertDialog with typed confirmation, Drawer (side and bottom sheet), CommandPalette (⌘K), Toast stack with actions and undo, Tabs (underline, segmented, vertical), Accordion, Breadcrumbs, Pagination, Stepper, Sidebar (expanded and collapsed rail), Topbar.
5. Data display: Card (four elevations), Badge, Chip, Kbd, Avatar and AvatarGroup, Stat/KPI card with trend and sparkline, Meter with thresholds, Progress (determinate, indeterminate, steps), DescriptionList, Timeline, EmptyState, Skeleton, simple Table.
6. Flagship: DataGrid (toolbar, filters, multi-sort, column menu, resize and reorder, pinned columns, grouping with aggregates, expandable rows, inline editing with validation, range selection, virtualized footer, loading and empty states) and TreeView (checkboxes with indeterminate parents, lazy loading, drag-and-drop).
7. Example screens: Orders admin page, Settings page, mobile Dashboard, and a Theme builder with live preview.

Start with board 1, "Foundations": colour scales for both themes, semantic roles, typography, spacing, radii, elevation, focus ring, motion and the three densities compared on the same form. I will ask for the next boards one by one; each later prompt adds the detailed states and content for that board.
```

## Plansza 2: przyciski i formularze

```
Next board: "Actions and forms".
- Button: variants primary, secondary, outline, ghost, danger, link; sizes sm/md/lg; with leading and trailing icon; icon-only; loading with spinner; full width. ButtonGroup and SplitButton (button + dropdown arrow).
- Field anatomy: label, required marker, optional hint, description, input, error message, character counter.
- TextField with prefix/suffix (currency, units), clear button, PasswordField with reveal, SearchField with ⌘K hint, Textarea with auto-height and counter, NumberField with steppers and formatted value (1 250,00 zł).
- Checkbox (unchecked, checked, indeterminate), CheckboxGroup with select-all parent, RadioGroup vertical and horizontal, RadioCards (selectable plan cards with price), Switch with label and description.
- Slider: single, range, with marks and value tooltip, vertical.
- PinInput: 4 and 6 cells, filled, error, disabled.
- FileDrop: empty drop zone, dragging-over state, list of uploading files with progress, error and remove.
- ColorPicker: saturation area, hue strip, hex input, swatches.
- A complete example form "Create project" combining these fields, with inline validation errors and a sticky footer with Cancel / Create.
```

## Plansza 3: Select i daty

```
Next board: "Select and dates".
- Select (single) closed and open, with groups, descriptions, icons, disabled options and keyboard-highlighted option.
- Combobox: typing to filter with matched text highlighted, multiple values as removable tags with "+3" overflow, free-form entry ("Create 'bug'"), async loading state with spinner, empty state "No results", virtualized long list.
- Calendar: month view with today, selected day, disabled days, days outside month; month and year picker views.
- DatePicker: input with calendar popover, invalid typed date.
- DateRangePicker: two months side by side, range start / in-range / end styling, hover preview, presets column (Today, Last 7 days, Last 30 days, This month, Last quarter, Custom).
- TimeField and DateTimePicker with 24h and 12h formats.
- Show week starting on Monday and localized month names.
```

## Plansza 4: nakładki i nawigacja

```
Next board: "Overlays and navigation".
- Popover with arrow in several placements, Tooltip (text, with keyboard shortcut), HoverCard (user preview card).
- Menu: groups with labels, icons, keyboard shortcuts on the right, separators, checkbox items, radio items, submenu, destructive item. ContextMenu on a file row.
- Modal (form dialog), AlertDialog (destructive confirmation with typed confirmation "type the project name"), Drawer from right (details panel) and from bottom (mobile sheet with drag handle).
- CommandPalette (⌘K): search input, grouped results (Navigation, Actions, Recent), shortcuts, highlighted result, empty state, footer with key hints.
- Toast stack: default, success, error with retry action, warning, info, "Item deleted · Undo" with countdown, loading toast resolving to success.
- Tabs: underline style, pill/segmented style, vertical, with counts and with overflow scroll.
- Accordion (single and multiple), Breadcrumbs with collapsed middle, Pagination (pages, prev/next, page size select, "1–20 of 1 284"), Stepper (horizontal and vertical with completed, current, error steps).
- Sidebar navigation: expanded with sections and nested items, collapsed icon rail with tooltips, active item, badge counts, user menu at the bottom; and a Topbar with breadcrumbs, search and actions.
```

## Plansza 5: prezentacja danych

```
Next board: "Data display".
- Card with header, body, footer and four elevation levels; clickable card; card with media.
- Badge (solid and soft in every status colour, with dot), Chip (removable, toggle filter, with avatar), Kbd.
- Avatar sizes, initials fallback, broken image, status dot; AvatarGroup with "+5".
- Stat / KPI card: value, label, trend up/down with percentage and sparkline.
- Meter with warning and danger thresholds, Progress determinate, indeterminate and segmented (steps).
- DescriptionList (key–value) in one and two columns, Timeline / activity feed, EmptyState (illustration-free: icon, title, description, primary action), Skeleton loading for a card and a table.
- Simple Table: sortable headers, row selection, status column, numeric right-aligned columns, sticky header, footer totals, empty and loading states.
```

## Plansza 6: DataGrid i TreeView

```
Next board: "DataGrid and TreeView" — the flagship components, design them with extra care.
DataGrid for an "Orders" dataset (order id, customer with avatar, status, date, items, total, country):
- toolbar: search, filter button with active filter chips, column visibility menu, density switch, export, "3 selected" bulk actions bar replacing the toolbar.
- header: multi-sort indicators with sort order numbers, column menu (sort, pin left/right, hide, group by), resize handle, drag to reorder state.
- pinned left column (checkbox + order id) and pinned right column (actions) with shadows when scrolled.
- grouped rows by status with group header showing count and sum of totals, collapsible.
- expanded row showing order line items inside.
- inline cell editing: editing state, validation error in a cell, keyboard-focused cell outline, multi-cell range selection.
- per-column filter popover (text contains, number between, date range, multi-select of statuses).
- footer: aggregates, pagination or "Showing 1 284 rows" for virtualized mode, loading overlay and empty "No orders match these filters" state.
TreeView: file tree with folders and files, expand/collapse, checkboxes with indeterminate parents, lazy-loading node, drag-and-drop indicator line, selected and focused nodes.
```

## Plansza 7: przykładowe ekrany

```
Final board: three full example screens built only from Tessera components, in both themes, to prove the kit works together:
1. "Orders" admin screen: sidebar, topbar, page header with actions, KPI row, the DataGrid, a details drawer opened on the right.
2. "Settings" screen: vertical tabs, forms with sections, danger zone card, toasts.
3. "Dashboard" on mobile (390px wide): collapsed navigation as bottom sheet, stacked KPI cards, list instead of table.
Also add a "Theme builder" page: pick accent and gray, radius slider, density switch, and a live preview of buttons, inputs, a card and a table updating with the chosen tokens.
```
