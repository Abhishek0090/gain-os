"use client";

import { useSyncExternalStore } from "react";
import {
  readThemePreference,
  resolveTheme,
  setThemePreference,
  subscribeTheme,
  type ThemePreference,
} from "@/lib/theme";

export function useTheme() {
  const preference = useSyncExternalStore<ThemePreference>(subscribeTheme, readThemePreference, () => "system");
  const resolved = useSyncExternalStore<"light" | "dark">(
    subscribeTheme,
    () => resolveTheme(readThemePreference()),
    () => "light",
  );
  return { preference, resolved, setTheme: setThemePreference };
}
