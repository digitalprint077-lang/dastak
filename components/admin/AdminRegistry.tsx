"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { IcoDownload, IcoPlus, IcoPrint, IcoSearch, IcoTrash } from "@/components/admin/icons";
import { CertA4Print } from "@/components/public/CertA4Print";
import { PermitA4Print } from "@/components/public/PermitA4Print";
import { SelectField } from "@/components/ui/SelectField";
import {
  daysUntil,
  fetchArmsLicense,
  fetchCertificate,
  fetchPermit,
  fetchPtaRenewal,
  fetchRtaPermit,
  pickValues,
  saveRecord,
} from "@/lib/api/records";
import { normalizeRegistryItem } from "@/lib/admin-forms";
import { applyValidityToValues } from "@/lib/validity";
import {
  publicArmsPath,
  publicCertPath,
  publicCertPrintPath,
  publicPermitPath,
  publicPermitPrintPath,
  publicRenewalPath,
  publicRenewalPrintPath,
  publicRtaPath,
  publicRtaPrintPath,
} from "@/lib/paths";
import { certificatePdfFilename } from "@/lib/pdf/cert-filename";
import { downloadNodePdf } from "@/lib/pdf/download";
import type { PermitPrintKind } from "@/lib/print/permit-data";

function initials(name: string) {
  const parts = String(name || "—")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);
  if (!parts.length) return "?";
  return parts.map((part) => part[0]?.toUpperCase() ?? "").join("");
}

function formatDate(value: string) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

function expiryLabel(daysLeft: number | null) {
  if (daysLeft == null) return "";
  if (daysLeft < 0) return "Expired";
  if (daysLeft <= 30) return `${daysLeft}d left`;
  return "";
}

function canPrint(kind: string) {
  return kind !== "arms_license";
}

function printSlug(kind: string, item: { token: string; trackingId?: string }) {
  return kind === "certificate" ? String(item.trackingId || item.token) : item.token;
}

function publicPath(kind: string, item: { token: string; trackingId?: string }) {
  const slug = printSlug(kind, item);
  if (kind === "certificate") return publicCertPath(slug);
  if (kind === "permit") return publicPermitPath(item.token);
  if (kind === "rta_permit") return publicRtaPath(item.token);
  if (kind === "pta_renewal") return publicRenewalPath(item.token);
  return publicArmsPath(item.token);
}

function printPath(kind: string, item: { token: string; trackingId?: string }) {
  const slug = printSlug(kind, item);
  if (kind === "certificate") return publicCertPrintPath(slug);
  if (kind === "permit") return publicPermitPrintPath(item.token);
  if (kind === "rta_permit") return publicRtaPrintPath(item.token);
  if (kind === "pta_renewal") return publicRenewalPrintPath(item.token);
  return "";
}

function permitPrintKind(kind: string): PermitPrintKind {
  if (kind === "rta_permit") return "rta";
  if (kind === "pta_renewal") return "renewal";
  return "permit";
}

async function loadRegistryRecord(kind: string, token: string) {
  if (kind === "certificate") return fetchCertificate(token);
  if (kind === "permit") return fetchPermit(token);
  if (kind === "rta_permit") return fetchRtaPermit(token);
  if (kind === "pta_renewal") return fetchPtaRenewal(token);
  return fetchArmsLicense(token);
}

function waitForPrintSheet(expectedToken: string, expectedReg = "") {
  return new Promise<HTMLElement | null>((resolve) => {
    const started = Date.now();
    const tick = () => {
      const host = document.querySelector(".orbit-reg-print-host");
      const sheet = host?.querySelector<HTMLElement>(".a4-cert, .pta-sheet") || null;
      const token = sheet?.getAttribute("data-print-token") || "";
      const reg = sheet?.getAttribute("data-print-reg") || "";
      const qr = sheet?.querySelector("img[src^='data:']");
      const tokenOk = Boolean(expectedToken) && token === expectedToken;
      const regOk = !expectedReg || !reg || reg === expectedReg || reg === "—";
      if (sheet && qr && tokenOk && regOk) {
        resolve(sheet);
        return;
      }
      if (Date.now() - started > 8000) {
        resolve(tokenOk && regOk ? sheet : null);
        return;
      }
      window.requestAnimationFrame(tick);
    };
    tick();
  });
}

