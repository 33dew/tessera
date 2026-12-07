import { createInertiaApp } from "@inertiajs/react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { resolvePage } from "./pages.ts";

createInertiaApp({
  resolve: resolvePage,
  setup({ el, App, props }) {
    if (el.hasChildNodes()) hydrateRoot(el, <App {...props} />);
    else createRoot(el).render(<App {...props} />);
  },
});
