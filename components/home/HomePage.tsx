"use client";

import { FormEvent, useMemo, useState } from "react";
import { LegacyPublicShell } from "@/components/public/LegacyPublicShell";
import { SelectField } from "@/components/ui/SelectField";
import "@/styles/home-ecitizen.css";
import { t } from "@/lib/i18n";
import {
  LICENSE_TYPES,
  isValidCnic,
  normalizeCnic,
  publicArmsPath,
  publicCertPath,
  publicPermitPath,
  publicRenewalPath,
  publicRtaPath,
} from "@/lib/paths";
import { isRecordsDisabledCached } from "@/lib/site-status";
import {
  fetchArmsLicense,
  fetchCertificate,
  fetchPermit,
  fetchPtaRenewal,
  fetchRtaPermit,
} from "@/lib/api/records";

function VerifyIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true" stroke="currentColor" strokeWidth="2">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="m16 11 2 2 4-4" />
    </svg>
  );
}

function TrackIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true" stroke="currentColor" strokeWidth="2">
      <path d="M4 7h10" />
      <path d="M4 12h16" />
      <path d="M4 17h8" />
      <circle cx="18" cy="7" r="2" />
    </svg>
  );
}

export function HomePage({
  navigate,
  toast,
  setToast,
}: {
  navigate: (path: string) => void;
  toast: string | null;
  setToast: (msg: string | null) => void;
}) {
  const recordsOff = isRecordsDisabledCached();
  const [busy, setBusy] = useState(false);
  const [licenseType, setLicenseType] = useState("arms_license");
  const hint = useMemo(() => t("homeHint"), []);

  async function onVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (recordsOff) {
      setToast("Records are off");
      return;
    }
    const form = new FormData(event.currentTarget);
    const licenseType = String(form.get("licenseType") || "");
    const documentNumber = String(form.get("documentNumber") || "").trim();
    const cnic = normalizeCnic(String(form.get("cnic") || ""));
    if (!documentNumber) {
      setToast("Enter Document Number");
      return;
    }
    if (!isValidCnic(cnic)) {
      setToast("Enter a valid 13-digit CNIC without dashes");
      return;
    }
    setBusy(true);
    try {
      if (licenseType === "vehicle_fitness") {
        const cert = await fetchCertificate(documentNumber);
        if (!cert) {
          setToast("No certificate found for this document number");
          return;
        }
        const token = cert.token || documentNumber;
        navigate(publicCertPath(token));
        return;
      }
      if (licenseType === "routepermits") {
        const permit = await fetchPermit(documentNumber);
        if (!permit) {
          setToast("No route permit found for this document number");
          return;
        }
        navigate(publicPermitPath(permit.token || documentNumber));
        return;
      }
      if (licenseType === "rtapermits") {
        const permit = await fetchRtaPermit(documentNumber);
        if (!permit) {
          setToast("No RTA permit found for this document number");
          return;
        }
        navigate(publicRtaPath(permit.token || documentNumber));
        return;
      }
      if (licenseType === "ptarenewal") {
        const renewal = await fetchPtaRenewal(documentNumber);
        if (!renewal) {
          setToast("No PTA renewal found for this P.St.P / tracking number");
          return;
        }
        navigate(publicRenewalPath(renewal.token || documentNumber));
        return;
      }
      if (licenseType === "arms_license" || licenseType === "arms_business_license") {
        const arms = await fetchArmsLicense(documentNumber);
        if (!arms) {
          setToast("No arms license found for this tracking ID / license number and CNIC");
          return;
        }
        navigate(publicArmsPath(arms.token || documentNumber));
        return;
      }
      setToast("This demo supports Vehicle Fitness, Route Permit, RTA Permit, and Arms License verification");
    } finally {
      setBusy(false);
    }
  }

  async function onTrack(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (recordsOff) {
      setToast("Records are off");
      return;
    }
    const form = new FormData(event.currentTarget);
    const trackingId = String(form.get("trackingId") || "").trim();
    const cnic = normalizeCnic(String(form.get("cnic") || ""));
    if (!trackingId) {
      setToast("Enter Application Tracking ID");
      return;
    }
    if (!isValidCnic(cnic)) {
      setToast("Enter a valid 13-digit CNIC without dashes");
      return;
    }
    setBusy(true);
    try {
      const [permit, rta, renewal, cert, arms] = await Promise.all([
        fetchPermit(trackingId),
        fetchRtaPermit(trackingId),
        fetchPtaRenewal(trackingId),
        fetchCertificate(trackingId),
        fetchArmsLicense(trackingId),
      ]);
      if (permit) {
        navigate(publicPermitPath(permit.token || trackingId));
        return;
      }
      if (rta) {
        navigate(publicRtaPath(rta.token || trackingId));
        return;
      }
      if (renewal) {
        navigate(publicRenewalPath(renewal.token || trackingId));
        return;
      }
      if (cert) {
        navigate(publicCertPath(cert.token || trackingId));
        return;
      }
      if (arms) {
        navigate(publicArmsPath(arms.token || trackingId));
        return;
      }
      setToast("No application found for this Tracking ID");
    } finally {
      setBusy(false);
    }
  }

  return (
    <LegacyPublicShell shellClass="home-ecitizen" toast={toast}>
      {recordsOff ? (
        <div className="home-ecitizen-off" role="status">
          Records are off. Verify, tracking, preview, and print are paused for fitness, PTA, PTA renewal, RTA, and arms.
        </div>
      ) : null}

      <div className="home-ecitizen-grid">
        <section className="home-ecitizen-card" id="home-verify">
          <h2>{t("verifyTitle")}</h2>
          <form onSubmit={onVerify}>
            <div className="home-ecitizen-fields is-verify">
              <SelectField
                name="licenseType"
                tone="home"
                required
                ariaLabel={t("licenseType")}
                value={licenseType}
                options={LICENSE_TYPES}
                onChange={setLicenseType}
              />
              <input
                name="documentNumber"
                required
                autoComplete="off"
                placeholder={t("documentPlaceholder")}
                aria-label={t("documentNumber")}
              />
              <input
                name="cnic"
                required
                inputMode="numeric"
                maxLength={13}
                autoComplete="off"
                placeholder={t("cnicPlaceholder")}
                aria-label={t("cnic")}
              />
            </div>
            <div className="home-ecitizen-actions">
              <button className="home-ecitizen-btn home-ecitizen-btn-verify" type="submit" disabled={busy}>
                <VerifyIcon />
                {t("verifyBtn")}
              </button>
            </div>
          </form>
          <p className="home-ecitizen-hint" dangerouslySetInnerHTML={{ __html: hint }} />
        </section>

        <section className="home-ecitizen-card" id="home-track">
          <h2>{t("trackTitle")}</h2>
          <form onSubmit={onTrack}>
            <div className="home-ecitizen-fields is-track">
              <input
                name="trackingId"
                required
                autoComplete="off"
                placeholder={t("trackingPlaceholder")}
                aria-label={t("trackingId")}
              />
              <input
                name="cnic"
                required
                inputMode="numeric"
                maxLength={13}
                autoComplete="off"
                placeholder={t("cnicPlaceholder")}
                aria-label={t("cnic")}
              />
            </div>
            <div className="home-ecitizen-actions">
              <button className="home-ecitizen-btn home-ecitizen-btn-track" type="submit" disabled={busy}>
                <TrackIcon />
                {t("trackBtn")}
              </button>
            </div>
          </form>
          <p className="home-ecitizen-hint" dangerouslySetInnerHTML={{ __html: hint }} />
        </section>
      </div>
    </LegacyPublicShell>
  );
}
