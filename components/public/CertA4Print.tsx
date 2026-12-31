"use client";

import { useEffect, useMemo, useState } from "react";
import "@/styles/print-a4.css";
import { A4_CERT_BACKGROUND, buildCertPrintData } from "@/lib/print/cert-data";
import { certificatePdfFilename } from "@/lib/pdf/cert-filename";
import { downloadNodePdf } from "@/lib/pdf/download";
import { qrDataUrlWithLogo } from "@/lib/qr";

function SpecRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="a4-spec-row">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function U({ children }: { children: React.ReactNode }) {
  return <u>{children}</u>;
}

export function CertA4Print({
  token,
  values,
  navigate,
  setToast,
  embedded = false,
}: {
  token: string;
  values: Record<string, string>;
  navigate: (path: string) => void;
  setToast: (msg: string | null) => void;
  embedded?: boolean;
}) {
  const d = useMemo(() => buildCertPrintData(token, values), [token, values]);
  const [qrSrc, setQrSrc] = useState("");

  useEffect(() => {
    if (embedded) return;
    document.documentElement.classList.add("is-print-route");
    document.title = `${d.vehicleNo} · Form-I · Dastak`;
    return () => document.documentElement.classList.remove("is-print-route");
  }, [d.vehicleNo, embedded]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const src = await qrDataUrlWithLogo(d.previewUrl, { size: 240 });
        if (!cancelled) setQrSrc(src);
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [d.previewUrl]);

  return (
    <div className="print-shell">
      <header className="print-toolbar no-print">
        <div className="print-toolbar-brand">
          <a className="print-lockup" href="/" aria-label="Dastak">
            <span className="print-lockup-mark">
              <img className="print-lockup-logo" src="/images/logo-dastak.png" alt="" />
            </span>
            <span className="print-lockup-copy">
              <strong className="print-lockup-wordmark">Dastak</strong>
              <em>Citizens workspace</em>
            </span>
          </a>
          <div className="print-toolbar-copy">
            <p className="print-toolbar-kicker">Form-I · Certificate of Fitness</p>
            <h1 className="print-toolbar-title">Print preview</h1>
            <p className="print-toolbar-ids">
              <span>{d.vehicleNo}</span>
              <span>{d.applicant}</span>
              <span>{d.certificateNo}</span>
            </p>
          </div>
        </div>
        <div className="print-toolbar-actions">
          <button className="print-btn print-btn-primary" type="button" onClick={() => window.print()}>
            Print A4
          </button>
          <button
            className="print-btn print-btn-teal"
            type="button"
            onClick={async () => {
              const article = document.querySelector(".a4-cert") as HTMLElement | null;
              if (!article) return;
              try {
                await downloadNodePdf(article, certificatePdfFilename(d.vehicleNo, d.certificateNo || token));
                setToast("PDF downloaded");
              } catch {
                setToast("PDF download failed");
              }
            }}
          >
            PDF
          </button>
          <button className="print-btn print-btn-ghost" type="button" onClick={() => navigate(d.previewPath)}>
            Preview
          </button>
          <a className="print-btn print-btn-ghost" href={`/admin/dashboard?token=${encodeURIComponent(token)}`}>
            Admin
          </a>
        </div>
      </header>
      <p className="print-hint no-print">Use A4 paper and set printer margins to None so the certificate fills the page.</p>

      <div className="print-stage">
        <div className="print-page-frame">
          <article className="a4-cert" data-print-token={token} data-print-reg={d.vehicleNo}>
            <img className="a4-cert-bg" src={A4_CERT_BACKGROUND} alt="" crossOrigin="anonymous" />
            <div className="a4-cert-content">
              <header className="a4-header">
                <h1>Transport &amp; Mass Transit Department</h1>
                <h2>Govt. of Khyber Pakhtunkhwa</h2>
                <p className="office">DISTRICT TRANSPORT OFFICE</p>
                <p className="city">{d.districtOffice.toUpperCase()}</p>
              </header>

              <div className="a4-meta">
                <div className="a4-meta-stacked">
                  <strong className="a4-meta-label">Application ID</strong>
                  <span className="a4-meta-value">{d.applicationId}</span>
                </div>
                <div className="a4-meta-stacked a4-meta-end">
                  <strong className="a4-meta-label">Certificate No.</strong>
                  <span className="a4-meta-value">{d.certificateNo}</span>
                </div>
              </div>

              <div className="a4-title-block">
                <h3>FORM-I</h3>
                <p>[ See Section 39(1) &amp; 40(2) ]</p>
                <p className="a4-title-main">CERTIFICATE OF FITNESS</p>
                <p className="a4-title-applicable">(APPLICABLE IN THE CASE OF TRANSPORT VEHICLES)</p>
              </div>

              <p className="a4-statement">
                Vehicle no. <U>{d.vehicleNo}</U> is certified as complying with the Provision of Chapter VI of the Provincial Motor Vehicle Ordinance, 1965, and the Rules made thereunder. The Certificate will expire on <U>{d.expiry}</U>.
              </p>
              <p className="a4-statement">
                The Certificate is hereby renewed from <U>{d.renewalFrom}</U> to <U>{d.renewalTo}</U>.
              </p>

              <div className="a4-body">
                <dl className="a4-specs">
                  <SpecRow label="Engine Number" value={d.engine} />
                  <SpecRow label="Chassis No." value={d.chassis} />
                  <SpecRow label="Certificate Type" value={d.certType} />
                  <SpecRow label="Type of Vehicle" value={d.vehicleType} />
                  <SpecRow label="Vehicle Model" value={d.model} />
                  <SpecRow label="Registered Laden Weight" value={d.ladenWeight} />
                  <SpecRow label="Seating Capacity" value={d.seating} />
                  <SpecRow label="Vehicle Fuel Type" value={d.fuel} />
                  <div className="a4-spec-row a4-spec-row-amount">
                    <dt>Amount In Words</dt>
                    <dd className="a4-amount-value">
                      {d.amountPrintLine2 ? (
                        <>
                          {d.amountPrintLine1}
                          <br />
                          {d.amountPrintLine2})
                        </>
                      ) : (
                        d.amountPrintLine1
                      )}
                    </dd>
                  </div>
                </dl>

                <div className="a4-qr-wrap">
                  {qrSrc ? <img width={120} height={120} alt="" src={qrSrc} className="is-ready" /> : <div style={{ width: 120, height: 120 }} />}
                  <p className="a4-qr-caption">Scan for Verification</p>
                </div>
              </div>

              <footer className="a4-footer">
                <div>Printed Date : {d.printedDate}</div>
                <div className="a4-sign">
                  <p className="a4-sign-title">Motor Vehicle Examiner</p>
                  <p className="a4-sign-district">District {d.district}</p>
                </div>
              </footer>
            </div>
          </article>
        </div>
      </div>
    </div>
  );
}

