# @tesseraui/tailwind

## 1.0.0

### Major Changes

- eced04c: Wydanie 1.0: stabilne publiczne API, gotowe paczki npm i nowa paczka `@tesseraui/tailwind`.
  
  Paczki mają pełne `package.json` (exports z typami, `sideEffects` dla CSS, `files`, `engines`, `publishConfig`), przechodzą publint i Are The Types Wrong, a moduły interaktywne mają dyrektywę `"use client"` i są budowane osobno (`unbundle`), więc działają w React Server Components i tree-shakingu. Wszystkie komponenty renderują się przez `renderToString` i hydratują bez ostrzeżeń.
  
  `@tesseraui/react`: `Card` i typografia (`Heading`, `Text`, `Link`, `Code`, `Separator`) nie wymagają klienta, więc ich części (`Card.Root`, `Card.Title`…) działają bezpośrednio w Server Components; `ActionCard` pozostaje komponentem klienckim. `Tabs` przewija do wybranej zakładki tylko własną listę, nie całą stronę. Skrót `SearchField` korzysta z `matchesChord` z `@tesseraui/core`, więc `mod` to tylko ⌘ na Apple i tylko Ctrl gdzie indziej, tak jak w `CommandPalette`.
  
  `@tesseraui/tokens`: `createThemeStylesheet` składa arkusz motywu (jasny, ciemny, promienie, fonty, gęstość) w warstwie `tessera.theme`, a `radiusScale` liczy skalę promieni z promienia kontrolek.
  
  `@tesseraui/tailwind`: preset dla Tailwinda v4 (`@import "@tesseraui/tailwind/theme.css"`, mapowanie tokenów w `@theme inline` i warianty `dark`, `compact`, `comfortable`) oraz obiekt presetu dla Tailwinda v3.

### Patch Changes

- Updated dependencies [25af4de]
- Updated dependencies [25af4de]
- Updated dependencies [0814c49]
- Updated dependencies [eced04c]
  - @tesseraui/tokens@1.0.0
