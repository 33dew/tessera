# @tesseraui/tailwind

Tailwind CSS preset for [Tessera](https://www.npmjs.com/package/@tesseraui/react): utilities such as
`bg-surface`, `text-text-muted`, `border-border`, `rounded-lg`, `shadow-e2` and `h-control-height` that read
Tessera's CSS variables, so they follow the theme and density at runtime.

```sh
npm install -D @tesseraui/tailwind
```

## Tailwind v4

```css
@layer theme, base, tessera, components, utilities;

@import "tailwindcss";
@import "@tesseraui/react/styles.css";
@import "@tesseraui/tailwind/theme.css";
```

The layer order keeps Tailwind utilities above Tessera's component styles. The preset also adds the
`dark:`, `compact:` and `comfortable:` variants, which follow `data-theme`, `prefers-color-scheme`
and `data-density`.

## Tailwind v3

```js
import tessera from "@tesseraui/tailwind";

export default {
  presets: [tessera],
  content: ["./src/**/*.{ts,tsx}"],
};
```

Documentation: https://33dew.github.io/tessera/

MIT © Michał Romanowski
