const SESSION_KEY = "dastak:admin-session";
const PASSWORD_STORAGE_KEY = "dastak:admin-password";
const IDLE_LOGOUT_FLAG = "dastak:idle-logout";
const IDLE_MS = 2 * 60 * 1000;
const MAX_SESSION_MS = 8 * 60 * 60 * 1000;

export const MIN_ADMIN_PASSWORD_LENGTH = 6;

function defaultAdminPassword() {
  return process.env.NEXT_PUBLIC_ADMIN_PASSWORD || "dastak-admin";
}

function readStoredAdminPassword() {
  try {
    const raw = localStorage.getItem(PASSWORD_STORAGE_KEY);
    if (!raw) return "";
    try {
      const parsed = JSON.parse(raw);
      if (typeof parsed === "string") return parsed;
      return String(parsed?.password ?? "");
    } catch {
      return raw;
    }
  } catch {
    return "";
  }
}

function adminPassword() {
  return readStoredAdminPassword() || defaultAdminPassword();
}

export function getAdminSyncKey() {
  const session = readSession();
  return session?.syncKey || adminPassword();
}

function isLoginLocation(location: any) {
  if (!location) return false;
  return Number.isFinite(Number(location.latitude)) && Number.isFinite(Number(location.longitude));
}

function readSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function writeSession(session: any) {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

function sessionIdleExpired(session: any, now = Date.now()) {
  if (!session?.sessionId) return true;
  const last = Number(session.lastActivityAt || session.createdAt || 0);
  if (last && now - last > IDLE_MS) return true;
  if (session.expiresAt && now > session.expiresAt) return true;
  const created = Number(session.createdAt || 0);
  if (created && now - created > MAX_SESSION_MS) return true;
  return false;
}

export function markIdleLogout() {
  try {
    sessionStorage.setItem(IDLE_LOGOUT_FLAG, "1");
  } catch {
    /* ignore */
  }
}

export function consumeIdleLogoutNotice() {
  try {
    const flag = sessionStorage.getItem(IDLE_LOGOUT_FLAG) === "1";
    sessionStorage.removeItem(IDLE_LOGOUT_FLAG);
    return flag;
  } catch {
    return false;
  }
}

export function isAdminLoggedIn() {
  const session = readSession();
  if (!session?.sessionId) return false;
  if (!isLoginLocation(session.location)) {
    sessionStorage.removeItem(SESSION_KEY);
    return false;
  }
  if (sessionIdleExpired(session)) {
    const last = Number(session.lastActivityAt || session.createdAt || 0);
    if (last && Date.now() - last > IDLE_MS) markIdleLogout();
    sessionStorage.removeItem(SESSION_KEY);
    return false;
  }
  return true;
}

export function touchAdminSession() {
  const session = readSession();
  if (!session?.sessionId) return;
  session.lastActivityAt = Date.now();
  session.expiresAt = Date.now() + IDLE_MS;
  writeSession(session);
}

export function loginAdmin(password: string, location: any) {
  if (password !== adminPassword()) return { ok: false as const, error: "Incorrect password" };
  if (!isLoginLocation(location)) return { ok: false as const, error: "Location required" };
  const now = Date.now();
  writeSession({
    sessionId: crypto.randomUUID(),
    createdAt: now,
    lastActivityAt: now,
    expiresAt: now + IDLE_MS,
    location,
    syncKey: password,
  });
  return { ok: true as const };
}

export function logoutAdmin() {
  sessionStorage.removeItem(SESSION_KEY);
}

export function adminPasswordMatches(password: string) {
  return password === adminPassword();
}

export function hasCustomAdminPassword() {
  return Boolean(readStoredAdminPassword());
}

export function getAdminSessionInfo() {
  const session = readSession();
  if (!session?.sessionId) return null;
  return {
    createdAt: Number(session.createdAt || 0),
    lastActivityAt: Number(session.lastActivityAt || 0),
    location: session.location || null,
  };
}

function refreshSessionSyncKey(password: string) {
  const session = readSession();
  if (!session?.sessionId) return;
  session.syncKey = password;
  writeSession(session);
}

export function changeAdminPassword({
  current,
  next,
  confirm,
}: {
  current: string;
  next: string;
  confirm: string;
}) {
  if (current !== adminPassword()) {
    return { ok: false as const, error: "Current password is incorrect" };
  }
  if (typeof next !== "string" || next.length < MIN_ADMIN_PASSWORD_LENGTH) {
    return { ok: false as const, error: `New password must be at least ${MIN_ADMIN_PASSWORD_LENGTH} characters` };
  }
  if (next !== confirm) {
    return { ok: false as const, error: "New passwords do not match" };
  }
  if (next === current) {
    return { ok: false as const, error: "New password must be different" };
  }
  try {
    localStorage.setItem(PASSWORD_STORAGE_KEY, JSON.stringify({ password: next }));
  } catch {
    return { ok: false as const, error: "Could not save the new password on this computer" };
  }
  refreshSessionSyncKey(next);
  return { ok: true as const };
}

export function resetAdminPassword(current: string) {
  if (!current) {
    return { ok: false as const, error: "Enter the current password to reset" };
  }
  if (current !== adminPassword()) {
    return { ok: false as const, error: "Current password is incorrect" };
  }
  if (!hasCustomAdminPassword()) {
    return { ok: false as const, error: "Already using the default password" };
  }
  try {
    localStorage.removeItem(PASSWORD_STORAGE_KEY);
  } catch {
    return { ok: false as const, error: "Could not reset the password on this computer" };
  }
  refreshSessionSyncKey(defaultAdminPassword());
  return { ok: true as const };
}
