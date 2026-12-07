---
"@tesseraui/core": minor
"@tesseraui/react": minor
"@tesseraui/tokens": minor
---

Komponenty danych w `@tesseraui/react`: `Card` (części, poziomy elevation 0–3, media), `ActionCard`, `Badge`, `Chip`, `FilterChip`, `ChipGroup`, rozmiary `Kbd`, `Avatar` i `AvatarGroup`, `Stat` ze `Sparkline`, `Meter`, `Progress`, `ProgressCircle`, `DescriptionList` z `CopyButton`, `Timeline`, `EmptyState`, `Skeleton` i `SkeletonGroup`, typografia (`Text`, `Heading`, `Link`, `Code`, `Separator`), semantyczna `Table` oraz rdzeń `DataGrid` z headless `useDataGrid` (sortowanie po wielu kolumnach, filtr globalny i model filtrów kolumn, zaznaczanie z trybem „wszystkie”, paginacja lub wirtualizacja wierszy i kolumn, tryby `manual*` pod dane z serwera). `Calendar` i pickery dat biorą domyślny pierwszy dzień tygodnia z locale.

`@tesseraui/core`: `getFirstDayOfWeek(locale)` i `getVirtualRangeForOffsets` do wirtualizacji o zmiennych rozmiarach.

`@tesseraui/tokens`: `--ts-duration-loop` dla zapętlonych wskaźników (nieokreślony postęp, shimmer szkieletu).
