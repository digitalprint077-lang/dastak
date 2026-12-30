"use client";

import { useEffect, useMemo, useState } from "react";
import "@/styles/dastak-legacy.css";
import "@/styles/ui-polish.css";
import "@/styles/admin-next-patch.css";
import "@/styles/admin-orbit.css";
import { AdminLoginPage } from "@/components/admin/AdminLogin";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminOverview, summarizeRows } from "@/components/admin/AdminOverview";
import { AdminRegistry } from "@/components/admin/AdminRegistry";
import { AdminEditor } from "@/components/admin/AdminEditor";
import { AdminAnalytics } from "@/components/admin/AdminAnalytics";
import { AdminSettings } from "@/components/admin/AdminSettings";
import {
  getAdminSyncKey,
  isAdminLoggedIn,
  logoutAdmin,
  touchAdminSession,
} from "@/lib/admin-session";
import {
  CERTIFICATE_STATUS_OPTIONS,
  DISTRICT_OPTIONS,
  PERMIT_DISTRICT_OPTIONS,
  PERMIT_STATUS_OPTIONS,
} from "@/lib/admin-forms";
import {
  deleteRecord,
  listArmsLicenses,
  listCertificates,
  listPermits,
  listPtaRenewals,
  listRtaPermits,
  type RecordKind,
} from "@/lib/api/records";
import {
  isRecordsDisabledCached,
  isSiteDisabledCached,
  refreshSiteStatus,
  setRecordsDisabled,
  setSiteDisabled,
} from "@/lib/site-status";

export { AdminLoginPage };

