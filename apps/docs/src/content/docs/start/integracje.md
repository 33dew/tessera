---
title: Integracje
description: "Next.js (App Router, RSC, SSR), Inertia z Laravelem, Vite i Remix: konfiguracja, use client i hydracja."
sidebar:
  order: 4
---

Przykłady w repozytorium: [`examples/nextjs`](https://github.com/33dew/tessera/tree/main/examples/nextjs) i [`examples/inertia-laravel`](https://github.com/33dew/tessera/tree/main/examples/inertia-laravel).

## Next.js (App Router)

```tsx
// app/layout.tsx
import "@tesseraui/react/styles.css";
import "@fontsource-variable/inter";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pl" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
```

- Moduły interaktywnych komponentów mają `"use client"`, więc `<Button>`, `<Badge>` czy `<Stat>` wstawisz wprost w Server Component; każdy taki komponent jest granicą klienta.
- Części złożonych komponentów klienckich (`Tabs.Root`, `Menu.Item`, `Select.Trigger`, `Sidebar.Item`) są właściwościami obiektu, a granica klienta przenosi tylko eksporty modułu, więc w Server Component są niedostępne. Złóż je w pliku z `"use client"` albo użyj gotowej kompozycji (`<Tabs items={…} />`). `Card` i typografia (`Heading`, `Text`, `Link`, `Code`, `Separator`) nie potrzebują klienta, więc `<Card.Root>` czy `<Card.Title>` działają na serwerze.
- Propsy funkcyjne nie przechodzą z serwera do klienta. Komponent z `onValueChange`, `DataGrid` z `cell` albo `toast()` po kliknięciu umieść we własnym pliku z `"use client"` i przekaż mu dane z serwera.
- Czyste funkcje (`@tesseraui/tokens`, daty i drzewa z `@tesseraui/core`, model DataGrida jak `sortRows` czy `toCsv`) nie mają dyrektywy, więc działają też w Server Components i Route Handlers.
- `Portal` montuje się po hydracji, a `useId` daje identyfikatory zgodne z serwerem, więc otwarte nakładki i relacje ARIA nie powodują błędów hydracji.

Motyw zapisany w ciasteczku ustaw na `<html data-theme>` w layoucie po stronie serwera. Jeśli motyw zależy od `localStorage`, ustaw atrybut krótkim skryptem przed renderem i dodaj `suppressHydrationWarning` na `<html>`.

## Inertia i Laravel

```tsx
// resources/js/app.tsx
import "@tesseraui/react/styles.css";
import { createInertiaApp } from "@inertiajs/react";
import { createRoot, hydrateRoot } from "react-dom/client";

createInertiaApp({
  resolve: (name) => {
    const pages = import.meta.glob("./Pages/**/*.tsx", { eager: true });
    return pages[`./Pages/${name}.tsx`];
  },
  setup({ el, App, props }) {
    if (el.hasChildNodes()) hydrateRoot(el, <App {...props} />);
    else createRoot(el).render(<App {...props} />);
  },
});
```

Strony Inertii to zwykłe komponenty React, więc Tessera działa bez dodatkowej konfiguracji. Linki routera podłączysz przez `asChild`:

```tsx
import { Link } from "@inertiajs/react";

<Sidebar.Item asChild active={url.startsWith("/orders")}>
  <Link href="/orders">Zamówienia</Link>
</Sidebar.Item>;
```

Tryb serwerowy `DataGrid` (`manualSorting`, `manualFiltering`, `manualPagination`, `rowCount`) pasuje do paginacji Laravela: zmiany sortu i strony wysyłasz przez `router.get` z `preserveState`.

## Vite

Bez konfiguracji. Zaimportuj `@tesseraui/react/styles.css` w `main.tsx`.

## SSR bez frameworka

```ts
import { renderToString } from "react-dom/server";
```

Każdy komponent renderuje się na serwerze bez `window` i `document` (test w `packages/react/test/ssr.test.tsx`) i hydruje bez ostrzeżeń (`hydration.test.tsx`). Nakładki otwarte przez `defaultOpen` pojawiają się dopiero po hydracji, bo żyją w portalu.
