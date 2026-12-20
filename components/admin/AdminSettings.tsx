"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Bell, Building2, Palette, Shield, User } from "lucide-react";
import {
  ADMIN_ORBIT_THEMES,
  AdminOrbitTheme,
  applyAdminOrbitTheme,
  getAdminOrbitTheme,
} from "@/lib/admin-orbit-themes";
import {
  ADMIN_CHROME_EVENT,
  AdminChromeDetail,
  DEFAULT_ADMIN_APPEARANCE,
  DEFAULT_ADMIN_NOTIFY,
  DEFAULT_ADMIN_PROFILE,
  DEFAULT_ADMIN_WORKSPACE,
  AdminAppearancePrefs,
  AdminDensity,
  AdminNotifyPrefs,
  AdminProfile,
  AdminWorkspacePrefs,
  adminInitials,
  emitAdminChrome,
  getAdminAppearancePrefs,
  getAdminNotifyPrefs,
  getAdminProfile,
  getAdminWorkspacePrefs,
  saveAdminAppearancePrefs,
  saveAdminNotifyPrefs,
  saveAdminProfile,
  saveAdminWorkspacePrefs,
} from "@/lib/admin-prefs";
import {
  MIN_ADMIN_PASSWORD_LENGTH,
  changeAdminPassword,
  getAdminSessionInfo,
  hasCustomAdminPassword,
  resetAdminPassword,
} from "@/lib/admin-session";
import { fetchLoginLocations } from "@/lib/api/login-locations";
import { applyTheme, getTheme, toggleTheme } from "@/lib/theme";

const RAIL_STORAGE_KEY = "dastak-admin-rail-open";
const ease = [0.22, 1, 0.36, 1] as const;

const SECTIONS = [
  { id: "profile", label: "Profile", hint: "Name, photo and contact", icon: User },
  { id: "workspace", label: "Workspace", hint: "Office and public site", icon: Building2 },
  { id: "notifications", label: "Notifications", hint: "Alerts on this computer", icon: Bell },
  { id: "appearance", label: "Appearance", hint: "Theme, size and motion", icon: Palette },
  { id: "security", label: "Security", hint: "Password and session", icon: Shield },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];

function sectionFromUrl(): SectionId {
  if (typeof window === "undefined") return "profile";
  const value = new URLSearchParams(window.location.search).get("section");
  return SECTIONS.some((section) => section.id === value) ? (value as SectionId) : "profile";
}

function Switch({
  on,
  label,
  onToggle,
}: {
  on: boolean;
  label: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      className={`orbit-switch${on ? " is-on" : ""}`}
      onClick={onToggle}
    >
      <i />
    </button>
  );
}

