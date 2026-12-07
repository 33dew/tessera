import type { ComponentType } from "react";

const pages = import.meta.glob<{ default: ComponentType }>("./Pages/**/*.tsx");

export async function resolvePage(name: string): Promise<ComponentType> {
  const page = pages[`./Pages/${name}.tsx`];
  if (!page) throw new Error(`Unknown Inertia page: ${name}`);
  return (await page()).default;
}
