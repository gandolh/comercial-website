import { create } from "zustand";

export type Theme = "light" | "dark" | "system";

export type ResolvedTheme = "light" | "dark";

const KEY = "piataro.theme";
const LEGACY_THEME_KEY = "theme";
const DARK_QUERY = "(prefers-color-scheme: dark)";

export const THEME_COLORS: Record<ResolvedTheme, string> = { light: "#f1ece2", dark: "#161112" };

function isTheme(value: unknown): value is Theme {
  return value === "light" || value === "dark" || value === "system";
}

function readLegacyTheme(): Theme | null {
  const value = localStorage.getItem(LEGACY_THEME_KEY);
  return isTheme(value) ? value : null;
}

function saved(): Theme {
  try {
    const value = localStorage.getItem(KEY);
    if (isTheme(value)) return value;
    const legacy = readLegacyTheme();
    if (legacy === null) return "light";
    localStorage.setItem(KEY, legacy);
    return legacy;
  } catch {
    return "light";
  }
}

function resolveTheme(theme: Theme): ResolvedTheme {
  if (theme === "system") return window.matchMedia(DARK_QUERY).matches ? "dark" : "light";
  return theme;
}

function apply(theme: Theme): void {
  const resolved = resolveTheme(theme);
  document.documentElement.dataset.theme = resolved;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLORS[resolved]);
}

interface ThemeState {
  theme: Theme;
  setTheme: (theme: Theme) => void;
}

export const useTheme = create<ThemeState>((set) => ({
  theme: saved(),
  setTheme: (theme) => {
    try {
      localStorage.setItem(KEY, theme);
    } catch {
      // Storage is blocked (a private window): the choice lasts until the tab closes.
    }
    apply(theme);
    set({ theme });
  },
}));

export function initTheme(): void {
  apply(useTheme.getState().theme);
  window.matchMedia(DARK_QUERY).addEventListener("change", () => {
    if (useTheme.getState().theme === "system") apply("system");
  });
}
