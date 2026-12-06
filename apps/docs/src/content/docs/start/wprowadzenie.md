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
| `@tessera/tokens` | tokeny jako zmienne CSS `--ts-*` i obiekt TypeScript, motywy, gęstości, generator motywu |
| `@tessera/core` | prymitywy headless: stan kontrolowany, focus, warstwy, kolekcje |
| `@tessera/react` | komponenty jako części (`Select.Root`, `Select.Trigger`...) i gotowe kompozycje |

## Zasady API

- Każdy stan ma wersję kontrolowaną i niekontrolowaną: `value` / `defaultValue` / `onValueChange`, `open` / `defaultOpen` / `onOpenChange`.
- Te same nazwy w całej bibliotece: `disabled`, `readOnly`, `invalid`, `size`, `variant`, `asChild`.
- Stan części jest widoczny w atrybutach `data-*` (`data-state`, `data-disabled`, `data-highlighted`), więc da się go stylować z zewnątrz.
- Style siedzą w warstwach `@layer tessera.*`, więc każdy Twój selektor wygrywa bez `!important`.

## Status

Projekt jest na etapie 0: tokeny, prymitywy, playground i ta dokumentacja. Komponenty dochodzą w kolejnych etapach.
