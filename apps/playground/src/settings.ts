import type { DensityName, ThemeName } from "@tesseraui/tokens";
import { useEffect, useSyncExternalStore } from "react";

export type ThemeSetting = ThemeName | "system";
export type MotionSetting = "system" | "reduce";

export interface Settings {
  theme: ThemeSetting;
  density: DensityName;
  motion: MotionSetting;
}

const darkQuery = "(prefers-color-scheme: dark)";

function subscribeToScheme(listener: () => void): () => void {
  const media = window.matchMedia(darkQuery);
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}

/** The theme actually in effect, resolving `system` through `prefers-color-scheme`. */
export function useResolvedTheme(setting: ThemeSetting): ThemeName {
  const prefersDark = useSyncExternalStore(
    subscribeToScheme,
    () => window.matchMedia(darkQuery).matches,
    () => false,
  );
  if (setting !== "system") return setting;
  return prefersDark ? "dark" : "light";
}

function setAttribute(name: string, value: string | null): void {
  const root = document.documentElement;
  if (value === null) root.removeAttribute(name);
  else root.setAttribute(name, value);
}

/** Mirrors the settings onto `<html>` as `data-theme`, `data-density` and `data-motion`. */
export function useApplySettings({ theme, density, motion }: Settings): void {
  useEffect(() => {
    setAttribute("data-theme", theme === "system" ? null : theme);
  }, [theme]);
  useEffect(() => {
    setAttribute("data-density", density === "default" ? null : density);
  }, [density]);
  useEffect(() => {
    setAttribute("data-motion", motion === "system" ? null : motion);
  }, [motion]);
}
