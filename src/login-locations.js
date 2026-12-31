function adminHeaders(syncKey) {
  return {
    "Content-Type": "application/json",
    "X-Admin-Sync-Key": syncKey,
  };
}

function matchFirst(ua, patterns) {
  for (const [re, label] of patterns) {
    const match = ua.match(re);
    if (match) return typeof label === "function" ? label(match) : label;
  }
  return "";
}

export function readSignInDevice() {
  const ua = String(navigator.userAgent || "");
  const browser =
    matchFirst(ua, [
      [/Edg\/([\d.]+)/, (m) => `Edge ${m[1]}`],
      [/OPR\/([\d.]+)/, (m) => `Opera ${m[1]}`],
      [/Chrome\/([\d.]+)/, (m) => `Chrome ${m[1]}`],
      [/Firefox\/([\d.]+)/, (m) => `Firefox ${m[1]}`],
      [/Version\/([\d.]+).*Safari/, (m) => `Safari ${m[1]}`],
      [/Safari\/([\d.]+)/, (m) => `Safari ${m[1]}`],
    ]) || "Unknown browser";
  const os =
    matchFirst(ua, [
      [/Windows NT 10\.0/, "Windows 10/11"],
      [/Windows NT 6\.3/, "Windows 8.1"],
      [/Windows NT 6\.1/, "Windows 7"],
      [/Mac OS X ([\d_]+)/, (m) => `macOS ${m[1].replace(/_/g, ".")}`],
      [/Android ([\d.]+)/, (m) => `Android ${m[1]}`],
      [/iPhone OS ([\d_]+)/, (m) => `iOS ${m[1].replace(/_/g, ".")}`],
      [/iPad; CPU OS ([\d_]+)/, (m) => `iPadOS ${m[1].replace(/_/g, ".")}`],
      [/Linux/, "Linux"],
    ]) || "Unknown OS";
  const touchPoints = Number(navigator.maxTouchPoints || 0);
  const deviceType = /Mobi|Android.*Mobile|iPhone|iPod/i.test(ua)
    ? "Phone"
    : /iPad|Tablet|Android(?!.*Mobile)/i.test(ua) || (/Macintosh/i.test(ua) && touchPoints > 1)
      ? "Tablet"
      : "Desktop";
  const language = String(navigator.language || "").trim() || "—";
  const width = Number(window.screen?.width) || 0;
  const height = Number(window.screen?.height) || 0;
  const screen = width && height ? `${width}×${height}` : "—";
  return {
    browser,
    os,
    deviceType,
    language,
    screen,
    userAgent: ua.slice(0, 240),
  };
}

export async function saveLoginLocation(location, syncKey) {
  const device = readSignInDevice();
  const res = await fetch("/api/login-locations", {
    method: "POST",
    credentials: "same-origin",
    headers: adminHeaders(syncKey),
    body: JSON.stringify({
      latitude: location?.latitude,
      longitude: location?.longitude,
      accuracy: location?.accuracy,
      ...device,
    }),
  });
  return res.ok;
}

function normalizeLoginItem(item) {
  if (!item || typeof item !== "object") return item;
  return {
    ...item,
    capturedAt: item.capturedAt ?? item.captured_at,
    deviceType: item.deviceType ?? item.device_type ?? "",
    browser: item.browser ?? "",
    os: item.os ?? "",
    language: item.language ?? "",
    screen: item.screen ?? "",
    userAgent: item.userAgent ?? item.user_agent ?? "",
  };
}

export async function fetchLoginLocations(syncKey) {
  const res = await fetch("/api/login-locations", {
    cache: "no-store",
    credentials: "same-origin",
    headers: adminHeaders(syncKey),
  });
  if (!res.ok) return [];
  const data = await res.json().catch(() => ({}));
  return Array.isArray(data?.items) ? data.items.map(normalizeLoginItem) : [];
}

export async function deleteLoginLocation(id, syncKey) {
  const rowId = Number(id);
  if (!Number.isFinite(rowId) || rowId <= 0) return false;
  const res = await fetch(`/api/login-locations?id=${encodeURIComponent(String(rowId))}`, {
    method: "DELETE",
    credentials: "same-origin",
    headers: adminHeaders(syncKey),
  });
  return res.ok;
}
