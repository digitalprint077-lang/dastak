import { readSignInDevice } from "./login-locations.js";

function adminHeaders(syncKey) {
  return {
    "Content-Type": "application/json",
    "X-Admin-Sync-Key": syncKey,
  };
}

function requestScanLocation() {
  if (typeof navigator === "undefined" || !navigator.geolocation) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };
    const timer = window.setTimeout(() => finish(null), 12000);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        window.clearTimeout(timer);
        const latitude = Number(position?.coords?.latitude);
        const longitude = Number(position?.coords?.longitude);
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
          finish(null);
          return;
        }
        finish({
          latitude,
          longitude,
          accuracy: Number(position.coords.accuracy),
        });
      },
      () => {
        window.clearTimeout(timer);
        finish(null);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  });
}

function scanIdFromResponse(data) {
  const id = data?.scan?.id ?? data?.id;
  return id == null ? "" : String(id);
}

function shouldSkipScan(kind, token) {
  try {
    const key = `dastak:scan:${kind}:${token}`;
    const raw = sessionStorage.getItem(key);
    if (!raw) return false;
    const last = Number(raw);
    if (!Number.isFinite(last)) return false;
    return Date.now() - last < 30 * 60 * 1000;
  } catch {
    return false;
  }
}

function markScanSent(kind, token) {
  try {
    sessionStorage.setItem(`dastak:scan:${kind}:${token}`, String(Date.now()));
  } catch {
    /* ignore */
  }
}

export async function reportQrScan({ kind, token, label = "", trackingId = "" }) {
  const cleanKind = String(kind || "").trim();
  const cleanToken = String(token || "").trim();
  if (!cleanKind || !cleanToken) return false;
  if (shouldSkipScan(cleanKind, cleanToken)) return false;

  const device = readSignInDevice();
  const res = await fetch("/api/scan-events", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      kind: cleanKind,
      token: cleanToken,
      label,
      trackingId,
      ...device,
    }),
  });
  if (!res.ok) return false;
  markScanSent(cleanKind, cleanToken);
  const saved = await res.json().catch(() => null);
  const id = scanIdFromResponse(saved);
  const location = await requestScanLocation();
  if (id && location) {
    await fetch("/api/scan-events", {
      method: "PATCH",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id,
        kind: cleanKind,
        token: cleanToken,
        latitude: location.latitude,
        longitude: location.longitude,
        accuracy: location.accuracy,
      }),
    }).catch(() => null);
  }
  return true;
}

function normalizeScanItem(item) {
  if (!item || typeof item !== "object") return item;
  return {
    ...item,
    trackingId: item.trackingId ?? item.tracking_id ?? "",
    capturedAt: item.capturedAt ?? item.captured_at,
    deviceType: item.deviceType ?? item.device_type ?? "",
    browser: item.browser ?? "",
    os: item.os ?? "",
    language: item.language ?? "",
    screen: item.screen ?? "",
    userAgent: item.userAgent ?? item.user_agent ?? "",
  };
}

export async function fetchScanEvents(syncKey) {
  const res = await fetch("/api/scan-events", {
    cache: "no-store",
    credentials: "same-origin",
    headers: adminHeaders(syncKey),
  });
  if (!res.ok) return [];
  const data = await res.json().catch(() => ({}));
  return Array.isArray(data?.items) ? data.items.map(normalizeScanItem) : [];
}

export async function deleteScanEvent(id, syncKey) {
  const rowId = Number(id);
  if (!Number.isFinite(rowId) || rowId <= 0) return false;
  const res = await fetch(`/api/scan-events?id=${encodeURIComponent(String(rowId))}`, {
    method: "DELETE",
    credentials: "same-origin",
    headers: adminHeaders(syncKey),
  });
  return res.ok;
}

export function scanKindLabel(kind) {
  switch (kind) {
    case "certificate":
      return "Fitness certificate";
    case "permit":
      return "Route permit";
    case "rta_permit":
      return "RTA permit";
    case "pta_renewal":
      return "PTA renewal";
    case "arms_license":
      return "Arms license";
    default:
      return "Record";
  }
}
