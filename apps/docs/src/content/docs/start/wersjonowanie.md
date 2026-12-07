---
title: Wersjonowanie i migracja
description: "Polityka semver, co jest publicznym API, jak czytać changelog i jak przejść z wersji 0.x na 1.0."
sidebar:
  order: 5
---

## Wersjonowanie

Paczki `@tesseraui/core`, `@tesseraui/react`, `@tesseraui/tokens` i `@tesseraui/tailwind` stosują [wersjonowanie semantyczne](https://semver.org/lang/pl/) i są wydawane razem, z tym samym numerem wersji. Każda zmiana ma wpis w `CHANGELOG.md` paczki (generowany przez Changesets z opisów zmian).

| Wersja | Co może się zmienić |
| --- | --- |
| patch (`1.0.x`) | Poprawki błędów, dostępności i wyglądu zgodne z designem, bez zmian API. |
| minor (`1.x.0`) | Nowe komponenty, propsy, tokeny i warianty. Stare API działa dalej; przestarzałe elementy dostają `@deprecated` w TSDoc i ostrzeżenie w changelogu. |
| major (`x.0.0`) | Usunięcie lub zmiana zachowania publicznego API. Przed usunięciem element jest co najmniej jedno wydanie minor oznaczony jako przestarzały. |

## Co jest publicznym API

- Eksporty paczek i ich typy TypeScript, propsy i części komponentów (`Select.Root`, `Select.Trigger`…).
- Zachowanie klawiatury i role ARIA.
- Atrybuty stanu `data-*` (`data-state`, `data-disabled`, `data-highlighted`…) i klasy `ts-*` na korzeniach komponentów, bo służą do stylowania z zewnątrz.
- Nazwy tokenów `--ts-*` i warstw `@layer tessera.*`. Wartości tokenów mogą się zmienić w wydaniu minor, gdy zmienia się design.

Nie są publicznym API: wewnętrzna struktura DOM poniżej udokumentowanych części, klasy niewymienione w anatomii komponentu i moduły spoza `exports`.

## Migracja z 0.x na 1.0

Wersje 0.x były wydaniami kolejnych etapów. 1.0 nie usuwa żadnego API, ale zmienia sposób publikacji:

- **Moduły zamiast jednego pliku.** `dist` ma jeden plik na komponent, więc bundler wycina nieużywane komponenty. Importuj zawsze z głównego wejścia (`@tesseraui/react`); głębokie ścieżki do `dist/*` nie są publicznym API.
- **`"use client"`.** Moduły z hookami mają dyrektywę, więc w Next.js App Router nie trzeba już owijać komponentów we własne pliki klienckie. Czyste funkcje działają w Server Components.
- **Nowa paczka `@tesseraui/tailwind`.** Zastępuje ręczne mapowanie tokenów w konfiguracji Tailwinda; zobacz [Tailwind CSS](../../start/tailwind/).
- **Wymagania.** React 19, Node.js 20.19 lub nowszy do narzędzi, przeglądarki z obsługą `@layer`, `:where()`, `inert` i `color-mix()` (Chrome i Edge 111+, Firefox 113+, Safari 16.4+).

## Aktualizacja

```sh
pnpm up "@tesseraui/*" --latest
```

Przed aktualizacją wersji major przeczytaj sekcję „Major Changes” w changelogu każdej paczki.
