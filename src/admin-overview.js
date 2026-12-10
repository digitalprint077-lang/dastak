import {
  buildFitnessTrackingRows,
  buildPermitTrackingRows,
  mergeAnalyticsRows,
  mergePermitAnalyticsRows,
  dailyActivityBuckets,
  getAnalyticsEvents,
  eventRecordKind,
  EVENT_TYPES,
  formatRelativeTime,
  daysUntilExpiry,
} from "./analytics.js";
import { listSavedTokens, getCertificateForEdit, isCertificateSaved } from "./certificates.js";
import { fetchAdminCertificateList } from "./admin-cert-api.js";
import {
  listSavedPermitTokens,
  getPermitForEdit,
  isPermitSaved,
  fetchPermitList,
} from "./permits.js";
import {
  listSavedPermitTokens as listSavedRtaPermitTokens,
  getPermitForEdit as getRtaPermitForEdit,
  isPermitSaved as isRtaPermitSaved,
  fetchPermitList as fetchRtaPermitList,
} from "./rta-permits.js";
import { listArmsLicenseSummaries, fetchArmsLicenseList } from "./arms-licenses.js";
import {
  listSavedPermitTokens as listSavedRenewalTokens,
  getPermitForEdit as getRenewalForEdit,
  isPermitSaved as isRenewalSaved,
  fetchPermitList as fetchRenewalList,
} from "./pta-renewal-permits.js";

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/"/g, "&quot;");
}

function ovIcon(paths) {
  return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
}

