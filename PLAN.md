# Tessera — plan projektu

Darmowa (MIT) biblioteka komponentów React do aplikacji, w których pracuje się na danych: panele admina, dashboardy, narzędzia wewnętrzne, SaaS-y.
Każdy komponent działa w dwóch trybach: **headless** (same zachowania, dostępność i klawiatura) albo **ostylowany** przez tokeny, które da się w całości podmienić.

**Wyróżnik:** komponenty, za które inni każą płacić, są tu za darmo: pełny **DataGrid**, **DateRangePicker**, **TreeView**, **Command palette**. Do tego motyw zmieniany zmiennymi CSS, bez przebudowy i bez re-renderów.

> Nazwa „Tessera” jest robocza. Paczka bez scope'u `tessera` na npm jest zajęta, więc publikujemy pod `@tesseraui/*` albo zmieniamy nazwę przed pierwszym wydaniem.

---

## 1. Założenia

| Cel | Konkretnie |
| --- | --- |
| Licencja | MIT, wszystko za darmo, bez wersji Pro |
| React | 19+, działa z Next.js (RSC i SSR), Vite, Remix, Inertia |
| Dostępność | wzorce WAI-ARIA APG, pełna obsługa klawiatury, czytniki ekranu, `prefers-reduced-motion` |
| Wygląd | tokeny jako zmienne CSS, jasny i ciemny motyw, 3 gęstości (compact, default, comfortable), RTL |
| Customizacja | każda część komponentu ma `className`, `data-*` z jego stanem i slot do podmiany; style w `@layer`, łatwe do nadpisania |
| Rozmiar | tree-shaking per komponent, Button < 3 kB gzip, cała paczka bez zależności runtime poza `@floating-ui/react` |
| Bez Tailwinda w zależnościach | czysty CSS z tokenami; Tailwind działa obok (preset z tokenami jako opcja) |

**Poza zakresem MVP:** React Native, Vue i Svelte, wykresy (integracja z gotową biblioteką zamiast własnej), edytor rich text.

---

## 2. Stack

| Warstwa | Wybór | Dlaczego |
| --- | --- | --- |
| Język | TypeScript strict | typy są częścią API biblioteki |
| Monorepo | pnpm workspaces | jak w aiodeploy |
| Build paczek | tsdown (ESM + `.d.ts`) | szybki, dobre wsparcie dla bibliotek |
| Pozycjonowanie | `@floating-ui/react` | sprawdzone liczenie pozycji popoverów, nie ma sensu pisać od zera |
| Wirtualizacja | własna, lekka (DataGrid, Select z tysiącami opcji) | pełna kontrola nad wierszami i kolumnami |
| Daty | `Intl` i własne małe utilsy, Temporal gdy dostępny | bez date-fns i dayjs w zależnościach |
| Lint i format | Biome | jak w aiodeploy |
| Testy jednostkowe | Vitest + Testing Library + user-event | zachowania i klawiatura |
| Testy w przeglądarce | Playwright (component testing) + axe-core | dostępność, focus, pozycjonowanie, zrzuty wizualne |
| Dokumentacja | Astro Starlight z wyspami React | żywe przykłady, edytor motywu, wyszukiwarka |
| Wydania | Changesets | changelog i semver per paczka |

---

## 3. Architektura

### Struktura repo

```
packages/
  core/        @tesseraui/core     prymitywy headless: hooki stanu, focus, warstwy, kolekcje
  react/       @tesseraui/react    komponenty: headless części + ostylowane domyślnie
  tokens/      @tesseraui/tokens   tokeny, motywy light/dark, gęstości, generator motywu
  tailwind/    @tesseraui/tailwind preset Tailwinda z tokenami (opcjonalny)
apps/
  docs/        dokumentacja z przykładami i edytorem motywu
  playground/  Vite, strona ze wszystkimi komponentami do ręcznych testów i Playwrighta
docs/
  design/      eksport z Claude Design, źródło prawdy dla wyglądu
```

### Warstwy

1. **Prymitywy** (`core`): `useControllableState`, `FocusScope`, `RovingFocus`, `DismissableLayer`, `Portal`, `Presence` (animacje wejścia i wyjścia), `Collection` (rejestr elementów list z typeahead), `useId`, `ScrollLock`.
2. **Części komponentów** (`react`): każdy komponent to zestaw części, np. `Select.Root`, `Select.Trigger`, `Select.Content`, `Select.Item`. Bez styli, z `data-state`, `data-disabled`, `data-highlighted`.
3. **Domyślny wygląd**: plik CSS per komponent, oparty wyłącznie o tokeny. Import `@tesseraui/react/styles.css` albo per komponent.
4. **Gotowe kompozycje**: `<Select options={...} />` dla 90% przypadków, części dla pozostałych 10%.

### Tokeny

