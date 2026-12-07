# @tesseraui/tokens

## 1.0.0

### Major Changes

- eced04c: Wydanie 1.0: stabilne publiczne API, gotowe paczki npm i nowa paczka `@tesseraui/tailwind`.
  
  Paczki mają pełne `package.json` (exports z typami, `sideEffects` dla CSS, `files`, `engines`, `publishConfig`), przechodzą publint i Are The Types Wrong, a moduły interaktywne mają dyrektywę `"use client"` i są budowane osobno (`unbundle`), więc działają w React Server Components i tree-shakingu. Wszystkie komponenty renderują się przez `renderToString` i hydratują bez ostrzeżeń.
  
  `@tesseraui/react`: `Card` i typografia (`Heading`, `Text`, `Link`, `Code`, `Separator`) nie wymagają klienta, więc ich części (`Card.Root`, `Card.Title`…) działają bezpośrednio w Server Components; `ActionCard` pozostaje komponentem klienckim. `Tabs` przewija do wybranej zakładki tylko własną listę, nie całą stronę. Skrót `SearchField` korzysta z `matchesChord` z `@tesseraui/core`, więc `mod` to tylko ⌘ na Apple i tylko Ctrl gdzie indziej, tak jak w `CommandPalette`.
  
  `@tesseraui/tokens`: `createThemeStylesheet` składa arkusz motywu (jasny, ciemny, promienie, fonty, gęstość) w warstwie `tessera.theme`, a `radiusScale` liczy skalę promieni z promienia kontrolek.
  
  `@tesseraui/tailwind`: preset dla Tailwinda v4 (`@import "@tesseraui/tailwind/theme.css"`, mapowanie tokenów w `@theme inline` i warianty `dark`, `compact`, `comfortable`) oraz obiekt presetu dla Tailwinda v3.

### Minor Changes

- 25af4de: Pierwsza wersja fundamentów: tokeny z motywami, gęstościami i generatorem motywu (`@tesseraui/tokens`), prymitywy headless (`@tesseraui/core`) i szkielet `@tesseraui/react` z arkuszem `styles.css`.
- 25af4de: Akcje i formularze w `@tesseraui/react`: `Button`, `IconButton`, `ButtonGroup`, `Spinner`, `Kbd`, `Field`, `TextField`, `PasswordField`, `SearchField`, `Textarea`, `NumberField`, `Checkbox`, `CheckboxGroup`, `RadioGroup`, `RadioCards`, `Switch`, `Slider`, `PinInput`, `FileDrop` i `ColorPicker`. Każdy komponent ma części headless ze stanem w `data-*`, gotową kompozycję i domyślny CSS w `@layer tessera.components` (także osobno jako `@tesseraui/react/styles/<komponent>.css`). Kontrolki formularza działają kontrolowane i niekontrolowane, wysyłają się w natywnym `<form>` i wracają do wartości domyślnych po jego resecie.
  
  `@tesseraui/tokens`: nowe cienie `--ts-shadow-pressed`, `--ts-shadow-pressed-soft` i `--ts-shadow-thumb` dla wciśniętych przycisków i suwaków.
- 0814c49: Komponenty danych w `@tesseraui/react`: `Card` (części, poziomy elevation 0–3, media), `ActionCard`, `Badge`, `Chip`, `FilterChip`, `ChipGroup`, rozmiary `Kbd`, `Avatar` i `AvatarGroup`, `Stat` ze `Sparkline`, `Meter`, `Progress`, `ProgressCircle`, `DescriptionList` z `CopyButton`, `Timeline`, `EmptyState`, `Skeleton` i `SkeletonGroup`, typografia (`Text`, `Heading`, `Link`, `Code`, `Separator`), semantyczna `Table` oraz rdzeń `DataGrid` z headless `useDataGrid` (sortowanie po wielu kolumnach, filtr globalny i model filtrów kolumn, zaznaczanie z trybem „wszystkie”, paginacja lub wirtualizacja wierszy i kolumn, tryby `manual*` pod dane z serwera). `Calendar` i pickery dat biorą domyślny pierwszy dzień tygodnia z locale.
  
  `@tesseraui/core`: `getFirstDayOfWeek(locale)` i `getVirtualRangeForOffsets` do wirtualizacji o zmiennych rozmiarach.
  
  `@tesseraui/tokens`: `--ts-duration-loop` dla zapętlonych wskaźników (nieokreślony postęp, shimmer szkieletu).
