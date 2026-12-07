import react from "@astrojs/react";
import starlight from "@astrojs/starlight";
import { defineConfig } from "astro/config";
import { codeFrameTransformer, tesseraSyntaxTheme } from "./plugins/code.mjs";
import { tesseraMarkdown } from "./plugins/tables.mjs";

const base = "/tessera";

const override = (name) => `./src/overrides/${name}.astro`;

export default defineConfig({
  site: "https://33dew.github.io",
  base,
  trailingSlash: "always",
  markdown: {
    syntaxHighlight: "shiki",
    shikiConfig: {
      theme: tesseraSyntaxTheme,
      transformers: [codeFrameTransformer],
    },
  },
  integrations: [
    starlight({
      title: "Tessera",
      description:
        "Darmowa biblioteka komponentów React do aplikacji na danych: headless albo ostylowana tokenami.",
      defaultLocale: "root",
      locales: { root: { label: "Polski", lang: "pl" } },
      logo: { light: "./src/assets/logo-light.svg", dark: "./src/assets/logo-dark.svg" },
      favicon: "/favicon.svg",
      social: [{ icon: "github", label: "GitHub", href: "https://github.com/33dew/tessera" }],
      editLink: { baseUrl: "https://github.com/33dew/tessera/edit/main/apps/docs/" },
      expressiveCode: false,
      components: {
        ContentPanel: override("ContentPanel"),
        Footer: override("Footer"),
        Header: override("Header"),
        MobileMenuToggle: override("Empty"),
        PageFrame: override("PageFrame"),
        PageSidebar: override("Empty"),
        PageTitle: override("PageTitle"),
        Search: override("Search"),
        Sidebar: override("Sidebar"),
        SkipLink: override("SkipLink"),
        ThemeSelect: override("ThemeSelect"),
        TwoColumnContent: override("TwoColumnContent"),
      },
      customCss: [
        "./src/styles/layers.css",
        "@fontsource-variable/inter",
        "@fontsource-variable/jetbrains-mono",
        "@tesseraui/react/styles.css",
        "./src/styles/theme.css",
        "./src/styles/docs.css",
        "./src/styles/landing.css",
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
    tesseraMarkdown(),
  ],
});
