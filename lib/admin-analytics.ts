import { daysUntil } from "@/lib/api/records";
import { normalizeRegistryItem } from "@/lib/admin-forms";

const EVENTS_KEY = "dastak:analytics:events";

export function getAnalyticsEvents(limit = 800) {
  try {
    const raw = localStorage.getItem(EVENTS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return (Array.isArray(parsed) ? parsed : []).slice(0, limit);
  } catch {
    return [];
  }
}

export function clearAnalyticsEvents() {
  localStorage.removeItem(EVENTS_KEY);
}

export function formatRelativeTime(iso: string) {
  const t = new Date(iso).getTime();
  if (!Number.isFinite(t)) return "—";
  const diff = Date.now() - t;
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return `${days}d ago`;
}

export function formatEventLabel(event: any) {
  const type = String(event?.type || "");
  if (type.includes("print")) return "Print";
  if (type.includes("view")) return "Preview";
  if (type.includes("save")) return "Saved";
  if (type.includes("lookup")) return event.success ? "Lookup found" : "Lookup missed";
  return type || "Event";
}

export function eventKind(event: any) {
  if (event?.kind) return event.kind;
  const type = String(event?.type || "");
  if (type.startsWith("renewal_")) return "renewal";
  if (type.startsWith("rta_")) return "rta";
  if (type.startsWith("permit_")) return "permit";
  if (type.startsWith("arms_")) return "arms";
  return "fitness";
}

export function analyticsKindFromView(view: string) {
  if (view === "permit-analytics") return "permit";
  if (view === "rta-permit-analytics") return "rta";
  if (view === "pta-renewal-analytics") return "renewal";
  return "fitness";
}

export function buildTrackingRows(rows: any[], kind: string) {
  return rows.map((row) => {
    const item = normalizeRegistryItem(row, kind === "fitness" ? "certificate" : kind === "arms" ? "arms_license" : kind === "renewal" ? "pta_renewal" : kind === "rta" ? "rta_permit" : "permit");
    return {
      ...item,
      daysLeft: daysUntil(item.expiryDate),
      kind,
    };
  });
}

export function computeMetrics(rows: any[], events: any[], periodDays: number) {
  const since = Date.now() - periodDays * 86400000;
  const windowEvents = events.filter((event) => new Date(event.at).getTime() >= since);
  let expiringSoon = 0;
  let expired = 0;
  let renewalWindow = 0;
  const districts = new Map<string, number>();
  for (const row of rows) {
    const d = row.daysLeft ?? daysUntil(row.expiryDate);
    if (d != null && d < 0) expired += 1;
    else if (d != null && d <= 30) expiringSoon += 1;
    else if (d != null && d <= 90) renewalWindow += 1;
    const district = row.district || "—";
    districts.set(district, (districts.get(district) || 0) + 1);
  }
  const views = windowEvents.filter((e) => String(e.type).includes("view")).length;
  const prints = windowEvents.filter((e) => String(e.type).includes("print")).length;
  const lookups = windowEvents.filter((e) => String(e.type).includes("lookup")).length;
  const successfulLookups = windowEvents.filter((e) => String(e.type).includes("lookup") && e.success).length;
  const saves = windowEvents.filter((e) => String(e.type).includes("save")).length;
  const topDistricts = [...districts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  return {
    total: rows.length,
    saved: rows.length,
    expiringSoon,
    expired,
    renewalWindow,
    views7d: views,
    prints7d: prints,
    lookups7d: lookups,
    successfulLookups7d: successfulLookups,
    lookupSuccessRate: lookups ? Math.round((successfulLookups / lookups) * 100) : null,
    adminSaves: saves,
    topDistricts,
  };
}

export function dailyBuckets(periodDays: number, events: any[]) {
  const buckets = [];
  for (let i = periodDays - 1; i >= 0; i -= 1) {
    const day = new Date();
    day.setHours(0, 0, 0, 0);
    day.setDate(day.getDate() - i);
    const key = day.toISOString().slice(0, 10);
    const dayEvents = events.filter((event) => String(event.at || "").slice(0, 10) === key);
    const views = dayEvents.filter((e) => String(e.type).includes("view")).length;
    const prints = dayEvents.filter((e) => String(e.type).includes("print")).length;
    buckets.push({
      key,
      label: day.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" }),
      weekday: day.toLocaleDateString(undefined, { weekday: "short" }),
      date: day.toLocaleDateString(undefined, { day: "numeric", month: "short" }),
      views,
      prints,
      total: views + prints,
    });
  }
  return buckets;
}

export function exportAnalyticsCsv(rows: any[], kind: string) {
  const header = ["token", "name", "trackingId", "district", "status", "issueDate", "expiryDate", "daysLeft", "kind"];
  const lines = [header.join(",")];
  for (const row of rows) {
    lines.push(
      [row.token, row.name, row.trackingId, row.district, row.status, row.issueDate, row.expiryDate, row.daysLeft, kind]
        .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
        .join(",")
    );
  }
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `dastak-analytics-${kind}-${Date.now()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
