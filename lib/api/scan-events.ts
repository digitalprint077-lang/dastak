function matchFirst(ua: string, patterns: Array<[RegExp, string | ((match: RegExpMatchArray) => string)]>) {
  for (const [re, label] of patterns) {
    const match = ua.match(re);
    if (match) return typeof label === "function" ? label(match) : label;
  }
  return "";
}

function readDevice() {
  if (typeof navigator === "undefined") {
    return {
      userAgent: "",
      browser: "",
      os: "",
      deviceType: "Desktop",
      deviceLabel: "Desktop",
      language: "",
      screen: "",
      isMobile: false,
    };
  }
  const ua = navigator.userAgent || "";
  const touchPoints = Number(navigator.maxTouchPoints || 0);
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
  const tablet = /iPad|Tablet|Android(?!.*Mobile)/i.test(ua) || (/Macintosh/i.test(ua) && touchPoints > 1);
  const phone = /Mobi|Android.*Mobile|iPhone|iPod/i.test(ua);
  const deviceType = phone ? "Phone" : tablet ? "Tablet" : "Desktop";
  const width = Number(window.screen?.width) || 0;
  const height = Number(window.screen?.height) || 0;
  return {
    userAgent: ua.slice(0, 240),
    browser,
    os: /Macintosh/i.test(ua) && touchPoints > 1 ? "iPadOS" : os,
    deviceType,
    deviceLabel: deviceType,
    language: String(navigator.language || "").trim(),
    screen: width && height ? `${width}×${height}` : "",
    isMobile: deviceType !== "Desktop",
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

function scanIdFromResponse(data: any) {
  const id = data?.scan?.id ?? data?.id;
  return id == null ? "" : String(id);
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
