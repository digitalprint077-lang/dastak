"use client";

import { useState } from "react";
import { LegacyPublicShell } from "@/components/public/LegacyPublicShell";

const PHOTO_FALLBACK = "/images/permit-photo-missing.png";

function InfoRow({ label, value, html }: { label: string; value?: string; html?: React.ReactNode }) {
  return (
    <div className="info-row">
      <div className="label">{label}</div>
      <div className="value">{html ?? (value?.trim() || "—")}</div>
    </div>
  );
}

export function PermitPreview({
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
  const currentLine2 = String(values["Current Address Line 2"] ?? "").trim();
  const permanentLine2 = String(values["Permanent Address Line 2"] ?? "").trim();

  return (
    <LegacyPublicShell shellClass="permit-preview-page" toast={toast}>
      <button type="button" className="btn btn-success permit-back-btn" onClick={() => navigate("/")}>
        Back
      </button>
      <div className="permit-preview-main">
        <h2 className="permit-preview-title">Permit details</h2>
        <div className="permit-card">
          {restricted ? (
            <>
              <p className="alert">
                Permit Status: <strong>{status}</strong>
              </p>
              <p className="muted">This permit is not valid for verification. Contact the issuing authority if you have questions.</p>
            </>
          ) : (
            <>
              <div className="columns-container">
                <div className="photo-column">
                  <img
                    className={`permit-photo${photoSrc === PHOTO_FALLBACK || !photo ? " is-placeholder" : ""}`}
                    src={photoSrc}
                    alt={photo ? "Permit Holder Photo" : "IMAGE NOT FOUND"}
                    onError={() => setPhotoSrc(PHOTO_FALLBACK)}
                  />
                </div>
                <div className="column">
                  <InfoRow label="Route Permit No" value={values["Route Permit No"]} />
                  <InfoRow label="Permit Holder" value={values["Permit Holder"]} />
                  <InfoRow label="Father Name" value={values["Father Name"]} />
                  <InfoRow label="CNIC" value={values.CNIC} />
                  <InfoRow label="Contact" value={values.Contact} />
                </div>
                <div className="column">
                  <InfoRow label="Issue Date" value={values["Issue Date"]} />
                  <InfoRow label="Expiry Date" value={values["Expiry Date"]} />
                  <InfoRow label="Permit Type" value={values["Permit Type"]} />
                  <InfoRow label="Vehicle Registration No" value={values["Vehicle Registration No"]} />
                  <InfoRow label="District" value={values.District} />
                </div>
              </div>
              <div className="route-box">
                <div className="permit-address-row">
                  <div>
                    <div className="label">Current Address</div>
                    <div className="value">
                      {values["Current Address"] || "—"}
                      {currentLine2 ? (
                        <>
                          <br />
                          {currentLine2}
                        </>
                      ) : null}
                    </div>
                  </div>
                  <div>
                    <div className="label">Permanent Address</div>
                    <div className="value">
                      {values["Permanent Address"] || "—"}
                      {permanentLine2 ? (
                        <>
                          <br />
                          {permanentLine2}
                        </>
                      ) : null}
                    </div>
                  </div>
                </div>
                <div className="permit-route-row">
                  <div className="label">Route</div>
                  <div className="value">{values.Route || "—"}</div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </LegacyPublicShell>
  );
}

export function PermitNotFound({ slug, toast, navigate }: { slug: string; toast?: string | null; navigate: (path: string) => void }) {
  return (
    <LegacyPublicShell shellClass="permit-preview-page" toast={toast}>
      <button type="button" className="btn btn-success permit-back-btn" onClick={() => navigate("/")}>
        Back
      </button>
      <div className="permit-preview-main">
        <h2 className="permit-preview-title">Permit details</h2>
        <div className="permit-card">
          <p className="alert">
            Permit Status: <strong>Not Found</strong>
          </p>
          <p className="muted">Reference: {slug}</p>
        </div>
      </div>
    </LegacyPublicShell>
  );
}