function locationLabel(location: any) {
  const latitude = Number(location?.latitude);
  const longitude = Number(location?.longitude);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return "Location not shared";
  return `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
}

function whenLabel(value: number) {
  if (!value) return "";
  return new Date(value).toLocaleString();
}

export function AdminSettings({
  navigate,
  section: sectionProp,
  syncKey,
  setToast,
  siteOff,
  recordsOff,
  onToggleSite,
  onToggleRecords,
  onLogout,
}: {
  navigate: (path: string) => void;
  section?: string;
  syncKey: string;
  setToast: (msg: string | null) => void;
  siteOff: boolean;
  recordsOff: boolean;
  onToggleSite: () => void;
  onToggleRecords: () => void;
  onLogout: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const photoRef = useRef<HTMLInputElement>(null);
  const [section, setSection] = useState<SectionId>("profile");
  const [profile, setProfile] = useState<AdminProfile>(DEFAULT_ADMIN_PROFILE);
  const [savedProfile, setSavedProfile] = useState<AdminProfile>(DEFAULT_ADMIN_PROFILE);
  const [workspace, setWorkspace] = useState<AdminWorkspacePrefs>(DEFAULT_ADMIN_WORKSPACE);
  const [savedWorkspace, setSavedWorkspace] = useState<AdminWorkspacePrefs>(DEFAULT_ADMIN_WORKSPACE);
  const [notify, setNotify] = useState<AdminNotifyPrefs>(DEFAULT_ADMIN_NOTIFY);
  const [appearance, setAppearance] = useState<AdminAppearancePrefs>(DEFAULT_ADMIN_APPEARANCE);
  const [orbitTheme, setOrbitTheme] = useState<AdminOrbitTheme>("meadow");
  const [mode, setMode] = useState<"light" | "dark">("light");
  const [railOpen, setRailOpen] = useState(true);
  const [locations, setLocations] = useState<any[]>([]);
  const [passwordError, setPasswordError] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [nextPassword, setNextPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const session = useMemo(() => getAdminSessionInfo(), [section]);

  useEffect(() => {
    const next = SECTIONS.some((item) => item.id === sectionProp) ? (sectionProp as SectionId) : sectionFromUrl();
    setSection(next);
  }, [sectionProp]);

  useEffect(() => {
    const nextProfile = getAdminProfile();
    setProfile(nextProfile);
    setSavedProfile(nextProfile);
    const nextWorkspace = getAdminWorkspacePrefs();
    setWorkspace(nextWorkspace);
    setSavedWorkspace(nextWorkspace);
    setNotify(getAdminNotifyPrefs());
    setAppearance(getAdminAppearancePrefs());
    setOrbitTheme(getAdminOrbitTheme());
    setMode(getTheme());
    try {
      setRailOpen(window.localStorage.getItem(RAIL_STORAGE_KEY) !== "0");
    } catch {
      setRailOpen(true);
    }
    const onChrome = (event: Event) => {
      const detail = (event as CustomEvent<AdminChromeDetail>).detail || {};
      if (detail.theme) setOrbitTheme(detail.theme as AdminOrbitTheme);
      if (detail.mode) setMode(detail.mode);
      if (typeof detail.railOpen === "boolean") setRailOpen(detail.railOpen);
    };
    window.addEventListener(ADMIN_CHROME_EVENT, onChrome);
    return () => window.removeEventListener(ADMIN_CHROME_EVENT, onChrome);
  }, []);

  useEffect(() => {
    let cancelled = false;
    void fetchLoginLocations(syncKey).then((rows) => {
      if (!cancelled) setLocations(rows);
    });
    return () => {
      cancelled = true;
    };
  }, [syncKey]);

  const profileDirty = JSON.stringify(profile) !== JSON.stringify(savedProfile);
  const workspaceDirty = JSON.stringify(workspace) !== JSON.stringify(savedWorkspace);
  const alertsOn = Object.values(notify).filter(Boolean).length;

  function openSection(next: SectionId) {
    setSection(next);
    navigate(`/admin/dashboard?view=settings&section=${next}`);
  }

  function updateNotify(key: keyof AdminNotifyPrefs) {
    const next = { ...notify, [key]: !notify[key] };
    setNotify(next);
    saveAdminNotifyPrefs(next);
  }

  function updateAppearance(patch: Partial<AdminAppearancePrefs>) {
    const next = { ...appearance, ...patch };
    setAppearance(next);
    saveAdminAppearancePrefs(next);
  }

  function selectTheme(id: AdminOrbitTheme) {
    applyAdminOrbitTheme(id);
    setOrbitTheme(id);
    emitAdminChrome({ theme: id });
  }

  function switchDaylight() {
    const next = toggleTheme();
    applyTheme(next);
    setMode(next);
    emitAdminChrome({ mode: next });
  }

  function toggleCompactSidebar() {
    const next = !railOpen;
    setRailOpen(next);
    try {
      window.localStorage.setItem(RAIL_STORAGE_KEY, next ? "1" : "0");
    } catch {
      /* ignore */
    }
    emitAdminChrome({ railOpen: next });
  }

  function onPhoto(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setToast("Choose an image for the profile photo");
      return;
    }
    if (file.size > 450_000) {
      setToast("Use a photo smaller than 450 KB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setProfile((prev) => ({ ...prev, photo: String(reader.result || "") }));
    };
    reader.readAsDataURL(file);
  }

  function saveProfile(event: FormEvent) {
    event.preventDefault();
    const saved = saveAdminProfile(profile);
    setProfile(saved);
    setSavedProfile(saved);
    setToast("Profile saved");
  }

  function saveWorkspace(event: FormEvent) {
    event.preventDefault();
    const saved = saveAdminWorkspacePrefs(workspace);
    setWorkspace(saved);
    setSavedWorkspace(saved);
    setToast("Workspace saved");
  }

  function submitPassword(event: FormEvent) {
    event.preventDefault();
    const result = changeAdminPassword({
      current: currentPassword,
      next: nextPassword,
      confirm: confirmPassword,
    });
    if (!result.ok) {
      setPasswordError(result.error);
      return;
    }
    setPasswordError("");
    setCurrentPassword("");
    setNextPassword("");
    setConfirmPassword("");
    setToast("Admin password updated");
  }

  function submitReset() {
    const result = resetAdminPassword(currentPassword);
    if (!result.ok) {
      setPasswordError(result.error);
      return;
    }
    setPasswordError("");
    setCurrentPassword("");
    setNextPassword("");
    setConfirmPassword("");
    setToast("Password reset to default");
  }

  const strength = nextPassword.length >= 10 ? "Strong" : nextPassword.length >= MIN_ADMIN_PASSWORD_LENGTH ? "Good" : nextPassword ? "Too short" : "";

  return (
    <div className="orbit-set">
      <nav className="orbit-set-nav" aria-label="Settings sections">
        {SECTIONS.map((item) => {
          const Icon = item.icon;
          const on = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`orbit-set-tab${on ? " is-on" : ""}`}
              aria-current={on ? "page" : undefined}
              onClick={() => openSection(item.id)}
            >
              {on ? (
                <motion.span
                  layoutId="orbit-set-ind"
                  className="orbit-set-ind"
                  transition={{ type: "spring", stiffness: 460, damping: 36 }}
                />
              ) : null}
              <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
              <span>
                <b>{item.label}</b>
                <small>{item.hint}</small>
              </span>
            </button>
          );
        })}
      </nav>

      <section className="orbit-set-body">
        <AnimatePresence mode="popLayout">
          <motion.div
            key={section}
            className="orbit-set-pane"
            initial={reduceMotion ? false : { opacity: 0, y: 10, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={reduceMotion ? undefined : { opacity: 0, y: -8, filter: "blur(3px)" }}
            transition={{ duration: 0.36, ease }}
          >
            {section === "profile" ? (
              <form onSubmit={saveProfile}>
                <header className="orbit-set-head">
                  <h2>Profile</h2>
                  <p>This is how staff see you in the Dastak workspace.</p>
                </header>
                <div className="orbit-set-avatar">
                  <span className="orbit-set-avatar-img">
                    {profile.photo ? <img src={profile.photo} alt="" /> : adminInitials(profile.name)}
                  </span>
                  <div>
                    <strong>{profile.name || "Staff"}</strong>
                    <em>
                      {profile.title || "dastak.admin"}
                      {profile.email ? ` · ${profile.email}` : ""}
                    </em>
                    <div className="orbit-set-avatar-actions">
                      <button type="button" className="orbit-set-btn is-ghost" onClick={() => photoRef.current?.click()}>
                        Change photo
                      </button>
                      <button
                        type="button"
                        className="orbit-set-btn"
                        onClick={() => setProfile((prev) => ({ ...prev, photo: "" }))}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                  <input
                    ref={photoRef}
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={(event) => {
                      onPhoto(event.target.files?.[0]);
                      event.target.value = "";
                    }}
                  />
                </div>

                <header className="orbit-set-head">
                  <h2>Personal details</h2>
                  <p>Used in the sidebar card and on this computer.</p>
                </header>
                <div className="orbit-set-form">
                  <label>
                    Full name
                    <input
                      value={profile.name}
                      onChange={(event) => setProfile((prev) => ({ ...prev, name: event.target.value }))}
                    />
                  </label>
                  <label>
                    Email
                    <input
                      type="email"
                      value={profile.email}
                      onChange={(event) => setProfile((prev) => ({ ...prev, email: event.target.value }))}
                    />
                  </label>
                  <label>
                    Title
                    <input
                      value={profile.title}
                      onChange={(event) => setProfile((prev) => ({ ...prev, title: event.target.value }))}
                    />
                    <small>Shown under your name in the sidebar.</small>
                  </label>
                  <label>
                    Phone
                    <input
                      value={profile.phone}
                      onChange={(event) => setProfile((prev) => ({ ...prev, phone: event.target.value }))}
                    />
                  </label>
                  <label className="is-full">
                    <span>
                      Bio
                      <em>{profile.bio.length}/200</em>
                    </span>
                    <textarea
                      rows={3}
                      maxLength={200}
                      value={profile.bio}
                      onChange={(event) => setProfile((prev) => ({ ...prev, bio: event.target.value }))}
                    />
                  </label>
                </div>
                <div className="orbit-set-actions">
                  <button
                    type="button"
                    className="orbit-set-btn"
                    disabled={!profileDirty}
                    onClick={() => setProfile(savedProfile)}
                  >
                    Reset
                  </button>
                  <button type="submit" className="orbit-set-btn is-primary">
                    Save profile
                  </button>
                </div>
              </form>
            ) : null}

            {section === "workspace" ? (
              <form onSubmit={saveWorkspace}>
                <header className="orbit-set-head">
                  <h2>Workspace</h2>
                  <p>Details shared by everyone using this Dastak admin.</p>
                </header>
                <div className="orbit-set-form">
                  <label>
                    Workspace name
                    <input
                      value={workspace.name}
                      onChange={(event) => setWorkspace((prev) => ({ ...prev, name: event.target.value }))}
                    />
                  </label>
                  <label>
                    Office
                    <input
                      value={workspace.office}
                      onChange={(event) => setWorkspace((prev) => ({ ...prev, office: event.target.value }))}
                    />
                  </label>
                </div>

                <header className="orbit-set-head">
                  <h2>Public access</h2>
                  <p>Turn the citizen site and public records on or off.</p>
                </header>
                <div className="orbit-set-row">
                  <div>
                    <b>Public site</b>
                    <span>{siteOff ? "The home page is unavailable." : "Citizens can open the home page."}</span>
                  </div>
                  <Switch on={!siteOff} label="Public site" onToggle={onToggleSite} />
                </div>
                <div className="orbit-set-row">
                  <div>
                    <b>Public records</b>
                    <span>{recordsOff ? "Public record links are off." : "Public record links stay open."}</span>
                  </div>
                  <Switch on={!recordsOff} label="Public records" onToggle={onToggleRecords} />
                </div>
                <div className="orbit-set-actions">
                  <button
                    type="button"
                    className="orbit-set-btn"
                    disabled={!workspaceDirty}
                    onClick={() => setWorkspace(savedWorkspace)}
                  >
                    Reset
                  </button>
                  <button type="submit" className="orbit-set-btn is-primary">
                    Save workspace
                  </button>
                </div>
              </form>
            ) : null}

            {section === "notifications" ? (
              <div>
                <header className="orbit-set-head">
                  <h2>Notifications</h2>
                  <p>
                    {alertsOn} of 4 alerts are on. Changes save automatically.
                  </p>
                </header>
                <p className="orbit-set-kicker">Workspace</p>
                <div className="orbit-set-row">
                  <div>
                    <b>Expiry alerts</b>
                    <span>Show records that are close to expiry in the sidebar.</span>
                  </div>
                  <Switch on={notify.expiry} label="Expiry alerts" onToggle={() => updateNotify("expiry")} />
                </div>
                <div className="orbit-set-row">
                  <div>
                    <b>Public site changes</b>
                    <span>Keep a note when the public site is turned on or off.</span>
                  </div>
                  <Switch on={notify.publicSite} label="Public site changes" onToggle={() => updateNotify("publicSite")} />
                </div>
                <div className="orbit-set-row">
                  <div>
                    <b>Records changes</b>
                    <span>Keep a note when public records are turned on or off.</span>
                  </div>
                  <Switch on={notify.records} label="Records changes" onToggle={() => updateNotify("records")} />
                </div>
                <p className="orbit-set-kicker">Sign-in</p>
                <div className="orbit-set-row">
                  <div>
                    <b>Staff sign-in locations</b>
                    <span>Show the latest sign-in locations on the dashboard.</span>
                  </div>
                  <Switch on={notify.signIn} label="Staff sign-in locations" onToggle={() => updateNotify("signIn")} />
                </div>
              </div>
            ) : null}

            {section === "appearance" ? (
              <div>
                <header className="orbit-set-head">
                  <h2>Display size</h2>
                  <p>Scale the workspace to fit your screen.</p>
                </header>
                <div className="orbit-set-size">
                  <div className="orbit-set-seg" role="tablist" aria-label="Display size">
                    {(["compact", "default", "large"] as AdminDensity[]).map((density) => (
                      <button
                        key={density}
                        type="button"
                        role="tab"
                        aria-selected={appearance.density === density}
                        className={appearance.density === density ? "is-on" : ""}
                        onClick={() => updateAppearance({ density })}
                      >
                        {density === "compact" ? "Compact" : density === "large" ? "Large" : "Default"}
                      </button>
                    ))}
                  </div>
                  <span className="orbit-set-aa" aria-hidden="true">
                    Aa
                  </span>
                </div>

                <header className="orbit-set-head">
                  <h2>Color theme</h2>
                  <p>Pick the workspace color used across admin.</p>
                </header>
                <div className="orbit-set-themes">
                  {ADMIN_ORBIT_THEMES.map((theme) => (
                    <button
                      key={theme.id}
                      type="button"
                      className={`orbit-set-theme${orbitTheme === theme.id ? " is-on" : ""}`}
                      onClick={() => selectTheme(theme.id)}
                    >
                      <i style={{ background: theme.swatch }} />
                      {theme.label}
                    </button>
                  ))}
                </div>
                <div className="orbit-set-row">
                  <div>
                    <b>{mode === "dark" ? "Night" : "Daylight"}</b>
                    <span>{mode === "dark" ? "The workspace is using night colors." : "The workspace is using daylight colors."}</span>
                  </div>
                  <button type="button" className="orbit-set-btn" onClick={switchDaylight}>
                    {mode === "dark" ? "Switch to daylight" : "Switch to night"}
                  </button>
                </div>

                <header className="orbit-set-head">
                  <h2>Motion and layout</h2>
                  <p>Control the opening animation and the sidebar.</p>
                </header>
                <div className="orbit-set-row">
                  <div>
                    <b>Reduce motion</b>
                    <span>Turns off the intro, card landings, and tab animations.</span>
                  </div>
                  <Switch
                    on={appearance.reduceMotion}
                    label="Reduce motion"
                    onToggle={() => updateAppearance({ reduceMotion: !appearance.reduceMotion })}
                  />
                </div>
                <div className="orbit-set-row">
                  <div>
                    <b>Compact sidebar</b>
                    <span>Show icons only. Hover an icon to see its name.</span>
                  </div>
                  <Switch on={!railOpen} label="Compact sidebar" onToggle={toggleCompactSidebar} />
                </div>
                <div className="orbit-set-row">
                  <div>
                    <b>Intro animation</b>
                    <span>Watch the opening animation again.</span>
                  </div>
                  <button type="button" className="orbit-set-btn is-ghost" onClick={() => emitAdminChrome({ replayBoot: true })}>
                    Replay intro
                  </button>
                </div>

                <header className="orbit-set-head">
                  <h2>Keyboard shortcuts</h2>
                  <p>Move around Dastak without leaving the keyboard.</p>
                </header>
                <div className="orbit-set-keys">
                  <div>
                    <span>Search records</span>
                    <kbd>/</kbd>
                  </div>
                  <div>
                    <span>Open a record from search</span>
                    <kbd>Enter</kbd>
                  </div>
                  <div>
                    <span>Close dialogs and menus</span>
                    <kbd>Esc</kbd>
                  </div>
                </div>
              </div>
            ) : null}

            {section === "security" ? (
              <div>
                <header className="orbit-set-head">
                  <h2>Password</h2>
                  <p>The admin password is stored on this computer. Use at least {MIN_ADMIN_PASSWORD_LENGTH} characters.</p>
                </header>
                <form className="orbit-set-form" onSubmit={submitPassword}>
                  <label className="is-full">
                    Current password
                    <input
                      type="password"
                      autoComplete="current-password"
                      value={currentPassword}
                      onChange={(event) => setCurrentPassword(event.target.value)}
                    />
                  </label>
                  <label>
                    New password
                    <input
                      type="password"
                      autoComplete="new-password"
                      value={nextPassword}
                      onChange={(event) => setNextPassword(event.target.value)}
                    />
                  </label>
                  <label>
                    Confirm new password
                    <input
                      type="password"
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                    />
                  </label>
                  <div className="orbit-set-strength is-full">
                    <span>Password strength</span>
                    <b>{strength || "—"}</b>
                    <i style={{ width: nextPassword ? `${Math.min(100, nextPassword.length * 10)}%` : "0%" }} />
                  </div>
                  {passwordError ? <p className="orbit-set-error is-full">{passwordError}</p> : null}
                  <div className="orbit-set-actions is-full">
                    <button type="button" className="orbit-set-btn" onClick={submitReset}>
                      Reset to default
                    </button>
                    <button type="submit" className="orbit-set-btn is-primary">
                      Update password
                    </button>
                  </div>
                </form>
                <p className="orbit-set-note">
                  {hasCustomAdminPassword() ? "A custom password is saved on this computer." : "This computer is using the default password."}
                </p>

                <header className="orbit-set-head">
                  <h2>Active session</h2>
                  <p>This browser is signed in to Dastak admin.</p>
                </header>
                <div className="orbit-set-session">
                  <div>
                    <b>This device</b>
                    <span>
                      {locationLabel(session?.location)}
                      {session?.lastActivityAt ? ` · Active ${whenLabel(session.lastActivityAt)}` : ""}
                    </span>
                  </div>
                  <em>This device</em>
                  <button type="button" className="orbit-set-btn" onClick={onLogout}>
                    Sign out
                  </button>
                </div>
                {locations.slice(0, 4).map((row) => (
                  <div key={row.id || `${row.latitude}-${row.createdAt}`} className="orbit-set-session">
                    <div>
                      <b>{row.placeLabel || "Staff sign-in"}</b>
                      <span>
                        {locationLabel(row)}
                        {row.createdAt ? ` · ${whenLabel(Number(row.createdAt) || Date.parse(row.createdAt))}` : ""}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
          </motion.div>
        </AnimatePresence>
      </section>
    </div>
  );
}
