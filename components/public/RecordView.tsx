"use client";

import { useEffect, useMemo, useState } from "react";
import { ArmsNotFound, ArmsPreview } from "@/components/public/ArmsPreview";
import { CertA4Missing, CertA4Print } from "@/components/public/CertA4Print";
import { CertNotFound, CertPreview } from "@/components/public/CertPreview";
import { PermitA4Missing, PermitA4Print } from "@/components/public/PermitA4Print";
import { PermitNotFound, PermitPreview } from "@/components/public/PermitPreview";
import {
  fetchArmsLicense,
  fetchCertificate,
  fetchPermit,
  fetchPtaRenewal,
  fetchRtaPermit,
  pickValues,
} from "@/lib/api/records";
import { reportQrScan } from "@/lib/api/scan-events";
import { isRecordsDisabledCached } from "@/lib/site-status";
import { certificateNumberForDistrict } from "@/lib/admin-ids";
import { applyValidityToValues } from "@/lib/validity";

type Kind = "cert" | "permit" | "rta" | "renewal" | "arms";

export function RecordView({
  kind,
  token,
  print = false,
  navigate,
  toast,
  setToast,
}: {
  kind: Kind;
  token: string;
  print?: boolean;
  navigate: (path: string) => void;
  toast: string | null;
  setToast: (msg: string | null) => void;
}) {
  const [loading, setLoading] = useState(true);
  const [record, setRecord] = useState<any>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (isRecordsDisabledCached()) {
        navigate("/records-off");
        return;
      }
      setLoading(true);
      const data =
        kind === "cert"
          ? await fetchCertificate(token)
          : kind === "permit"
            ? await fetchPermit(token)
            : kind === "rta"
              ? await fetchRtaPermit(token)
              : kind === "renewal"
                ? await fetchPtaRenewal(token)
                : await fetchArmsLicense(token);
      if (cancelled) return;
      setRecord(data);
      setLoading(false);
      if (data) {
        const values = pickValues(data);
        void reportQrScan({
          kind:
            kind === "cert"
              ? "certificate"
              : kind === "permit"
                ? "permit"
                : kind === "rta"
                  ? "rta_permit"
                  : kind === "renewal"
                    ? "pta_renewal"
                    : "arms_license",
          token: data.token || token,
          label: values["Certificate Number"] || values["Route Permit No"] || values["License No"] || values["License Number"] || token,
          trackingId: values["Tracking ID"] || "",
        });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [kind, token, navigate]);

  const values = useMemo(() => {
    const next = pickValues(record);
    if (kind !== "cert") return next;
    const dated = applyValidityToValues("certificate", next);
    dated["Certificate Number"] = certificateNumberForDistrict(dated["Certificate Number"] || "", dated.District || "");
    return dated;
  }, [kind, record]);
  const status = String(values["Certificate Status"] || values.Status || record?.status || "Issued").trim();

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#f0f3f6]">
        <p className="text-sm text-[#6c7293]">Loading…</p>
      </div>
    );
  }

  if (!record) {
    if (print) {
      if (kind === "cert") return <CertA4Missing refLabel={token} navigate={navigate} />;
      if (kind === "arms") return <ArmsNotFound slug={token} toast={toast} navigate={navigate} />;
      return <PermitA4Missing refLabel={token} navigate={navigate} />;
    }
    if (kind === "cert") return <CertNotFound slug={token} toast={toast} navigate={navigate} />;
    if (kind === "arms") return <ArmsNotFound slug={token} toast={toast} navigate={navigate} />;
    return <PermitNotFound slug={token} toast={toast} navigate={navigate} />;
  }

  if (print) {
    if (kind === "cert") {
      return <CertA4Print token={token} values={values} navigate={navigate} setToast={setToast} />;
    }
    if (kind === "arms") {
      return <ArmsPreview status={status} values={values} toast={toast} navigate={navigate} />;
    }
    return (
      <PermitA4Print
        kind={kind === "rta" ? "rta" : kind === "renewal" ? "renewal" : "permit"}
        token={token}
        values={values}
        navigate={navigate}
        setToast={setToast}
      />
    );
  }

  if (kind === "cert") {
    return <CertPreview status={status} values={values} toast={toast} navigate={navigate} />;
  }
  if (kind === "arms") {
    return <ArmsPreview status={status} values={values} toast={toast} navigate={navigate} />;
  }
  return <PermitPreview status={status} values={values} toast={toast} navigate={navigate} />;
}