function greetingLabel() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function todayLabel() {
  return new Date().toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

function clockParts(now = new Date()) {
  const hour24 = now.getHours();
  const hour12 = hour24 % 12 || 12;
  let zone = "";
  try {
    zone =
      new Intl.DateTimeFormat(undefined, { timeZoneName: "short" })
        .formatToParts(now)
        .find((part) => part.type === "timeZoneName")?.value || "";
  } catch {
    zone = "";
  }
  return {
    h: pad2(hour12),
    m: pad2(now.getMinutes()),
    s: pad2(now.getSeconds()),
    ampm: hour24 >= 12 ? "PM" : "AM",
    zone,
  };
}

let overviewClockTimer = 0;

export function stopAdminOverviewClock() {
  if (overviewClockTimer) {
    window.clearInterval(overviewClockTimer);
    overviewClockTimer = 0;
  }
}

export function startAdminOverviewClock() {
  stopAdminOverviewClock();
  const root = document.getElementById("admin-ov-clock");
  if (!root) return;

  const tick = () => {
    const el = document.getElementById("admin-ov-clock");
    if (!el) {
      stopAdminOverviewClock();
      return;
    }
    const parts = clockParts();
    const set = (key, value) => {
      const node = el.querySelector(`[data-clock-${key}]`);
      if (node) node.textContent = value;
    };
    set("h", parts.h);
    set("m", parts.m);
    set("s", parts.s);
    set("ampm", parts.ampm);
    set("zone", parts.zone);
    el.setAttribute(
      "aria-label",
      `Current time ${parts.h}:${parts.m}:${parts.s} ${parts.ampm}${parts.zone ? ` ${parts.zone}` : ""}`
    );
    const greet = document.querySelector(".admin-ov-greet");
    if (greet) greet.textContent = greetingLabel();
    const date = document.querySelector(".admin-ov-date");
    if (date) date.textContent = todayLabel();
  };

  tick();
  overviewClockTimer = window.setInterval(tick, 1000);
}

function chartDayParts(key) {
  const day = new Date(`${key}T12:00:00`);
  return {
    weekday: day.toLocaleDateString(undefined, { weekday: "short" }),
    date: String(day.getDate()),
  };
}

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function summaryPills(live, expiring, expired) {
  return `
    <div class="admin-ov-pills">
      <span class="admin-ov-pill admin-ov-pill-ok">Live <strong>${live}</strong></span>
      <span class="admin-ov-pill admin-ov-pill-warn">Expiring <strong>${expiring}</strong></span>
      <span class="admin-ov-pill admin-ov-pill-danger">Expired <strong>${expired}</strong></span>
    </div>
  `;
}

function serviceCard({ tone, href, icon, label, sub, count, live, expiring, expired }) {
  return `
    <a class="admin-ov-summary-card admin-ov-card-${tone}" href="${href}">
      <span class="admin-ov-card-top">
        <span class="admin-ov-summary-icon" aria-hidden="true">${ovIcon(icon)}</span>
        <span class="admin-ov-summary-open" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg></span>
      </span>
      <p class="admin-ov-summary-value">${count}</p>
      <span class="admin-ov-summary-main">
        <p class="admin-ov-summary-label">${label}</p>
        <p class="admin-ov-summary-sub">${sub}</p>
      </span>
      ${summaryPills(live, expiring, expired)}
    </a>
  `;
}

function quietEventLabel(event) {
  switch (event.type) {
    case EVENT_TYPES.CERT_VIEW:
      return event.success === false ? "Fitness not found" : "Fitness preview";
    case EVENT_TYPES.CERT_PRINT:
      return "Fitness print";
    case EVENT_TYPES.ADMIN_SAVE:
      return "Fitness saved";
    case EVENT_TYPES.PERMIT_VIEW:
      if (event.kind === "arms") return event.success === false ? "Arms not found" : "Arms preview";
      return event.success === false ? "PTA not found" : "PTA preview";
    case EVENT_TYPES.PERMIT_PRINT:
      return "PTA print";
    case EVENT_TYPES.PERMIT_SAVE:
      return "PTA saved";
    case EVENT_TYPES.RTA_VIEW:
      return event.success === false ? "RTA not found" : "RTA preview";
    case EVENT_TYPES.RTA_PRINT:
      return "RTA print";
    case EVENT_TYPES.RTA_SAVE:
      return "RTA saved";
    case EVENT_TYPES.RENEWAL_VIEW:
      return event.success === false ? "PTA renewal not found" : "PTA renewal preview";
    case EVENT_TYPES.RENEWAL_PRINT:
      return "PTA renewal print";
    case EVENT_TYPES.RENEWAL_SAVE:
      return "PTA renewal saved";
    case EVENT_TYPES.TRACK_LOOKUP:
      return event.success ? "Track found" : "Track not found";
    case EVENT_TYPES.VERIFY_LOOKUP:
      return event.success ? "Verify found" : "Verify not found";
    default:
      return event.type || "Event";
  }
}

function activityTone(event) {
  const type = String(event.type || "");
  if (type.includes("print")) return "print";
  if (type.includes("save")) return "save";
  if (event.success === false) return "warn";
  return "view";
}

export function buildLocalOverviewRows() {
  return buildFitnessTrackingRows(listSavedTokens(), getCertificateForEdit, isCertificateSaved);
}

export function buildLocalPermitOverviewRows() {
  return buildPermitTrackingRows(listSavedPermitTokens(), getPermitForEdit, isPermitSaved);
}

export function buildLocalRtaPermitOverviewRows() {
  return buildPermitTrackingRows(listSavedRtaPermitTokens(), getRtaPermitForEdit, isRtaPermitSaved, "rta");
}

export function buildLocalRenewalOverviewRows() {
  return buildPermitTrackingRows(listSavedRenewalTokens(), getRenewalForEdit, isRenewalSaved, "renewal");
}

export function buildLocalArmsOverviewRows() {
  return listArmsLicenseSummaries().map((item) => ({
    token: item.token,
    trackingId: item.trackingId || item.licenseNo || "—",
    applicant: item.holder || "—",
    district: item.district || "—",
    issue: item.issueDate || "",
    expiry: item.expiryDate || "",
    daysLeft: daysUntilExpiry(item.expiryDate),
    saved: true,
    kind: "arms",
    certStatus: item.status || "Issued",
  }));
}

export function computeRegistryPublishCounts(rows) {
  let live = 0;
  let local = 0;
  for (const row of rows) {
    if (row.fromServer) live += 1;
    else if (row.saved) local += 1;
  }
  const pending = Math.max(0, rows.length - live - local);
  return { live, pending, local };
}

function countByFitness(rows) {
  const buckets = { active: 0, expiring: 0, renewal: 0, expired: 0, unknown: 0 };
  for (const row of rows) {
    const d = row.daysLeft;
    if (d == null) buckets.unknown += 1;
    else if (d < 0) buckets.expired += 1;
    else if (d <= 30) buckets.expiring += 1;
    else if (d <= 90) buckets.renewal += 1;
    else buckets.active += 1;
  }
  return buckets;
}

function renderActivityChartOverview(buckets) {
  const max = Math.max(1, ...buckets.map((b) => b.total));
  const hasData = buckets.some((b) => b.total > 0);
  if (!hasData) {
    return `
      <div class="admin-ov-empty">
        <span class="admin-ov-empty-icon">${ovIcon(`<path d="M3 3v18h18"/><path d="M7 16v-5"/><path d="M12 16V8"/><path d="M17 16v-9"/>`)}</span>
        <p>No public views or prints in the last 7 days.</p>
      </div>
    `;
  }
  const today = todayKey();
  const bars = buckets
    .map((b) => {
      const stackH = Math.round((b.total / max) * 100);
      const viewH = b.total ? Math.round((b.views / b.total) * 100) : 0;
      const printH = 100 - viewH;
      const parts = chartDayParts(b.key);
      const todayClass = b.key === today ? " is-today" : "";
      return `
        <div class="admin-ov-chart-col${todayClass}" title="${escapeHtml(b.label)}: ${b.total} events">
          <span class="admin-ov-chart-count">${b.total || ""}</span>
          <div class="admin-ov-chart-stack" style="height: ${Math.max(stackH, b.total ? 8 : 2)}%">
            <span class="admin-ov-chart-seg admin-ov-chart-prints" style="flex: ${printH}"></span>
            <span class="admin-ov-chart-seg admin-ov-chart-views" style="flex: ${viewH}"></span>
          </div>
          <span class="admin-ov-chart-label"><strong>${escapeHtml(parts.weekday)}</strong>${escapeHtml(parts.date)}</span>
        </div>
      `;
    })
    .join("");
  return `<div class="admin-ov-chart-bars">${bars}</div>`;
}

function editorHref(row) {
  if (row.kind === "renewal") return `/admin/dashboard?view=pta-renewals&token=${encodeURIComponent(row.token)}`;
  if (row.kind === "arms") return `/admin/dashboard?view=arms-licenses&token=${encodeURIComponent(row.token)}`;
  if (row.kind === "rta") return `/admin/dashboard?view=rta-permits&token=${encodeURIComponent(row.token)}`;
  return row.kind === "permit"
    ? `/admin/dashboard?view=permits&token=${encodeURIComponent(row.token)}`
    : `/admin/dashboard?token=${encodeURIComponent(row.token)}`;
}

function overviewKindLabel(kind) {
  if (kind === "renewal") return "PTA renewal";
  if (kind === "arms") return "Arms";
  if (kind === "rta") return "RTA";
  if (kind === "permit") return "PTA";
  return "Fitness";
}

function attentionBanner(copy, href, goLabel) {
  return `
      <a class="admin-ov-attention" href="${escapeHtml(href)}">
        <span class="admin-ov-attention-icon" aria-hidden="true">${ovIcon(`<path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><path d="M12 9v4"/><path d="M12 17h.01"/>`)}</span>
        <span class="admin-ov-attention-copy">${copy}</span>
        <span class="admin-ov-attention-go">${escapeHtml(goLabel)}</span>
      </a>`;
}

export function renderAdminOverviewPage(rows, permitRows = [], rtaPermitRows = [], armsRows = [], renewalRows = []) {
  const fitnessRows = rows;
  const permitList = permitRows;
  const rtaList = rtaPermitRows;
  const armsList = armsRows;
  const renewalList = renewalRows;
  const overallRows = [...fitnessRows, ...permitList, ...rtaList, ...armsList, ...renewalList];
  const publish = computeRegistryPublishCounts(fitnessRows);
  const permitPublish = computeRegistryPublishCounts(permitList);
  const rtaPublish = computeRegistryPublishCounts(rtaList);
  const armsPublish = computeRegistryPublishCounts(armsList);
  const renewalPublish = computeRegistryPublishCounts(renewalList);
  const fitness = countByFitness(fitnessRows);
  const permits = countByFitness(permitList);
  const rtaPermits = countByFitness(rtaList);
  const arms = countByFitness(armsList);
  const renewals = countByFitness(renewalList);
  const buckets = dailyActivityBuckets(7);
  const recent = getAnalyticsEvents(8);

  const expiringList = overallRows
    .filter((r) => r.daysLeft != null && r.daysLeft >= 0 && r.daysLeft <= 30)
    .sort((a, b) => (a.daysLeft ?? 999) - (b.daysLeft ?? 999))
    .slice(0, 8);

  const activityHtml = recent
    .map((event) => {
      const kind = eventRecordKind(event);
      const tone = activityTone(event);
      return `
      <li class="admin-ov-activity-item admin-ov-activity-${tone}">
        <span class="admin-ov-activity-dot" aria-hidden="true"></span>
        <div>
          <p class="admin-ov-activity-title">${escapeHtml(quietEventLabel(event))}</p>
          <p class="admin-ov-activity-meta">${escapeHtml(overviewKindLabel(kind))} · ${escapeHtml([event.trackingId, event.token].filter(Boolean).join(" · ") || "—")}</p>
        </div>
        <time>${formatRelativeTime(event.at)}</time>
      </li>`;
    })
    .join("");

  const fitnessBits = [];
  if (fitness.expiring) fitnessBits.push(`${fitness.expiring} expiring within 30 days`);
  if (fitness.expired) fitnessBits.push(`${fitness.expired} already expired`);
  const permitBits = [];
  if (permits.expiring) permitBits.push(`${permits.expiring} expiring within 30 days`);
  if (permits.expired) permitBits.push(`${permits.expired} already expired`);
  const rtaBits = [];
  if (rtaPermits.expiring) rtaBits.push(`${rtaPermits.expiring} expiring within 30 days`);
  if (rtaPermits.expired) rtaBits.push(`${rtaPermits.expired} already expired`);
  const armsBits = [];
  if (arms.expiring) armsBits.push(`${arms.expiring} expiring within 30 days`);
  if (arms.expired) armsBits.push(`${arms.expired} already expired`);
  const renewalBits = [];
  if (renewals.expiring) renewalBits.push(`${renewals.expiring} expiring within 30 days`);
  if (renewals.expired) renewalBits.push(`${renewals.expired} already expired`);
  const attentionItems = [
    fitnessBits.length
      ? attentionBanner(
          `<strong>Fitness needs attention.</strong> ${escapeHtml(fitnessBits.join(" · "))}.`,
          "/admin/dashboard?view=registry",
          "Review"
        )
      : "",
    permitBits.length
      ? attentionBanner(
          `<strong>PTA permits need attention.</strong> ${escapeHtml(permitBits.join(" · "))}.`,
          "/admin/dashboard?view=permits",
          "Review"
        )
      : "",
    rtaBits.length
      ? attentionBanner(
          `<strong>RTA permits need attention.</strong> ${escapeHtml(rtaBits.join(" · "))}.`,
          "/admin/dashboard?view=rta-permits",
          "Review"
        )
      : "",
    armsBits.length
      ? attentionBanner(
          `<strong>Arms licenses need attention.</strong> ${escapeHtml(armsBits.join(" · "))}.`,
          "/admin/dashboard?view=arms-licenses",
          "Review"
        )
      : "",
    renewalBits.length
      ? attentionBanner(
          `<strong>PTA renewals need attention.</strong> ${escapeHtml(renewalBits.join(" · "))}.`,
          "/admin/dashboard?view=pta-renewals",
          "Review"
        )
      : "",
  ].filter(Boolean);
  const attentionHtml = attentionItems.length
    ? `<div class="admin-ov-attention-stack">${attentionItems.join("")}</div>`
    : "";

  const emptyState = (text) => `
    <li class="admin-ov-empty-row">
      <span>${escapeHtml(text)}</span>
    </li>`;

  const totalRecords = overallRows.length;
  const totalLive =
    publish.live + permitPublish.live + rtaPublish.live + armsPublish.live + renewalPublish.live;
  const totalExpiring = fitness.expiring + permits.expiring + rtaPermits.expiring + arms.expiring + renewals.expiring;

  return `
    <div id="admin-overview-page" class="admin-overview-page">
      <header class="admin-ov-head">
        <div class="admin-ov-head-lead">
          <div class="admin-ov-hello">
            <p class="admin-ov-kicker">Dashboard</p>
            <p class="admin-ov-greet">${greetingLabel()}</p>
            <p class="admin-ov-date">${todayLabel()}</p>
          </div>
          <dl class="admin-ov-mast-stats">
            <div>
              <dt>Records</dt>
              <dd>${totalRecords}</dd>
            </div>
            <div>
              <dt>Live</dt>
              <dd>${totalLive}</dd>
            </div>
            <div>
              <dt>Expiring</dt>
              <dd>${totalExpiring}</dd>
            </div>
          </dl>
          <div
            class="admin-ov-clock"
            id="admin-ov-clock"
            role="timer"
            aria-live="polite"
            aria-atomic="true"
          >
            <span class="admin-ov-clock-label">Local time</span>
            <span class="admin-ov-clock-face">
              <span class="admin-ov-clock-time">
                <span data-clock-h>00</span><span class="admin-ov-clock-sep" aria-hidden="true">:</span><span data-clock-m>00</span><span class="admin-ov-clock-sep" aria-hidden="true">:</span><span data-clock-s>00</span>
              </span>
              <span class="admin-ov-clock-meta">
                <span data-clock-ampm>AM</span>
                <span data-clock-zone></span>
              </span>
            </span>
          </div>
        </div>
      </header>

      ${attentionHtml}

      <div class="admin-ov-summary-grid">
        ${serviceCard({
          tone: "green",
          href: "/admin/dashboard?view=registry",
          icon: `<path d="M7 3.5h7.5L19 8v12.5a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 6 20.5V5A1.5 1.5 0 0 1 7.5 3.5z"/><path d="M14 3.5V8h4.5"/><path d="m9 14.5 2 2 4-4"/>`,
          label: "Fitness certificates",
          sub: `${fitness.active + fitness.renewal} fit to operate · ${publish.local} on this device`,
          count: fitnessRows.length,
          live: publish.live,
          expiring: fitness.expiring,
          expired: fitness.expired,
        })}
        ${serviceCard({
          tone: "navy",
          href: "/admin/dashboard?view=permits",
          icon: `<path d="M5 16V8.5A2.5 2.5 0 0 1 7.5 6h9A2.5 2.5 0 0 1 19 8.5V16"/><path d="M4 16h16"/><path d="M7 10h4"/><path d="M13 10h4"/><circle cx="7.5" cy="16.5" r="1.6"/><circle cx="16.5" cy="16.5" r="1.6"/><path d="M5 13h14"/>`,
          label: "PTA permits",
          sub: `${permits.active + permits.renewal} valid · ${permitPublish.local} on this device`,
          count: permitList.length,
          live: permitPublish.live,
          expiring: permits.expiring,
          expired: permits.expired,
        })}
        ${serviceCard({
          tone: "orange",
          href: "/admin/dashboard?view=pta-renewals",
          icon: `<path d="M20 12a8 8 0 0 1-13.5 5.8"/><path d="M4 12a8 8 0 0 1 13.5-5.8"/><path d="M4 16.5V12h4.5"/><path d="M20 7.5V12h-4.5"/>`,
          label: "PTA renewals",
          sub: `${renewals.active + renewals.renewal} valid · ${renewalPublish.local} on this device`,
          count: renewalList.length,
          live: renewalPublish.live,
          expiring: renewals.expiring,
          expired: renewals.expired,
        })}
        ${serviceCard({
          tone: "plum",
          href: "/admin/dashboard?view=rta-permits",
          icon: `<path d="M12 21s6.5-5.4 6.5-10a6.5 6.5 0 1 0-13 0c0 4.6 6.5 10 6.5 10z"/><circle cx="12" cy="11" r="2.2"/>`,
          label: "RTA permits",
          sub: `${rtaPermits.active + rtaPermits.renewal} valid · ${rtaPublish.local} on this device`,
          count: rtaList.length,
          live: rtaPublish.live,
          expiring: rtaPermits.expiring,
          expired: rtaPermits.expired,
        })}
        ${serviceCard({
          tone: "teal",
          href: "/admin/dashboard?view=arms-licenses",
          icon: `<path d="M12 3 5.5 6v5.5c0 4.6 2.8 7.2 6.5 8.5 3.7-1.3 6.5-3.9 6.5-8.5V6L12 3z"/><path d="m9 12 2 2 4-4"/>`,
          label: "Arms licenses",
          sub: `${arms.active + arms.renewal} valid · ${armsPublish.local} on this device`,
          count: armsList.length,
          live: armsPublish.live,
          expiring: arms.expiring,
          expired: arms.expired,
        })}
      </div>

      <div class="admin-ov-stage">
      <section class="admin-ov-panel admin-ov-chart-panel">
        <div class="admin-ov-chart-head">
          <div>
            <h3 class="admin-ov-panel-title"><span class="admin-title-icon">${ovIcon(`<path d="M3 3v18h18"/><path d="M7 16v-5"/><path d="M12 16V8"/><path d="M17 16v-9"/>`)}</span>Last 7 days</h3>
            <p class="admin-ov-panel-desc">Views and prints on this browser</p>
          </div>
          <ul class="admin-ov-chart-legend">
            <li><span class="admin-ov-legend-dot admin-ov-chart-views"></span> Views</li>
            <li><span class="admin-ov-legend-dot admin-ov-chart-prints"></span> Prints</li>
          </ul>
        </div>
        ${renderActivityChartOverview(buckets)}
      </section>

      <div class="admin-ov-stage-side">
        <section class="admin-ov-panel">
          <div class="admin-ov-panel-head">
            <div>
              <h3 class="admin-ov-panel-title"><span class="admin-title-icon">${ovIcon(`<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>`)}</span>Recent activity</h3>
              <p class="admin-ov-panel-desc">Latest on this device</p>
            </div>
            <a class="admin-ov-link-more" href="/admin/dashboard?view=analytics">Analytics</a>
          </div>
          <ul class="admin-ov-activity-list">${activityHtml || emptyState("No events yet — previews and prints will appear here.")}</ul>
        </section>
        <section class="admin-ov-panel">
          <div class="admin-ov-panel-head">
            <div>
              <h3 class="admin-ov-panel-title"><span class="admin-title-icon">${ovIcon(`<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>`)}</span>Expiring soon</h3>
              <p class="admin-ov-panel-desc">Within the next 30 days</p>
            </div>
            <a class="admin-ov-link-more" href="/admin/dashboard?view=analytics&filter=expiring">Analytics</a>
          </div>
          <ul class="admin-ov-expiring-list">
            ${
              expiringList
                .map(
                  (r) => `
              <li>
                <a href="${escapeHtml(editorHref(r))}">
                  <span>
                    <strong>${escapeHtml(r.applicant)}</strong>
                    <em>${escapeHtml(overviewKindLabel(r.kind))} · ${escapeHtml(r.trackingId)}</em>
                  </span>
                  <span class="admin-ov-days-chip${r.daysLeft <= 7 ? " is-urgent" : ""}">${r.daysLeft}d</span>
                </a>
              </li>`
                )
                .join("") || emptyState("No records expiring in the next 30 days.")
            }
          </ul>
        </section>
      </div>
      </div>
      <section class="admin-ov-panel admin-activity-feeds" id="admin-activity-feeds">
        <div class="admin-activity-feeds-bar">
          <div>
            <h3 class="admin-ov-panel-title"><span class="admin-title-icon">${ovIcon(`<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.4"/>`)}</span>Location activity</h3>
            <p class="admin-ov-panel-desc">QR scans and staff sign-ins</p>
          </div>
          <button class="admin-activity-feeds-toggle" type="button" data-action="toggle-activity-feeds" aria-controls="admin-activity-feeds-body" aria-expanded="true">
            Hide
          </button>
        </div>
        <div class="admin-activity-feeds-body" id="admin-activity-feeds-body">
          <div class="admin-activity-feeds-block" id="admin-scan-events">
            <div class="admin-activity-feeds-subhead">
              <h4>QR scans</h4>
              <p>Public scans of certificates and permits with place and device</p>
            </div>
            <div id="admin-scan-events-list" class="admin-scan-events-list">Loading QR scans…</div>
          </div>
          <div class="admin-activity-feeds-block" id="admin-login-locations">
            <div class="admin-activity-feeds-subhead">
              <h4>Sign-in locations</h4>
              <p>Recent staff sign-ins with place and device</p>
            </div>
            <div id="admin-login-locations-list" class="admin-login-locations-list">Loading sign-in locations…</div>
          </div>
        </div>
      </section>
    </div>
  `;
}

export async function fetchOverviewRowsMerged() {
  const localRows = buildLocalOverviewRows();
  const localPermits = buildLocalPermitOverviewRows();
  const localRtaPermits = buildLocalRtaPermitOverviewRows();
  const localArms = buildLocalArmsOverviewRows();
  const localRenewals = buildLocalRenewalOverviewRows();
  let rows = localRows;
  let permitRows = localPermits;
  let rtaPermitRows = localRtaPermits;
  let armsLicenseRows = localArms;
  let renewalPermitRows = localRenewals;
  let listItems = [];
  try {
    const data = await fetchAdminCertificateList({ page: 1, limit: 100, filters: {} });
    rows = mergeAnalyticsRows(localRows, data?.items ?? []);
    listItems = data?.items ?? [];
  } catch {
    /* offline / no API */
  }
  try {
    const items = await fetchPermitList();
    permitRows = mergePermitAnalyticsRows(localPermits, items);
  } catch {
    /* offline / no API */
  }
  try {
    const items = await fetchRtaPermitList();
    rtaPermitRows = mergePermitAnalyticsRows(localRtaPermits, items, "rta");
  } catch {
    /* offline / no API */
  }
  try {
    const items = await fetchRenewalList();
    renewalPermitRows = mergePermitAnalyticsRows(localRenewals, items, "renewal");
  } catch {
    /* offline / no API */
  }
  try {
    const items = await fetchArmsLicenseList();
    const byToken = new Map(localArms.map((row) => [row.token, row]));
    items.forEach((item) => {
      if (!item?.token || byToken.has(item.token)) return;
      byToken.set(item.token, {
        token: item.token,
        trackingId: item.trackingId || item.licenseNo || "—",
        applicant: item.holder || "—",
        district: item.district || "—",
        issue: item.issueDate || "",
        expiry: item.expiryDate || "",
        daysLeft: daysUntilExpiry(item.expiryDate),
        saved: false,
        fromServer: true,
        kind: "arms",
        certStatus: item.status || "Issued",
      });
    });
    armsLicenseRows = [...byToken.values()];
  } catch {
    /* offline / no API */
  }
  return { rows, permitRows, rtaPermitRows, armsLicenseRows, renewalPermitRows, listItems };
}
