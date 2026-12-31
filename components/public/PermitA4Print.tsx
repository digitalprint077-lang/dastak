"use client";

import { useEffect, useMemo, useState } from "react";
import "@/styles/permit-print.css";
import "@/styles/print-a4.css";
import { downloadNodePdf } from "@/lib/pdf/download";
import { buildPermitPrintData, dash, type PermitPrintKind } from "@/lib/print/permit-data";
import { qrDataUrlWithLogo } from "@/lib/qr";

function RouteText({ value }: { value: string }) {
  const text = dash(value);
  const match = text.match(/^(.*?)(\s*-\s*\(\s*Divisions?\s*\))\s*$/i);
  if (!match) return <>{text}</>;
  return (
    <>
      {match[1]}
      <strong>{match[2]}</strong>
    </>
  );
}

function SecretaryBlock({ value }: { value: string }) {
  const lines = String(value ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const use = lines.length ? lines : ["Secretary", "Provincial Transport Authority", "Khyber Pakhtunkhwa"];
  return (
    <>
      {use.map((line) => (
        <p key={line}>{line}</p>
      ))}
    </>
  );
}

export function PermitA4Print({
  kind,
  token,
  values,
  navigate,
  setToast,
  embedded = false,
}: {
  kind: PermitPrintKind;
  token: string;
  values: Record<string, string>;
  navigate: (path: string) => void;
  setToast: (msg: string | null) => void;
  embedded?: boolean;
}) {
  const d = useMemo(() => buildPermitPrintData(kind, token, values), [kind, token, values]);
  const [qrSrc, setQrSrc] = useState("");

  useEffect(() => {
    if (embedded) return;
    document.documentElement.classList.add("is-print-route");
    document.title = `${d.permitNo || "Permit"} · Print · Dastak`;
    return () => {
      document.documentElement.classList.remove("is-print-route");
    };
  }, [d.permitNo, embedded]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const src = await qrDataUrlWithLogo(d.previewUrl, { size: 280 });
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
            <p className="print-toolbar-kicker">{d.toolbarKicker}</p>
            <h1 className="print-toolbar-title">Print preview</h1>
            <p className="print-toolbar-ids">
              <span>{d.registration}</span>
              <span>{d.permitNo}</span>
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
              const article = document.querySelector(".pta-sheet") as HTMLElement | null;
              if (!article) return;
              try {
                await downloadNodePdf(article, `route-permit-${(d.permitNo || token).replace(/[^\w-]+/g, "_")}.pdf`);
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
          <a className="print-btn print-btn-ghost" href={`/admin/dashboard?view=${d.adminView}&token=${encodeURIComponent(token)}`}>
            Admin
          </a>
        </div>
      </header>
      <p className="print-hint no-print">Use A4 paper and set printer margins to None so the permit fills the page.</p>

      <div className="print-stage">
        <div className="print-page-frame">
          <article className="pta-sheet" data-print-token={token}>
            <div className="pta-sheet-inner">
              <header className="pta-title">
                <h1>SUMMARY TO BE CARRIED ON THE VEHICLE</h1>
                <h2>PART &apos;A&apos; &amp; &apos;B&apos;</h2>
                <p>{d.sectionLaw}</p>
              </header>

              <p className="pta-type">{d.permitType}</p>

              <div className="pta-flow">
                <div className="pta-qr">
                  {qrSrc ? <img className="pta-qr-img is-ready" width={112} height={112} alt="Scan for Verification" src={qrSrc} /> : <div className="pta-qr-img" style={{ width: 112, height: 112 }} />}
                  <p>Scan for Verification</p>
                </div>
                <table className="pta-table">
                  <tbody>
                    <tr>
                      <th>{d.permitNoLabel}:</th>
                      <td colSpan={3}>{dash(d.permitNo)}</td>
                    </tr>
                    <tr>
                      <th>Name of Permit Holder:</th>
                      <td colSpan={3}>{dash(d.holderLine)}</td>
                    </tr>
                    <tr>
                      <th>Address:</th>
                      <td colSpan={3}>{dash(d.addressLine1 || d.addressLine2)}</td>
                    </tr>
                    <tr>
                      <th>Vehicle Registration No:</th>
                      <td colSpan={3}>{dash(d.registration)}</td>
                    </tr>
                    <tr>
                      <th>Chassis No:</th>
                      <td>{dash(d.chassis)}</td>
                      <th>
                        Date of 1st
                        <br />
                        Registration:
                      </th>
                      <td>{dash(d.firstReg)}</td>
                    </tr>
                    <tr>
                      <th>Seating Capacity:</th>
                      <td>{dash(d.seating)}</td>
                      <th>Laden Weight:</th>
                      <td>{dash(d.ladenWeight)}</td>
                    </tr>
                    <tr>
                      <th>Maker:</th>
                      <td>{dash(d.maker)}</td>
                      <th>Make:</th>
                      <td>{dash(d.make)}</td>
                    </tr>
                    <tr>
                      <th>Model:</th>
                      <td colSpan={3}>{dash(d.model)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <section className="pta-section">
                <h3>Route/Area</h3>
                <p>
                  <RouteText value={d.route} />
                </p>
              </section>

              <p className="pta-renew">
                <strong>Renewed Upto:</strong> {dash(d.renewedUpto)}
              </p>
              <p className="pta-note">Date of application for further renewal is: {dash(d.renewalApplication)}.</p>
              <p className="pta-note">
                <strong>Conditions:</strong> {d.conditions}
              </p>

              <footer className="pta-foot">
                <p>Dated: {dash(d.dated)}</p>
                <div className="pta-sign">
                  <SecretaryBlock value={d.secretary} />
                </div>
              </footer>
            </div>
          </article>
        </div>
      </div>
    </div>
  );
}

export function PermitA4Missing({ refLabel, navigate }: { refLabel?: string; navigate: (path: string) => void }) {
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
            <p className="print-toolbar-kicker">Route Permit</p>
            <h1 className="print-toolbar-title">Print permit</h1>
          </div>
        </div>
        <div className="print-toolbar-actions">
          <button className="print-btn print-btn-primary" type="button" onClick={() => navigate("/")}>
            Back to Home
          </button>
        </div>
      </header>
      <div className="print-missing-card">
        <p className="print-missing-kicker">Permit status</p>
        <h2>Not found</h2>
        <p>This route permit is not available for print.</p>
        {refLabel ? <p className="print-missing-ref">Reference: {refLabel}</p> : null}
        <button className="print-btn print-btn-primary" type="button" onClick={() => navigate("/")}>
          Back to Home
        </button>
      </div>
    </div>
  );
}
