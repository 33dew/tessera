# Tessera

Darmowa (MIT) biblioteka komponentów React do aplikacji na danych: panele admina, dashboardy, narzędzia wewnętrzne. Headless albo ostylowana, motyw w całości ze zmiennych CSS, a DataGrid, DateRangePicker i TreeView za darmo.

Status: etap 0 (fundamenty) gotowy. Plan w [PLAN.md](PLAN.md), design w [docs/design](docs/design/).

## Paczki

| Paczka | Zawartość |
| --- | --- |
| [`@tessera/tokens`](packages/tokens) | tokeny jako zmienne CSS `--ts-*` w `@layer tessera.tokens` i typowany obiekt TS: skale gray i accent 1–12 dla obu motywów, role, statusy, kolory danych, typografia, odstępy, promienie, cienie, z-index, breakpointy, ruch, ikony, gęstości; generator motywu ze sprawdzaniem kontrastu AA |
| [`@tessera/core`](packages/core) | prymitywy headless: `useControllableState`, `useId`, `Slot` (`asChild`), `composeRefs`, `mergeProps`, `Portal`, `Presence`, `FocusScope`, `RovingFocus`, `DismissableLayer`, `ScrollLock`, `Collection` z typeahead, `VisuallyHidden` |
| [`@tessera/react`](packages/react) | komponenty (od etapu 1); na razie arkusz `styles.css` z tokenami i porządkiem warstw |

Aplikacje: [`apps/playground`](apps/playground) (Vite, strona Foundations i demo prymitywów, cel dla Playwrighta) i [`apps/docs`](apps/docs) (Astro Starlight).

## Użycie

```ts
import "@tessera/react/styles.css";
```

```html
<html data-theme="dark" data-density="compact">
```

Bez `data-theme` motyw idzie za `prefers-color-scheme`, bez `data-density` obowiązuje gęstość domyślna.

## Rozwój

Wymaga Node 24 i pnpm 12 (`corepack enable`).

| Komenda | Co robi |
| --- | --- |
| `pnpm dev` | playground na http://localhost:5173 |
| `pnpm docs` | dokumentacja |
| `pnpm build` | buduje paczki (ESM + `.d.ts` przez tsdown), playground i docs |
| `pnpm lint` / `pnpm fix` | Biome |
| `pnpm typecheck` | TypeScript we wszystkich paczkach |
| `pnpm test` | Vitest + Testing Library |
| `pnpm test:e2e` | Playwright z axe na playgroundzie (pierwszy raz: `pnpm --filter @tessera/playground exec playwright install chromium`) |
| `pnpm check` | lint, typecheck i testy |
| `pnpm changeset` | opis zmiany publicznego API |

`packages/tokens/src/tokens.css` jest generowany z `src/tokens.ts`: po zmianie tokenów uruchom `pnpm --filter @tessera/tokens generate` (test pilnuje, żeby plik był aktualny).
