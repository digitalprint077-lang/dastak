import { amountToWords, computeFitnessFee, isFitnessVerification } from "@/lib/fitness-fees";
import { publicCertPath } from "@/lib/paths";
import { formatAmountPrintLines, formatPrintDate } from "@/lib/print/format";
import { certificateNumberForDistrict } from "@/lib/admin-ids";
import { applyValidityToValues } from "@/lib/validity";

export const CERT_PREVIEW_FIELDS = [
  "Certificate Number",
  "Tracking ID",
  "Applicant Name",
  "Father Name",
  "Registration Number",
  "Chassis Number",
  "Engine Number",
  "Vehicle Kind",
  "Issue Date",
  "Expiry Date",
  "Service",
  "District",
  "Application Status",
] as const;

export const A4_CERT_BACKGROUND = "/images/a4-certificate-background.jpg";

export function buildCertPrintData(token: string, rawValues: Record<string, string>) {
  const values = applyValidityToValues("certificate", rawValues);
  values["Certificate Number"] = certificateNumberForDistrict(values["Certificate Number"] || "", values.District || "");
  const v = (key: string) => String(values[key] ?? "").trim();
  const district = v("District") || "Peshawar";
  const renewalFrom = formatPrintDate(v("Renewal From") || v("Issue Date"));
  const renewalTo = formatPrintDate(v("Renewal To") || v("Expiry Date"));
  let amount = v("Amount");
  let amountWords = v("Amount In Words");
  const lateMonths = Number(v("Late Months"));
  const service = values.Service || values["Certificate Type"];
  if (Number.isFinite(lateMonths) && lateMonths > 0 && !isFitnessVerification(service || "")) {
    const liveFee = computeFitnessFee({
      kind: values["Vehicle Kind"],
      service,
      months: lateMonths,
    });
    if (liveFee) {
      amount = String(liveFee.amount);
      amountWords = amountToWords(liveFee.amount);
    }
  }
  const amountPrint = formatAmountPrintLines(amount, amountWords);
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const previewPath = publicCertPath(token);

  // Form-I: Application ID = Tracking ID; Certificate No. = Certificate Number (never the same field).
  return {
    applicationId: v("Tracking ID") || "—",
    certificateNo: v("Certificate Number") || "—",
    vehicleNo: (v("Registration Number") || "—").toUpperCase(),
    expiry: formatPrintDate(v("Expiry Date")),
    renewalFrom,
    renewalTo,
    engine: (v("Engine Number") || "—").toUpperCase(),
    chassis: (v("Chassis Number") || "—").toUpperCase(),
    certType: (v("Certificate Type") || v("Service") || "RENEWAL").toUpperCase(),
    vehicleType: v("Vehicle Kind") || "—",
    model: v("Vehicle Model") || "—",
    ladenWeight: v("Registered Laden Weight") || "0.00",
    seating: v("Seating Capacity") || "—",
    fuel: (v("Vehicle Fuel Type") || "—").toUpperCase(),
    applicant: v("Applicant Name") || "—",
    amountPrintLine1: amountPrint.line1,
    amountPrintLine2: amountPrint.line2,
    district,
    districtOffice: district,
    printedDate: formatPrintDate(v("Issue Date")),
    previewUrl: `${origin}${previewPath}`,
    previewPath,
  };
}

export type CertPrintData = ReturnType<typeof buildCertPrintData>;
