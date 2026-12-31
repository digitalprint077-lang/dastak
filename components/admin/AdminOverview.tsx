"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { AdminDeskClock } from "@/components/admin/AdminDeskClock";
import { IcoDesktop, IcoPhone, IcoPin, IcoScan, IcoSearch, IcoTrash } from "@/components/admin/icons";
import { normalizeRegistryItem } from "@/lib/admin-forms";
import { deleteLoginLocation, fetchLoginLocations } from "@/lib/api/login-locations";
import { ADMIN_CHROME_EVENT, getAdminNotifyPrefs } from "@/lib/admin-prefs";
import { deleteScanEvent, fetchScanEvents } from "@/lib/api/scan-events";
import { daysUntil } from "@/lib/api/records";

const rise = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0 },
};

type RecordBag = {
  fitness: any[];
  permits: any[];
  rta: any[];
  renewals: any[];
  arms: any[];
};

type Counts = {
  fitness: number;
  permits: number;
  rta: number;
  renewals: number;
  arms: number;
  expiring: number;
  expired: number;
};

const SERVICES = [
  { key: "fitness", label: "Certificates", kind: "certificate", view: "registry", color: "#6cc06a" },
  { key: "permits", label: "PTA permits", kind: "permit", view: "permits", color: "#2c6d85" },
  { key: "renewals", label: "PTA renewals", kind: "pta_renewal", view: "pta-renewals", color: "#d4a054" },
  { key: "rta", label: "RTA permits", kind: "rta_permit", view: "rta-permits", color: "#5aa7c7" },
  { key: "arms", label: "Arms licenses", kind: "arms_license", view: "arms-licenses", color: "#7d8b76" },
] as const;

function lastSevenDays() {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - (6 - i));
    return d;
  });
}

function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function staffPlace(row: any) {
  const label = String(row.placeLabel || "").trim();
  if (label && !/^-?\d+(\.\d+)?\s*,\s*-?\d+/.test(label)) return label;
  return "Staff sign-in";
}

function scanKindLabel(kind: string) {
  const value = String(kind || "").trim();
  if (value === "certificate") return "Certificate";
  if (value === "permit") return "PTA permit";
  if (value === "rta_permit") return "RTA permit";
  if (value === "pta_renewal") return "PTA renewal";
  if (value === "arms_license") return "Arms license";
  return "QR scan";
}

function formatFileDate(value: string) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;
  return date.toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

function fileInitials(name: string) {
  const parts = String(name || "—")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);
  if (!parts.length) return "?";
  return parts.map((part) => part[0]?.toUpperCase() ?? "").join("");
}

function coordLabel(row: any) {
  const latitude = Number(row?.latitude);
  const longitude = Number(row?.longitude);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return "Location not shared";
  return `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
}

function accuracyLabel(row: any) {
  const accuracy = Number(row?.accuracy);
  return Number.isFinite(accuracy) ? `±${Math.round(accuracy)} m` : "";
}

function mapHref(row: any) {
  const latitude = Number(row?.latitude);
  const longitude = Number(row?.longitude);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return "";
  return `https://www.google.com/maps?q=${encodeURIComponent(`${latitude},${longitude}`)}`;
}

function whenLabel(row: any) {
  const raw = row?.capturedAt || row?.createdAt || row?.at;
  if (!raw) return "";
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}

function scanUserAgent(row: any) {
  return String(row?.userAgent || row?.user_agent || "");
}

function deviceKind(row: any) {
  const raw = String(row?.deviceType || row?.deviceLabel || "").toLowerCase();
  const ua = scanUserAgent(row);
  if (row?.isMobile || /phone|mobile|tablet|android|iphone|ipad/.test(raw)) return "phone";
  if (/Android|iPhone|iPad|iPod|Mobile/i.test(ua)) return "phone";
  return "desktop";
}

function deviceLabel(row: any) {
  const named = String(row?.deviceType || row?.deviceLabel || "").trim();
  if (named && named !== "Unknown device") return named;
  const ua = scanUserAgent(row);
  if (/iPad|Tablet|Android(?!.*Mobile)/i.test(ua)) return "Tablet";
  if (/Android|iPhone|iPod|Mobile/i.test(ua)) return "Phone";
  return deviceKind(row) === "phone" ? "Phone" : "Desktop";
}

