"use client";

import { FormEvent, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { IcoArrow, IcoGlobe, IcoLock, IcoPin, IcoPreview, IcoSunMoon } from "@/components/admin/icons";
import {
  adminPasswordMatches,
  getAdminSyncKey,
  isAdminLoggedIn,
  loginAdmin,
  consumeIdleLogoutNotice,
} from "@/lib/admin-session";
import {
  AdminOrbitTheme,
  applyAdminOrbitTheme,
  getAdminOrbitTheme,
} from "@/lib/admin-orbit-themes";
import { readSignInDevice, requestLoginLocation, saveLoginLocation } from "@/lib/api/login-locations";
import { applyTheme, getTheme, toggleTheme } from "@/lib/theme";

function StepIcon({ children }: { children: React.ReactNode }) {
  return <span className="admin-login-loc-step-ico">{children}</span>;
}

export function AdminLoginPage({
  navigate,
  toast,
  setToast,
}: {
  navigate: (path: string) => void;
  toast: string | null;
  setToast: (msg: string | null) => void;
}) {
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [overlay, setOverlay] = useState(false);
  const [urdu, setUrdu] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [orbitTheme, setOrbitTheme] = useState<AdminOrbitTheme>("meadow");

  useEffect(() => {
    applyTheme(getTheme());
    setTheme(getTheme());
    const nextTheme = getAdminOrbitTheme();
    applyAdminOrbitTheme(nextTheme);
    setOrbitTheme(nextTheme);
    if (isAdminLoggedIn()) navigate("/admin/dashboard");
    if (consumeIdleLogoutNotice()) setToast("Signed out after 2 minutes idle");
  }, [navigate, setToast]);

  async function completeLogin(loc: any) {
    const result = loginAdmin(password, loc);
    if (!result.ok) {
      setToast(result.error);
      return;
    }
    await saveLoginLocation({ ...loc, ...readSignInDevice() }, getAdminSyncKey());
    setOverlay(false);
    navigate("/admin/dashboard");
  }

  async function tryLocation() {
    setBusy(true);
    const loc = await requestLoginLocation();
    setBusy(false);
    if (!loc) {
      setBlocked(true);
      setOverlay(true);
      setToast("Allow location to continue");
      return null;
    }
    setBlocked(false);
    return loc;
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!adminPasswordMatches(password)) {
      setToast("Incorrect password");
      return;
    }
    const loc = await tryLocation();
    if (!loc) return;
    await completeLogin(loc);
  }

  return (
    <div
      className="admin-login-page admin-orbit-login"
      data-theme={theme}
      data-orbit-theme={orbitTheme}
    >
      <div className="orbit-login-app">
        <motion.div
          className="orbit-login-frame"
          initial={{ opacity: 0, y: 18, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        >
          <aside className="orbit-login-side">
            <div className="orbit-login-brand">
              <span className="orbit-login-mark">
                <img src="/images/logo-dastak.png" alt="Dastak" />
              </span>
              <span>
                <strong>Dastak</strong>
                <em>Citizens workspace</em>
              </span>
            </div>
            <div className="orbit-login-copy">
              <p>Staff access</p>
              <h2>Open the records desk</h2>
              <span>Certificates, permits, renewals, and arms licenses.</span>
            </div>
            <ul className="orbit-login-points">
              <li>
                <IcoLock />
                <span>Password stays on this device</span>
              </li>
              <li>
                <IcoPin />
                <span>Location is required to continue</span>
              </li>
              <li>
                <IcoGlobe />
                <span>Public site remains separate</span>
              </li>
            </ul>
            <button type="button" className="orbit-login-public" onClick={() => navigate("/")}>
              <IcoGlobe /> Public site
            </button>
          </aside>

          <div className="orbit-login-panel">
            <header className="orbit-login-top">
              <div>
                <h1>Sign in</h1>
                <p>Staff workspace</p>
              </div>
              <button
                type="button"
                className="orbit-daylight"
                onClick={() => setTheme(toggleTheme())}
                title={theme === "dark" ? "Switch to daylight" : "Switch to night"}
              >
                <IcoSunMoon />
                <span>{theme === "dark" ? "Daylight" : "Night"}</span>
              </button>
            </header>

            <motion.main
              className="orbit-login-card"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            >
              <p className="orbit-login-kicker">Staff sign-in</p>
              <h2>Welcome back</h2>
              <p className="orbit-login-lead">Enter the staff password. Location confirms this sign-in.</p>
              <ol className="orbit-login-steps" aria-label="Sign-in steps">
                <li className="is-on">
                  <b>1</b>
                  Password
                </li>
                <li className={blocked ? "is-warn" : ""}>
                  <b>2</b>
                  Location
                </li>
              </ol>
              <form className="orbit-login-form" autoComplete="off" onSubmit={onSubmit}>
                <label htmlFor="admin-password">
                  <span>Password</span>
                  <div className="orbit-login-pw">
                    <IcoLock />
                    <input
                      id="admin-password"
                      name="password"
                      type={showPw ? "text" : "password"}
                      placeholder="Enter password"
                      autoComplete="current-password"
                      autoFocus
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      aria-label={showPw ? "Hide password" : "Show password"}
                      aria-pressed={showPw}
                      onClick={() => setShowPw((v) => !v)}
                    >
                      <IcoPreview />
                    </button>
                  </div>
                </label>

                {blocked ? (
                  <div className="orbit-login-alert" role="alert">
                    <IcoPin />
                    <p>
                      Location permission is blocked. Click <strong>Enable Location</strong> for instructions.
                    </p>
                  </div>
                ) : null}

                <div className="orbit-login-actions">
                  {blocked ? (
                    <button className="orbit-login-ghost" type="button" onClick={() => setOverlay(true)}>
                      <IcoPin /> Enable Location
                    </button>
                  ) : null}
                  <button className="orbit-login-submit" type="submit" disabled={busy}>
                    {busy ? "Checking location…" : "Continue"}
                    {busy ? null : <IcoArrow />}
                  </button>
                </div>
              </form>
              <p className="orbit-login-note">
                {blocked
                  ? "Enable location, then continue with your password."
                  : "Continue opens the location prompt. Sign-in stops if location is blocked."}
              </p>
              <p className="orbit-login-foot">
                <IcoLock /> Authorized staff only
              </p>
            </motion.main>
          </div>
        </motion.div>
      </div>

      {overlay ? (
        <div className="admin-login-loc-overlay">
          <div className="admin-login-loc-card" role="dialog" aria-modal="true" data-loc-mode="error">
            <div className="admin-login-loc-body">
              <div className="admin-login-loc-guide">
                <div className="admin-login-loc-guide-hero">
                  <img className="admin-login-loc-guide-logo" src="/images/logo-dastak.png" alt="" />
                  <div className="admin-login-loc-guide-hero-copy">
                    <p className="admin-login-loc-guide-kicker">Dastak staff access</p>
                    <h2 id="admin-login-loc-title" className="admin-login-loc-guide-title">
                      Allow location to continue
                    </h2>
                  </div>
                </div>
                <p className="admin-login-loc-guide-lead">
                  Your browser is blocking location for this site. Turn it on once, then return here.
                </p>
                <div className="admin-login-loc-lang" role="tablist" aria-label="Guide language">
                  <button
                    type="button"
                    className={`admin-login-loc-lang-btn${!urdu ? " is-active" : ""}`}
                    onClick={() => setUrdu(false)}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    className={`admin-login-loc-lang-btn${urdu ? " is-active" : ""}`}
                    onClick={() => setUrdu(true)}
                  >
                    اردو
                  </button>
                </div>
                {!urdu ? (
                  <ol className="admin-login-loc-guide-steps is-active" lang="en">
                    <li>
                      <span className="admin-login-loc-guide-num">1</span>
                      <div>
                        <strong>Open site controls</strong>
                        <p>
                          Click <StepIcon><IcoLock /></StepIcon> lock, info, or settings in the address bar
                        </p>
                      </div>
                    </li>
                    <li>
                      <span className="admin-login-loc-guide-num">2</span>
                      <div>
                        <strong>Find Location</strong>
                        <p>
                          Open <em>Location</em> or <em>Site settings</em>
                        </p>
                      </div>
                    </li>
                    <li>
                      <span className="admin-login-loc-guide-num">3</span>
                      <div>
                        <strong>Switch to Allow</strong>
                        <p>Change permission from Block to Allow</p>
                      </div>
                    </li>
                    <li>
                      <span className="admin-login-loc-guide-num">4</span>
                      <div>
                        <strong>Come back here</strong>
                        <p>
                          Refresh if needed, then tap <em>Try again</em>
                        </p>
                      </div>
                    </li>
                  </ol>
                ) : (
                  <ol className="admin-login-loc-guide-steps is-active" lang="ur" dir="rtl">
                    <li>
                      <span className="admin-login-loc-guide-num">1</span>
                      <div>
                        <strong>سائٹ کنٹرول کھولیں</strong>
                        <p>ایڈریس بار میں لاک، انفو یا سیٹنگز پر کلک کریں</p>
                      </div>
                    </li>
                    <li>
                      <span className="admin-login-loc-guide-num">2</span>
                      <div>
                        <strong>لوکیشن تلاش کریں</strong>
                        <p>
                          <em>Location</em> یا <em>Site settings</em> کھولیں
                        </p>
                      </div>
                    </li>
                    <li>
                      <span className="admin-login-loc-guide-num">3</span>
                      <div>
                        <strong>Allow منتخب کریں</strong>
                        <p>پرمیشن Block سے Allow کریں</p>
                      </div>
                    </li>
                    <li>
                      <span className="admin-login-loc-guide-num">4</span>
                      <div>
                        <strong>واپس آئیں</strong>
                        <p>
                          ضرورت ہو تو ریفریش کریں، پھر <em>Try again</em> دبائیں
                        </p>
                      </div>
                    </li>
                  </ol>
                )}
              </div>
            </div>
            <div className="admin-login-loc-actions">
              <button
                className="btn btn-primary admin-login-loc-primary"
                type="button"
                disabled={busy}
                onClick={async () => {
                  const loc = await tryLocation();
                  if (loc) await completeLogin(loc);
                }}
              >
                Try again
              </button>
              <button className="btn btn-ghost admin-login-loc-secondary" type="button" onClick={() => setOverlay(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {toast ? (
        <div className="toast show" id="toast" role="status">
          {toast}
        </div>
      ) : null}
    </div>
  );
}
