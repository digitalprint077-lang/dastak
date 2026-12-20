export async function fetchLoginLocations(syncKey: string) {
  const res = await fetch("/api/login-locations", {
    cache: "no-store",
    credentials: "same-origin",
    headers: { "X-Admin-Sync-Key": syncKey },
  });
  if (!res.ok) return [];
  const data = await res.json().catch(() => null);
  return Array.isArray(data?.items) ? data.items : Array.isArray(data) ? data : [];
}

export async function saveLoginLocation(payload: Record<string, unknown>, syncKey: string) {
  const res = await fetch("/api/login-locations", {
    method: "POST",
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
      "X-Admin-Sync-Key": syncKey,
    },
    body: JSON.stringify(payload),
  });
  return res.ok;
}

export async function deleteLoginLocation(id: string, syncKey: string) {
  const res = await fetch(`/api/login-locations?id=${encodeURIComponent(id)}`, {
    method: "DELETE",
    credentials: "same-origin",
    headers: { "X-Admin-Sync-Key": syncKey },
  });
  return res.ok;
}

export function requestLoginLocation(): Promise<{
  latitude: number;
  longitude: number;
  accuracy?: number;
  placeLabel?: string;
} | null> {
  if (typeof navigator === "undefined" || !navigator.geolocation) return Promise.resolve(null);
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const latitude = Number(position?.coords?.latitude);
        const longitude = Number(position?.coords?.longitude);
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
          resolve(null);
          return;
        }
        resolve({
          latitude,
          longitude,
          accuracy: Number(position.coords.accuracy),
          placeLabel: `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
        });
      },
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  });
}

export function readSignInDevice() {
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
