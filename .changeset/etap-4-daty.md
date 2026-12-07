---
"@tesseraui/core": minor
"@tesseraui/react": minor
---

Daty bez zależności runtime. `@tesseraui/core`: typy `CalendarDate`, `TimeValue`, `DateTimeValue` i `DateRange`, arytmetyka dat (dni, miesiące, lata, tygodnie ISO, siatka miesiąca), konwersja do i z `Date` oraz ISO 8601, `today(timeZone)` z `Temporal`, gdy jest dostępny, formatowanie i układ segmentów z `Intl`, a także `useIsPresent()` dla warstw w trakcie animacji wyjścia. `@tesseraui/react`: `Calendar` i `RangeCalendar` (wzorzec APG, widoki dni, miesięcy i lat, numery tygodni, RTL), `DateField` i `TimeField` z segmentami, `DatePicker`, `DateRangePicker` z gotowymi zakresami i `DateTimePicker`, wszystkie z integracją z `Field` i natywnym formularzem, oraz `useFieldError` do zgłaszania błędów kontrolki do `Field`.

Poprawki: przycisk „Retry” w `Combobox` jest opcją listy dostępną z klawiatury i ogłaszaną przez czytnik; zamykająca się warstwa od razu przestaje być na szczycie stosu `DismissableLayer`, więc Escape w trakcie animacji trafia do warstwy niżej.
