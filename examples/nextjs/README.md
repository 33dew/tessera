# Tessera · Next.js App Router

- `app/page.tsx` is a Server Component: it renders `Stat`, `Badge`, `Kbd` and the server-safe
  `Card` parts directly.
- `app/invoices.tsx` and `app/preferences.tsx` carry `"use client"` because they pass functions
  (`cell`, `onValueChange`, `bulkActions`) to Tessera components.
- `app/globals.css` sets the layer order, imports Tailwind v4, Tessera's styles and the
  `@tesseraui/tailwind` theme, so `text-text-muted` or `grid gap-4` work next to the components.
- `next.config.ts` lists the Tessera packages in `transpilePackages` because inside this monorepo
  they resolve to TypeScript sources. Published packages ship JavaScript and need no extra config.

```sh
pnpm install
pnpm --filter @tesseraui/example-nextjs dev
pnpm --filter @tesseraui/example-nextjs build
pnpm --filter @tesseraui/example-nextjs smoke
```

`smoke` starts the production server, checks the server HTML and drives the page in Chromium,
failing on any console error or hydration warning.