- Poziom 1: paleta (`--ts-gray-1..12`, `--ts-accent-1..12`, kolory statusów).
- Poziom 2: role (`--ts-bg`, `--ts-surface`, `--ts-border`, `--ts-text`, `--ts-text-muted`, `--ts-accent`, `--ts-on-accent`, `--ts-danger`...).
- Poziom 3: komponentowe tylko tam, gdzie trzeba (`--ts-button-radius`).
- Motyw to zestaw nadpisanych zmiennych na `[data-theme]`, gęstość na `[data-density]`. Przełączanie bez re-renderu.
- Generator motywu: z jednego koloru akcentu i jednego szarego wylicza skale z kontrastem WCAG AA.

### Zasady API

- Każdy stan ma wersję kontrolowaną i niekontrolowaną (`value` / `defaultValue` / `onValueChange`).
- Spójne nazwy w całej bibliotece: `open`, `onOpenChange`, `disabled`, `readOnly`, `invalid`, `size`, `variant`.
- `asChild` do podmiany renderowanego elementu.
- Komponenty formularzy działają z natywnym `<form>` (ukryte inputy) i z React Hook Form.

---

## 4. Komponenty

### Podstawy
Button, IconButton, ButtonGroup, Link, Text, Heading, Kbd, Code, Separator, VisuallyHidden, Spinner, Skeleton.

### Formularze
TextField, Textarea (auto-wysokość), NumberField (kroki, min/max, format), PasswordField, SearchField, Checkbox (tri-state), CheckboxGroup (select all, limit), RadioGroup, Switch, Slider (zakres, pionowy), Select / Combobox (wiele wartości jako tagi, free solo, zdalne opcje, grupy, wirtualizacja), PinInput, FileDrop (przeciąganie, postęp, podgląd), ColorPicker, Field (label, opis, błąd), Form (walidacja, błędy z serwera).

### Daty i czas
Calendar, DatePicker, DateRangePicker (presety „ostatnie 7 dni”), TimeField, DateTimePicker, min/max, wyłączone dni, lokalizacja przez `Intl`, tydzień od poniedziałku.

### Nakładki
Popover (12 pozycji, modal i non-modal), Tooltip, HoverCard, Modal, AlertDialog, Drawer (4 krawędzie, przeciąganie na mobile), Menu (grupy, checkbox i radio items, podmenu, typeahead), ContextMenu, CommandPalette (⌘K), Toast (presety, akcje, undo, kolejka).

### Nawigacja
Tabs (poziome i pionowe), Accordion, Breadcrumbs, Pagination, Stepper, NavigationMenu, Sidebar (zwijany, mobilny drawer), Toolbar.

### Prezentacja danych
Card (4 poziomy elevation), Badge, Chip (usuwalny, filtr), Avatar i AvatarGroup, Meter (progi), Progress, Stat (KPI z trendem), EmptyState, Timeline, DescriptionList (klucz–wartość), Table (prosta).

### Flagowe, darmowe zaawansowane
- **DataGrid:** sortowanie po wielu kolumnach, filtry per kolumna, wyszukiwanie, zaznaczanie z shift, wirtualizacja wierszy i kolumn (100k wierszy), zmiana szerokości i kolejności kolumn, przypinanie lewo i prawo, grupowanie z agregacjami, rozwijane wiersze, edycja w komórce z walidacją, nawigacja klawiaturą jak w arkuszu, kopiowanie zakresu, eksport CSV, tryb serwerowy (paginacja, sort i filtr po stronie API), zapis układu.
- **TreeView:** zaznaczanie z trybem kaskadowym, leniwe ładowanie, przeciąganie, wirtualizacja.
- **DateRangePicker** z dwoma miesiącami i presetami.
- **CommandPalette** z grupami, skrótami i zdalnym wyszukiwaniem.

---

## 5. Jakość

- Każdy komponent: test zachowań (Vitest), test klawiatury, test axe, zrzut wizualny w obu motywach (Playwright).
- Budżet rozmiaru paczki sprawdzany w CI (size-limit).
- Strona komponentu w dokumentacji: przykład, anatomia części, API propsów generowane z typów, obsługa klawiatury, uwagi o dostępności.
- Zero ostrzeżeń w konsoli, zero błędów hydracji w Next.js.

---

## 6. Etapy

### Etap 0 — fundamenty
- [x] Design wszystkich plansz w `docs/design/`.
- [x] Monorepo, Biome, TypeScript, Vitest, Playwright, CI.
- [x] `@tesseraui/tokens`: paleta, role, light/dark, gęstości, generator motywu.
- [x] Prymitywy z `core`: controllable state, FocusScope, RovingFocus, DismissableLayer, Portal, Presence, Collection.
- [x] Playground i szkielet dokumentacji.

### Etap 1 — podstawy i formularze
- [x] Button, IconButton, ButtonGroup, Spinner, Kbd.
- [x] Field, TextField, PasswordField, SearchField, Textarea, NumberField.
- [x] Checkbox, CheckboxGroup, RadioGroup, RadioCards, Switch, Slider, PinInput.
- [x] FileDrop (bez podglądu miniatur) i ColorPicker (panel inline; wersja z wyzwalaczem i popoverem w etapie 2).
- [x] Strona „Actions and forms” w playgroundzie, formularz „Create project”, testy Vitest i Playwright, dokumentacja komponentów.