function deviceMeta(row: any) {
  return [deviceLabel(row), row?.browser, row?.os].map((part) => String(part || "").trim()).filter(Boolean).join(" · ");
}

function Donut({ slices }: { slices: { label: string; value: number; color: string }[] }) {
  const total = slices.reduce((sum, s) => sum + s.value, 0);
  const r = 42;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <svg className="orbit-donut" viewBox="0 0 120 120" role="img" aria-label="Records by service">
      <circle cx="60" cy="60" r={r} fill="none" stroke="var(--orbit-line)" strokeWidth="14" />
      {total
        ? slices.map((slice) => {
            const len = (slice.value / total) * c;
            const node = (
              <motion.circle
                key={slice.label}
                cx="60"
                cy="60"
                r={r}
                fill="none"
                stroke={slice.color}
                strokeWidth="14"
                strokeDasharray={`${len} ${c - len}`}
                strokeDashoffset={-offset}
                transform="rotate(-90 60 60)"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.7, delay: 0.15 }}
              />
            );
            offset += len;
            return node;
          })
        : null}
      <text x="60" y="56" textAnchor="middle" className="orbit-donut-num">
        {total}
      </text>
      <text x="60" y="72" textAnchor="middle" className="orbit-donut-cap">
        records
      </text>
    </svg>
  );
}

