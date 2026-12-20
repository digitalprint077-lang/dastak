"use client";

import { useEffect, useMemo, useState } from "react";
import { IcoPlus, IcoSearch, IcoTrash } from "@/components/admin/icons";
import { SelectField } from "@/components/ui/SelectField";
import { daysUntil } from "@/lib/api/records";
import { normalizeRegistryItem } from "@/lib/admin-forms";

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
}) {
  const [query, setQuery] = useState("");
  const [quick, setQuick] = useState("");
  const [district, setDistrict] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("issue-desc");

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q");
    if (q) setQuery(q);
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
      const search = [item.name, item.primary, item.chip, item.district, item.trackingId, item.token, item.status]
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

        <div className="orbit-reg-list">
          {filtered.map((item, index) => {
            const daysLeft = daysUntil(item.expiryDate);
            const issueLabel = formatDate(item.issueDate);
            const expiry = expiryLabel(daysLeft);
            const meta = [item.district, item.chip, issueLabel ? `Issued ${issueLabel}` : "", item.trackingId || item.token]
              .filter(Boolean)
              .join(" · ");
            return (
              <article className="orbit-reg-row" key={item.token || index}>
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
    </div>
  );
}
