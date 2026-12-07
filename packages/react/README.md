# @tesseraui/react

Accessible React components for data-heavy apps: admin panels, dashboards and internal tools.
Every component is headless parts plus a ready-made composition, styled with CSS variables from
[`@tesseraui/tokens`](https://www.npmjs.com/package/@tesseraui/tokens). DataGrid, DateRangePicker,
TreeView and CommandPalette are free and MIT licensed.

```sh
npm install @tesseraui/react @tesseraui/core @tesseraui/tokens
```

```tsx
import "@tesseraui/react/styles.css";
import { Button, Field, TextField } from "@tesseraui/react";

export function InviteForm() {
  return (
    <form>
      <Field label="Email" description="We send the invite here.">
        <TextField type="email" required />
      </Field>
      <Button type="submit" variant="primary">
        Send invite
      </Button>
    </form>
  );
}
```

## Themes and density

```html
<html data-theme="dark" data-density="compact"></html>
```

Without `data-theme` the theme follows `prefers-color-scheme`. Density is `compact`, default or
`comfortable`. All styles live in `@layer tessera`, so your own CSS wins without `!important`.
Import only what you use with `@tesseraui/react/styles/<component>.css`.

## What is inside

- Actions and forms: Button, IconButton, SplitButton, Field, TextField, NumberField, Checkbox,
  RadioGroup, RadioCards, Switch, Slider, PinInput, FileDrop, ColorPicker.
- Overlays: Popover, Tooltip, HoverCard, Menu, ContextMenu, Modal, AlertDialog, Drawer, Toast.
- Selection and dates: Select, Combobox, Calendar, DatePicker, DateRangePicker, DateTimePicker,
  TimeField.
- Navigation: Tabs, Accordion, Breadcrumbs, Pagination, Stepper, Sidebar, Topbar, CommandPalette.
- Data: DataGrid (virtualised, sorting, filters, grouping, pinning, editing, CSV), Table, TreeView,
  Card, Stat, Sparkline, Meter, Progress, DescriptionList, Timeline, Badge, Avatar, EmptyState.

Each component follows the WAI-ARIA Authoring Practices, supports controlled and uncontrolled state
(`value` / `defaultValue` / `onValueChange`, `open` / `defaultOpen` / `onOpenChange`) and exposes
its state as `data-*` attributes for styling.

## Server rendering

All components render with `renderToString` and hydrate without warnings. Interactive modules
carry `"use client"`, so they work in the Next.js App Router; `Card` and the typography components
are server-safe.

## Links

- [Documentation](https://github.com/33dew/tessera/tree/main/apps/docs)
- [Changelog](./CHANGELOG.md)
- [Tailwind preset](https://www.npmjs.com/package/@tesseraui/tailwind)

MIT © Michał Romanowski
