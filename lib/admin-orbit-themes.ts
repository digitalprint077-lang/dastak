export type AdminOrbitTheme = "meadow" | "lagoon" | "sunset" | "plum" | "slate";

export const ADMIN_ORBIT_THEMES: {
  id: AdminOrbitTheme;
  label: string;
  swatch: string;
}[] = [
  { id: "meadow", label: "Meadow", swatch: "#67b962" },
  { id: "lagoon", label: "Lagoon", swatch: "#2c8aa8" },
  { id: "sunset", label: "Sunset", swatch: "#e08a3c" },
  { id: "plum", label: "Plum", swatch: "#b45ea8" },
  { id: "slate", label: "Slate", swatch: "#5d7380" },
];

export const ADMIN_ORBIT_THEME_KEY = "dastak-admin-orbit-theme";

export function getAdminOrbitTheme(): AdminOrbitTheme {
  if (typeof window === "undefined") return "meadow";
  try {
    const saved = window.localStorage.getItem(ADMIN_ORBIT_THEME_KEY) as AdminOrbitTheme | null;
    if (saved && ADMIN_ORBIT_THEMES.some((theme) => theme.id === saved)) return saved;
  } catch {
    /* ignore */
  }
  return "meadow";
}

export function applyAdminOrbitTheme(theme: AdminOrbitTheme) {
  try {
    window.localStorage.setItem(ADMIN_ORBIT_THEME_KEY, theme);
  } catch {
    /* ignore */
  }
  return theme;
}
