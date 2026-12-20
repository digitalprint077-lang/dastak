import {
  publicPermitPath,
  publicPermitPrintPath,
  publicRenewalPath,
  publicRenewalPrintPath,
  publicRtaPath,
  publicRtaPrintPath,
} from "@/lib/paths";
import { dash, formatPermitDmy, formatPermitLongDate, formatPermitRoute } from "@/lib/print/format";

export type PermitPrintKind = "permit" | "rta" | "renewal";

const DEFAULT_SECRETARY: Record<PermitPrintKind, string> = {
  permit: "Secretary\nProvincial Transport Authority\nKhyber Pakhtunkhwa",
  rta: "Secretary\nRegional Transport Authority\nKhyber Pakhtunkhwa",
  renewal: "Secretary\nProvincial Transport Authority\nKhyber Pakhtunkhwa",
};

export function permitSectionLaw(kind: PermitPrintKind) {
  if (kind === "renewal") return "(Section-48, MVO 1965, Rule 65(1)(i) MVR 1969)";
  return "(Section-66, MVO 1965, Rule 65(v) MVR 1969)";
}

export function permitToolbarKicker(kind: PermitPrintKind) {
  if (kind === "rta") return "RTA Permit · Part A & B";
  if (kind === "renewal") return "PTA Renewal · Part A & B";
  return "Route Permit · Part A & B";
}

export function permitAdminView(kind: PermitPrintKind) {
  if (kind === "rta") return "rta-permits";
  if (kind === "renewal") return "pta-renewals";
  return "permits";
}

export function buildPermitPrintData(kind: PermitPrintKind, token: string, values: Record<string, string>) {
  const v = (label: string) => String(values[label] ?? "").trim();
  const father = v("Father Name");
  const holder = v("Permit Holder");
  const holderLine = father ? `${holder} S/o ${father}` : holder;

  let permitType = v("Permit Type");
  if (!permitType) {
    permitType = kind === "renewal" ? "Stage Carriage Permit" : "P.Pu.C (Public Carriers Permit)";
  }

  let permitNoLabel = "Permit No";
  if (kind === "renewal") permitNoLabel = "P.St.P No";
  else if (/P\.?\s*Pu\.?\s*C/i.test(permitType)) permitNoLabel = "P.Pu.C No";
  else if (/P\.?\s*Pr\.?\s*C/i.test(permitType)) permitNoLabel = "P.Pr.C No";

  const previewPath =
    kind === "rta" ? publicRtaPath(token) : kind === "renewal" ? publicRenewalPath(token) : publicPermitPath(token);
  const printPath =
    kind === "rta"
      ? publicRtaPrintPath(token)
      : kind === "renewal"
        ? publicRenewalPrintPath(token)
        : publicPermitPrintPath(token);

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const addressLine1 = v("Current Address");
  const addressLine2 = v("Current Address Line 2");

  return {
    kind,
    token,
    permitType,
    permitNoLabel,
    permitNo: v("Route Permit No") || v("P.St.P No"),
    holderLine: holderLine || "—",
    addressLine1,
    addressLine2,
    address: [addressLine1, addressLine2].filter(Boolean).join(" ") || "—",
    registration: v("Vehicle Registration No") || "—",
    chassis: v("Chassis No"),
    firstReg: formatPermitDmy(v("Date of 1st Registration")),
    seating: v("Seating Capacity"),
    ladenWeight: v("Laden Weight"),
    maker: v("Maker"),
    make: v("Make"),
    model: v("Model"),
    route: formatPermitRoute(v("Route")),
    renewedUpto: formatPermitDmy(v("Renewed Upto") || v("Expiry Date")),
    renewalApplication: formatPermitDmy(v("Renewal Application Date")),
    conditions: v("Conditions") || "As prescribed in MVO 1965 & MVR 1969.",
    dated: formatPermitLongDate(v("Dated") || v("Issue Date")),
    secretary: v("Secretary") || DEFAULT_SECRETARY[kind],
    previewUrl: `${origin}${previewPath}`,
    previewPath,
    printPath,
    sectionLaw: permitSectionLaw(kind),
    toolbarKicker: permitToolbarKicker(kind),
    adminView: permitAdminView(kind),
  };
}

export type PermitPrintData = ReturnType<typeof buildPermitPrintData>;

export { dash };
