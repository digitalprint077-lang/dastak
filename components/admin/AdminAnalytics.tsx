"use client";

import { useMemo, useState } from "react";
import { daysUntil } from "@/lib/api/records";
import { normalizeRegistryItem } from "@/lib/admin-forms";
import { exportAnalyticsCsv } from "@/lib/admin-analytics";
import { SelectField } from "@/components/ui/SelectField";

type RecordBag = {
  fitness: any[];
  permits: any[];
  rta: any[];
  renewals: any[];
  arms: any[];
};

type ReportCard = {
  key: string;
  title: string;
  detail: string;
  tone: string;
  view: string;
  kind: string;
  rows: any[];
  bars: { value: number; label: string; today: boolean }[];
};

const SERVICES = [
  {
    key: "fitness",
    title: "Certificate report",
    detail: "Fitness certificates, validity, and registry counts.",
    tone: "#6cc06a",
    view: "registry",
    kind: "certificate",
  },
  {
    key: "permits",
    title: "PTA permit report",
    detail: "Route permits, holders, and permits ready to download.",
    tone: "#2c6d85",
    view: "permits",
    kind: "permit",
  },
  {
    key: "renewals",
    title: "PTA renewal report",
    detail: "Renewals, holders, and upcoming expiry for this workspace.",
    tone: "#d4a054",
    view: "pta-renewals",
    kind: "pta_renewal",
  },
  {
    key: "rta",
    title: "RTA permit report",
    detail: "RTA permits issued and still in force for this office.",
    tone: "#5aa7c7",
    view: "rta-permits",
    kind: "rta_permit",
  },
  {
    key: "arms",
    title: "Arms license report",
    detail: "Arms licenses, holders, and expiry status for each file.",
    tone: "#7d8b76",
    view: "arms-licenses",
    kind: "arms_license",
  },
] as const;

function lastSevenDays() {
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date();
    day.setHours(0, 0, 0, 0);
    day.setDate(day.getDate() - (6 - index));
    return day;
  });
}

function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

const WEEKDAY = ["S", "M", "T", "W", "T", "F", "S"];

function weekBars(rows: any[]) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return lastSevenDays().map((day) => ({
    value: rows.filter((row) => {
      const raw = row.issueDate;
      if (!raw) return false;
      const date = new Date(raw);
      return !Number.isNaN(date.getTime()) && sameDay(date, day);
    }).length,
    label: WEEKDAY[day.getDay()],
    today: sameDay(day, today),
  }));
}

