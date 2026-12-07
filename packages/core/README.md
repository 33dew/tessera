# @tesseraui/core

Headless React primitives behind [`@tesseraui/react`](https://www.npmjs.com/package/@tesseraui/react):
state, focus, layers, collections, keyboard shortcuts and calendar dates. No styles, no runtime
dependencies besides React.

```sh
npm install @tesseraui/core
```

```tsx
import { useControllableState, useId } from "@tesseraui/core";

export function Disclosure({ open, defaultOpen = false, onOpenChange, title, children }) {
  const [isOpen, setOpen] = useControllableState({
    value: open,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });
  const contentId = useId(undefined, "disclosure");
  return (
    <>
      <button aria-expanded={isOpen} aria-controls={contentId} onClick={() => setOpen(!isOpen)}>
        {title}
      </button>
      <div id={contentId} hidden={!isOpen}>
        {children}
      </div>
    </>
  );
}
```

## What is inside

- State: `useControllableState`, `useId`, `useCallbackRef`, `composeRefs`, `mergeProps`, `Slot`.
- Layers: `Portal`, `Presence`, `DismissableLayer`, `FocusScope`, `ScrollLock`, `hideOthers`.
- Keyboard: `RovingFocus`, `createCollection` with `useTypeahead`, `parseShortcut`,
  `matchesShortcut`, `formatShortcut`, `fuzzyMatch`.
- Lists: `useVirtualList`, `getPageItems`, tree helpers (`flattenTree`, `toggleTreeChecked`).
- Dates: `CalendarDate` utilities (`parseISODate`, `addMonths`, `getIsoWeekNumber`, `formatDate`)
  without time zone surprises.

Pure utilities have no `"use client"` directive and work in React Server Components.

Documentation: https://33dew.github.io/tessera/

MIT © Michał Romanowski
