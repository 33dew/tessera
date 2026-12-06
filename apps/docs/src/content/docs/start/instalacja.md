---
title: Instalacja
description: Jak dodać Tessera do projektu React.
sidebar:
  order: 2
---

Tessera wymaga React 19 i działa z Vite, Next.js (RSC i SSR), Remixem i Inertią.

```sh
pnpm add @tessera/react
```

`@tessera/react` instaluje `@tessera/core` i `@tessera/tokens` jako zależności.

## Style

Zaimportuj arkusz raz, w punkcie wejścia aplikacji:

```ts
import "@tessera/react/styles.css";
```

Arkusz zawiera tokeny i domyślne style komponentów w warstwach `tessera.tokens`, `tessera.base` i `tessera.components`. Twoje style bez warstwy zawsze je nadpisują.

Jeśli inny framework też używa warstw (np. reset Tailwinda albo Starlight), ustal kolejność, zanim załadujesz arkusze. Warstwa zadeklarowana później wygrywa, więc Tessera powinna być po resecie:

```css
@layer reset, tessera;
```

Jeśli piszesz własne style, a potrzebujesz tylko tokenów:

```ts
import "@tessera/tokens/tokens.css";
```

## Czcionki

Tokeny zakładają Inter i JetBrains Mono, z systemowymi zamiennikami. Najprościej dodać je z Fontsource:

```sh
pnpm add @fontsource-variable/inter @fontsource-variable/jetbrains-mono
```

```ts
import "@fontsource-variable/inter";
import "@fontsource-variable/jetbrains-mono";
```

## Tylko prymitywy

Budujesz własne komponenty? `@tessera/core` działa samodzielnie i nie ma żadnych styli:

```sh
pnpm add @tessera/core
```

```tsx
import { DismissableLayer, FocusScope, Portal } from "@tessera/core";
```
