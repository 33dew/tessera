import react from "@astrojs/react";
import starlight from "@astrojs/starlight";
import { defineConfig } from "astro/config";

export default defineConfig({
  integrations: [
    starlight({
      title: "Tessera",
      description:
        "Darmowa biblioteka komponentów React do aplikacji na danych: headless albo ostylowana tokenami.",
      defaultLocale: "root",
      locales: { root: { label: "Polski", lang: "pl" } },
      logo: { light: "./src/assets/logo-light.svg", dark: "./src/assets/logo-dark.svg" },
      favicon: "/favicon.svg",
      customCss: [
        "./src/styles/layers.css",
        "@fontsource-variable/inter",
        "@fontsource-variable/jetbrains-mono",
        "@tesseraui/react/styles.css",
        "./src/styles/theme.css",
      ],
      sidebar: [
        { label: "Start", items: [{ autogenerate: { directory: "start" } }] },
        { label: "Podstawy", items: [{ autogenerate: { directory: "podstawy" } }] },
        { label: "Akcje", items: [{ autogenerate: { directory: "akcje" } }] },
        { label: "Formularze", items: [{ autogenerate: { directory: "formularze" } }] },
        { label: "Nakładki", items: [{ autogenerate: { directory: "nakladki" } }] },
        { label: "Nawigacja", items: [{ autogenerate: { directory: "nawigacja" } }] },
        { label: "Daty", items: [{ autogenerate: { directory: "daty" } }] },
        { label: "Dane", items: [{ autogenerate: { directory: "dane" } }] },
        { label: "Prymitywy", items: [{ autogenerate: { directory: "prymitywy" } }] },
      ],
    }),
    react(),
  ],
});
