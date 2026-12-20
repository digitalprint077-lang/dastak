"use client";

import { ECITIZEN_HOME } from "@/lib/paths";
import { HelpCircle, MessageSquare } from "lucide-react";
import { motion } from "framer-motion";
import { t } from "@/lib/i18n";
import { Toast } from "@/components/ui/Toast";

export function AppShell({
  children,
  showWelcome = true,
  toast,
  onFeedback,
  onHelp,
}: {
  children: React.ReactNode;
  showWelcome?: boolean;
  toast?: string | null;
  onFeedback?: () => void;
  onHelp?: () => void;
}) {
  return (
    <div className="min-h-screen">
      <header className="border-b border-dastak-line/70 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <a href={ECITIZEN_HOME} aria-label="Home" className="shrink-0">
            <img src="/images/kp-logo.png" alt="KP Logo" className="h-14 w-auto" />
          </a>
          <a href={ECITIZEN_HOME} aria-label="Dastak" className="mx-auto">
            <img src="/images/logo-dastak.png" alt="Dastak" className="h-12 w-auto" />
          </a>
          <div className="w-14 shrink-0" />
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        {showWelcome ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 flex flex-col gap-4 rounded-[28px] border border-white/70 bg-white/70 p-5 shadow-soft sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-dastak-ink sm:text-3xl">
                {t("welcomeTitle")}
              </h1>
              <p className="mt-1 text-sm text-dastak-muted sm:text-base">{t("welcomeSub")}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onFeedback}
                className="inline-flex items-center gap-2 rounded-xl border border-dastak-line bg-white px-3 py-2 text-sm font-semibold text-dastak-ink transition hover:border-dastak-teal/40 hover:bg-white"
              >
                Feedback <MessageSquare className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onHelp}
                className="inline-flex items-center gap-2 rounded-xl border border-dastak-line bg-white px-3 py-2 text-sm font-semibold text-dastak-ink transition hover:border-dastak-teal/40 hover:bg-white"
              >
                Help <HelpCircle className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        ) : null}
        {children}
      </main>

      <footer className="mt-10 border-t border-dastak-line/70 bg-white/70">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-5 text-center sm:flex-row sm:text-left">
          <a href="https://www.kpitb.gov.pk/" target="_blank" rel="noreferrer">
            <img src="/images/kpitb-logo.png" alt="kpitb" className="h-10 w-auto" />
          </a>
          <p className="text-sm text-dastak-muted">
            Copyright © 2026{" "}
            <a href="/" className="font-semibold text-dastak-teal">
              Dastak - KP Digital Transformation Unit
            </a>
          </p>
          <img src="/images/dtu-logo.png" alt="Digital Transformation Unit" className="h-9 w-auto" />
        </div>
      </footer>
      <Toast message={toast ?? null} />
    </div>
  );
}
