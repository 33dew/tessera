# @tesseraui/react

## 1.0.1

### Patch Changes

- 33f1aae: `Calendar` i `RangeCalendar` mają szerokość swojej zawartości zamiast rozciągać się na cały kontener, więc stopka z „Dzisiaj” i wybraną datą trzyma się siatki dni.
- 1d7166f: Nakładki zakotwiczone przy elemencie (Select, Combobox, Popover, Menu, ContextMenu, Tooltip, HoverCard) przejmują `data-theme` i `data-density` najbliższego przodka kotwicy, więc lista otwarta w jasnym fragmencie ciemnej strony jest jasna.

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
- 25af4de: Nakładki w `@tesseraui/react`: `Popover`, `Tooltip` (z `Tooltip.Provider`), `HoverCard`, `Menu`, `ContextMenu`, `Modal`, `AlertDialog`, `Drawer` (z arkuszem od dołu na wąskich ekranach) oraz `ToastProvider` z imperatywnym `toast()`, `toast.promise()` i `createToaster()`. Pozycjonowanie przez `@floating-ui/react` (12 położeń, odwracanie i przesuwanie przy krawędzi), warstwy z tokenów z-index z poprawnym zagnieżdżaniem, animacje wejścia i wyjścia z tokenów ruchu z obsługą `prefers-reduced-motion`. Nakładki zamykają się Escape po jednej, od najwyższej.
  
  Nowe kompozycje: `SplitButton` (Button + Menu), `ColorPickerPopover` (wyzwalacz z próbką i hex, picker w popoverze, integracja z `Field` i formularzem) oraz propsy `tooltip`, `shortcut` i `tooltipSide` na `IconButton`.
  
  Style per komponent: `popover.css`, `tooltip.css`, `hover-card.css` i `menu.css` korzystają ze wspólnego `floating.css`, a `Modal`, `AlertDialog` i `Drawer` z `dialog.css`.
  
  `@tesseraui/core`: `FocusScope` nie przywraca już fokusu przy odmontowaniu, jeśli użytkownik przeniósł go wcześniej poza zakres (np. kliknięciem w inną kontrolkę).
- 25af4de: Select i nawigacja w `@tesseraui/react`: `Select` (APG select-only combobox z częściami, grupami, opisami, typeahead, wyborem wielu wartości i ukrytym natywnym `<select>` dla formularza), `Combobox` (filtrowanie z wyróżnieniem dopasowania, tagi z „+N”, tworzenie wartości, `loadOptions` z debounce i `AbortSignal`, zawsze wirtualizowana lista z `aria-setsize`/`aria-posinset`), `Tabs` (underline, segmented, pionowe, liczniki, przewijanie z przyciskami, aktywacja automatyczna i ręczna, RTL), `Accordion` (single z `collapsible` i multiple, animacja wysokości z tokenów), `Breadcrumbs` (środek zwinięty do `Menu`), `Pagination` (wielokropki, liczba wierszy na stronę, zakres przez `Intl`, wariant kompaktowy), `Stepper` (poziomy i pionowy, stany ukończony, bieżący, błąd, wyłączony) oraz powłoka aplikacji `Sidebar` (sekcje, podmenu, tryb rail z podpowiedziami, szuflada na telefonie, `asChild`) i `Topbar`. Style w `select.css` i `navigation.css`.
  
  `Modal`, `AlertDialog` i `Drawer` ustawiają `inert` na rodzeństwie portalu (z obsługą zagnieżdżenia); region powiadomień jest wyłączony z tego mechanizmu.
  
  `@tesseraui/core`: `useVirtualList` i `getVirtualRange` (wirtualizacja list o stałej wysokości wiersza), `hideOthers` (inert na tle warstwy), `foldText` i `findTextMatch` (dopasowanie bez wielkości liter i znaków diakrytycznych) oraz `getPageItems` (numery stron z wielokropkami).
