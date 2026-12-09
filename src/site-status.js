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
    /* ignore quota */
  }
}

function applyStatus(data) {
  if (typeof data?.disabled === "boolean") siteDisabled = data.disabled;
  if (typeof data?.recordsDisabled === "boolean") recordsDisabled = data.recordsDisabled;
  remember();
}

export async function refreshSiteStatus() {
  try {
    const res = await fetch("/api/site-status", {
      cache: "no-store",
      credentials: "same-origin",
    });
    if (res.ok) {
      applyStatus(await res.json());
      return siteDisabled;
    }
  } catch {
    /* use the last known flags */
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

export async function setSiteDisabled(disabled, syncKey) {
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

export async function setRecordsDisabled(disabled, syncKey) {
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

export function renderSiteDisabledPage() {
  return `
    <div class="site-offline">
      <div class="site-offline-card">
        <img class="site-offline-logo" src="/images/logo-dastak.png" alt="Dastak" />
        <p class="site-offline-kicker">Dastak</p>
        <h1>The public site is unavailable</h1>
        <p>Pages, previews, and print sheets are unavailable.</p>
      </div>
    </div>
  `;
}

export function renderRecordsDisabledPage() {
  return `
    <div class="site-offline">
      <div class="site-offline-card">
        <img class="site-offline-logo" src="/images/logo-dastak.png" alt="Dastak" />
        <p class="site-offline-kicker">Dastak</p>
        <h1>Records are off</h1>
        <p>Verify, preview, and print are paused for fitness certificates, PTA permits, PTA renewals, RTA permits, and arms licenses.</p>
        <div class="site-offline-actions">
          <a class="btn btn-primary" href="/">Back to Dastak</a>
        </div>
      </div>
    </div>
  `;
}
