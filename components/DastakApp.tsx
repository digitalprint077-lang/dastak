"use client";

import { useCallback, useEffect, useState } from "react";
import { HomePage } from "@/components/home/HomePage";
import { RecordView } from "@/components/public/RecordView";
import { RecordsDisabledPage, SiteDisabledPage } from "@/components/public/OfflinePages";
import { AdminDashboardPage, AdminLoginPage } from "@/components/admin/AdminApp";
import { parsePath, type AppRoute } from "@/lib/paths";
import { isRecordsDisabledCached, isSiteDisabledCached, refreshSiteStatus } from "@/lib/site-status";
import { applyDocumentLang } from "@/lib/document-lang";

function routeFromLocation(): AppRoute {
  if (typeof window === "undefined") return { name: "home" };
  return parsePath(window.location.pathname, window.location.search);
}

export function DastakApp() {
  const [route, setRoute] = useState<AppRoute>({ name: "home" });
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const navigate = useCallback((path: string) => {
    window.history.pushState({}, "", path);
    setRoute(parsePath(path.split("?")[0], path.includes("?") ? path.slice(path.indexOf("?")) : ""));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  useEffect(() => {
    applyDocumentLang();
    let cancelled = false;
    (async () => {
      await refreshSiteStatus();
      if (cancelled) return;
      const next = routeFromLocation();
      if (isSiteDisabledCached() && (next.name === "home" || next.name === "not-found")) {
        setRoute({ name: "site-disabled" });
      } else if (
        isRecordsDisabledCached() &&
        (next.name === "cert" ||
          next.name === "permit" ||
          next.name === "rta" ||
          next.name === "renewal" ||
          next.name === "arms")
      ) {
        setRoute({ name: "records-disabled" });
      } else {
        setRoute(next);
      }
      setReady(true);
    })();
    const onPop = () => setRoute(routeFromLocation());
    window.addEventListener("popstate", onPop);
    return () => {
      cancelled = true;
      window.removeEventListener("popstate", onPop);
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  if (!ready) {
    return (
      <div className="grid min-h-screen place-items-center bg-dastak-mist">
        <div className="relative h-24 w-24">
          <div className="absolute inset-0 animate-spin rounded-full border-[3px] border-[#eef0f6] border-t-dastak-cyan" />
          <img
            src="/images/logo-dastak.png"
            alt=""
            className="absolute left-1/2 top-1/2 h-12 w-12 -translate-x-1/2 -translate-y-1/2 object-contain"
          />
        </div>
      </div>
    );
  }

  if (route.name === "site-disabled") return <SiteDisabledPage />;
  if (route.name === "records-disabled") return <RecordsDisabledPage navigate={navigate} />;

  if (route.name === "admin-login") {
    return <AdminLoginPage navigate={navigate} toast={toast} setToast={setToast} />;
  }
  if (route.name === "admin") {
    return (
      <AdminDashboardPage
        view={route.view}
        token={route.token}
        create={route.create}
        navigate={navigate}
        toast={toast}
        setToast={setToast}
      />
    );
  }

  if (route.name === "cert") {
    return (
      <RecordView kind="cert" token={route.token} print={route.print} navigate={navigate} toast={toast} setToast={setToast} />
    );
  }
  if (route.name === "permit") {
    return (
      <RecordView kind="permit" token={route.token} print={route.print} navigate={navigate} toast={toast} setToast={setToast} />
    );
  }
  if (route.name === "rta") {
    return (
      <RecordView kind="rta" token={route.token} print={route.print} navigate={navigate} toast={toast} setToast={setToast} />
    );
  }
  if (route.name === "renewal") {
    return (
      <RecordView
        kind="renewal"
        token={route.token}
        print={route.print}
        navigate={navigate}
        toast={toast}
        setToast={setToast}
      />
    );
  }
  if (route.name === "arms") {
    return <RecordView kind="arms" token={route.token} navigate={navigate} toast={toast} setToast={setToast} />;
  }

  if (route.name === "not-found") {
    return (
      <HomePage
        navigate={navigate}
        toast={toast || "Page not found — showing home"}
        setToast={setToast}
      />
    );
  }

  return <HomePage navigate={navigate} toast={toast} setToast={setToast} />;
}
