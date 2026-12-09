function adminHeaders(syncKey) {
  return {
    "Content-Type": "application/json",
    "X-Admin-Sync-Key": syncKey,
  };
}

export async function saveLoginLocation(location, syncKey) {
  const res = await fetch("/api/login-locations", {
    method: "POST",
    credentials: "same-origin",
    headers: adminHeaders(syncKey),
    body: JSON.stringify({
      latitude: location?.latitude,
      longitude: location?.longitude,
      accuracy: location?.accuracy,
    }),
  });
  return res.ok;
}

export async function fetchLoginLocations(syncKey) {
  const res = await fetch("/api/login-locations", {
    cache: "no-store",
    credentials: "same-origin",
    headers: adminHeaders(syncKey),
  });
  if (!res.ok) return [];
  const data = await res.json().catch(() => ({}));
  return Array.isArray(data?.items) ? data.items : [];
}