- c2495a7: Daty bez zależności runtime. `@tesseraui/core`: typy `CalendarDate`, `TimeValue`, `DateTimeValue` i `DateRange`, arytmetyka dat (dni, miesiące, lata, tygodnie ISO, siatka miesiąca), konwersja do i z `Date` oraz ISO 8601, `today(timeZone)` z `Temporal`, gdy jest dostępny, formatowanie i układ segmentów z `Intl`, a także `useIsPresent()` dla warstw w trakcie animacji wyjścia. `@tesseraui/react`: `Calendar` i `RangeCalendar` (wzorzec APG, widoki dni, miesięcy i lat, numery tygodni, RTL), `DateField` i `TimeField` z segmentami, `DatePicker`, `DateRangePicker` z gotowymi zakresami i `DateTimePicker`, wszystkie z integracją z `Field` i natywnym formularzem, oraz `useFieldError` do zgłaszania błędów kontrolki do `Field`.
  
  Poprawki: przycisk „Retry” w `Combobox` jest opcją listy dostępną z klawiatury i ogłaszaną przez czytnik; zamykająca się warstwa od razu przestaje być na szczycie stosu `DismissableLayer`, więc Escape w trakcie animacji trafia do warstwy niżej.
- 0814c49: Komponenty danych w `@tesseraui/react`: `Card` (części, poziomy elevation 0–3, media), `ActionCard`, `Badge`, `Chip`, `FilterChip`, `ChipGroup`, rozmiary `Kbd`, `Avatar` i `AvatarGroup`, `Stat` ze `Sparkline`, `Meter`, `Progress`, `ProgressCircle`, `DescriptionList` z `CopyButton`, `Timeline`, `EmptyState`, `Skeleton` i `SkeletonGroup`, typografia (`Text`, `Heading`, `Link`, `Code`, `Separator`), semantyczna `Table` oraz rdzeń `DataGrid` z headless `useDataGrid` (sortowanie po wielu kolumnach, filtr globalny i model filtrów kolumn, zaznaczanie z trybem „wszystkie”, paginacja lub wirtualizacja wierszy i kolumn, tryby `manual*` pod dane z serwera). `Calendar` i pickery dat biorą domyślny pierwszy dzień tygodnia z locale.
  
  `@tesseraui/core`: `getFirstDayOfWeek(locale)` i `getVirtualRangeForOffsets` do wirtualizacji o zmiennych rozmiarach.
  
  `@tesseraui/tokens`: `--ts-duration-loop` dla zapętlonych wskaźników (nieokreślony postęp, shimmer szkieletu).
- f823c9d: DataGrid Pro, `TreeView` i `CommandPalette`.
  
  `@tesseraui/react`: `DataGrid` i `useDataGrid` dostają przypinanie kolumn do krawędzi (razem z wirtualizacją kolumn), zmianę kolejności przeciąganiem i Ctrl+Shift+← →, zmianę szerokości myszą i klawiaturą, ukrywanie kolumn, menu nagłówka (Alt+↓), popovery filtrów kolumn, grupowanie wierszy z agregatami (`treegrid`), edycję w komórkach (tekst, liczba, data, lista, własny edytor) z walidacją i `onCellEditCommit`, eksport CSV (widok, wszystkie, zaznaczone, strona), stany `error` i `onRetry` dla trybu serwerowego oraz `options` z etykietami wartości. Każdy nowy stan jest kontrolowany albo nie. Nowy `TreeView` (wzorzec APG tree: zaznaczanie, trójstanowe checkboxy, leniwe wczytywanie, wirtualizacja) i `CommandPalette` (⌘K, wyszukiwanie rozmyte, grupy, ostatnie, prefiksy grup, globalne skróty i sekwencje). `Select` otwarty przez `defaultOpen` podświetla wybraną opcję.
  
  `@tesseraui/core`: `fuzzyMatch`, `parseShortcut`, `matchesChord`, `matchesShortcut`, `formatShortcut` oraz `flattenTree`, `walkTree`, `getTreeCheckStates`, `normalizeTreeChecked` i `toggleTreeChecked`.

### Patch Changes

- Updated dependencies [25af4de]
- Updated dependencies [25af4de]
- Updated dependencies [25af4de]
- Updated dependencies [25af4de]
- Updated dependencies [c2495a7]
- Updated dependencies [0814c49]
- Updated dependencies [f823c9d]
- Updated dependencies [eced04c]
  - @tesseraui/tokens@1.0.0
  - @tesseraui/core@1.0.0