export function AdminRegistry({
  title,
  rows,
  view,
  kind,
  singular,
  plural,
  createLabel,
  searchPlaceholder,
  emptyTitle,
  emptyBody,
  districts,
  statuses,
  navigate,
  onDelete,
  onDeleteMany,
  syncKey,
  onRemarkSaved,
  setToast,
}: {
  title: string;
  rows: any[];
  view: string;
  kind: string;
  singular: string;
  plural: string;
  createLabel: string;
  searchPlaceholder: string;
  emptyTitle: string;
  emptyBody: string;
  districts: string[];
  statuses: string[];
  navigate: (path: string) => void;
  onDelete: (token: string) => void;
  onDeleteMany?: (tokens: string[]) => void;
  syncKey?: string;
  onRemarkSaved?: (token: string, remarks: string) => void;
  setToast?: (msg: string | null) => void;
}) {
  const [query, setQuery] = useState("");
  const [quick, setQuick] = useState("");
  const [district, setDistrict] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("issue-desc");
  const [selected, setSelected] = useState<string[]>([]);
  const [printJob, setPrintJob] = useState<{ slug: string; values: Record<string, string> } | null>(null);
  const [busy, setBusy] = useState(false);
  const [remarkDrafts, setRemarkDrafts] = useState<Record<string, string>>({});
  const remarkSaving = useRef(new Set<string>());

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q");
    if (q) setQuery(q);
    setSelected([]);
  }, [view]);

  const items = useMemo(() => rows.map((row) => normalizeRegistryItem(row, kind)), [rows, kind]);

  const stats = useMemo(() => {
    let issued = 0;
    let pending = 0;
    let expiringCount = 0;
    let expired = 0;
    for (const item of items) {
      if (item.status === "Issued") issued += 1;
      if (item.status === "Pending" || item.status === "Under Review") pending += 1;
      const days = daysUntil(item.expiryDate);
      if (days != null && days >= 0 && days <= 30) expiringCount += 1;
      if (days != null && days < 0) expired += 1;
    }
    return { issued, pending, expiring: expiringCount, expired };
  }, [items]);

  const filtered = useMemo(() => {
    let list = items.filter((item) => {
      const days = daysUntil(item.expiryDate);
      const search = [item.name, item.primary, item.chip, item.district, item.trackingId, item.token, item.status, item.remarks]
        .join(" ")
        .toLowerCase();
      let quickOk = true;
      if (quick === "issued") quickOk = item.status === "Issued";
      if (quick === "pending") quickOk = item.status === "Pending" || item.status === "Under Review";
      if (quick === "expiring") quickOk = days != null && days >= 0 && days <= 30;
      if (quick === "expired") quickOk = days != null && days < 0;
      const q = query.trim().toLowerCase();
      return quickOk && (!q || search.includes(q)) && (!district || item.district === district) && (!status || item.status === status);
    });
    if (sort === "name-asc") list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    else if (sort === "expiry-asc") {
      list = [...list].sort((a, b) => (daysUntil(a.expiryDate) ?? 99999) - (daysUntil(b.expiryDate) ?? 99999));
    }
    return list;
  }, [items, query, quick, district, status, sort]);

  const createText = createLabel.replace(/^\+\s*/, "");
  const filtersOn = Boolean(query || quick || district || status || sort !== "issue-desc");

  function clearFilters() {
    setQuery("");
    setQuick("");
    setDistrict("");
    setStatus("");
    setSort("issue-desc");
  }

  function openRecord(token: string) {
    navigate(`/admin/dashboard?view=${view}&token=${encodeURIComponent(token)}`);
  }

  const selectedItems = filtered.filter((item) => selected.includes(item.token));
  const allVisibleSelected = filtered.length > 0 && filtered.every((item) => selected.includes(item.token));
  const printable = canPrint(kind);

  function toggleSelected(token: string) {
    setSelected((current) => (current.includes(token) ? current.filter((id) => id !== token) : [...current, token]));
  }

  function toggleSelectAll() {
    setSelected(allVisibleSelected ? [] : filtered.map((item) => item.token));
  }

  async function downloadSelected() {
    if (!selectedItems.length || !printable || busy) return;
    setBusy(true);
    let saved = 0;
    try {
      for (const item of selectedItems) {
        const record = await loadRegistryRecord(kind, item.token);
        if (!record) continue;
        const values = kind === "certificate" ? applyValidityToValues("certificate", pickValues(record)) : pickValues(record);
        const slug = printSlug(kind, { token: item.token, trackingId: values["Tracking ID"] || item.trackingId });
        const registration = String(values["Registration Number"] || values["Vehicle Registration No"] || item.primary || "")
          .trim()
          .toUpperCase();
        setPrintJob({ slug, values });
        const sheet = await waitForPrintSheet(slug, kind === "certificate" ? registration : "");
        if (!sheet) continue;
        const filename =
          kind === "certificate"
            ? certificatePdfFilename(registration || item.primary, item.chip || slug)
            : `permit-${String(item.chip || item.primary || slug).replace(/[^\w-]+/g, "_")}.pdf`;
        await downloadNodePdf(sheet, filename);
        saved += 1;
      }
      setToast?.(saved ? (saved === 1 ? "PDF downloaded" : `${saved} PDFs downloaded`) : "PDF download failed");
    } catch {
      setToast?.("PDF download failed");
    } finally {
      setPrintJob(null);
      setBusy(false);
    }
  }

  function remarkValue(item: { token: string; remarks?: string }) {
    return remarkDrafts[item.token] ?? item.remarks ?? "";
  }

  async function saveRemark(item: { token: string; remarks?: string }) {
    if (kind !== "certificate" || !syncKey || remarkSaving.current.has(item.token)) return;
    const next = remarkValue(item).trim();
    const previous = String(item.remarks || "").trim();
    if (next === previous) {
      setRemarkDrafts((current) => {
        if (!(item.token in current)) return current;
        const copy = { ...current };
        delete copy[item.token];
        return copy;
      });
      return;
    }
    remarkSaving.current.add(item.token);
    try {
      const record = await fetchCertificate(item.token);
      if (!record) {
        setToast?.("Could not save remarks");
        return;
      }
      const values = { ...pickValues(record), Remarks: next };
      const token = String(record.token || item.token);
      const ok = await saveRecord(
        "certificate",
        token,
        { token, status: record.status || "Issued", values, updatedAt: new Date().toISOString() },
        syncKey
      );
      if (!ok) {
        setToast?.("Could not save remarks");
        return;
      }
      onRemarkSaved?.(item.token, next);
      setRemarkDrafts((current) => {
        const copy = { ...current };
        delete copy[item.token];
        return copy;
      });
      setToast?.("Remarks saved");
    } finally {
      remarkSaving.current.delete(item.token);
    }
  }

  function deleteSelected() {
    if (!selectedItems.length) return;
    const label = selectedItems.length === 1 ? selectedItems[0].name : `${selectedItems.length} selected records`;
    if (!window.confirm(`Delete ${label}?`)) return;
    const tokens = selectedItems.map((item) => item.token);
    if (onDeleteMany) onDeleteMany(tokens);
    else tokens.forEach((token) => onDelete(token));
    setSelected([]);
  }

  return (
    <div className="orbit-reg">
      <div className="orbit-reg-stats" role="group" aria-label="Registry summary">
        {[
          ["issued", "Issued", stats.issued, "live"],
          ["expiring", "Expiring", stats.expiring, "warn"],
          ["pending", "Pending", stats.pending, "plain"],
          ["expired", "Expired", stats.expired, "danger"],
        ].map(([value, label, count, tone]) => (
          <button
            key={value}
            type="button"
            className={`orbit-reg-stat is-${tone}${quick === value ? " is-on" : ""}`}
            onClick={() => setQuick((current) => (current === value ? "" : String(value)))}
          >
            <span>{label}</span>
            <strong>{count}</strong>
          </button>
        ))}
      </div>

      <section className="orbit-reg-panel" id={`${view}-registry`}>
        <header className="orbit-reg-head">
          <div>
            <h2>{title}</h2>
            <p>
              {filtered.length} {filtered.length === 1 ? singular : plural}
              {filtersOn ? " match the current filters" : " in this registry"}
            </p>
          </div>
          <button className="orbit-reg-create" type="button" onClick={() => navigate(`/admin/dashboard?view=${view}&create=1`)}>
            <IcoPlus /> {createText}
          </button>
        </header>

        <div className="orbit-reg-toolbar">
          <label className="orbit-reg-search">
            <IcoSearch />
            <input
              type="search"
              placeholder={searchPlaceholder}
              autoComplete="off"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <div className="orbit-reg-tools">
          <div className="orbit-reg-chips" role="group" aria-label="Quick filters">
            {[
              ["", "All"],
              ["issued", "Issued"],
              ["pending", "Pending"],
              ["expiring", "Expiring"],
              ["expired", "Expired"],
            ].map(([value, label]) => (
              <button
                key={value || "all"}
                type="button"
                className={quick === value ? "is-on" : ""}
                onClick={() => setQuick(value)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="orbit-reg-selects">
            <SelectField
              ariaLabel="District filter"
              size="compact"
              value={district}
              placeholder="All districts"
              options={[{ value: "", label: "All districts" }, ...districts.map((name) => ({ value: name, label: name }))]}
              onChange={setDistrict}
            />
            <SelectField
              ariaLabel="Status filter"
              size="compact"
              value={status}
              placeholder="Any status"
              options={[{ value: "", label: "Any status" }, ...statuses.map((name) => ({ value: name, label: name }))]}
              onChange={setStatus}
            />
            <SelectField
              ariaLabel="Sort order"
              size="compact"
              value={sort}
              options={[
                { value: "issue-desc", label: "Newest first" },
                { value: "expiry-asc", label: "Expiry soonest" },
                { value: "name-asc", label: "Name A–Z" },
              ]}
              onChange={setSort}
            />
          </div>
          </div>
        </div>

        {filtered.length ? (
          <div className="orbit-reg-bulk" role="toolbar" aria-label="Selected records">
            <label className="orbit-reg-check">
              <input type="checkbox" checked={allVisibleSelected} onChange={toggleSelectAll} />
              <span>Select all</span>
            </label>
            <p>{selectedItems.length} selected</p>
            <div className="orbit-reg-bulk-actions">
              {printable ? (
                <button type="button" className="orbit-reg-bulk-btn" disabled={!selectedItems.length || busy} onClick={() => void downloadSelected()}>
                  <IcoDownload /> {busy ? "Downloading…" : "Download"}
                </button>
              ) : null}
              <button
                type="button"
                className="orbit-reg-bulk-btn"
                disabled={selectedItems.length !== 1}
                onClick={() => {
                  const item = selectedItems[0];
                  if (!item) return;
                  const href = printable ? printPath(kind, item) : publicPath(kind, item);
                  if (href) window.open(href, "_blank", "noopener,noreferrer");
                }}
              >
                <IcoPrint /> {printable ? "Print" : "Open"}
              </button>
              <button
                type="button"
                className="orbit-reg-bulk-btn"
                disabled={selectedItems.length !== 1}
                onClick={() => selectedItems[0] && openRecord(selectedItems[0].token)}
              >
                Open
              </button>
              <button type="button" className="orbit-reg-bulk-btn is-danger" disabled={!selectedItems.length} onClick={deleteSelected}>
                <IcoTrash /> Delete
              </button>
              <button type="button" className="orbit-reg-bulk-btn is-ghost" disabled={!selectedItems.length} onClick={() => setSelected([])}>
                Clear
              </button>
            </div>
          </div>
        ) : null}

        <div className="orbit-reg-list">
          {filtered.map((item, index) => {
            const daysLeft = daysUntil(item.expiryDate);
            const issueLabel = formatDate(item.issueDate);
            const expiry = expiryLabel(daysLeft);
            const meta = [item.district, item.chip, issueLabel ? `Issued ${issueLabel}` : "", item.trackingId || item.token]
              .filter(Boolean)
              .join(" · ");
            const checked = selected.includes(item.token);
            return (
              <article className={`orbit-reg-row${checked ? " is-selected" : ""}`} key={item.token || index}>
                <label className="orbit-reg-check orbit-reg-row-check">
                  <input
                    type="checkbox"
                    checked={checked}
                    aria-label={`Select ${item.name}`}
                    onChange={() => toggleSelected(item.token)}
                  />
                </label>
                <div className="orbit-reg-main">
                <button type="button" className="orbit-reg-open" onClick={() => openRecord(item.token)}>
                  <span className="orbit-reg-avatar" aria-hidden="true">
                    {initials(item.name)}
                  </span>
                  <span className="orbit-reg-copy">
                    <span className="orbit-reg-name">
                      <strong>{item.name}</strong>
                      <span className={`orbit-reg-status${item.status === "Issued" ? " is-live" : item.status === "Expired" || item.status === "Revoked" ? " is-off" : ""}`}>
                        {item.status}
                      </span>
                      {expiry ? <span className={`orbit-reg-expiry${daysLeft != null && daysLeft < 0 ? " is-off" : ""}`}>{expiry}</span> : null}
                    </span>
                    <span className="orbit-reg-primary">{item.primary || "—"}</span>
                    <span className="orbit-reg-meta">{meta || "No extra details"}</span>
                  </span>
                  <span className="orbit-reg-go">Open</span>
                </button>
                {kind === "certificate" ? (
                  <label className="orbit-reg-remark">
                    <span>Remarks</span>
                    <input
                      type="text"
                      value={remarkValue(item)}
                      placeholder="Person name or note"
                      autoComplete="off"
                      onChange={(event) => setRemarkDrafts((current) => ({ ...current, [item.token]: event.target.value }))}
                      onBlur={() => void saveRemark(item)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          event.preventDefault();
                          event.currentTarget.blur();
                        }
                      }}
                    />
                  </label>
                ) : null}
                </div>
                <button
                  className="orbit-reg-delete"
                  type="button"
                  aria-label={`Delete ${item.name}`}
                  onClick={() => {
                    if (window.confirm(`Delete ${item.name}?`)) onDelete(item.token);
                  }}
                >
                  <IcoTrash />
                </button>
              </article>
            );
          })}

          {!items.length ? (
            <div className="orbit-reg-empty">
              <strong>{emptyTitle}</strong>
              <p>{emptyBody}</p>
              <button className="orbit-reg-create" type="button" onClick={() => navigate(`/admin/dashboard?view=${view}&create=1`)}>
                <IcoPlus /> {createText}
              </button>
            </div>
          ) : null}

          {items.length && !filtered.length ? (
            <div className="orbit-reg-empty">
              <strong>No records match</strong>
              <p>Try another search, or clear filters to see the full registry.</p>
              <button className="orbit-reg-clear" type="button" onClick={clearFilters}>
                Clear filters
              </button>
            </div>
          ) : null}
        </div>
      </section>
      {printJob ? (
        <div className="orbit-reg-print-host" aria-hidden="true">
          {kind === "certificate" ? (
            <CertA4Print token={printJob.slug} values={printJob.values} navigate={() => undefined} setToast={() => undefined} embedded />
          ) : (
            <PermitA4Print
              kind={permitPrintKind(kind)}
              token={printJob.slug}
              values={printJob.values}
              navigate={() => undefined}
              setToast={() => undefined}
              embedded
            />
          )}
        </div>
      ) : null}
    </div>
  );
}