function formatWhen(value: string) {
  const raw = String(value || "").trim();
  if (!raw) return "—";
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;
  return date.toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

function statusFor(days: number | null) {
  if (days == null) return { label: "Ready", tone: "is-ready" };
  if (days < 0) return { label: "Expired", tone: "is-off" };
  if (days <= 30) return { label: "Expiring", tone: "is-warn" };
  return { label: "Ready", tone: "is-ready" };
}

export function AdminAnalytics({
  records,
  navigate,
  setToast,
}: {
  view: string;
  records: RecordBag;
  navigate: (path: string) => void;
  setToast: (msg: string | null) => void;
}) {
  const [typeFilter, setTypeFilter] = useState("all");

  const cards = useMemo<ReportCard[]>(() => {
    return SERVICES.map((service) => {
      const rows = (records[service.key] || []).map((row) => normalizeRegistryItem(row, service.kind));
      return { ...service, rows, bars: weekBars(rows) };
    });
  }, [records]);

  const history = useMemo(() => {
    return cards
      .flatMap((card) =>
        card.rows.map((row) => ({
          ...row,
          service: card.title.replace(" report", ""),
          view: card.view,
          tone: card.tone,
          days: daysUntil(row.expiryDate),
        })),
      )
      .sort((a, b) => String(b.issueDate).localeCompare(String(a.issueDate)));
  }, [cards]);

  const visibleHistory = history.filter((row) => typeFilter === "all" || row.view === typeFilter).slice(0, 8);
  const readyCount = cards.filter((card) => card.rows.length > 0).length;
  const total = history.length;
  const expiring = history.filter((row) => row.days != null && row.days >= 0 && row.days <= 30).length;
  const expired = history.filter((row) => row.days != null && row.days < 0).length;
  const mix = cards.map((card) => ({
    label: card.title.replace(" report", ""),
    value: card.rows.length,
    color: card.tone,
    view: card.view,
  }));
  const mixTotal = Math.max(1, total);

  function downloadCard(card: ReportCard) {
    exportAnalyticsCsv(
      card.rows.map((row) => ({ ...row, daysLeft: daysUntil(row.expiryDate) })),
      card.kind,
    );
    setToast(`${card.title} downloaded`);
  }

  function downloadAll() {
    const rows = cards.flatMap((card) =>
      card.rows.map((row) => ({ ...row, daysLeft: daysUntil(row.expiryDate), kind: card.kind })),
    );
    exportAnalyticsCsv(rows, "all");
    setToast("Reports CSV downloaded");
  }

  return (
    <div className="orbit-rp">
      <div className="orbit-rp-toolbar">
        <p>
          {cards.length} reports · {readyCount} ready to download
        </p>
        <button type="button" className="orbit-rp-generate" onClick={downloadAll}>
          Generate report
        </button>
      </div>

      <div className="orbit-rp-cards">
        {cards.map((card) => {
          const peak = Math.max(1, ...card.bars.map((bar) => bar.value));
          return (
            <article key={card.key} className="orbit-rp-card">
              <button type="button" className="orbit-rp-title" onClick={() => navigate(`/admin/dashboard?view=${card.view}`)}>
                <h2>{card.title}</h2>
                <p>{card.detail}</p>
              </button>
              <div className="orbit-rp-bars" aria-hidden="true">
                {card.bars.map((bar, index) => (
                  <span key={`${card.key}-${index}`}>
                    <i
                      className={bar.value ? "is-live" : ""}
                      style={{
                        height: `${bar.value ? Math.max(46, (bar.value / peak) * 100) : 34}%`,
                        background: card.tone,
                      }}
                    />
                    <em className={bar.today ? "is-today" : ""}>{bar.label}</em>
                  </span>
                ))}
              </div>
              <footer>
                <button type="button" className="orbit-rp-csv" onClick={() => downloadCard(card)}>
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M8 2.5v7M5.2 7.2 8 10l2.8-2.8M3 13h10" />
                  </svg>
                  CSV
                </button>
                <button type="button" className="orbit-rp-open" onClick={() => navigate(`/admin/dashboard?view=${card.view}`)}>
                  Generate
                </button>
              </footer>
            </article>
          );
        })}
      </div>

      <div className="orbit-rp-lower">
        <section className="orbit-rp-panel">
          <header>
            <div>
              <h2>Report history</h2>
              <p>Latest records generated in this workspace</p>
            </div>
            <label>
              Type
              <SelectField
                ariaLabel="Type"
                size="compact"
                value={typeFilter}
                options={[
                  { value: "all", label: "All types" },
                  ...SERVICES.map((service) => ({ value: service.view, label: service.title.replace(" report", "") })),
                ]}
                onChange={setTypeFilter}
              />
            </label>
          </header>
          <div className="orbit-rp-table">
            <div className="orbit-rp-tr is-head">
              <span>Record</span>
              <span>Type</span>
              <span>Issued</span>
              <span>Tracking</span>
              <span>Status</span>
            </div>
            {visibleHistory.map((row) => {
              const status = statusFor(row.days);
              return (
                <button
                  key={`${row.view}-${row.token}`}
                  type="button"
                  className="orbit-rp-tr"
                  onClick={() => navigate(`/admin/dashboard?view=${row.view}&token=${encodeURIComponent(row.token)}`)}
                >
                  <span className="orbit-rp-record">
                    <i style={{ background: row.tone }} />
                    <span>
                      <strong>{row.name || "Untitled"}</strong>
                      <em>{row.primary || row.trackingId || "No number"}</em>
                    </span>
                  </span>
                  <span>
                    <b>{row.service}</b>
                  </span>
                  <span>{formatWhen(row.issueDate)}</span>
                  <span>{row.trackingId || "—"}</span>
                  <span className={`orbit-rp-status ${status.tone}`}>{status.label}</span>
                </button>
              );
            })}
            {!visibleHistory.length ? <p className="orbit-rp-empty">No records in this report yet.</p> : null}
          </div>
        </section>

        <aside className="orbit-rp-side">
          <section className="orbit-rp-panel">
            <header>
              <div>
                <h2>Expiry watch</h2>
                <p>Records that need a fresh look</p>
              </div>
            </header>
            <ul className="orbit-rp-watch">
              <li>
                <span>Expiring within 30 days</span>
                <strong>{expiring}</strong>
              </li>
              <li>
                <span>Already expired</span>
                <strong>{expired}</strong>
              </li>
              <li>
                <span>Still in force</span>
                <strong>{Math.max(0, total - expired)}</strong>
              </li>
            </ul>
          </section>

          <section className="orbit-rp-panel">
            <header>
              <div>
                <h2>Record mix</h2>
                <p>Share of live records</p>
              </div>
              <strong>{total}</strong>
            </header>
            <ul className="orbit-rp-mix">
              {mix.map((slice) => (
                <li key={slice.view}>
                  <button type="button" onClick={() => navigate(`/admin/dashboard?view=${slice.view}`)}>
                    <i style={{ background: slice.color }} />
                    <span>{slice.label}</span>
                    <em>{Math.round((slice.value / mixTotal) * 100)}%</em>
                    <strong>{slice.value}</strong>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
