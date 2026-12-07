<div align="center">

<img src=".github/assets/logo.svg" width="56" height="56" alt="" />

# Tessera

**Accessible React components for data-heavy apps: admin panels, dashboards and internal tools.**

[![npm](https://img.shields.io/npm/v/@tesseraui/react?label=%40tesseraui%2Freact&color=5B43D6)](https://www.npmjs.com/package/@tesseraui/react)
[![CI](https://github.com/33dew/tessera/actions/workflows/ci.yml/badge.svg)](https://github.com/33dew/tessera/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

[Documentation](https://33dew.github.io/tessera/) · [Getting started](https://33dew.github.io/tessera/start/pierwsze-kroki/) · [Theme editor](https://33dew.github.io/tessera/podstawy/edytor-motywu/) · [Changelog](packages/react/CHANGELOG.md)

</div>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/dashboard-dark.png" />
  <img src=".github/assets/dashboard-light.png" alt="An orders dashboard built with Tessera: sidebar, stat cards with sparklines, tabs, a data grid and an order details panel." />
</picture>

## Why Tessera

- **The hard components are free.** DataGrid with virtualisation for 100k rows, sorting, filters, grouping, pinning, inline editing and CSV export. Also DateRangePicker with presets, TreeView and CommandPalette, all under MIT.
- **Accessible by default.** Every component follows the WAI-ARIA Authoring Practices and works fully from the keyboard. Each one has behaviour and keyboard tests, plus axe checks and screenshots in both themes.
- **Headless or styled.** Use the composable parts (`Select.Root`, `Select.Trigger`, …) with your own markup, or the ready-made compositions. Styles live in `@layer tessera`, so your CSS wins without `!important`.
- **Themes and density as attributes.** Light and dark themes and three densities switch with `data-theme` and `data-density` on any element, without re-rendering. A theme generator builds a full palette from one accent colour and checks WCAG contrast.
- **Built for real apps.** Controlled and uncontrolled state everywhere, native form submission and reset, server rendering without hydration warnings, and `"use client"` for the Next.js App Router.
- **Small footprint.** ESM only, typed, tree-shakeable, with per-component CSS. The only runtime dependency is `@floating-ui/react`.

## Quick start

```sh
npm install @tesseraui/react
```

Import the stylesheet once, at your app's entry point:

```ts
import "@tesseraui/react/styles.css";
```

Then use the components:

```tsx
import { Button, Field, Select, TextField } from "@tesseraui/react";

export function CustomerForm() {
  return (
    <form>
      <Field label="Company name" required>
        <TextField name="company" />
      </Field>
      <Field label="Currency">
        <Select
          name="currency"
          defaultValue="EUR"
          options={[
            { value: "EUR", label: "Euro" },
            { value: "USD", label: "US dollar" },
          ]}
        />
      </Field>
      <Button type="submit" variant="primary">
        Save customer
      </Button>
    </form>
  );
}
```

Requires React 19. Works with Vite, Next.js (App Router and Server Components), Remix and Laravel with Inertia.

## Theming

```html
<html data-theme="dark" data-density="compact">
```

Without `data-theme` the theme follows `prefers-color-scheme`, and density falls back to `default`. Both attributes also work on any part of the page, such as a dark sidebar in a light app or a compact table inside a regular form.

Every colour, space, radius, shadow and duration is a CSS variable (`--ts-*`). You can override the variables directly, or generate a complete theme in the [theme editor](https://33dew.github.io/tessera/podstawy/edytor-motywu/) or with `generateTheme()` from `@tesseraui/tokens`.

Using Tailwind? [`@tesseraui/tailwind`](packages/tailwind) maps the same tokens to utilities such as `bg-surface`, `text-text-muted` and `h-control-height`.

## Components

| Area | Components |
| --- | --- |
| Actions | Button, IconButton, ButtonGroup, SplitButton, Spinner, Kbd |
| Forms | Field, TextField, PasswordField, SearchField, Textarea, NumberField, Checkbox, CheckboxGroup, RadioGroup, RadioCards, Switch, Slider, PinInput, FileDrop, ColorPicker, Select, Combobox |
| Dates | Calendar, RangeCalendar, DateField, TimeField, DatePicker, DateRangePicker, DateTimePicker |
| Overlays | Popover, Tooltip, HoverCard, Menu, ContextMenu, Modal, AlertDialog, Drawer, Toast, CommandPalette |
| Navigation | Tabs, Accordion, Breadcrumbs, Pagination, Stepper, Sidebar, Topbar |
| Data | DataGrid, Table, TreeView, Card, Stat, Sparkline, Meter, Progress, DescriptionList, Timeline, Badge, Chip, Avatar, EmptyState, Skeleton, typography |

Headless primitives used to build them (focus scope, dismissable layers, roving focus, typeahead collections, virtualisation, shortcuts, fuzzy search and calendar dates) are available separately in `@tesseraui/core`.

## Packages

| Package | Description |
| --- | --- |
| [`@tesseraui/react`](packages/react) | Components as headless parts and styled compositions, with CSS per component |
| [`@tesseraui/core`](packages/core) | Headless primitives with no styles |
| [`@tesseraui/tokens`](packages/tokens) | Design tokens as CSS variables and TypeScript, plus the theme generator |
| [`@tesseraui/tailwind`](packages/tailwind) | Optional preset for Tailwind CSS v4 and v3 |

Example apps: [Next.js](examples/nextjs) (App Router, Server Components, Tailwind v4) and [Laravel with Inertia](examples/inertia-laravel) (React with SSR).

## Documentation

The [documentation](https://33dew.github.io/tessera/) has live examples in every theme and density, the props and keyboard interactions of each component, and integration guides. It is currently written in Polish. Code samples and API names work in any language.

## Contributing

The repository is a pnpm workspace. You need Node 24 and pnpm (`corepack enable`).

```sh
pnpm install
pnpm dev     # playground with every component in every state
pnpm docs    # documentation site
pnpm check   # lint, typecheck and unit tests
```

| Command | Description |
| --- | --- |
| `pnpm build` | Build the packages, playground, docs and examples |
| `pnpm lint` / `pnpm fix` | Check or fix code with Biome |
| `pnpm test` | Unit and interaction tests (Vitest, Testing Library) |
| `pnpm test:e2e` | Playwright with axe for the playground and the docs |
| `pnpm test:visual` | Screenshot tests in the Playwright container (needs Docker) |
| `pnpm verify:packages` | publint, Are The Types Wrong and an install test of the packed tarballs |
| `pnpm changeset` | Describe a change to the public API |

Before your first end-to-end run, install the browser with `pnpm --filter @tesseraui/playground exec playwright install chromium`. If you change tokens in `packages/tokens/src/tokens.ts`, regenerate the stylesheet with `pnpm --filter @tesseraui/tokens generate`.

Releases are automated with [Changesets](https://github.com/changesets/changesets). Merging to `main` opens a release pull request. Merging that pull request publishes the packages to npm with provenance.

## License

[MIT](LICENSE) © Michał Romanowski
