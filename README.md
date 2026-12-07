# Tessera

Darmowa (MIT) biblioteka komponentów React do aplikacji na danych: panele admina, dashboardy, narzędzia wewnętrzne. Headless albo ostylowana, motyw w całości ze zmiennych CSS, a DataGrid, DateRangePicker i TreeView za darmo.

Status: 1.0 gotowe do publikacji (etapy 0–7). Dokumentacja: https://33dew.github.io/tessera/. Plan w [PLAN.md](PLAN.md), design w [docs/design](docs/design/).

## Paczki

| Paczka | Zawartość |
| --- | --- |
| [`@tesseraui/react`](packages/react) | komponenty jako części headless i gotowe kompozycje: formularze, nakładki, Select i Combobox, daty, nawigacja, DataGrid, Table, TreeView, CommandPalette i komponenty danych; CSS per komponent w `@layer tessera` |
| [`@tesseraui/core`](packages/core) | prymitywy headless: stan, fokus, warstwy, kolekcje z typeahead, roving focus, wirtualizacja, skróty, wyszukiwanie rozmyte, daty kalendarzowe |
| [`@tesseraui/tokens`](packages/tokens) | tokeny jako zmienne CSS `--ts-*` i obiekt TS, motywy na `data-theme`, gęstości na `data-density`, generator motywu z kontrolą kontrastu WCAG |
| [`@tesseraui/tailwind`](packages/tailwind) | opcjonalny preset Tailwinda v4 (`theme.css`) i v3 na tych samych tokenach |

Aplikacje: [`apps/playground`](apps/playground) (Vite, wszystkie komponenty we wszystkich stanach i trzy przykładowe dashboardy pod `#/dashboard/orders`, `#/dashboard/analytics` i `#/dashboard/settings`, cel dla Playwrighta) i [`apps/docs`](apps/docs) (Astro Starlight, z edytorem motywu).

Przykłady: [`examples/nextjs`](examples/nextjs) (App Router, Server Components, Tailwind v4) i [`examples/inertia-laravel`](examples/inertia-laravel) (Laravel, Inertia, React, SSR).

## Użycie

```sh
npm install @tesseraui/react @tesseraui/core @tesseraui/tokens
```

```ts
import "@tesseraui/react/styles.css";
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
| `pnpm build` | buduje paczki (ESM + `.d.ts` przez tsdown), playground, docs i przykłady |
| `pnpm lint` / `pnpm fix` | Biome |
| `pnpm typecheck` | TypeScript we wszystkich paczkach |
| `pnpm test` | Vitest + Testing Library |
| `pnpm test:e2e` | Playwright z axe na playgroundzie (pierwszy raz: `pnpm --filter @tesseraui/playground exec playwright install chromium`) |
| `pnpm test:visual` | zrzuty playgroundu w kontenerze Playwrighta (wymaga Dockera) |
| `pnpm check` | lint, typecheck i testy |
| `pnpm verify:packages` | publint, Are The Types Wrong, `pnpm pack` i instalacja tarballi w czystym projekcie |
| `pnpm changeset` | opis zmiany publicznego API |

`packages/tokens/src/tokens.css` jest generowany z `src/tokens.ts`: po zmianie tokenów uruchom `pnpm --filter @tesseraui/tokens generate` (test pilnuje, żeby plik był aktualny).

## Wydanie

Wydania robi workflow [`release.yml`](.github/workflows/release.yml) z Changesets: po merge'u do `main` otwiera PR „feat/release: wersje paczek” z nowymi wersjami i changelogami, a po jego merge'u publikuje paczki na npm przez trusted publishing (OIDC, bez tokenu, z provenance). Każda paczka `@tesseraui/*` musi mieć na npmjs.com zaufanego wydawcę: repozytorium `33dew/tessera`, workflow `release.yml`.

Dokumentację wdraża [`docs.yml`](.github/workflows/docs.yml) na GitHub Pages przy każdym pushu na `main`.
