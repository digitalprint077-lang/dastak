const SITE_KEY = "dastak:site-disabled";
const RECORDS_KEY = "dastak:records-disabled";

let siteDisabled = false;
let recordsDisabled = false;

export function isSiteDisabledCached() {
  return siteDisabled;
}

export function isRecordsDisabledCached() {
  return recordsDisabled;
}

function remember() {
  try {
    localStorage.setItem(SITE_KEY, siteDisabled ? "1" : "0");
    localStorage.setItem(RECORDS_KEY, recordsDisabled ? "1" : "0");
  } catch {
    /* ignore */
  }
}

function applyStatus(data: { disabled?: boolean; recordsDisabled?: boolean }) {
  if (typeof data?.disabled === "boolean") siteDisabled = data.disabled;
  if (typeof data?.recordsDisabled === "boolean") recordsDisabled = data.recordsDisabled;
  remember();
}

export async function refreshSiteStatus() {
  try {
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer =
      controller && typeof setTimeout !== "undefined" ? setTimeout(() => controller.abort(), 2500) : 0;
    const res = await fetch("/api/site-status", {
      cache: "no-store",
      credentials: "same-origin",
      signal: controller?.signal,
    });
    if (timer) clearTimeout(timer);
    if (res.ok) {
      applyStatus(await res.json());
      return siteDisabled;
    }
  } catch {
    /* use cache */
  }
  try {
    siteDisabled = localStorage.getItem(SITE_KEY) === "1";
    recordsDisabled = localStorage.getItem(RECORDS_KEY) === "1";
  } catch {
    siteDisabled = false;
    recordsDisabled = false;
  }
  return siteDisabled;
}

export async function setSiteDisabled(disabled: boolean, syncKey: string) {
  const res = await fetch("/api/site-status", {
    method: "PUT",
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
      "X-Admin-Sync-Key": syncKey,
    },
    body: JSON.stringify({ disabled: Boolean(disabled) }),
  });
  if (!res.ok) return false;
  applyStatus(await res.json().catch(() => ({ disabled: Boolean(disabled) })));
  return true;
}

export async function setRecordsDisabled(disabled: boolean, syncKey: string) {
  const res = await fetch("/api/site-status", {
    method: "PUT",
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
      "X-Admin-Sync-Key": syncKey,
    },
    body: JSON.stringify({ recordsDisabled: Boolean(disabled) }),
  });
  if (!res.ok) return false;
  applyStatus(await res.json().catch(() => ({ recordsDisabled: Boolean(disabled) })));
  return true;
}
