"use client";

import { useState } from "react";
import { LegacyPublicShell } from "@/components/public/LegacyPublicShell";

const PHOTO_FALLBACK = "/images/permit-photo-missing.png";

function formatCnic(value?: string) {
  const digits = String(value ?? "").replace(/\D/g, "");
  if (digits.length !== 13) return String(value ?? "").trim() || "—";
  return `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`;
}

function InfoRow({ label, value, html }: { label: string; value?: string; html?: React.ReactNode }) {
  return (
    <div className="info-row">
      <div className="label">{label}</div>
      <div className="value">{html ?? (value?.trim() || "—")}</div>
    </div>
  );
}

export function ArmsPreview({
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
  const photo = String(values.Photo ?? "").trim();
  const [photoSrc, setPhotoSrc] = useState(photo || PHOTO_FALLBACK);
  const category = String(values["Person Category"] ?? "").trim();
  const issue = String(values["Issue Date"] ?? "").trim();
  const expiry = String(values["Expiry Date"] ?? "").trim();

  return (
    <LegacyPublicShell shellClass="permit-preview-page" toast={toast}>
      <button type="button" className="btn btn-success permit-back-btn" onClick={() => navigate("/")}>
        Back
      </button>
      <div className="permit-preview-main">
        <h2 className="permit-preview-title">Applicant License Details</h2>
        <div className="permit-card arms-license-card">
          {restricted ? (
            <>
              <p className="alert">
                License Status: <strong>{status}</strong>
              </p>
              <p className="muted">This arms license is not valid for verification. Contact the issuing authority if you have questions.</p>
            </>
          ) : (
            <div className="columns-container arms-columns">
              <div className="photo-column arms-photo-column">
                <img
                  className={`arms-photo${photoSrc === PHOTO_FALLBACK || !photo ? " is-placeholder" : ""}`}
                  src={photoSrc}
                  alt=""
                  onError={() => setPhotoSrc(PHOTO_FALLBACK)}
                />
                {category ? <span className="arms-person-badge">{category}</span> : null}
              </div>
              <div className="column">
                <InfoRow label="Name" value={values.Name || values["Holder Name"]} />
                <InfoRow label="Father Name" value={values["Father Name"]} />
                <InfoRow label="CNIC" value={formatCnic(values.CNIC)} />
                <InfoRow label="Current Address" value={values["Current Address"]} />
                <InfoRow label="Permanent Address" value={values["Permanent Address"]} />
              </div>
              <div className="column">
                <InfoRow label="License No" value={values["License No"] || values["License Number"]} />
                <InfoRow
                  label="Issue/Expiry"
                  html={
                    issue && expiry ? (
                      <>
                        {issue} <strong>To</strong> {expiry}
                      </>
                    ) : (
                      issue || expiry || "—"
                    )
                  }
                />
                <InfoRow label="Weapon No" value={values["Weapon No"]} />
                <InfoRow label="Weapon/Bore" value={values["Weapon Bore"]} />
                <InfoRow label="Restriction" value={values.Restriction} />
                <InfoRow label="Coverage" value={values.Coverage} />
                <InfoRow label="Cartridges" value={values.Cartridges} />
              </div>
            </div>
          )}
        </div>
      </div>
    </LegacyPublicShell>
  );
}

export function ArmsNotFound({ slug, toast, navigate }: { slug: string; toast?: string | null; navigate: (path: string) => void }) {
  return (
    <LegacyPublicShell shellClass="permit-preview-page" toast={toast}>
      <button type="button" className="btn btn-success permit-back-btn" onClick={() => navigate("/")}>
        Back
      </button>
      <div className="permit-preview-main">
        <h2 className="permit-preview-title">Applicant License Details</h2>
        <div className="permit-card arms-license-card">
          <p className="alert">
            License Status: <strong>Not Found</strong>
          </p>
          <p className="muted">Reference: {slug}</p>
        </div>
      </div>
    </LegacyPublicShell>
  );
}
