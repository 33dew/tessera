---
"@tesseraui/react": minor
"@tesseraui/core": patch
---

Nakładki w `@tesseraui/react`: `Popover`, `Tooltip` (z `Tooltip.Provider`), `HoverCard`, `Menu`, `ContextMenu`, `Modal`, `AlertDialog`, `Drawer` (z arkuszem od dołu na wąskich ekranach) oraz `ToastProvider` z imperatywnym `toast()`, `toast.promise()` i `createToaster()`. Pozycjonowanie przez `@floating-ui/react` (12 położeń, odwracanie i przesuwanie przy krawędzi), warstwy z tokenów z-index z poprawnym zagnieżdżaniem, animacje wejścia i wyjścia z tokenów ruchu z obsługą `prefers-reduced-motion`. Nakładki zamykają się Escape po jednej, od najwyższej.

Nowe kompozycje: `SplitButton` (Button + Menu), `ColorPickerPopover` (wyzwalacz z próbką i hex, picker w popoverze, integracja z `Field` i formularzem) oraz propsy `tooltip`, `shortcut` i `tooltipSide` na `IconButton`.

Style per komponent: `popover.css`, `tooltip.css`, `hover-card.css` i `menu.css` korzystają ze wspólnego `floating.css`, a `Modal`, `AlertDialog` i `Drawer` z `dialog.css`.

`@tesseraui/core`: `FocusScope` nie przywraca już fokusu przy odmontowaniu, jeśli użytkownik przeniósł go wcześniej poza zakres (np. kliknięciem w inną kontrolkę).
