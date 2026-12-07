---
title: Wprowadzenie
description: Czym jest Tessera i z jakich paczek się składa.
sidebar:
  order: 1
---

Tessera to biblioteka komponentów React do aplikacji, w których pracuje się na danych: panele admina, dashboardy, narzędzia wewnętrzne. Każdy komponent działa w dwóch trybach: **headless** (zachowanie, dostępność i klawiatura) albo **ostylowany** przez tokeny, które da się w całości podmienić.

## Paczki

| Paczka | Zawartość |
| --- | --- |
| `@tesseraui/tokens` | tokeny jako zmienne CSS `--ts-*` i obiekt TypeScript, motywy, gęstości, generator motywu |
| `@tesseraui/core` | prymitywy headless: stan kontrolowany, focus, warstwy, kolekcje |
| `@tesseraui/react` | komponenty jako części (`Select.Root`, `Select.Trigger`...) i gotowe kompozycje |
| `@tesseraui/tailwind` | opcjonalny motyw Tailwinda: tokeny jako klasy (`bg-surface`, `h-control-height`) dla v4 i v3 |

## Zasady API

- Każdy stan ma wersję kontrolowaną i niekontrolowaną: `value` / `defaultValue` / `onValueChange`, `open` / `defaultOpen` / `onOpenChange`.
- Te same nazwy w całej bibliotece: `disabled`, `readOnly`, `invalid`, `size`, `variant`, `asChild`.
- Stan części jest widoczny w atrybutach `data-*` (`data-state`, `data-disabled`, `data-highlighted`), więc da się go stylować z zewnątrz.
- Style siedzą w warstwach `@layer tessera.*`, więc każdy Twój selektor wygrywa bez `!important`.

## Co jest w środku

- Podstawy i formularze: przyciski, pola tekstowe i liczbowe, wybory, suwaki, PIN, upuszczanie plików, wybór koloru, `Field` z walidacją.
- Nakładki: Popover, Tooltip, HoverCard, Menu, ContextMenu, Modal, AlertDialog, Drawer, Toast, CommandPalette.
- Nawigacja: Select i Combobox z wirtualizacją, Tabs, Accordion, Breadcrumbs, Pagination, Stepper, Sidebar i Topbar.
- Daty: Calendar, DatePicker, DateRangePicker z presetami, TimeField, DateTimePicker, bez bibliotek dat.
- Dane: Card, Badge, Avatar, Stat ze sparkline, Meter, Progress, Table, DataGrid (sortowanie, filtry, wirtualizacja 100 000 wierszy, przypinanie, grupowanie, edycja, eksport CSV, tryb serwerowy) i TreeView.

## Status

Wersja 1.0: API jest stabilne i podlega [wersjonowaniu semantycznemu](../../start/wersjonowanie/). Zacznij od [pierwszych kroków](../../start/pierwsze-kroki/).
