import { daysUntilExpiry } from "./analytics.js";
import { formatCertListDate } from "./certificates.js";

function escapeHtml(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/"/g, "&quot;");
}

function iconSvg(paths, size = 18) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" aria-hidden="true" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
}

const SEARCH_ICON = iconSvg(`<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>`, 16);
const OPEN_ICON = iconSvg(`<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>`);

export function registryPrintIcon() {
  return iconSvg(`<path d="M6 9V3h12v6"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 14h12v7H6z"/>`);
}

export function registryPdfIcon() {
  return iconSvg(`<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>`);
}

export function registryPreviewIcon() {
  return iconSvg(`<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>`);
}

function initials(name) {
  const parts = String(name ?? "—")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);
  if (!parts.length) return "?";
  return parts.map((part) => part[0]?.toUpperCase() ?? "").join("");
}

function expiryPill(daysLeft) {
  if (daysLeft == null || daysLeft > 60) return "";
  if (daysLeft < 0) return `<span class="cert-expiry-pill cert-expiry-pill-danger">Expired</span>`;
  if (daysLeft <= 30) return `<span class="cert-expiry-pill cert-expiry-pill-warn">${daysLeft}d left</span>`;
  return `<span class="cert-expiry-pill cert-expiry-pill-info">${daysLeft}d left</span>`;
}

function statusBadge(status) {
  const label = String(status || "Issued");
  const tone =
    label === "Issued" ? "cert-badge-live" : label === "Expired" || label === "Revoked" ? "cert-badge-local" : "cert-badge-default";
  return `<span class="cert-badge ${tone}">${escapeHtml(label)}</span>`;
}

function optionHtml(values) {
  return (values || []).map((name) => `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`).join("");
}

