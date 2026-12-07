---
"@tesseraui/react": minor
"@tesseraui/core": minor
---

Select i nawigacja w `@tesseraui/react`: `Select` (APG select-only combobox z częściami, grupami, opisami, typeahead, wyborem wielu wartości i ukrytym natywnym `<select>` dla formularza), `Combobox` (filtrowanie z wyróżnieniem dopasowania, tagi z „+N”, tworzenie wartości, `loadOptions` z debounce i `AbortSignal`, zawsze wirtualizowana lista z `aria-setsize`/`aria-posinset`), `Tabs` (underline, segmented, pionowe, liczniki, przewijanie z przyciskami, aktywacja automatyczna i ręczna, RTL), `Accordion` (single z `collapsible` i multiple, animacja wysokości z tokenów), `Breadcrumbs` (środek zwinięty do `Menu`), `Pagination` (wielokropki, liczba wierszy na stronę, zakres przez `Intl`, wariant kompaktowy), `Stepper` (poziomy i pionowy, stany ukończony, bieżący, błąd, wyłączony) oraz powłoka aplikacji `Sidebar` (sekcje, podmenu, tryb rail z podpowiedziami, szuflada na telefonie, `asChild`) i `Topbar`. Style w `select.css` i `navigation.css`.

`Modal`, `AlertDialog` i `Drawer` ustawiają `inert` na rodzeństwie portalu (z obsługą zagnieżdżenia); region powiadomień jest wyłączony z tego mechanizmu.

`@tesseraui/core`: `useVirtualList` i `getVirtualRange` (wirtualizacja list o stałej wysokości wiersza), `hideOthers` (inert na tle warstwy), `foldText` i `findTextMatch` (dopasowanie bez wielkości liter i znaków diakrytycznych) oraz `getPageItems` (numery stron z wielokropkami).
