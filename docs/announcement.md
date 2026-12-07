# Szkic ogłoszenia 1.0

Szkic do publikacji po wydaniu paczek na npm (blog, X/Bluesky, r/reactjs, dev.to). Nic stąd nie jest jeszcze opublikowane. Przed publikacją podmień linki do dokumentacji na adres wdrożonej strony i dodaj zrzuty dashboardów z `apps/playground/visual/__screenshots__/pages.spec.ts/dashboard-*.png`.

---

## Tessera 1.0: free React components for data-heavy apps

Admin panels, dashboards and internal tools keep needing the same things: a data grid that copes with 100,000 rows, a date range picker with presets, a tree with lazy loading, a command palette. In most React libraries those are the paid tier. In Tessera they are MIT licensed.

**Tessera 1.0** is out:

```sh
npm install @tesseraui/react @tesseraui/core @tesseraui/tokens
```

### What you get

- **60+ components** for forms, overlays, navigation, dates and data, each as headless parts (`Select.Root`, `Select.Trigger`…) and a ready-made composition (`<Select options={…} />`).
- **DataGrid** with virtualised rows and columns, multi-sort, column filters, grouping with aggregates, pinning, reordering, resizing, inline editing with validation, CSV export and a server mode.
- **DateRangePicker**, Calendar, DateTimePicker and TimeField built on calendar dates, without time zone bugs.
- **TreeView** with tri-state checkboxes, lazy loading and virtualisation, and a **CommandPalette** with fuzzy search and global shortcuts.

### Built for accessibility

Every component follows the WAI-ARIA Authoring Practices and ships with keyboard tests, axe checks and visual snapshots in both themes. Focus is visible, announcements go to live regions, and `prefers-reduced-motion` is respected.

### Themed with CSS variables

All styling comes from `--ts-*` tokens in `@layer tessera`: light and dark themes, three densities (`compact`, default, `comfortable`) switched with one attribute and no re-render. The docs include a **theme editor** that checks WCAG contrast of every text and background pair and exports CSS or a Tailwind preset.

### Works where your app runs

- Next.js App Router: interactive modules carry `"use client"`, `Card` and typography render on the server, and every component hydrates without warnings.
- Laravel with Inertia, Vite, Remix: plain ESM with types and per-component CSS.
- Tailwind v4 and v3: `@tesseraui/tailwind` maps the tokens to utilities like `bg-surface` and `h-control-height`.

### Try it

- Docs and examples: https://33dew.github.io/tessera/
- Dashboards built only from Tessera: orders admin, analytics and settings in the playground
- Source: https://github.com/33dew/tessera

Feedback and issues are welcome. If Tessera saves you from a paid grid licence, a star helps others find it.

---

### Krótka wersja (X / Bluesky)

Tessera 1.0 is out: free, MIT React components for admin panels and dashboards. DataGrid, DateRangePicker, TreeView and CommandPalette included, WAI-ARIA keyboard support, dark mode and densities from CSS variables, RSC-ready. `npm i @tesseraui/react` · https://33dew.github.io/tessera/
