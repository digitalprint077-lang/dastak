export type AdminGlassTheme = "plum" | "burgundy" | "crimson" | "sunset" | "emerald";

export const ADMIN_GLASS_THEMES: {
  id: AdminGlassTheme;
  label: string;
  hue: number;
  sat: number;
  swatch: string;
}[] = [
  { id: "plum", label: "Plum", hue: 318, sat: 82, swatch: "#e879c0" },
  { id: "burgundy", label: "Burgundy", hue: 348, sat: 78, swatch: "#e879a8" },
  { id: "crimson", label: "Crimson", hue: 8, sat: 86, swatch: "#f87171" },
  { id: "sunset", label: "Sunset", hue: 28, sat: 90, swatch: "#fb923c" },
  { id: "emerald", label: "Emerald", hue: 162, sat: 72, swatch: "#34d399" },
];

export const ADMIN_THEME_STORAGE_KEY = "dastak-admin-glass-theme";
export const ADMIN_GOLD = "#e8c48a";

export function getAdminGlassTheme(): AdminGlassTheme {
  if (typeof window === "undefined") return "plum";
  try {
    const saved = window.localStorage.getItem(ADMIN_THEME_STORAGE_KEY) as AdminGlassTheme | null;
    if (saved && ADMIN_GLASS_THEMES.some((t) => t.id === saved)) return saved;
  } catch {
    /* ignore */
  }
  return "plum";
}

export function applyAdminGlassTheme(theme: AdminGlassTheme, root?: HTMLElement) {
  const cfg = ADMIN_GLASS_THEMES.find((t) => t.id === theme) || ADMIN_GLASS_THEMES[0];
  const el = root || (typeof document !== "undefined" ? document.documentElement : null);
  if (!el) return cfg.id;
  el.setAttribute("data-ag-theme", cfg.id);
  el.style.setProperty("--ag-h", String(cfg.hue));
  el.style.setProperty("--ag-s", `${cfg.sat}%`);
  el.style.setProperty("--ag-gold", ADMIN_GOLD);
  try {
    window.localStorage.setItem(ADMIN_THEME_STORAGE_KEY, cfg.id);
  } catch {
    /* ignore */
  }
  return cfg.id;
}
