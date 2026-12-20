"use client";

import { ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "framer-motion";
import {
  IcoAnalytics,
  IcoArms,
  IcoBell,
  IcoCert,
  IcoCollapse,
  IcoDashboard,
  IcoExpand,
  IcoLock,
  IcoLogout,
  IcoPlus,
  IcoPower,
  IcoRecords,
  IcoRenewal,
  IcoRoute,
  IcoRta,
  IcoSearch,
  IcoSettings,
  IcoSunMoon,
} from "@/components/admin/icons";
import {
  ADMIN_CHROME_EVENT,
  AdminChromeDetail,
  adminInitials,
  emitAdminChrome,
  getAdminAppearancePrefs,
  getAdminNotifyPrefs,
  getAdminProfile,
  getAdminWorkspacePrefs,
} from "@/lib/admin-prefs";
import {
  ADMIN_ORBIT_THEMES,
  AdminOrbitTheme,
  applyAdminOrbitTheme,
  getAdminOrbitTheme,
} from "@/lib/admin-orbit-themes";
import { applyTheme, getTheme, toggleTheme } from "@/lib/theme";
import { isRecordsDisabledCached, isSiteDisabledCached } from "@/lib/site-status";

const RAIL_STORAGE_KEY = "dastak-admin-rail-open";
const bootEase = [0.22, 1, 0.36, 1] as const;

export type AdminCounts = {
  fitness: number;
  permits: number;
  rta: number;
  renewals: number;
  arms: number;
  expiring: number;
  expired: number;
};

function NavBtn({
  active,
  label,
  icon,
  badge,
  collapsed,
  onClick,
}: {
  active?: boolean;
  label: string;
  icon: ReactNode;
  badge?: string | number;
  collapsed?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={`orbit-nav-item${active ? " is-active" : ""}`}
      title={label}
      onClick={onClick}
    >
      {active ? (
        <motion.span
          layoutId="orbit-nav-pill"
          className="orbit-nav-pill"
          transition={{ type: "spring", stiffness: 460, damping: 36 }}
        />
      ) : null}
      <span className="orbit-nav-ico">{icon}</span>
      {!collapsed ? <span className="orbit-nav-label">{label}</span> : null}
      {!collapsed && badge != null && badge !== "" ? <span className="orbit-nav-badge">{badge}</span> : null}
    </button>
  );
}

export function pageMeta(view: string) {
  if (view.includes("analytics")) {
    return {
      title: "Reports",
      lead: "Service reports, recent records, and downloads for this workspace.",
    };
  }
  if (view === "registry") return { title: "Certificates", lead: "Search, filter, and open a record to edit or save." };
  if (view === "permits") return { title: "PTA permits", lead: "Issue and manage PTA permits separately from vehicle fitness certificates." };
  if (view === "rta-permits") return { title: "RTA permits", lead: "Issue and manage RTA permits separately from PTA and fitness records." };
  if (view === "pta-renewals") return { title: "PTA renewals", lead: "Issue stage carriage renewals. Print uses P.St.P No, Section-48, and the entered route." };
  if (view === "arms-licenses") return { title: "Arms licenses", lead: "Issue and manage arms licenses with eCitizen-style public preview." };
  if (view === "settings") return { title: "Settings", lead: "Manage your profile, workspace and preferences." };
  return { title: "Dashboard", lead: "Records, expiry, and public activity across every service." };
}

export function AdminShell({
  view,
  editing,
  creating,
  children,
  navigate,
  onToggleSite,
  onToggleRecords,
  onLogout,
  onOpenPassword,
  siteOff,
  recordsOff,
  counts,
}: {
  view: string;
  editing?: boolean;
  creating?: boolean;
  children: ReactNode;
  navigate: (path: string) => void;
  onToggleSite: () => void;
  onToggleRecords: () => void;
  onLogout: () => void;
  onOpenPassword?: () => void;
  siteOff: boolean;
  recordsOff: boolean;
  counts?: AdminCounts;
}) {
  const reduceMotion = useReducedMotion();
  const [railOpen, setRailOpen] = useState(true);
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<"light" | "dark">("light");
  const [orbitTheme, setOrbitTheme] = useState<AdminOrbitTheme>("meadow");
  const [bootPhase, setBootPhase] = useState<"boot" | "dock" | "ready">("boot");
  const [bootNonce, setBootNonce] = useState(0);
  const [logoFly, setLogoFly] = useState({ x: 0, y: 0, scale: 1 });
  const [density, setDensity] = useState<"compact" | "default" | "large">("default");
  const [reduceMotionPref, setReduceMotionPref] = useState(() =>
    typeof window !== "undefined" ? getAdminAppearancePrefs().reduceMotion : false,
  );
  const [profileName, setProfileName] = useState("Staff");
  const [profileTitle, setProfileTitle] = useState("dastak.admin");
  const [profilePhoto, setProfilePhoto] = useState("");
  const [workspaceName, setWorkspaceName] = useState("Citizens workspace");
  const [expiryAlerts, setExpiryAlerts] = useState(true);
  const [logoNear, setLogoNear] = useState(false);
  const motionOff = Boolean(reduceMotion) || reduceMotionPref;
  const bootMarkRef = useRef<HTMLDivElement>(null);
  const brandMarkRef = useRef<HTMLSpanElement>(null);
  const logoFlightArmed = useRef(false);
  const certsActive = view === "registry" || (editing && view === "registry");
  const permitsActive = view === "permits";
  const renewalActive = view === "pta-renewals";
  const rtaActive = view === "rta-permits";
  const armsActive = view === "arms-licenses";
  const activeView = editing
    ? view === "permits"
      ? "permit-editor"
      : view === "rta-permits"
        ? "rta-permit-editor"
        : view === "pta-renewals"
          ? "pta-renewal-editor"
          : view === "arms-licenses"
            ? "arms-license-editor"
            : "certificates"
    : view;

  const editorNoun =
    activeView === "permit-editor"
      ? "PTA permit"
      : activeView === "rta-permit-editor"
        ? "RTA permit"
        : activeView === "pta-renewal-editor"
          ? "PTA renewal"
          : activeView === "arms-license-editor"
            ? "arms license"
            : "certificate";
  const editorPath =
    activeView === "permit-editor"
      ? "/routepermits"
      : activeView === "rta-permit-editor"
        ? "/rtapermits"
        : activeView === "pta-renewal-editor"
          ? "/ptarenewal"
          : activeView === "arms-license-editor"
            ? "/armslicense"
            : "/vehiclefitness";
  const meta = editing
    ? {
        title: creating ? `New ${editorNoun}` : `Edit ${editorNoun}`,
        lead: creating
          ? `Fill the form and save. Public preview uses ${editorPath}.`
          : `Edit fields and save. Public preview uses ${editorPath}.`,
      }
    : pageMeta(view);

  const total = counts
    ? counts.fitness + counts.permits + counts.rta + counts.renewals + counts.arms
    : 0;
  const healthy = total ? Math.max(0, Math.round(((total - (counts?.expired || 0)) / total) * 100)) : 100;

  useEffect(() => {
    const nextMode = getTheme();
    applyTheme(nextMode);
    setMode(nextMode);
    const nextTheme = getAdminOrbitTheme();
    applyAdminOrbitTheme(nextTheme);
    setOrbitTheme(nextTheme);
    try {
      const saved = window.localStorage.getItem(RAIL_STORAGE_KEY);
      if (saved === "0") setRailOpen(false);
    } catch {
      /* ignore */
    }
    const profile = getAdminProfile();
    setProfileName(profile.name);
    setProfileTitle(profile.title);
    setProfilePhoto(profile.photo);
    setWorkspaceName(getAdminWorkspacePrefs().name);
    const appearance = getAdminAppearancePrefs();
    setDensity(appearance.density);
    setReduceMotionPref(appearance.reduceMotion);
    setExpiryAlerts(getAdminNotifyPrefs().expiry);
  }, []);

  useEffect(() => {
    if (motionOff || bootPhase !== "ready") {
      setLogoNear(false);
      return;
    }
    const onMove = (event: PointerEvent) => {
      const mark = brandMarkRef.current;
      if (!mark) {
        setLogoNear(false);
        return;
      }
      const box = mark.getBoundingClientRect();
      const distance = Math.hypot(event.clientX - (box.left + box.width / 2), event.clientY - (box.top + box.height / 2));
      setLogoNear(distance < 84);
    };
    const onLeave = () => setLogoNear(false);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerleave", onLeave);
    };
  }, [bootPhase, motionOff]);

  useEffect(() => {
    const onChrome = (event: Event) => {
      const detail = (event as CustomEvent<AdminChromeDetail>).detail || {};
      if (detail.profile) {
        setProfileName(detail.profile.name);
        setProfileTitle(detail.profile.title);
        setProfilePhoto(detail.profile.photo);
      }
      if (detail.workspace) setWorkspaceName(detail.workspace.name);
      if (detail.density) setDensity(detail.density);
      if (typeof detail.reduceMotion === "boolean") setReduceMotionPref(detail.reduceMotion);
      if (typeof detail.railOpen === "boolean") setRailOpen(detail.railOpen);
      if (detail.theme) setOrbitTheme(detail.theme as AdminOrbitTheme);
      if (detail.mode) {
        applyTheme(detail.mode);
        setMode(detail.mode);
      }
      if (detail.replayBoot) setBootNonce((value) => value + 1);
      setExpiryAlerts(getAdminNotifyPrefs().expiry);
    };
    window.addEventListener(ADMIN_CHROME_EVENT, onChrome);
    return () => window.removeEventListener(ADMIN_CHROME_EVENT, onChrome);
  }, []);

  useEffect(() => {
    if (motionOff) {
      setBootPhase("ready");
      return;
    }
    setBootPhase("boot");
    setLogoFly({ x: 0, y: 0, scale: 1 });
    logoFlightArmed.current = false;
    const dockAt = window.setTimeout(() => setBootPhase("dock"), 1180);
    const readyAt = window.setTimeout(() => setBootPhase("ready"), 2300);
    return () => {
      window.clearTimeout(dockAt);
      window.clearTimeout(readyAt);
    };
  }, [motionOff, bootNonce]);

  useLayoutEffect(() => {
    if (bootPhase !== "dock") return;
    const from = bootMarkRef.current?.getBoundingClientRect();
    const to = brandMarkRef.current?.getBoundingClientRect();
    if (!from || !to || !from.width || !to.width) return;
    const frame = window.requestAnimationFrame(() => {
      const nextFrom = bootMarkRef.current?.getBoundingClientRect();
      const nextTo = brandMarkRef.current?.getBoundingClientRect();
      if (!nextFrom || !nextTo || !nextFrom.width || !nextTo.width) return;
      setLogoFly({
        x: nextTo.left + nextTo.width / 2 - (nextFrom.left + nextFrom.width / 2),
        y: nextTo.top + nextTo.height / 2 - (nextFrom.top + nextFrom.height / 2),
        scale: nextTo.width / nextFrom.width,
      });
      logoFlightArmed.current = true;
    });
    return () => window.cancelAnimationFrame(frame);
  }, [bootPhase, railOpen]);

  function selectOrbitTheme(id: AdminOrbitTheme) {
    applyAdminOrbitTheme(id);
    setOrbitTheme(id);
    emitAdminChrome({ theme: id });
  }

  function switchDaylight() {
    const next = toggleTheme();
    setMode(next);
    emitAdminChrome({ mode: next });
  }

  function toggleRail() {
    setRailOpen((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(RAIL_STORAGE_KEY, next ? "1" : "0");
      } catch {
        /* ignore */
      }
      return next;
    });
  }

  const createTarget = useMemo(() => {
    if (view === "permits" || activeView === "permit-editor") return "/admin/dashboard?view=permits&create=1";
    if (view === "rta-permits" || activeView === "rta-permit-editor") return "/admin/dashboard?view=rta-permits&create=1";
    if (view === "pta-renewals" || activeView === "pta-renewal-editor") return "/admin/dashboard?view=pta-renewals&create=1";
    if (view === "arms-licenses" || activeView === "arms-license-editor") return "/admin/dashboard?view=arms-licenses&create=1";
    return "/admin/dashboard?view=registry&create=1";
  }, [view, activeView]);

  function runSearch(event: React.FormEvent) {
    event.preventDefault();
    const q = query.trim();
    const target =
      view === "permits" || view === "rta-permits" || view === "pta-renewals" || view === "arms-licenses"
        ? view
        : "registry";
    navigate(`/admin/dashboard?view=${target}${q ? `&q=${encodeURIComponent(q)}` : ""}`);
  }

  return (
    <div
      className={`app-shell admin-shell admin-orbit${railOpen ? "" : " is-collapsed"}${bootPhase === "ready" ? " is-ready" : " is-booting"}${bootPhase === "dock" ? " is-docking" : ""}`}
      data-theme={mode}
      data-orbit-theme={orbitTheme}
      data-density={density}
    >
      <AnimatePresence>
        {bootPhase !== "ready" ? (
          <motion.div
            className={`orbit-boot${bootPhase === "dock" ? " is-docking" : ""}`}
            role="status"
            aria-live="polite"
            aria-label="Opening Dastak"
            initial={{ opacity: 1 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28, ease: bootEase }}
          >
            <motion.div
              className="orbit-boot-bg"
              initial={{ opacity: 1 }}
              animate={{ opacity: bootPhase === "dock" ? 0 : 1 }}
              transition={{ duration: 0.55, ease: bootEase }}
            />
            <motion.div
              className="orbit-boot-stage"
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.48, ease: bootEase }}
            >
              <motion.div
                ref={bootMarkRef}
                className="orbit-boot-mark"
                initial={{ scale: 0.58, rotate: -28, opacity: 0 }}
                animate={{
                  x: bootPhase === "dock" ? logoFly.x : 0,
                  y: bootPhase === "dock" ? logoFly.y : 0,
                  scale: bootPhase === "dock" ? logoFly.scale : 1,
                  rotate: 0,
                  opacity: 1,
                }}
                transition={{
                  duration: bootPhase === "dock" ? 0.78 : 0.72,
                  ease: bootEase,
                }}
                onAnimationComplete={() => {
                  if (logoFlightArmed.current) {
                    logoFlightArmed.current = false;
                    setBootPhase("ready");
                  }
                }}
              >
                <svg className="orbit-boot-ring" viewBox="0 0 100 100" aria-hidden="true">
                  <circle cx="50" cy="50" r="44" />
                </svg>
                <span className="orbit-boot-plate">
                  <img src="/images/logo-dastak.png" alt="" />
                </span>
              </motion.div>
              <motion.div
                className="orbit-boot-word"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: bootPhase === "dock" ? 0 : 1, y: bootPhase === "dock" ? 8 : 0 }}
                transition={{ duration: 0.36, delay: bootPhase === "dock" ? 0 : 0.2, ease: bootEase }}
              >
                <strong>Dastak</strong>
                <span>Citizens workspace</span>
              </motion.div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <motion.div
        className="orbit-app"
        initial={false}
        animate={{
          clipPath:
            bootPhase === "boot"
              ? "circle(0% at 50% 46%)"
              : "circle(150% at 50% 46%)",
        }}
        transition={{ duration: bootPhase === "boot" ? 0 : 0.7, ease: bootEase }}
      >
        <motion.div
          className="orbit-frame"
          initial={{ opacity: 0, y: 18, scale: 0.985 }}
          animate={{
            opacity: bootPhase === "boot" ? 0 : 1,
            y: 0,
            scale: 1,
          }}
          transition={{ duration: 0.55, ease: bootEase }}
        >
          <aside className="orbit-side" aria-label="Admin navigation">
            <button
              type="button"
              className="orbit-side-toggle"
              aria-label={railOpen ? "Collapse sidebar" : "Expand sidebar"}
              onClick={toggleRail}
            >
              {railOpen ? <IcoCollapse /> : <IcoExpand />}
            </button>

            <button type="button" className="orbit-brand" onClick={() => navigate("/admin/dashboard")}>
              <span
                ref={brandMarkRef}
                className={`orbit-brand-mark${bootPhase === "ready" ? "" : " is-awaiting-logo"}${logoNear ? " is-near" : ""}`}
              >
                <img src="/images/logo-dastak.png" alt="" />
              </span>
              {railOpen ? (
                <span className="orbit-brand-copy">
                  <strong>Dastak</strong>
                  <em>{workspaceName}</em>
                </span>
              ) : null}
            </button>

            <LayoutGroup id="orbit-nav">
            <nav className="orbit-nav">
              {railOpen ? <p className="orbit-nav-kicker">Menu</p> : null}
              <NavBtn
                collapsed={!railOpen}
                active={view === "overview"}
                label="Dashboard"
                icon={<IcoDashboard />}
                onClick={() => navigate("/admin/dashboard")}
              />
              <NavBtn
                collapsed={!railOpen}
                active={certsActive || activeView === "certificates"}
                label="Certificates"
                icon={<IcoCert />}
                badge={counts?.fitness}
                onClick={() => navigate("/admin/dashboard?view=registry")}
              />
              <NavBtn
                collapsed={!railOpen}
                active={permitsActive}
                label="PTA permits"
                icon={<IcoRoute />}
                badge={counts?.permits}
                onClick={() => navigate("/admin/dashboard?view=permits")}
              />
              <NavBtn
                collapsed={!railOpen}
                active={renewalActive}
                label="PTA renewals"
                icon={<IcoRenewal />}
                badge={counts?.renewals}
                onClick={() => navigate("/admin/dashboard?view=pta-renewals")}
              />
              <NavBtn
                collapsed={!railOpen}
                active={rtaActive}
                label="RTA permits"
                icon={<IcoRta />}
                badge={counts?.rta}
                onClick={() => navigate("/admin/dashboard?view=rta-permits")}
              />
              <NavBtn
                collapsed={!railOpen}
                active={armsActive}
                label="Arms licenses"
                icon={<IcoArms />}
                badge={counts?.arms}
                onClick={() => navigate("/admin/dashboard?view=arms-licenses")}
              />

              {railOpen ? <p className="orbit-nav-kicker">Insights</p> : null}
              <NavBtn
                collapsed={!railOpen}
                active={view.includes("analytics")}
                label="Reports"
                icon={<IcoAnalytics />}
                onClick={() =>
                  navigate(
                    view === "permits"
                      ? "/admin/dashboard?view=permit-analytics"
                      : view === "rta-permits"
                        ? "/admin/dashboard?view=rta-permit-analytics"
                        : view === "pta-renewals"
                          ? "/admin/dashboard?view=pta-renewal-analytics"
                          : "/admin/dashboard?view=analytics",
                  )
                }
              />

              {railOpen ? <p className="orbit-nav-kicker">Workspace</p> : null}
              <NavBtn
                collapsed={!railOpen}
                label={siteOff ? "Public site off" : "Public site on"}
                icon={<IcoPower />}
                badge={siteOff ? "Off" : "On"}
                onClick={onToggleSite}
              />
              <NavBtn
                collapsed={!railOpen}
                label={recordsOff ? "Records off" : "Records on"}
                icon={<IcoRecords />}
                badge={recordsOff ? "Off" : "On"}
                onClick={onToggleRecords}
              />
            </nav>
            </LayoutGroup>

            <div className="orbit-side-foot">
              {railOpen ? (
                <div className="orbit-goal">
                  <span>Records in good standing</span>
                  <strong>{healthy}%</strong>
                  <em>
                    {total - (counts?.expired || 0)} of {total || 0} still valid
                  </em>
                  <i style={{ width: `${healthy}%` }} />
                </div>
              ) : null}
              <button
                type="button"
                className={`orbit-foot-btn${view === "settings" ? " is-active" : ""}`}
                onClick={() => navigate("/admin/dashboard?view=settings")}
                title="Settings"
              >
                <IcoSettings />
                {railOpen ? <span>Settings</span> : null}
              </button>
              <button
                type="button"
                className="orbit-foot-btn"
                onClick={() => navigate("/admin/dashboard")}
                title="Expiry alerts"
              >
                <IcoBell />
                {railOpen ? <span>Alerts</span> : null}
                {expiryAlerts && counts?.expiring ? <b>{counts.expiring}</b> : null}
              </button>
              <button
                type="button"
                className="orbit-foot-btn"
                onClick={() => (onOpenPassword ? onOpenPassword() : navigate("/admin/dashboard?view=settings&section=security"))}
                title="Password"
              >
                <IcoLock />
                {railOpen ? <span>Password</span> : null}
              </button>
              <button type="button" className="orbit-user" onClick={() => navigate("/admin/dashboard?view=settings&section=profile")} title="Profile">
                <span className="orbit-user-av">
                  {profilePhoto ? <img src={profilePhoto} alt="" /> : adminInitials(profileName)}
                </span>
                {railOpen ? (
                  <span className="orbit-user-copy">
                    <strong>{profileName}</strong>
                    <em>{profileTitle}</em>
                  </span>
                ) : null}
                {railOpen ? (
                  <span
                    className="orbit-user-out"
                    onClick={(event) => {
                      event.stopPropagation();
                      onLogout();
                    }}
                  >
                    <IcoLogout />
                  </span>
                ) : null}
              </button>
            </div>
          </aside>

          <div className={`orbit-panel${bootPhase === "ready" ? "" : " is-waiting"}`}>
            <header className="orbit-top">
              {bootPhase === "ready" ? (
              <AnimatePresence mode="popLayout">
                <motion.div
                  key={`${view}-${editing ? "edit" : "list"}-head`}
                  initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -6, filter: "blur(3px)" }}
                  transition={{ duration: 0.36, ease: bootEase }}
                >
                  <h1>{view === "overview" ? "Dashboard" : meta.title}</h1>
                  {view === "overview" ? <p>Live records, expiry, and staff activity</p> : <p>{meta.lead}</p>}
                </motion.div>
              </AnimatePresence>
              ) : null}
              {bootPhase === "ready" ? (
              <motion.div
                key={`${view}-${editing ? "edit" : "list"}-tools`}
                className="orbit-top-tools"
                initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ duration: 0.4, delay: 0.05, ease: bootEase }}
              >
                <form className="orbit-search" onSubmit={runSearch}>
                  <IcoSearch />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search"
                    aria-label="Search records"
                  />
                  <kbd>/</kbd>
                </form>
                <div className="orbit-theme-row" role="group" aria-label="Color theme">
                  {ADMIN_ORBIT_THEMES.map((theme) => (
                    <button
                      key={theme.id}
                      type="button"
                      className={`orbit-theme-dot${orbitTheme === theme.id ? " is-active" : ""}`}
                      style={{ background: theme.swatch }}
                      title={theme.label}
                      aria-label={theme.label}
                      aria-pressed={orbitTheme === theme.id}
                      onClick={() => selectOrbitTheme(theme.id)}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  className="orbit-daylight"
                  onClick={switchDaylight}
                  title={mode === "dark" ? "Switch to daylight" : "Switch to night"}
                  aria-label={mode === "dark" ? "Switch to daylight" : "Switch to night"}
                >
                  <IcoSunMoon />
                  <span>{mode === "dark" ? "Daylight" : "Night"}</span>
                </button>
                {view === "settings" ? null : (
                  <button type="button" className="orbit-new" onClick={() => navigate(createTarget)}>
                    <IcoPlus /> New record
                  </button>
                )}
              </motion.div>
              ) : null}
            </header>

            <main className={`orbit-main${bootPhase === "ready" ? "" : " is-waiting"}`}>
              {bootPhase === "ready" ? (
                <>
              {siteOff ? (
                <div className="orbit-banner" role="status">
                  The home page is unavailable. Record links stay open. Turn the public site back on from the sidebar.
                </div>
              ) : null}
              {recordsOff ? (
                <div className="orbit-banner" role="status">
                  Public records are off. Registries stay available here. Turn records back on from the sidebar.
                </div>
              ) : null}
              <AnimatePresence mode="popLayout">
                <motion.div
                  key={`${view}-${editing ? "edit" : "list"}`}
                  className="orbit-view"
                  initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -8, filter: "blur(3px)" }}
                  transition={{ duration: 0.4, ease: bootEase }}
                >
                  {children}
                </motion.div>
              </AnimatePresence>
                </>
              ) : null}
            </main>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}

export function useSiteFlags() {
  return {
    siteOff: isSiteDisabledCached(),
    recordsOff: isRecordsDisabledCached(),
  };
}