export function CertA4Missing({ refLabel, navigate }: { refLabel?: string; navigate: (path: string) => void }) {
  useEffect(() => {
    document.documentElement.classList.add("is-print-route");
    return () => document.documentElement.classList.remove("is-print-route");
  }, []);

  return (
    <div className="print-shell print-shell-missing">
      <header className="print-toolbar no-print">
        <div className="print-toolbar-brand">
          <a className="print-lockup" href="/" aria-label="Dastak">
            <span className="print-lockup-mark">
              <img className="print-lockup-logo" src="/images/logo-dastak.png" alt="" />
            </span>
            <span className="print-lockup-copy">
              <strong className="print-lockup-wordmark">Dastak</strong>
              <em>Citizens workspace</em>
            </span>
          </a>
          <div className="print-toolbar-copy">
            <p className="print-toolbar-kicker">Form-I · Certificate of Fitness</p>
            <h1 className="print-toolbar-title">Print certificate</h1>
          </div>
        </div>
        <div className="print-toolbar-actions">
          <button className="print-btn print-btn-primary" type="button" onClick={() => navigate("/")}>
            Back to Home
          </button>
        </div>
      </header>
      <div className="print-missing-card">
        <p className="print-missing-kicker">Certificate status</p>
        <h2>Not found</h2>
        <p>This Form-I is not available for print. Ask the issuer to publish it, then open the print link again.</p>
        {refLabel ? <p className="print-missing-ref">Reference: {refLabel}</p> : null}
        <button className="print-btn print-btn-primary" type="button" onClick={() => navigate("/")}>
          Back to Home
        </button>
      </div>
    </div>
  );
}