function AreaChart({ values, labels }: { values: number[]; labels: string[] }) {
  const max = Math.max(1, ...values);
  const w = 640;
  const h = 188;
  const pts = values.map((v, i) => {
    const x = (i / Math.max(1, values.length - 1)) * (w - 16) + 8;
    const y = h - 22 - (v / max) * (h - 52);
    return [x, y] as const;
  });
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x},${y}`).join(" ");
  const area = `${line} L${pts[pts.length - 1][0]},${h - 12} L${pts[0][0]},${h - 12} Z`;
  return (
    <svg className="orbit-area" viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Records issued this week">
      {[0.25, 0.5, 0.75].map((step) => (
        <line
          key={step}
          x1="8"
          x2={w - 8}
          y1={18 + step * (h - 42)}
          y2={18 + step * (h - 42)}
          className="orbit-area-grid"
        />
      ))}
      <motion.path d={area} fill="url(#orbitFill)" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8 }} />
      <motion.path
        d={line}
        fill="none"
        stroke="var(--orbit-teal)"
        strokeWidth="2.4"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
      />
      {pts.map(([x, y], i) => (
        <g key={labels[i]}>
          <circle cx={x} cy={y} r="3.4" fill="#fff" stroke="#2c6d85" strokeWidth="2" />
          {values[i] ? (
            <text x={x} y={Math.max(12, y - 10)} textAnchor="middle" className="orbit-area-value">
              {values[i]}
            </text>
          ) : null}
        </g>
      ))}
      {labels.map((label, i) => (
        <text key={label} x={pts[i][0]} y={h - 2} textAnchor="middle" className="orbit-area-label">
          {label}
        </text>
      ))}
      <defs>
        <linearGradient id="orbitFill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#6cc06a" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#6cc06a" stopOpacity="0.02" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function AdminOverview({
  navigate,
  syncKey,
  setToast,
  counts,
  records,
}: {
  navigate: (path: string) => void;
  syncKey: string;
  setToast: (msg: string | null) => void;
  counts: Counts;
  records: RecordBag;
}) {
  const [locations, setLocations] = useState<any[]>([]);
  const [showSignIns, setShowSignIns] = useState(true);
  const [scans, setScans] = useState<any[]>([]);
  const [chart, setChart] = useState<"line" | "bars">("line");
  const [taskQuery, setTaskQuery] = useState("");

  useEffect(() => {
    const syncNotify = () => setShowSignIns(getAdminNotifyPrefs().signIn);
    syncNotify();
    window.addEventListener(ADMIN_CHROME_EVENT, syncNotify);
    return () => window.removeEventListener(ADMIN_CHROME_EVENT, syncNotify);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const [locs, scanRows] = await Promise.all([fetchLoginLocations(syncKey), fetchScanEvents(syncKey)]);
      if (!cancelled) {
        setLocations(locs);
        setScans(scanRows);
      }
    };
    void load();
    const timer = window.setInterval(() => {
      void load();
    }, 8000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [syncKey]);

  const items = useMemo(() => {
    return SERVICES.flatMap((svc) =>
      (records[svc.key] || []).map((row) => ({
        ...normalizeRegistryItem(row, svc.kind),
        service: svc.label,
        view: svc.view,
        color: svc.color,
      })),
    );
  }, [records]);

  const week = useMemo(() => {
    const days = lastSevenDays();
    const values = days.map((day) => items.filter((item) => {
      const raw = item.issueDate;
      if (!raw) return false;
      const d = new Date(raw);
      return !Number.isNaN(d.getTime()) && sameDay(d, day);
    }).length);
    const labels = days.map((d) => d.toLocaleDateString(undefined, { weekday: "short" }).slice(0, 3));
    return { values, labels, issued: values.reduce((a, b) => a + b, 0) };
  }, [items]);

  const slices = SERVICES.map((svc) => ({
    label: svc.label,
    value: counts[svc.key],
    color: svc.color,
  }));

  const recent = useMemo(() => {
    return [...items]
      .sort((a, b) => String(b.issueDate).localeCompare(String(a.issueDate)))
      .slice(0, 5);
  }, [items]);

  const attention = useMemo(() => {
    const q = taskQuery.trim().toLowerCase();
    return items
      .map((item) => ({ ...item, days: daysUntil(item.expiryDate) }))
      .filter((item) => item.days != null && item.days <= 30)
      .sort((a, b) => (a.days ?? 99) - (b.days ?? 99))
      .filter((item) => !q || [item.name, item.primary, item.service, item.trackingId].join(" ").toLowerCase().includes(q))
      .slice(0, 7);
  }, [items, taskQuery]);

  const total = counts.fitness + counts.permits + counts.rta + counts.renewals + counts.arms;
  const valid = Math.max(0, total - counts.expired);
  const today = new Date().toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
  const scanWeek = useMemo(() => {
    const days = lastSevenDays();
    return days.map((day) =>
      scans.filter((row) => {
        const raw = row.capturedAt || row.createdAt || row.created_at || row.at;
        if (!raw) return false;
        const d = new Date(raw);
        return !Number.isNaN(d.getTime()) && sameDay(d, day);
      }).length,
    );
  }, [scans]);
  const scanMax = Math.max(1, ...scanWeek);

  return (
    <motion.div
      className="orbit-board"
      initial="hidden"
      animate="show"
      variants={{ show: { transition: { staggerChildren: 0.07 } } }}
    >
      <motion.div className="orbit-desk-slot" variants={rise} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
        <AdminDeskClock />
      </motion.div>

      <motion.div className="orbit-kpis" variants={rise} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
        {SERVICES.map((svc) => (
          <button
            key={svc.key}
            type="button"
            className="orbit-kpi"
            onClick={() => navigate(`/admin/dashboard?view=${svc.view}`)}
          >
            <i style={{ background: svc.color }} />
            <span>{svc.label}</span>
            <strong>{counts[svc.key]}</strong>
          </button>
        ))}
      </motion.div>

      <div className="orbit-board-main">
        <motion.section className="orbit-card orbit-chart-card" variants={rise} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
          <header className="orbit-card-head">
            <div>
              <h2>Issuance</h2>
              <p>
                {week.issued} {week.issued === 1 ? "record" : "records"} dated this week
              </p>
            </div>
            <div className="orbit-seg" role="tablist" aria-label="Chart type">
              <button type="button" className={chart === "line" ? "is-on" : ""} onClick={() => setChart("line")}>
                Line
              </button>
              <button type="button" className={chart === "bars" ? "is-on" : ""} onClick={() => setChart("bars")}>
                Bars
              </button>
            </div>
          </header>
          {chart === "line" ? (
            <AreaChart values={week.values} labels={week.labels} />
          ) : (
            <div className="orbit-bars">
              {week.values.map((v, i) => (
                <span key={week.labels[i]}>
                  <span className="orbit-bar-track">
                    <b>{v}</b>
                    <motion.i
                      initial={{ height: 0 }}
                      animate={{ height: `${Math.max(6, (v / Math.max(1, ...week.values)) * 112)}px` }}
                      transition={{ duration: 0.55, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </span>
                  <em>{week.labels[i]}</em>
                </span>
              ))}
            </div>
          )}
        </motion.section>

        <motion.section className="orbit-card orbit-donut-card" variants={rise} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
          <header className="orbit-card-head">
            <div>
              <h2>Service mix</h2>
              <p>Share of live records</p>
            </div>
          </header>
          <div className="orbit-donut-wrap">
            <Donut slices={slices} />
            <ul>
              {slices.map((slice) => (
                <li key={slice.label}>
                  <i style={{ background: slice.color }} />
                  {slice.label}
                  <strong>{slice.value}</strong>
                </li>
              ))}
            </ul>
          </div>
        </motion.section>

        <motion.section className="orbit-card orbit-files" variants={rise} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
          <header className="orbit-card-head">
            <div>
              <h2>Recent files</h2>
              <p>Latest issued records</p>
            </div>
            <button type="button" className="orbit-text-btn" onClick={() => navigate("/admin/dashboard?view=registry&create=1")}>
              Create
            </button>
          </header>
          <div className="orbit-file-list">
            {recent.length ? (
              recent.map((item) => {
                const issued = formatFileDate(item.issueDate);
                const meta = [item.primary || item.trackingId, issued ? `Issued ${issued}` : ""].filter(Boolean).join(" · ");
                return (
                  <button
                    key={`${item.view}-${item.token}`}
                    type="button"
                    className="orbit-file-row"
                    onClick={() => navigate(`/admin/dashboard?view=${item.view}&token=${encodeURIComponent(item.token)}`)}
                  >
                    <span className="orbit-file-avatar" style={{ ["--file-tone" as string]: item.color }} aria-hidden="true">
                      {fileInitials(item.name)}
                    </span>
                    <span className="orbit-file-copy">
                      <span>{item.service}</span>
                      <strong>{item.name || "Untitled"}</strong>
                      <em>{meta || "Open record"}</em>
                    </span>
                    <span className="orbit-file-go">Open</span>
                  </button>
                );
              })
            ) : (
              <div className="orbit-file-empty">
                <p>No records yet. Create a certificate to start this list.</p>
                <button type="button" className="orbit-empty-cta" onClick={() => navigate("/admin/dashboard?view=registry&create=1")}>
                  Create certificate
                </button>
              </div>
            )}
          </div>
          {recent.length ? (
            <div className="orbit-files-foot">
              <span>{week.issued} dated this week</span>
              <button type="button" className="orbit-files-more" onClick={() => navigate("/admin/dashboard?view=analytics")}>
                See all records
              </button>
            </div>
          ) : null}
        </motion.section>

        <motion.section className="orbit-health" variants={rise} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
          <p>Records in force</p>
          <div className="orbit-health-nums">
            <div>
              <strong>{total}</strong>
              <span>Records</span>
            </div>
            <div>
              <strong>{counts.expiring}</strong>
              <span>Expiring</span>
            </div>
            <div>
              <strong>{counts.expired}</strong>
              <span>Expired</span>
            </div>
          </div>
          <div className="orbit-health-wave">
            <span>{valid}</span>
            <em>still valid · {today}</em>
          </div>
        </motion.section>

        <motion.section className="orbit-card orbit-table-card" variants={rise} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
          <header className="orbit-card-head">
            <div>
              <h2>Registries</h2>
              <p>Open a service to search and edit</p>
            </div>
            <button type="button" className="orbit-text-btn" onClick={() => navigate("/admin/dashboard?view=registry")}>
              See all
            </button>
          </header>
          <div className="orbit-reg-mini">
            {SERVICES.map((svc) => {
              const value = counts[svc.key];
              const share = total ? Math.round((value / total) * 100) : 0;
              return (
                <button key={svc.key} type="button" className="orbit-reg-mini-row" onClick={() => navigate(`/admin/dashboard?view=${svc.view}`)}>
                  <i style={{ background: svc.color }} />
                  <span>{svc.label}</span>
                  <strong>{value}</strong>
                  <em>{share}%</em>
                  <span className="orbit-reg-mini-bar">
                    <i style={{ width: `${share}%`, background: svc.color }} />
                  </span>
                </button>
              );
            })}
          </div>
        </motion.section>
      </div>

      <motion.aside className="orbit-board-side" variants={rise} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
        <label className="orbit-side-search">
          <IcoSearch />
          <input
            value={taskQuery}
            onChange={(e) => setTaskQuery(e.target.value)}
            placeholder="Search tasks and records"
          />
        </label>

        <section className="orbit-card orbit-tasks">
          <header className="orbit-card-head">
            <div>
              <h2>Tasks</h2>
              <p>{attention.length} need attention</p>
            </div>
          </header>
          <div className="orbit-task-list">
            {attention.map((item) => (
              <button
                key={`${item.view}-${item.token}`}
                type="button"
                className={`orbit-task ${item.days != null && item.days < 0 ? "is-peach" : item.days != null && item.days <= 7 ? "is-blue" : "is-green"}`}
                onClick={() => navigate(`/admin/dashboard?view=${item.view}&token=${encodeURIComponent(item.token)}`)}
              >
                <strong>{item.name}</strong>
                <span>
                  {item.service} · {item.primary}
                </span>
                <em>{item.days != null && item.days < 0 ? "Expired" : `${item.days}d left`}</em>
              </button>
            ))}
            {!attention.length ? <p className="orbit-empty">Nothing expiring in the next 30 days.</p> : null}
          </div>
        </section>
      </motion.aside>

      <motion.div className="orbit-activity-row" variants={rise} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
        {showSignIns ? (
        <section className="orbit-card orbit-staff">
          <header className="orbit-activity-head">
            <span className="orbit-feed-mark is-staff" aria-hidden="true">
              <IcoPin />
            </span>
            <div>
              <p className="orbit-activity-kicker">Staff</p>
              <h2>Staff activity</h2>
              <p>{locations.length ? "Latest sign-in locations" : "Sign-ins appear after staff login"}</p>
            </div>
            <strong>{locations.length}</strong>
          </header>
          <ol className="orbit-timeline">
            {locations.slice(0, 6).map((row) => {
              const href = mapHref(row);
              const phone = deviceKind(row) === "phone";
              return (
                <li key={row.id || `${row.latitude}-${row.createdAt}`} className="orbit-timeline-item">
                  <span className={`orbit-feed-ico ${phone ? "is-phone" : "is-desktop"}`} aria-hidden="true">
                    {phone ? <IcoPhone /> : <IcoDesktop />}
                  </span>
                  <div className="orbit-timeline-card">
                    <div className="orbit-timeline-top">
                      <strong>{staffPlace(row)}</strong>
                      <span className={`orbit-device-chip ${phone ? "is-phone" : "is-desktop"}`}>{deviceLabel(row)}</span>
                    </div>
                    <p>{[row?.browser, row?.os].map((part) => String(part || "").trim()).filter(Boolean).join(" · ") || deviceMeta(row)}</p>
                    <small>{[whenLabel(row), accuracyLabel(row)].filter(Boolean).join(" · ")}</small>
                    <div className="orbit-timeline-foot">
                      <span>{coordLabel(row)}</span>
                      {href ? (
                        <a className="orbit-map-link" href={href} target="_blank" rel="noopener noreferrer">
                          Map
                        </a>
                      ) : null}
                      <button
                        type="button"
                        aria-label="Delete sign-in location"
                        onClick={async () => {
                          if (!window.confirm("Delete this sign-in location?")) return;
                          const ok = await deleteLoginLocation(String(row.id), syncKey);
                          if (ok) setLocations((prev) => prev.filter((item) => item.id !== row.id));
                          setToast(ok ? "Sign-in location deleted" : "Could not delete location");
                        }}
                      >
                        <IcoTrash />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
          {!locations.length ? (
            <div className="orbit-feed-empty">
              <IcoPin />
              <p>No sign-ins yet.</p>
            </div>
          ) : null}
        </section>
        ) : null}

        <section className="orbit-card orbit-flow">
          <header className="orbit-activity-head">
            <span className="orbit-feed-mark is-flow" aria-hidden="true">
              <IcoScan />
            </span>
            <div>
              <p className="orbit-activity-kicker">Public</p>
              <h2>Public flow</h2>
              <p>QR scans from public record pages</p>
            </div>
            <strong>{scans.length}</strong>
          </header>
          <div className="orbit-flow-stats">
            <div>
              <strong>{scanWeek[6] || 0}</strong>
              <span>Today</span>
            </div>
            <div>
              <strong>{scanWeek.reduce((sum, n) => sum + n, 0)}</strong>
              <span>This week</span>
            </div>
            <div>
              <strong>{scans.filter((row) => mapHref(row)).length}</strong>
              <span>Located</span>
            </div>
          </div>
          <div className="orbit-flow-week" aria-label="Scans over the last 7 days">
            {scanWeek.map((n, i) => (
              <span key={i} className={i === scanWeek.length - 1 ? "is-today" : undefined}>
                <b>{n}</b>
                <i style={{ height: `${Math.max(8, (n / scanMax) * 46)}px` }} />
                <em>{lastSevenDays()[i].toLocaleDateString(undefined, { weekday: "short" })}</em>
              </span>
            ))}
          </div>
          <div className="orbit-scan-feed">
            {scans.slice(0, 5).map((row) => {
              const href = mapHref(row);
              const phone = deviceKind(row) === "phone";
              return (
                <article key={row.id || `${row.token}-${row.createdAt}`} className="orbit-scan-card">
                  <span className={`orbit-feed-ico ${phone ? "is-phone" : "is-desktop"}`} aria-hidden="true">
                    {phone ? <IcoPhone /> : <IcoDesktop />}
                  </span>
                  <div className="orbit-scan-card-copy">
                    <strong>{row.label || row.trackingId || row.token || "QR scan"}</strong>
                    <span>{[scanKindLabel(row.kind), deviceLabel(row), row.browser].map((part) => String(part || "").trim()).filter(Boolean).join(" · ")}</span>
                    <small>{[whenLabel(row), href ? coordLabel(row) : "Location not shared", href ? accuracyLabel(row) : ""].filter(Boolean).join(" · ")}</small>
                  </div>
                  <div className="orbit-feed-actions">
                    {href ? (
                      <a className="orbit-map-link" href={href} target="_blank" rel="noopener noreferrer">
                        Map
                      </a>
                    ) : null}
                    <button
                      type="button"
                      aria-label="Delete QR scan"
                      onClick={async () => {
                        if (!window.confirm("Delete this QR scan?")) return;
                        const ok = await deleteScanEvent(String(row.id), syncKey);
                        if (ok) setScans((prev) => prev.filter((item) => item.id !== row.id));
                        setToast(ok ? "QR scan deleted" : "Could not delete scan");
                      }}
                    >
                      <IcoTrash />
                    </button>
                  </div>
                </article>
              );
            })}
            {!scans.length ? (
              <div className="orbit-feed-empty">
                <IcoScan />
                <p>No QR scans yet.</p>
              </div>
            ) : null}
          </div>
        </section>
      </motion.div>
    </motion.div>
  );
}

export function summarizeRows(rows: any[]) {
  let expiring = 0;
  let expired = 0;
  for (const row of rows) {
    const d = row.daysLeft ?? daysUntil(row.expiryDate || row.expiry || row.values?.["Expiry Date"]);
    if (d == null) continue;
    if (d < 0) expired += 1;
    else if (d <= 30) expiring += 1;
  }
  return { expiring, expired };
}