function countLabel(count, singular, plural) {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function renderRegistryRow({
  href,
  name,
  primary,
  chip = "",
  district = "",
  issueDate = "",
  expiryDate = "",
  status = "Issued",
  trackingId = "",
  token = "",
  index = 0,
  actionsHtml = "",
}) {
  const daysLeft = daysUntilExpiry(expiryDate);
  const issueLabel = formatCertListDate(issueDate);
  const safeName = String(name || "—");
  const search = [safeName, primary, chip, district, trackingId, token, status]
    .map((part) => String(part || "").toLowerCase())
    .join(" ");
  return `
    <div
      class="cert-list-item-row"
      data-reg-row
      data-search="${escapeHtml(search)}"
      data-status="${escapeHtml(status)}"
      data-district="${escapeHtml(district)}"
      data-days="${daysLeft == null ? "" : String(daysLeft)}"
      data-order="${index}"
      data-name="${escapeHtml(safeName)}"
    >
      <a class="cert-list-item" href="${escapeHtml(href)}">
        <span class="cert-list-avatar" aria-hidden="true">${escapeHtml(initials(safeName))}</span>
        <span class="cert-list-body">
          <span class="cert-list-top">
            <strong class="cert-list-name">${escapeHtml(safeName)}</strong>
            <span class="cert-list-badges">
              ${expiryPill(daysLeft)}
              ${statusBadge(status)}
            </span>
          </span>
          <span class="cert-list-reg">${escapeHtml(primary || "—")}</span>
          <span class="cert-list-meta">
            ${district ? `<span class="cert-list-district">${escapeHtml(district)}</span>` : ""}
            ${chip ? `<span class="cert-list-service">${escapeHtml(chip)}</span>` : ""}
            ${issueLabel ? `<span class="cert-list-date">Issued ${escapeHtml(issueLabel)}</span>` : ""}
            <span class="cert-list-id">${escapeHtml(trackingId || token || "—")}</span>
          </span>
        </span>
        <span class="cert-list-open">${OPEN_ICON} Open</span>
      </a>
      <div class="cert-list-row-actions">${actionsHtml}</div>
    </div>
  `;
}

export function summarizeRegistry(items) {
  let issued = 0;
  let pending = 0;
  let expiring = 0;
  let expired = 0;
  for (const item of items || []) {
    const status = String(item.status || "Issued");
    if (status === "Issued") issued += 1;
    if (status === "Pending" || status === "Under Review") pending += 1;
    const days = daysUntilExpiry(item.expiryDate);
    if (days != null && days >= 0 && days <= 30) expiring += 1;
    if (days != null && days < 0) expired += 1;
  }
  return { issued, pending, expiring, expired };
}

function emptyState(title, body) {
  return `
    <div class="admin-registry-empty">
      <p class="admin-registry-empty-title">${escapeHtml(title)}</p>
      <p class="admin-registry-empty-body">${escapeHtml(body)}</p>
    </div>
  `;
}

export function renderServiceRegistry({
  panelId,
  title,
  iconHtml,
  singular,
  plural,
  createLabel,
  createAction,
  searchPlaceholder,
  listId,
  count,
  stats,
  rowsHtml,
  emptyTitle,
  emptyBody,
  districts,
  statuses,
}) {
  const total = count ?? 0;
  return `
    <div class="admin-registry-page">
      <section class="admin-list-panel admin-list-panel-full" id="${escapeHtml(panelId)}">
        <div class="admin-list-panel-head">
          <div>
            <h2 class="admin-list-panel-title"><span class="admin-title-icon" aria-hidden="true">${iconHtml}</span>${escapeHtml(title)}</h2>
            <p class="admin-list-panel-count" data-reg-count>${escapeHtml(countLabel(total, singular, plural))}</p>
          </div>
          <div class="admin-registry-head-aside">
            <div class="admin-context-kpis" aria-live="polite">
              <span class="admin-kpi-chip admin-kpi-live"><strong>${stats.issued}</strong> issued</span>
              <span class="admin-kpi-chip admin-kpi-warn"><strong>${stats.expiring}</strong> expiring</span>
              <span class="admin-kpi-chip"><strong>${stats.pending}</strong> pending</span>
              <span class="admin-kpi-chip"><strong>${stats.expired}</strong> expired</span>
            </div>
            <button class="btn btn-primary admin-context-cta" type="button" data-action="${escapeHtml(createAction)}">${escapeHtml(createLabel)}</button>
          </div>
        </div>
        <div class="admin-registry-panel-body">
          <div class="admin-registry-toolbar">
            <div class="admin-list-search">
              <span class="admin-list-search-icon">${SEARCH_ICON}</span>
              <input
                class="form-control admin-list-search-input"
                type="search"
                placeholder="${escapeHtml(searchPlaceholder)}"
                autocomplete="off"
                data-reg-search
              />
            </div>
            <div class="admin-list-quick-filters" role="group" aria-label="Quick filters">
              <button type="button" class="admin-filter-chip is-active" data-reg-quick="">All</button>
              <button type="button" class="admin-filter-chip" data-reg-quick="issued">Issued</button>
              <button type="button" class="admin-filter-chip" data-reg-quick="pending">Pending</button>
              <button type="button" class="admin-filter-chip" data-reg-quick="expiring">Expiring ≤30d</button>
              <button type="button" class="admin-filter-chip" data-reg-quick="expired">Expired</button>
            </div>
            <div class="admin-list-filters">
              <select class="form-control form-control-sm" aria-label="District filter" data-reg-district>
                <option value="">All districts</option>
                ${optionHtml(districts)}
              </select>
              <select class="form-control form-control-sm" aria-label="Status filter" data-reg-status>
                <option value="">Any status</option>
                ${optionHtml(statuses)}
              </select>
              <select class="form-control form-control-sm" aria-label="Expiry filter" data-reg-expiring>
                <option value="">Any expiry</option>
                <option value="30">Expiring ≤ 30 days</option>
              </select>
              <select class="form-control form-control-sm" aria-label="Sort order" data-reg-sort>
                <option value="issue-desc">Newest first</option>
                <option value="expiry-asc">Expiry soonest</option>
                <option value="name-asc">Name A–Z</option>
              </select>
            </div>
          </div>
          <div class="cert-list" id="${escapeHtml(listId)}" data-reg-list>
            ${
              rowsHtml ||
              emptyState(emptyTitle, emptyBody)
            }
            ${
              rowsHtml
                ? `<div class="admin-registry-empty" data-reg-nomatch hidden>
              <p class="admin-registry-empty-title">No records match</p>
              <p class="admin-registry-empty-body">Try another search, or clear filters to see the full registry.</p>
              <button class="btn btn-ghost" type="button" data-reg-clear>Clear filters</button>
            </div>`
                : ""
            }
          </div>
        </div>
      </section>
    </div>
  `;
}

export function bindServiceRegistry(panelId, { singular, plural }) {
  const panel = document.getElementById(panelId);
  if (!panel || panel.dataset.bound === "1") return;
  panel.dataset.bound = "1";
  const search = panel.querySelector("[data-reg-search]");
  const district = panel.querySelector("[data-reg-district]");
  const status = panel.querySelector("[data-reg-status]");
  const expiring = panel.querySelector("[data-reg-expiring]");
  const sort = panel.querySelector("[data-reg-sort]");
  const count = panel.querySelector("[data-reg-count]");
  const noMatch = panel.querySelector("[data-reg-nomatch]");
  const list = panel.querySelector("[data-reg-list]");
  let quick = "";

  const apply = () => {
    const q = search?.value.trim().toLowerCase() ?? "";
    const districtValue = district?.value ?? "";
    const statusValue = status?.value ?? "";
    const expiringValue = expiring?.value ?? "";
    const rows = [...panel.querySelectorAll("[data-reg-row]")];
    const visible = [];
    rows.forEach((row) => {
      const daysRaw = row.getAttribute("data-days");
      const days = daysRaw === "" || daysRaw == null ? null : Number(daysRaw);
      const rowStatus = row.getAttribute("data-status") || "";
      let quickOk = true;
      if (quick === "issued") quickOk = rowStatus === "Issued";
      if (quick === "pending") quickOk = rowStatus === "Pending" || rowStatus === "Under Review";
      if (quick === "expiring") quickOk = days != null && days >= 0 && days <= 30;
      if (quick === "expired") quickOk = days != null && days < 0;
      const expiryOk = expiringValue !== "30" || (days != null && days >= 0 && days <= 30);
      const searchOk = !q || (row.getAttribute("data-search") || "").includes(q);
      const districtOk = !districtValue || row.getAttribute("data-district") === districtValue;
      const statusOk = !statusValue || rowStatus === statusValue;
      const show = quickOk && expiryOk && searchOk && districtOk && statusOk;
      row.hidden = !show;
      if (show) visible.push(row);
    });
    if (sort?.value === "name-asc") {
      visible.sort((a, b) => (a.getAttribute("data-name") || "").localeCompare(b.getAttribute("data-name") || ""));
    } else if (sort?.value === "expiry-asc") {
      visible.sort((a, b) => Number(a.getAttribute("data-days") || 99999) - Number(b.getAttribute("data-days") || 99999));
    } else {
      visible.sort((a, b) => Number(a.getAttribute("data-order") || 0) - Number(b.getAttribute("data-order") || 0));
    }
    visible.forEach((row) => list?.appendChild(row));
    if (noMatch) list?.appendChild(noMatch);
    if (count) count.textContent = countLabel(visible.length, singular, plural);
    if (noMatch) noMatch.hidden = visible.length > 0 || !rows.length;
  };

  search?.addEventListener("input", apply);
  district?.addEventListener("change", apply);
  status?.addEventListener("change", apply);
  expiring?.addEventListener("change", apply);
  sort?.addEventListener("change", apply);
  panel.querySelectorAll("[data-reg-quick]").forEach((chip) => {
    chip.addEventListener("click", () => {
      quick = chip.getAttribute("data-reg-quick") || "";
      panel.querySelectorAll("[data-reg-quick]").forEach((node) => node.classList.toggle("is-active", node === chip));
      apply();
    });
  });
  panel.querySelector("[data-reg-clear]")?.addEventListener("click", () => {
    if (search) search.value = "";
    if (district) district.value = "";
    if (status) status.value = "";
    if (expiring) expiring.value = "";
    if (sort) sort.value = "issue-desc";
    quick = "";
    panel.querySelectorAll("[data-reg-quick]").forEach((node) => {
      node.classList.toggle("is-active", (node.getAttribute("data-reg-quick") || "") === "");
    });
    apply();
  });
}