export function AdminDashboardPage({
  view,
  token,
  create,
  navigate,
  toast,
  setToast,
}: {
  view: string;
  token?: string;
  create?: boolean;
  navigate: (path: string) => void;
  toast: string | null;
  setToast: (msg: string | null) => void;
}) {
  const syncKey = getAdminSyncKey();
  const [siteOff, setSiteOff] = useState(false);
  const [recordsOff, setRecordsOff] = useState(false);
  const [fitness, setFitness] = useState<any[]>([]);
  const [permits, setPermits] = useState<any[]>([]);
  const [rta, setRta] = useState<any[]>([]);
  const [renewals, setRenewals] = useState<any[]>([]);
  const [arms, setArms] = useState<any[]>([]);

  useEffect(() => {
    if (!isAdminLoggedIn()) {
      navigate("/admin");
      return;
    }
    const onActivity = () => touchAdminSession();
    window.addEventListener("click", onActivity);
    window.addEventListener("keydown", onActivity);
    const timer = window.setInterval(() => {
      if (!isAdminLoggedIn()) navigate("/admin");
    }, 5000);
    return () => {
      window.removeEventListener("click", onActivity);
      window.removeEventListener("keydown", onActivity);
      window.clearInterval(timer);
    };
  }, [navigate]);

  useEffect(() => {
    void refreshSiteStatus().then(() => {
      setSiteOff(isSiteDisabledCached());
      setRecordsOff(isRecordsDisabledCached());
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [c, p, r, n, a] = await Promise.all([
        listCertificates(syncKey),
        listPermits(syncKey),
        listRtaPermits(syncKey),
        listPtaRenewals(syncKey),
        listArmsLicenses(syncKey),
      ]);
      if (cancelled) return;
      setFitness(c);
      setPermits(p);
      setRta(r);
      setRenewals(n);
      setArms(a);
    })();
    return () => {
      cancelled = true;
    };
  }, [syncKey, view, token, create]);

  const editing = Boolean(create || token) && !String(view).includes("analytics");
  const editorKind: RecordKind | null = editing
    ? view === "permits"
      ? "permit"
      : view === "rta-permits"
        ? "rta_permit"
        : view === "pta-renewals"
          ? "pta_renewal"
          : view === "arms-licenses"
            ? "arms_license"
            : "certificate"
    : null;

  const registryView =
    view === "registry" ||
    view === "permits" ||
    view === "rta-permits" ||
    view === "pta-renewals" ||
    view === "arms-licenses"
      ? view
      : "registry";

  const registryRows =
    registryView === "permits"
      ? permits
      : registryView === "rta-permits"
        ? rta
        : registryView === "pta-renewals"
          ? renewals
          : registryView === "arms-licenses"
            ? arms
            : fitness;

  const counts = useMemo(() => {
    const all = [...fitness, ...permits, ...rta, ...renewals, ...arms];
    const { expiring, expired } = summarizeRows(all);
    return {
      fitness: fitness.length,
      permits: permits.length,
      rta: rta.length,
      renewals: renewals.length,
      arms: arms.length,
      expiring,
      expired,
    };
  }, [fitness, permits, rta, renewals, arms]);

  async function toggleSite() {
    const next = !siteOff;
    const ok = await setSiteDisabled(next, syncKey);
    if (ok) setSiteOff(next);
    setToast(ok ? "Public site updated" : "Could not update the public site");
  }

  async function toggleRecords() {
    const next = !recordsOff;
    const ok = await setRecordsDisabled(next, syncKey);
    if (ok) setRecordsOff(next);
    setToast(ok ? "Records updated" : "Could not update records");
  }

  async function removeRow(kind: RecordKind, rowToken: string) {
    await removeRows(kind, [rowToken]);
  }

  async function removeRows(kind: RecordKind, tokens: string[]) {
    const drop = (rows: any[], gone: Set<string>) => rows.filter((row) => !gone.has(row.token));
    const gone = new Set<string>();
    let failed = 0;
    for (const rowToken of tokens) {
      const ok = await deleteRecord(kind, rowToken, syncKey);
      if (ok) gone.add(rowToken);
      else failed += 1;
    }
    if (gone.size) {
      if (kind === "certificate") setFitness((rows) => drop(rows, gone));
      if (kind === "permit") setPermits((rows) => drop(rows, gone));
      if (kind === "rta_permit") setRta((rows) => drop(rows, gone));
      if (kind === "pta_renewal") setRenewals((rows) => drop(rows, gone));
      if (kind === "arms_license") setArms((rows) => drop(rows, gone));
    }
    if (!gone.size) setToast("Delete failed — try again");
    else if (failed) setToast(`Deleted ${gone.size}, ${failed} failed`);
    else setToast(gone.size === 1 ? "Deleted" : `Deleted ${gone.size} records`);
  }

  const analyticsView =
    view === "analytics" || view === "permit-analytics" || view === "rta-permit-analytics" || view === "pta-renewal-analytics";

  const registryConfig =
    registryView === "permits"
      ? {
          title: "PTA permits",
          kind: "permit",
          singular: "permit",
          plural: "permits",
          createLabel: "+ New permit",
          searchPlaceholder: "Search name, registration, or permit number…",
          emptyTitle: "No PTA permits yet",
          emptyBody: "Create one to issue a public /routepermits link.",
          districts: PERMIT_DISTRICT_OPTIONS,
          statuses: PERMIT_STATUS_OPTIONS,
          deleteKind: "permit" as RecordKind,
        }
      : registryView === "rta-permits"
        ? {
            title: "RTA permits",
            kind: "rta_permit",
            singular: "permit",
            plural: "permits",
            createLabel: "+ New permit",
            searchPlaceholder: "Search name, registration, or permit number…",
            emptyTitle: "No RTA permits yet",
            emptyBody: "Create one to issue a public /rtapermits link.",
            districts: PERMIT_DISTRICT_OPTIONS,
            statuses: PERMIT_STATUS_OPTIONS,
            deleteKind: "rta_permit" as RecordKind,
          }
        : registryView === "pta-renewals"
          ? {
              title: "PTA renewals",
              kind: "pta_renewal",
              singular: "renewal",
              plural: "renewals",
              createLabel: "+ New renewal",
              searchPlaceholder: "Search name, registration, or P.St.P number…",
              emptyTitle: "No PTA renewals yet",
              emptyBody: "Create one to issue a public /ptarenewal link.",
              districts: PERMIT_DISTRICT_OPTIONS,
              statuses: PERMIT_STATUS_OPTIONS,
              deleteKind: "pta_renewal" as RecordKind,
            }
          : registryView === "arms-licenses"
            ? {
                title: "Arms licenses",
                kind: "arms_license",
                singular: "license",
                plural: "licenses",
                createLabel: "+ New license",
                searchPlaceholder: "Search name, license no, or CNIC…",
                emptyTitle: "No arms licenses yet",
                emptyBody: "Create one to issue a public /armslicense link.",
                districts: PERMIT_DISTRICT_OPTIONS,
                statuses: PERMIT_STATUS_OPTIONS,
                deleteKind: "arms_license" as RecordKind,
              }
            : {
                title: "Certificate registry",
                kind: "certificate",
                singular: "certificate",
                plural: "certificates",
                createLabel: "+ New certificate",
                searchPlaceholder: "Search name, registration, or tracking ID…",
                emptyTitle: "No certificates yet",
                emptyBody: "Create one to issue a public /vehiclefitness link.",
                districts: DISTRICT_OPTIONS,
                statuses: CERTIFICATE_STATUS_OPTIONS,
                deleteKind: "certificate" as RecordKind,
              };

  return (
    <>
      <AdminShell
        view={view}
        editing={editing && !analyticsView}
        creating={Boolean(create) && editing && !analyticsView}
        navigate={navigate}
        siteOff={siteOff}
        recordsOff={recordsOff}
        counts={counts}
        onLogout={() => {
          logoutAdmin();
          navigate("/admin");
        }}
        onOpenPassword={() => navigate("/admin/dashboard?view=settings&section=security")}
        onToggleSite={toggleSite}
        onToggleRecords={toggleRecords}
      >
        {view === "settings" ? (
          <AdminSettings
            navigate={navigate}
            section={typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("section") || "profile" : "profile"}
            syncKey={syncKey}
            setToast={setToast}
            siteOff={siteOff}
            recordsOff={recordsOff}
            onToggleSite={() => void toggleSite()}
            onToggleRecords={() => void toggleRecords()}
            onLogout={() => {
              logoutAdmin();
              navigate("/admin");
            }}
          />
        ) : null}

        {view === "overview" ? (
          <AdminOverview
            navigate={navigate}
            syncKey={syncKey}
            setToast={setToast}
            counts={counts}
            records={{ fitness, permits, rta, renewals, arms }}
          />
        ) : null}

        {analyticsView && !editing ? (
          <AdminAnalytics
            view={view}
            records={{ fitness, permits, rta, renewals, arms }}
            navigate={navigate}
            setToast={setToast}
          />
        ) : null}

        {editorKind ? (
          <AdminEditor
            key={`${editorKind}:${create ? "new" : token || "new"}`}
            kind={editorKind}
            token={token}
            create={create}
            syncKey={syncKey}
            setToast={setToast}
            navigate={navigate}
            view={
              view === "permits" || view === "rta-permits" || view === "pta-renewals" || view === "arms-licenses"
                ? view
                : "registry"
            }
          />
        ) : null}

        {(view === "registry" ||
          view === "permits" ||
          view === "rta-permits" ||
          view === "pta-renewals" ||
          view === "arms-licenses") &&
        !editorKind ? (
          <AdminRegistry
            title={registryConfig.title}
            rows={registryRows}
            view={registryView}
            kind={registryConfig.kind}
            singular={registryConfig.singular}
            plural={registryConfig.plural}
            createLabel={registryConfig.createLabel}
            searchPlaceholder={registryConfig.searchPlaceholder}
            emptyTitle={registryConfig.emptyTitle}
            emptyBody={registryConfig.emptyBody}
            districts={registryConfig.districts}
            statuses={registryConfig.statuses}
            navigate={navigate}
            onDelete={(rowToken) => void removeRow(registryConfig.deleteKind, rowToken)}
            onDeleteMany={(tokens) => void removeRows(registryConfig.deleteKind, tokens)}
            syncKey={syncKey}
            onRemarkSaved={(rowToken, remarks) => {
              if (registryConfig.kind !== "certificate") return;
              setFitness((rows) =>
                rows.map((row) =>
                  row.token === rowToken
                    ? { ...row, remarks, values: { ...(row.values || {}), Remarks: remarks } }
                    : row
                )
              );
            }}
            setToast={setToast}
          />
        ) : null}
      </AdminShell>

      {toast ? (
        <div className="toast show" role="status">
          {toast}
        </div>
      ) : null}
    </>
  );
}
