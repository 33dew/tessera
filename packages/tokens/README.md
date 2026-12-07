# @tesseraui/tokens

Design tokens of [Tessera](https://www.npmjs.com/package/@tesseraui/react) as CSS variables
(`--ts-*`) and a typed TypeScript object, plus a theme generator with WCAG contrast checks.

```sh
npm install @tesseraui/tokens
```

```css
@import "@tesseraui/tokens/tokens.css";

.panel {
  background: var(--ts-surface);
  border: 1px solid var(--ts-border);
  border-radius: var(--ts-radius-lg);
  padding: var(--ts-card-padding);
}
```

Light and dark themes switch with `data-theme` (or follow `prefers-color-scheme`), densities with
`data-density="compact" | "comfortable"`. Tokens live in `@layer tessera.tokens`.

## Your own theme

```ts
import { createThemeStylesheet, generateTheme } from "@tesseraui/tokens";

const light = generateTheme({ accent: "#0E7C66", appearance: "light" });
const dark = generateTheme({ accent: "#2BB594", appearance: "dark" });

console.log(light.passesAA, light.contrast);
const css = createThemeStylesheet({ light, dark, radius: 8, density: "compact" });
```

`createThemeStylesheet` returns CSS in `@layer tessera.theme` that overrides the defaults.

Documentation: https://33dew.github.io/tessera/

MIT © Michał Romanowski
