---
title: Tailwind CSS
description: "@tesseraui/tailwind: tokeny Tessery jako klasy Tailwinda v4 (@theme) i preset dla v3, z wariantami dark, compact i comfortable."
sidebar:
  order: 3
---

Tessera nie wymaga Tailwinda, ale dobrze z nim działa. Paczka `@tesseraui/tailwind` mapuje każdy token na motyw Tailwinda, więc `bg-surface`, `text-text-muted` albo `h-control-height` czytają te same zmienne `--ts-*` co komponenty i przełączają się razem z `data-theme` i `data-density`, bez przebudowy.

```sh
pnpm add -D @tesseraui/tailwind
```

## Tailwind v4

```css
/* app.css */
@layer theme, base, tessera, components, utilities;

@import "tailwindcss";
@import "@tesseraui/react/styles.css";
@import "@tesseraui/tailwind/theme.css";
```

Pierwsza linia ustala kolejność warstw: style Tessery wygrywają z resetem Tailwinda, a klasy użytkowe wygrywają z Tesserą, więc `<Button className="rounded-full">` działa bez `!important`.

`theme.css` to `@theme inline` z odwołaniami do tokenów, więc Tailwind nie kopiuje wartości, tylko generuje klasy typu `background-color: var(--ts-surface)`.

## Tailwind v3

```js
// tailwind.config.js
import tessera from "@tesseraui/tailwind";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  presets: [tessera],
};
```

## Klasy

| Grupa | Przykłady | Token |
| --- | --- | --- |
| Kolory ról | `bg-bg`, `bg-surface`, `bg-surface-raised`, `text-text`, `text-text-muted`, `border-border`, `ring-focus` | `--ts-<rola>` |
| Akcent i skale | `bg-accent`, `text-on-accent`, `bg-accent-soft`, `text-accent-text`, `bg-accent-3`, `border-gray-6` | `--ts-accent-*`, `--ts-gray-*` |
| Statusy | `bg-danger`, `bg-success-soft`, `text-warning-text` | `--ts-<status>`, `-soft`, `-text` |
| Kolory danych | `fill-data-1`, `bg-data-seq-5`, `stroke-data-div-2` | `--ts-data-*` |
| Typografia | `font-ui`, `font-mono`, `text-sm` (z wysokością linii, grubością i odstępem), `text-2xs`, `text-control`, `text-label` | `--ts-text-*`, `--ts-control-font` |
| Promienie i cienie | `rounded-md`, `rounded-xl`, `shadow-e1`, `shadow-e3` | `--ts-radius-*`, `--ts-shadow-*` |
| Gęstość | `h-control-height`, `px-control-padding-x`, `h-row-height`, `p-card-padding`, `gap-field-gap`, `size-icon-size` | `--ts-control-height` itd. |
| Ruch | `ease-ts` (v4), `duration-fast` (v3) | `--ts-ease`, `--ts-duration-*` |

Odstępy Tailwinda (`p-4` = 16 px) już pokrywają się ze skalą `--ts-space-*` (siatka 4 px), więc nie są nadpisywane. Promienie i rozmiary tekstu Tailwinda o tych samych nazwach (`rounded-md`, `text-sm`) biorą wartości z tokenów.

## Warianty

| Wariant | Kiedy działa |
| --- | --- |
| `dark:` | W elemencie z `data-theme="dark"` lub jego potomku, a gdy `<html>` nie ma `data-theme`, przy ciemnym motywie systemu. |
| `compact:`, `comfortable:` | W elemencie z `data-density="compact"` / `"comfortable"` lub jego potomku (tylko v4). |

Kolory z tokenów same zmieniają się z motywem, więc `dark:` jest potrzebny rzadko, np. dla obrazków.

## Własny motyw

Motyw z [edytora](../../podstawy/edytor-motywu/) to zwykłe zmienne `--ts-*`. Dodaj je po imporcie Tessery, a klasy Tailwinda podążą za nimi:

```css
@import "@tesseraui/tailwind/theme.css";
@import "./tessera-theme.css"; /* eksport z edytora motywu */
```

Programowo: `buildThemeCss()` zwraca treść `theme.css`, a `colorEntries()` i `densityEntries()` listy nazw, np. do własnego pluginu.
