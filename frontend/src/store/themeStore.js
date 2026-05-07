/** Theme store backed by localStorage. */
import { create } from "zustand";

const KEY = "stockwise:theme";

function getInitial() {
  if (typeof window === "undefined") return "dark";
  const saved = window.localStorage.getItem(KEY);
  if (saved === "light" || saved === "dark") return saved;
  const prefers = window.matchMedia?.("(prefers-color-scheme: dark)").matches;
  return prefers ? "dark" : "light";
}

function applyTheme(theme) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (theme === "dark") root.classList.add("dark");
  else root.classList.remove("dark");
}

export const useThemeStore = create((set, get) => ({
  theme: getInitial(),
  setTheme: (theme) => {
    applyTheme(theme);
    if (typeof window !== "undefined") window.localStorage.setItem(KEY, theme);
    set({ theme });
  },
  toggle: () => {
    const next = get().theme === "dark" ? "light" : "dark";
    get().setTheme(next);
  },
  init: () => applyTheme(get().theme),
}));
