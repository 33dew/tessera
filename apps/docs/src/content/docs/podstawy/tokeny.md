---
title: Tokeny
description: Paleta, role, typografia, odstępy i reszta tokenów Tessery.
sidebar:
  order: 1
---

Komponenty Tessery używają wyłącznie tokenów. Każdy token to zmienna CSS z prefiksem `--ts-` i jednocześnie pole w typowanym obiekcie TypeScript.

## Trzy poziomy

1. **Paleta**: skale `--ts-gray-1` do `--ts-gray-12` i `--ts-accent-1` do `--ts-accent-12`, osobne dla każdego motywu.
2. **Role**: to, czego używają komponenty, np. `--ts-bg`, `--ts-surface`, `--ts-border`, `--ts-text`, `--ts-text-muted`, `--ts-accent`, `--ts-on-accent`.
3. **Tokeny komponentów**: tylko tam, gdzie trzeba, np. `--ts-button-radius`.

## Kroki skali

| Kroki | Rola |
| --- | --- |
| 1–2 | tła aplikacji i subtelne tła |
| 3–5 | wypełnienia komponentów: spoczynek, hover, zaznaczenie |
| 6–8 | obramowania i separatory |
| 9–10 | pełne wypełnienia (9) i ich hover (10) |
| 11–12 | tekst przygaszony i akcentowy (11), tekst główny (12) |

## Statusy

`success`, `warning`, `danger`, `info` i `neutral`, każdy w trzech wariantach: `--ts-danger` (pełne tło pod biały tekst), `--ts-danger-soft` (miękkie tło) i `--ts-danger-text` (tekst i ikony na miękkim tle albo na powierzchni). Status nigdy nie jest samym kolorem: zawsze idzie z ikoną i słowem.

## Kolory danych

- Kategoryczne `--ts-data-1` do `--ts-data-8` (Iris, Amber, Azure, Teal, Violet, Moss, Rose, Rust), przypisywane w stałej kolejności.
- Sekwencyjne `--ts-data-seq-1` do `--ts-data-seq-9` (kroki akcentu 3–11).
- Rozbieżne `--ts-data-div-1` do `--ts-data-div-7` (pomarańczowy ↔ niebieski z szarym środkiem).

## Pozostałe tokeny

| Grupa | Przykłady |
| --- | --- |
| Typografia | `--ts-font-ui`, `--ts-font-mono`, `--ts-text-sm`, `--ts-text-sm-line-height`, `--ts-text-sm-weight` |
| Odstępy | `--ts-space-0-5` (2px) do `--ts-space-16` (64px), siatka 4px |
| Promienie | `--ts-radius-sm` (4px), `--ts-radius-md` (6px), `--ts-radius-lg` (10px), `--ts-radius-xl` (14px), `--ts-radius-full` |
| Cienie | `--ts-shadow-e1`, `--ts-shadow-e2`, `--ts-shadow-e3` |
| Warstwy | `--ts-z-sticky` (10) do `--ts-z-tooltip` (60) |
| Ruch | `--ts-duration-fast`, `--ts-duration-base`, `--ts-duration-slow`, `--ts-ease`, `--ts-motion-factor` |
| Focus | `--ts-focus`, `--ts-focus-ring-width`, `--ts-focus-ring-offset`, `--ts-focus-ring-inset-offset` |
| Ikony | `--ts-icon-xs` (12px) do `--ts-icon-xl` (24px) i grubość linii `--ts-icon-md-stroke` |

## Tokeny w TypeScript

```ts
import { cssVar, space, themes } from "@tesseraui/tokens";

themes.dark.roles.surface; // "gray-2"
space["4"]; // "16px"
cssVar("text-muted"); // "var(--ts-text-muted)"
```

`cssVar` przyjmuje tylko istniejące nazwy tokenów, więc literówka to błąd kompilacji.

Breakpointy (`breakpoint.md` itd.) są dostępne w TypeScript i jako `--ts-bp-*`, ale zmiennych CSS nie da się użyć w `@media`, więc w media queries wpisuj wartości z obiektu.