### Etap 2 — nakładki
- [x] Popover, Tooltip, Modal, AlertDialog, Drawer, Menu, ContextMenu, Toast.
- [x] SplitButton (Button + Menu), tooltipy przy `IconButton`, ColorPicker z wyzwalaczem w popoverze.

### Etap 3 — Select i nawigacja
- [x] Select / Combobox ze wszystkimi trybami, Tabs, Accordion, Breadcrumbs, Pagination, Stepper, Sidebar.
- [x] Topbar, `useVirtualList` w `core` (Combobox z 10 000 opcji), `inert` na tle Modal, AlertDialog i Drawer.

### Etap 4 — daty
- [x] Calendar, DatePicker, DateRangePicker, TimeField, DateTimePicker.

### Etap 5 — dane
- [x] Card, Badge, Chip, Avatar, Meter, Progress, Stat, EmptyState, Table.
- [x] DataGrid: rdzeń (sort, filtr, zaznaczanie, wirtualizacja, klawiatura).
- [x] Testy wizualne `toHaveScreenshot` w kontenerze Playwrighta (`pnpm test:visual`), pierwszy dzień tygodnia z locale.
- Bez nowych zależności runtime: sparkline to własny SVG, wirtualizacja kolumn przez `getVirtualRangeForOffsets` w `@tesseraui/core`. UI filtrów kolumn (popovery) przechodzi do etapu 6; w etapie 5 jest model filtrów i chipy.

### Etap 6 — DataGrid Pro za darmo
- [x] Przypinanie, grupowanie, edycja w komórce, zmiana kolejności kolumn, tryb serwerowy, eksport.
- [x] TreeView, CommandPalette.
- Bez nowych zależności runtime: wyszukiwanie rozmyte, skróty i operacje na drzewie są w `@tesseraui/core`, eksport to własny CSV (RFC 4180), bez XLSX.

### Etap 7 — wydanie 1.0
- [x] Dokumentacja wszystkich komponentów, edytor motywu, przykładowe dashboardy.
- [x] Preset Tailwinda, przykłady z Next.js i Inertia (Laravel).
- [x] Przygotowanie publikacji na npm (publint, attw, test tarballi, workflow Changesets z provenance), szkic ogłoszenia w `docs/announcement.md`. Samą publikację uruchamia użytkownik.
- Preset Tailwinda to osobna paczka `@tesseraui/tailwind`, nie część `@tesseraui/tokens`: tokeny zostają bez wiedzy o Tailwindzie, preset ma własny semver (Tailwind zmienia API między wersjami głównymi), a `tailwindcss` jest tylko zależnością peer tej paczki. Zależności runtime bibliotek bez zmian.
- Moduły interaktywne mają `"use client"`, a paczki są budowane bez łączenia w jeden plik (`unbundle` w tsdown), żeby dyrektywa przetrwała i tree-shaking działał per komponent. `Card` i typografia są bez dyrektywy, więc ich części działają w Server Components; `ActionCard` przeszedł do własnego modułu klienckiego.
- Edytor motywu żyje w dokumentacji i korzysta z `createThemeStylesheet` i `radiusScale` z `@tesseraui/tokens`; dashboardy (zamówienia, analityka, ustawienia) są w playgroundzie pod `#/dashboard/*`, z testami axe, 390 px i zrzutami w obu motywach.
- Flaky e2e z etapu 6: przerwany (SIGTERM) przebieg Playwrighta zostawiał `vite preview` w osobnej grupie procesów na porcie 4173, więc następny przebieg padał bez wskazania testu. Serwer e2e to teraz jeden proces Node (`scripts/e2e-server.mjs`), który buduje playground, serwuje `dist` i kończy się razem z rodzicem.

---

## 7. Ryzyka

| Ryzyko | Co robimy |
| --- | --- |
| Za dużo komponentów naraz | etapami, każdy etap kończy się wydaniem `0.x` z kompletem testów |
| Dostępność trudniejsza niż wygląda | wzorce APG jako specyfikacja, testy klawiatury od pierwszego komponentu, ręczne sprawdzenie VoiceOver i NVDA |
| DataGrid to osobny projekt | rdzeń w etapie 5, reszta w 6, wydajność mierzona benchmarkiem 100k wierszy |
| Konkurencja (shadcn, Radix, Mantine, MUI) | nisza: aplikacje na danych i darmowe komponenty z płatnych pakietów |

---

## 8. Powiązane projekty

- **Admin panel do Laravela na React** (Inertia) zbudowany na Tessera. Jest jednocześnie najlepszym demem biblioteki.
- **aiodeploy** jako miejsce do postawienia demo i dokumentacji.
