"use client";

import "@/styles/dastak-legacy.css";
import "@/styles/ui-polish.css";
import { ECITIZEN_HOME } from "@/lib/paths";
import { t } from "@/lib/i18n";

export function LegacyPublicShell({
  shellClass,
  showWelcome = true,
  children,
  toast,
}: {
  shellClass?: string;
  showWelcome?: boolean;
  children: React.ReactNode;
  toast?: string | null;
}) {
  return (
    <div className={`app-shell${shellClass ? ` ${shellClass}` : ""}`}>
      <header className="navbar">
        <div className="navbar-fluid">
          <div className="navbar-menu-wrapper">
            <div className="navbar-left">
              <a className="nav-link" href={ECITIZEN_HOME} aria-label="Home">
                <img className="kp-logo" src="/images/kp-logo.png" alt="KP Logo" height={64} />
              </a>
            </div>
            <div className="navbar-brand-wrapper">
              <a className="navbar-brand" href={ECITIZEN_HOME} aria-label="Dastak">
                <img className="dastak-logo" src="/images/logo-dastak.png" alt="logo" />
              </a>
            </div>
            <div className="navbar-right" />
          </div>
        </div>
      </header>
      <main className="page">
        {showWelcome ? (
          <div className="welcome-row">
            <div className="welcome-text">
              <h3>{t("welcomeTitle")}</h3>
              <h5>{t("welcomeSub")}</h5>
            </div>
            <div className="welcome-actions">
              <button className="btn btn-outline" type="button" onClick={() => window.alert("Feedback is not enabled in this app.")}>
                Feedback
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true" stroke="currentColor" strokeWidth="1.8">
                  <path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z" />
                </svg>
              </button>
              <button className="btn btn-outline" type="button" onClick={() => window.alert("Use the Back button to return home, or open /admin for staff tools.")}>
                Help
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true" stroke="currentColor" strokeWidth="1.8">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M9.5 9a2.5 2.5 0 1 1 3.4 2.3c-.8.4-1.4 1-1.4 1.9" />
                  <path d="M12 17h.01" />
                </svg>
              </button>
            </div>
          </div>
        ) : null}
        <div className="container">{children}</div>
      </main>
      <footer className="footer">
        <div className="footer-wrap">
          <div className="footer-inner">
            <a className="footer-logo-link" href="https://www.kpitb.gov.pk/" target="_blank" rel="noreferrer">
              <img className="kpitb-logo d-sm-block" src="/images/kpitb-logo.png" height={48} alt="kpitb" />
            </a>
            <span className="footer-copy">
              Copyright © 2026{" "}
              <a className="footer-copy-link" href="/">
                Dastak - KP Digital Transformation Unit
              </a>
            </span>
            <span className="footer-logo-end">
              <img className="dtu-logo d-sm-block" src="/images/dtu-logo.png" height={40} alt="Digital Transformation Unit" />
            </span>
          </div>
        </div>
      </footer>
      {toast ? <div className="toast show">{toast}</div> : <div className="toast" id="toast" />}
    </div>
  );
}
