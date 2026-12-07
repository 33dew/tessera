# Tessera

Darmowa (MIT) biblioteka komponentów React do aplikacji na danych (panele admina, dashboardy, narzędzia wewnętrzne): headless + ostylowane przez tokeny, z darmowym DataGridem, DateRangePickerem, TreeView i CommandPalette. Projekt do CV, więc jakość kodu, API i dostępności jest priorytetem.

## Architektura

Szczegóły: `PLAN.md` (założenia, stack, warstwy, tokeny, zasady API, etapy). Przed pracą przeczytaj go i planszę designu dla swojego etapu.

- `packages/core` (`@tesseraui/core`): prymitywy headless (stan, focus, warstwy, kolekcje), bez styli.
- `packages/react` (`@tesseraui/react`): komponenty jako części (`Select.Root`, `Select.Trigger`...) plus gotowe kompozycje; CSS per komponent w `@layer tessera`.
- `packages/tokens` (`@tesseraui/tokens`): tokeny jako zmienne CSS `--ts-*`, motyw na `[data-theme]`, gęstość na `[data-density]`, generator motywu.
- `packages/tailwind` (`@tesseraui/tailwind`): opcjonalny preset Tailwinda z tokenami.
- `apps/playground`: Vite, wszystkie komponenty we wszystkich stanach, motywach i gęstościach; cel dla Playwrighta.
- `apps/docs`: dokumentacja w Astro Starlight z wyspami React.

## Design

`docs/design/` to eksport z Claude Design i źródło prawdy dla wyglądu (opis plików w `docs/design/README.md`). Pliki `.dc.html` nie renderują się poza edytorem Design, czytaj je jako źródło: zmienne CSS w `<style>`, dane w `renderVals()`, markup w `<x-dc>`.

- Tokeny: `Main.dc.html` (skale gray i accent dla obu motywów, role, statusy, kolory danych, typografia, odstępy, promienie, cienie, z-index, breakpointy, motion, ikony, gęstości). W designie zmienne nie mają prefiksu (`--bg`, `--ctl-h`), w kodzie zawsze `--ts-bg`, `--ts-control-height` itd. według nazw tokenów z planszy.
- Plansze a etapy: `Actions-Forms` (etap 1), `Overlays-Nav` (2 i 3), `Select-Dates` (3 i 4), `Data-Display` (5), `DataGrid-Tree` (5 i 6), `Screen-*` i `Theme-Builder` (7).
- Pliki `*-Dark.dc.html` tylko importują wersję jasną z `theme="dark"`, wartości ciemnego motywu są w pliku jasnym.

## Zasady

- Bez komentarzy w kodzie. Wyjątek: adnotacje dla narzędzi (`@ts-expect-error`, dyrektywy lintera, `biome-ignore` z uzasadnieniem) i TSDoc na publicznym API, bo trafia do dokumentacji.
- Po każdym skończonym zadaniu: `pnpm check` (lint, typecheck, testy) musi przejść, potem code review zmian.
- TypeScript strict, Biome bez błędów i ostrzeżeń.
- Dostępność według WAI-ARIA APG. Każdy komponent ma testy zachowań i klawiatury (Vitest + Testing Library) oraz axe i zrzut w obu motywach (Playwright).
- Kolory, odstępy, promienie, cienie i czasy animacji tylko z tokenów. Oba motywy, wszystkie trzy gęstości i `prefers-reduced-motion` muszą działać.
- Każdy stan kontrolowany i niekontrolowany (`value` / `defaultValue` / `onValueChange`, `open` / `defaultOpen` / `onOpenChange`), spójne nazwy propsów w całej bibliotece (`disabled`, `readOnly`, `invalid`, `size`, `variant`, `asChild`).
- Stan części wystawiany przez `data-*` (`data-state`, `data-disabled`, `data-highlighted`), żeby dało się stylować z zewnątrz.
- Bez nowych zależności runtime bez uzasadnienia w `PLAN.md`. Jedyna dozwolona na start: `@floating-ui/react`.
- Publiczne API zmieniamy przez Changesets (`pnpm changeset`).
- Wątki nie commitują i nie pushują; commity robi użytkownik po weryfikacji.
- Commity: tylko dane użytkownika z git config, bez `Co-Authored-By` i bez żadnych podpisów AI. Format: `feat/<zakres>: <krótki opis>`.

## Komendy

`pnpm dev` (playground), `pnpm docs` (dokumentacja), `pnpm build`, `pnpm lint`, `pnpm fix`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e`, `pnpm test:visual`, `pnpm test:visual:update`, `pnpm check`, `pnpm changeset`.

Testy wizualne (`pnpm test:visual`) budują playground na hoście i uruchamiają projekt `visual` Playwrighta w oficjalnym kontenerze `mcr.microsoft.com/playwright` (ta sama wersja co `@playwright/test`, `linux/arm64`; wymaga Dockera), więc zrzuty są identyczne lokalnie i w CI (`ubuntu-24.04-arm`). Wzorce leżą w `apps/playground/visual/__screenshots__`, różnice w `apps/playground/test-results`. `pnpm test:visual:update` uruchamiaj tylko wtedy, gdy zmiana wyglądu jest zamierzona (nowy komponent lub strona playgroundu, zmiana CSS, tokenów, danych demo albo wersji Playwrighta). Przed commitem obejrzyj zmienione PNG; nigdy nie aktualizuj wzorców, żeby uciszyć niezrozumiany diff.
