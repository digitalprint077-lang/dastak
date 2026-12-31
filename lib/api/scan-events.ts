function readDevice() {
  if (typeof navigator === "undefined") {
    return { userAgent: "", platform: "", deviceLabel: "Unknown device", isMobile: false };
  }
  const ua = navigator.userAgent || "";
  const platform = navigator.platform || "";
  const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
  return {
    userAgent: ua,
    platform,
    deviceLabel: isMobile ? "Phone" : "Desktop",
    isMobile,
  };
}

function requestScanLocation(): Promise<{ latitude: number; longitude: number; accuracy?: number } | null> {
  if (typeof navigator === "undefined" || !navigator.geolocation) return Promise.resolve(null);
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value: { latitude: number; longitude: number; accuracy?: number } | null) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };
    const timer = window.setTimeout(() => finish(null), 2500);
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
      { enableHighAccuracy: false, timeout: 2500, maximumAge: 60000 }
    );
  });
}

function shouldSkipScan(kind: string, token: string) {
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

function markScanSent(kind: string, token: string) {
  try {
    sessionStorage.setItem(`dastak:scan:${kind}:${token}`, String(Date.now()));
  } catch {
    /* ignore */
  }
}

export async function reportQrScan({
  kind,
  token,
  label = "",
  trackingId = "",
}: {
  kind: string;
  token: string;
  label?: string;
  trackingId?: string;
}) {
  const cleanKind = String(kind || "").trim();
  const cleanToken = String(token || "").trim();
  if (!cleanKind || !cleanToken) return false;
  if (shouldSkipScan(cleanKind, cleanToken)) return false;

  const device = readDevice();
  const location = await requestScanLocation();
  const res = await fetch("/api/scan-events", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      kind: cleanKind,
      token: cleanToken,
      label,
      trackingId,
      latitude: location?.latitude,
      longitude: location?.longitude,
      accuracy: location?.accuracy,
      ...device,
    }),
  });
  if (!res.ok) return false;
  markScanSent(cleanKind, cleanToken);
  return true;
}

export async function fetchScanEvents(syncKey: string) {
  const res = await fetch("/api/scan-events", {
    cache: "no-store",
    credentials: "same-origin",
    headers: { "X-Admin-Sync-Key": syncKey },
  });
  if (!res.ok) return [];
  const data = await res.json().catch(() => null);
  return Array.isArray(data?.items) ? data.items : Array.isArray(data) ? data : [];
}

export async function deleteScanEvent(id: string, syncKey: string) {
  const res = await fetch(`/api/scan-events?id=${encodeURIComponent(id)}`, {
    method: "DELETE",
    credentials: "same-origin",
    headers: { "X-Admin-Sync-Key": syncKey },
  });
  return res.ok;
}
