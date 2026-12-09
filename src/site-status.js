const STORAGE_KEY = "dastak:site-disabled";

let cached = false;

export function isSiteDisabledCached() {
  return cached;
}

export async function refreshSiteStatus() {
  try {
    const res = await fetch("/api/site-status", {
      cache: "no-store",
      credentials: "same-origin",
    });
    if (res.ok) {
      const data = await res.json();
      cached = Boolean(data?.disabled);
      try {
        localStorage.setItem(STORAGE_KEY, cached ? "1" : "0");
      } catch {
        /* ignore quota */
      }
      return cached;
    }
  } catch {
    /* use the last known flag */
  }
  try {
    cached = localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    cached = false;
  }
  return cached;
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
  cached = Boolean(disabled);
  try {
    localStorage.setItem(STORAGE_KEY, cached ? "1" : "0");
  } catch {
    /* ignore quota */
  }
  return true;
}

export function renderSiteDisabledPage() {
  return `
    <div class="site-offline">
      <div class="site-offline-card">
        <img class="site-offline-logo" src="/images/logo-dastak.png" alt="Dastak" />
        <p class="site-offline-kicker">Dastak</p>
        <h1>The public site is off</h1>
        <p>Pages, previews, and print sheets are paused. Staff can turn the site back on from the admin workspace.</p>
        <div class="site-offline-actions">
          <a class="btn btn-primary" href="/admin">Staff sign in</a>
        </div>
      </div>
    </div>
  `;
}
