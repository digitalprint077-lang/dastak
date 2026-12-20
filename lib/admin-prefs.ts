export const ADMIN_CHROME_EVENT = "dastak:admin-chrome";

export type AdminProfile = {
  name: string;
  title: string;
  email: string;
  phone: string;
  bio: string;
  photo: string;
};

export type AdminWorkspacePrefs = {
  name: string;
  office: string;
};

export type AdminNotifyPrefs = {
  expiry: boolean;
  publicSite: boolean;
  records: boolean;
  signIn: boolean;
};

export type AdminDensity = "compact" | "default" | "large";

export type AdminAppearancePrefs = {
  density: AdminDensity;
  reduceMotion: boolean;
};

export type AdminChromeDetail = {
  profile?: AdminProfile;
  workspace?: AdminWorkspacePrefs;
  density?: AdminDensity;
  reduceMotion?: boolean;
  railOpen?: boolean;
  theme?: string;
  mode?: "light" | "dark";
  replayBoot?: boolean;
};

const PROFILE_KEY = "dastak-admin-profile";
const WORKSPACE_KEY = "dastak-admin-workspace";
const NOTIFY_KEY = "dastak-admin-notify";
const APPEARANCE_KEY = "dastak-admin-appearance";

export const DEFAULT_ADMIN_PROFILE: AdminProfile = {
  name: "Staff",
  title: "dastak.admin",
  email: "",
  phone: "",
  bio: "",
  photo: "",
};

export const DEFAULT_ADMIN_WORKSPACE: AdminWorkspacePrefs = {
  name: "Citizens workspace",
  office: "Khyber Pakhtunkhwa",
};

export const DEFAULT_ADMIN_NOTIFY: AdminNotifyPrefs = {
  expiry: true,
  publicSite: true,
  records: true,
  signIn: true,
};

export const DEFAULT_ADMIN_APPEARANCE: AdminAppearancePrefs = {
  density: "default",
  reduceMotion: false,
};

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return fallback;
    return { ...fallback, ...parsed };
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore */
  }
}

export function getAdminProfile(): AdminProfile {
  const profile = readJson(PROFILE_KEY, DEFAULT_ADMIN_PROFILE);
  return {
    ...DEFAULT_ADMIN_PROFILE,
    ...profile,
    name: String(profile.name || DEFAULT_ADMIN_PROFILE.name).slice(0, 60),
    title: String(profile.title || DEFAULT_ADMIN_PROFILE.title).slice(0, 60),
    email: String(profile.email || "").slice(0, 80),
    phone: String(profile.phone || "").slice(0, 40),
    bio: String(profile.bio || "").slice(0, 200),
    photo: String(profile.photo || ""),
  };
}

export function saveAdminProfile(profile: AdminProfile) {
  const next = getAdminProfile();
  const saved = {
    ...next,
    ...profile,
    name: profile.name.trim() || DEFAULT_ADMIN_PROFILE.name,
    title: profile.title.trim() || DEFAULT_ADMIN_PROFILE.title,
    bio: profile.bio.slice(0, 200),
  };
  writeJson(PROFILE_KEY, saved);
  emitAdminChrome({ profile: saved });
  return saved;
}

export function getAdminWorkspacePrefs(): AdminWorkspacePrefs {
  const workspace = readJson(WORKSPACE_KEY, DEFAULT_ADMIN_WORKSPACE);
  return {
    name: String(workspace.name || DEFAULT_ADMIN_WORKSPACE.name).slice(0, 60),
    office: String(workspace.office || DEFAULT_ADMIN_WORKSPACE.office).slice(0, 60),
  };
}

export function saveAdminWorkspacePrefs(workspace: AdminWorkspacePrefs) {
  const saved = {
    name: workspace.name.trim() || DEFAULT_ADMIN_WORKSPACE.name,
    office: workspace.office.trim() || DEFAULT_ADMIN_WORKSPACE.office,
  };
  writeJson(WORKSPACE_KEY, saved);
  emitAdminChrome({ workspace: saved });
  return saved;
}

export function getAdminNotifyPrefs(): AdminNotifyPrefs {
  return readJson(NOTIFY_KEY, DEFAULT_ADMIN_NOTIFY);
}

export function saveAdminNotifyPrefs(notify: AdminNotifyPrefs) {
  writeJson(NOTIFY_KEY, notify);
  emitAdminChrome({});
  return notify;
}

export function getAdminAppearancePrefs(): AdminAppearancePrefs {
  const appearance = readJson(APPEARANCE_KEY, DEFAULT_ADMIN_APPEARANCE);
  const density = appearance.density;
  return {
    density: density === "compact" || density === "large" ? density : "default",
    reduceMotion: Boolean(appearance.reduceMotion),
  };
}

export function saveAdminAppearancePrefs(appearance: AdminAppearancePrefs) {
  writeJson(APPEARANCE_KEY, appearance);
  emitAdminChrome({ density: appearance.density, reduceMotion: appearance.reduceMotion });
  return appearance;
}

export function emitAdminChrome(detail: AdminChromeDetail) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(ADMIN_CHROME_EVENT, { detail }));
}

export function adminInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "DK";
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}
