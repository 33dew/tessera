# Tessera · Laravel + Inertia + React

A minimal Laravel app that renders Tessera components through Inertia, with server-side rendering.
The repository contains only the files that differ from a fresh Laravel app: the Inertia pages,
the Vite config, one controller, the root Blade view and the routes.

## What it shows

- `resources/js/Pages/Orders/Index.tsx`: a `DataGrid` with selection and a bulk action that posts
  to Laravel, a `Modal` with a form driven by Inertia's `useForm` (server-side validation errors go
  to `Field`'s `error`), and a toast after a successful save.
- `resources/js/Layouts/AppLayout.tsx`: `Sidebar` with an Inertia `Link` through `asChild`.
- `resources/js/ssr.tsx`: the Inertia SSR entry; Tessera renders on the server without access to
  `window` or `document`.

## Build the front end only

Inside this monorepo, from the repository root:

```sh
pnpm install
pnpm --filter @tesseraui/example-inertia-laravel build
pnpm --filter @tesseraui/example-inertia-laravel test
```

`build` writes the client bundle to `public/build` and the SSR bundle to `bootstrap/ssr`. `test`
starts the SSR server and checks that the orders page renders.

## Run it with Laravel

Requires PHP 8.3+ and Composer.

```sh
composer create-project laravel/laravel tessera-inertia
cd tessera-inertia
composer require inertiajs/inertia-laravel
```

Copy `app/`, `bootstrap/app.php`, `resources/`, `routes/web.php`, `vite.config.ts` and
`tsconfig.json` from this directory over the new app, then install the front end. Outside the
monorepo, replace the `workspace:*` versions with the published ones:

```sh
npm install @tesseraui/react @tesseraui/core @tesseraui/tokens @inertiajs/react react react-dom
npm install -D @vitejs/plugin-react laravel-vite-plugin vite typescript @types/react @types/react-dom
```

Development, with hot reload:

```sh
php artisan serve
npm run dev
```

Production with SSR:

```sh
npm run build
php artisan inertia:start-ssr
php artisan serve
```
