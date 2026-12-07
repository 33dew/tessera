---
"@tesseraui/core": minor
"@tesseraui/react": minor
---

DataGrid Pro, `TreeView` i `CommandPalette`.

`@tesseraui/react`: `DataGrid` i `useDataGrid` dostają przypinanie kolumn do krawędzi (razem z wirtualizacją kolumn), zmianę kolejności przeciąganiem i Ctrl+Shift+← →, zmianę szerokości myszą i klawiaturą, ukrywanie kolumn, menu nagłówka (Alt+↓), popovery filtrów kolumn, grupowanie wierszy z agregatami (`treegrid`), edycję w komórkach (tekst, liczba, data, lista, własny edytor) z walidacją i `onCellEditCommit`, eksport CSV (widok, wszystkie, zaznaczone, strona), stany `error` i `onRetry` dla trybu serwerowego oraz `options` z etykietami wartości. Każdy nowy stan jest kontrolowany albo nie. Nowy `TreeView` (wzorzec APG tree: zaznaczanie, trójstanowe checkboxy, leniwe wczytywanie, wirtualizacja) i `CommandPalette` (⌘K, wyszukiwanie rozmyte, grupy, ostatnie, prefiksy grup, globalne skróty i sekwencje). `Select` otwarty przez `defaultOpen` podświetla wybraną opcję.

`@tesseraui/core`: `fuzzyMatch`, `parseShortcut`, `matchesChord`, `matchesShortcut`, `formatShortcut` oraz `flattenTree`, `walkTree`, `getTreeCheckStates`, `normalizeTreeChecked` i `toggleTreeChecked`.
