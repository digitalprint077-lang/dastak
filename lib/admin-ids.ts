import { expiryFromIssue } from "@/lib/validity";
import type { RecordKind } from "@/lib/api/records";
import { certificateNumberForDistrict, certNumberPrefix, generateCertNumber } from "@/lib/cert-number.js";

export { certificateNumberForDistrict, certNumberPrefix, generateCertNumber };

const LINK_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";

function randomLinkId(len = 12) {
  let id = "";
  for (let i = 0; i < len; i += 1) id += LINK_CHARS[Math.floor(Math.random() * LINK_CHARS.length)];
  return id;
}

function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function datedSeq(prefix: string) {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const seq = String(Math.floor(1_000_000 + Math.random() * 9_000_000));
  return `${prefix}${yy}${mm}${dd}-${seq}`;
}

/** Matches old `generateLinkId` for fitness certificates. */
export function generateCertLinkId() {
  const part = Math.random().toString(36).slice(2, 10);
  return `VF${Date.now().toString(36).slice(-4)}${part}`.slice(0, 16);
}

export function generateCertTrackingId() {
  return datedSeq("VF");
}

/** Matches old `generateTrackingId` — Application ID on Form-I / public URL. */
export function generateCertApplicationId() {
  return generateCertTrackingId();
}

export function generatePermitLinkId() {
  return randomLinkId(12);
}

export function generatePermitTrackingId(kind: "permit" | "rta_permit" | "pta_renewal") {
  if (kind === "rta_permit") return datedSeq("RTA");
  if (kind === "pta_renewal") return datedSeq("PTAR");
  return datedSeq("PTA");
}

export function generatePermitNumber(kind: "permit" | "rta_permit" | "pta_renewal") {
  const seq = String(Math.floor(10_000_000 + Math.random() * 90_000_000));
  if (kind === "rta_permit") return `PES001RTA${seq}`;
  return `PES001PTA${seq}`;
}

export function generateArmsLinkId() {
  return randomLinkId(12);
}

export function generateArmsTrackingId() {
  return String(Math.floor(1_000_000 + Math.random() * 8_999_999)).padStart(10, "0");
}

export function generateArmsLicenseNo() {
  const seq = String(Math.floor(10_000_000 + Math.random() * 90_000_000));
  return `KP-ARM-${seq}`;
}

export function generateLinkIdForKind(kind: RecordKind) {
  if (kind === "certificate") return generateCertLinkId();
  if (kind === "arms_license") return generateArmsLinkId();
  return generatePermitLinkId();
}

export const DEFAULT_PERMIT_ROUTE =
  "Bannu, Dera Ismail Khan, Hazara, Kohat, Malakand, Mardan, Peshawar";

/** Seed create-form values like the old templates. */
export function newRecordDefaults(kind: RecordKind, linkId: string) {
  const issue = todayIso();
  const expiry = expiryFromIssue(kind, issue);

  if (kind === "certificate") {
    // Same split as old newCertificateTemplate:
    // Application ID (Tracking ID) ≠ Certificate Number ≠ Link ID token.
    const applicationId = generateCertApplicationId();
    return {
      status: "Issued",
      values: {
        "Certificate Number": generateCertNumber(""),
        "Tracking ID": applicationId,
        "Applicant Name": "",
        "Father Name": "",
        District: "",
        "Registration Number": "",
        "Chassis Number": "",
        "Engine Number": "",
        "Vehicle Kind": "HTV",
        "Issue Date": issue,
        "Expiry Date": expiry,
        Service: "Renewal",
        "Application Status": "Certificate Ready - Available for Download",
        "Certificate Type": "RENEWAL",
        "Vehicle Model": String(new Date().getFullYear()),
        "Registered Laden Weight": "15000.00",
        "Seating Capacity": "3",
        "Vehicle Fuel Type": "PETROL",
        Amount: "",
        "Amount In Words": "",
        "Renewal From": "",
        "Renewal To": "",
      } as Record<string, string>,
    };
  }

  if (kind === "arms_license") {
    return {
      status: "Issued",
      values: {
        "Tracking ID": generateArmsTrackingId(),
        "License No": generateArmsLicenseNo(),
        "Issue Date": issue,
        "Expiry Date": expiry,
        District: "Peshawar",
      } as Record<string, string>,
    };
  }

  const permitKind = kind === "rta_permit" ? "rta_permit" : kind === "pta_renewal" ? "pta_renewal" : "permit";
  return {
    status: "Issued",
    values: {
      "Tracking ID": generatePermitTrackingId(permitKind),
      "Route Permit No": generatePermitNumber(permitKind),
      "Issue Date": issue,
      "Expiry Date": expiry,
      "Renewed Upto": expiry,
      Dated: issue,
      District: "Peshawar",
      "Seating Capacity": "3",
      Conditions: "As prescribed in MVO 1965 & MVR 1969.",
      Route: kind === "pta_renewal" ? "" : DEFAULT_PERMIT_ROUTE,
      Secretary:
        kind === "rta_permit"
          ? "Secretary\nRegional Transport Authority\nKhyber Pakhtunkhwa"
          : "Secretary\nProvincial Transport Authority\nKhyber Pakhtunkhwa",
      "Permit Type": kind === "pta_renewal" ? "Stage Carriage Permit" : "P.Pu.C (Public Carriers Permit)",
    } as Record<string, string>,
  };
}
