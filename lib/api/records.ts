import { certificateNumberMatches } from "@/lib/cert-number.js";

export type RecordKind = "certificate" | "permit" | "rta_permit" | "pta_renewal" | "arms_license";

async function getJson(url: string) {
  const res = await fetch(url, { cache: "no-store", credentials: "same-origin" });
  const type = res.headers.get("content-type") || "";
  if (!res.ok || type.includes("text/html")) return null;
  try {
    return await res.json();
  } catch {
    return null;
  }
}

export async function fetchCertificate(slug: string) {
  const api = await getJson(`/api/certificate/${encodeURIComponent(slug)}`);
  if (api) return api;
  const direct = await getJson(`/certs/${encodeURIComponent(slug)}.json`);
  if (direct) return direct;
  const bundle = await getJson("/published-certificates.json");
  const certificates = bundle?.certificates && typeof bundle.certificates === "object" ? bundle.certificates : {};
  const id = String(slug || "").trim();
  if (certificates[id]) return { token: id, status: certificates[id].status || "Issued", values: certificates[id].values || {} };
  for (const [token, payload] of Object.entries(certificates) as [string, any][]) {
    const values = payload?.values || {};
    const tracking = String(values["Tracking ID"] ?? "").trim();
    if (tracking === id || certificateNumberMatches(values, id)) {
      return { token, status: payload?.status || "Issued", values };
    }
  }
  return null;
}

export async function fetchPermit(slug: string) {
  return getJson(`/api/permit/${encodeURIComponent(slug)}`);
}

export async function fetchRtaPermit(slug: string) {
  return getJson(`/api/rta-permit/${encodeURIComponent(slug)}`);
}

export async function fetchPtaRenewal(slug: string) {
  return getJson(`/api/pta-renewal/${encodeURIComponent(slug)}`);
}

export async function fetchArmsLicense(slug: string) {
  return getJson(`/api/arms-license/${encodeURIComponent(slug)}`);
}

async function readCertificateListPage(syncKey: string, page: number) {
  const res = await fetch(`/api/certificates?list=1&page=${page}&limit=100`, {
    cache: "no-store",
    credentials: "same-origin",
    headers: { "X-Admin-Sync-Key": syncKey },
  });
  if (!res.ok) return null;
  return res.json().catch(() => null);
}

export async function listCertificates(syncKey: string) {
  const first = await readCertificateListPage(syncKey, 1);
  if (!first) return [];
  const items = Array.isArray(first?.items) ? [...first.items] : Array.isArray(first) ? [...first] : [];
  const totalPages = Math.max(1, Number(first?.totalPages) || 1);
  for (let page = 2; page <= totalPages; page += 1) {
    const next = await readCertificateListPage(syncKey, page);
    const batch = Array.isArray(next?.items) ? next.items : [];
    items.push(...batch);
  }
  const seen = new Set<string>();
  return items.filter((row) => {
    const token = String(row?.token || "");
    if (!token || seen.has(token)) return false;
    seen.add(token);
    return true;
  });
}

export async function listPermits(syncKey: string) {
  const res = await fetch("/api/permits?list=1", {
    cache: "no-store",
    credentials: "same-origin",
    headers: { "X-Admin-Sync-Key": syncKey },
  });
  if (!res.ok) return [];
  const data = await res.json().catch(() => null);
  return Array.isArray(data?.items) ? data.items : Array.isArray(data) ? data : [];
}

export async function listRtaPermits(syncKey: string) {
  const res = await fetch("/api/rta-permits?list=1", {
    cache: "no-store",
    credentials: "same-origin",
    headers: { "X-Admin-Sync-Key": syncKey },
  });
  if (!res.ok) return [];
  const data = await res.json().catch(() => null);
  return Array.isArray(data?.items) ? data.items : Array.isArray(data) ? data : [];
}

export async function listPtaRenewals(syncKey: string) {
  const res = await fetch("/api/pta-renewals?list=1", {
    cache: "no-store",
    credentials: "same-origin",
    headers: { "X-Admin-Sync-Key": syncKey },
  });
  if (!res.ok) return [];
  const data = await res.json().catch(() => null);
  return Array.isArray(data?.items) ? data.items : Array.isArray(data) ? data : [];
}

export async function listArmsLicenses(syncKey: string) {
  const res = await fetch("/api/arms-licenses?list=1", {
    cache: "no-store",
    credentials: "same-origin",
    headers: { "X-Admin-Sync-Key": syncKey },
  });
  if (!res.ok) return [];
  const data = await res.json().catch(() => null);
  return Array.isArray(data?.items) ? data.items : Array.isArray(data) ? data : [];
}

export async function saveRecord(kind: RecordKind, token: string, payload: unknown, syncKey: string) {
  const path =
    kind === "certificate"
      ? `/api/certificate/${encodeURIComponent(token)}`
      : kind === "permit"
        ? `/api/permit/${encodeURIComponent(token)}`
        : kind === "rta_permit"
          ? `/api/rta-permit/${encodeURIComponent(token)}`
          : kind === "pta_renewal"
            ? `/api/pta-renewal/${encodeURIComponent(token)}`
            : `/api/arms-license/${encodeURIComponent(token)}`;
  const res = await fetch(path, {
    method: "PUT",
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
      "X-Admin-Sync-Key": syncKey,
    },
    body: JSON.stringify(payload),
  });
  return res.ok;
}

export async function deleteRecord(kind: RecordKind, token: string, syncKey: string) {
  const path =
    kind === "certificate"
      ? `/api/certificate/${encodeURIComponent(token)}`
      : kind === "permit"
        ? `/api/permit/${encodeURIComponent(token)}`
        : kind === "rta_permit"
          ? `/api/rta-permit/${encodeURIComponent(token)}`
          : kind === "pta_renewal"
            ? `/api/pta-renewal/${encodeURIComponent(token)}`
            : `/api/arms-license/${encodeURIComponent(token)}`;
  const res = await fetch(path, {
    method: "DELETE",
    credentials: "same-origin",
    headers: { "X-Admin-Sync-Key": syncKey },
  });
  return res.ok;
}

export function daysUntil(dateStr?: string | null) {
  if (!dateStr) return null;
  const d = new Date(String(dateStr));
  if (Number.isNaN(d.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  d.setHours(0, 0, 0, 0);
  return Math.round((d.getTime() - today.getTime()) / 86400000);
}

export function pickValues(record: any): Record<string, string> {
  return (record?.values || record || {}) as Record<string, string>;
}
