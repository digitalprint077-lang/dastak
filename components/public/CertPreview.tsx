"use client";

import { LegacyPublicShell } from "@/components/public/LegacyPublicShell";
import { CERT_PREVIEW_FIELDS } from "@/lib/print/cert-data";
import { t } from "@/lib/i18n";

const DATE_LABELS = new Set(["Issue Date", "Expiry Date", "Renewal From", "Renewal To"]);

function formatPreviewValue(label: string, raw: string) {
  const value = String(raw || "").trim();
  if (!value) return "—";
  if (!DATE_LABELS.has(label)) return value;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

export function CertPreview({
  status,
  values,
  toast,
  navigate,
}: {
  status: string;
  values: Record<string, string>;
  toast?: string | null;
  navigate: (path: string) => void;
}) {
  const restricted = status === "Revoked" || status === "Expired";

  return (
    <LegacyPublicShell shellClass="cert-preview-page" toast={toast}>
      <h1 className="page-title">{t("certTitle")}</h1>
      {restricted ? (
        <div className={`card cert-status-card cert-status-${status.toLowerCase()}`}>
          <div className="card-body">
            <p className="alert cert-status-alert">
              {t("certStatus")}: <strong>{status}</strong>
            </p>
            <p className="muted">This certificate is not valid for verification. Contact the issuing authority if you have questions.</p>
            <dl className="fields fields-compact">
              {["Registration Number", "Certificate Number", "Expiry Date"].map((label) => (
                <div className="field" key={label}>
                  <dt>{label}</dt>
                  <dd>{formatPreviewValue(label, values[label] || "")}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="card-body">
            <p className="alert">
              {t("certStatus")}: <strong>{status}</strong>
            </p>
            <dl className="fields">
              {CERT_PREVIEW_FIELDS.map((label) => (
                <div className={`field${label === "Application Status" ? " field-span" : ""}`} key={label}>
                  <dt>{label}</dt>
                  <dd>{formatPreviewValue(label, values[label] || "")}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      )}
      <button type="button" className="btn btn-primary" onClick={() => navigate("/")}>
        {t("backHome")}
      </button>
    </LegacyPublicShell>
  );
}

export function CertNotFound({ slug, toast, navigate }: { slug: string; toast?: string | null; navigate: (path: string) => void }) {
  return (
    <LegacyPublicShell shellClass="cert-preview-page" toast={toast}>
      <h1 className="page-title">{t("certTitle")}</h1>
      <div className="not-found">
        <p className="alert">
          Certificate Status: <strong>Not Found</strong>
        </p>
        <p className="muted cert-not-found-hint">
          If you opened this from a new QR code, the certificate may not be on the website yet. Ask the issuer to deploy the certificate files, or try again after redeploy.
        </p>
        <p className="muted cert-not-found-ref">Reference: {slug}</p>
        <button type="button" className="btn btn-primary" onClick={() => navigate("/")}>
          {t("backHome")}
        </button>
      </div>
    </LegacyPublicShell>
  );
}
