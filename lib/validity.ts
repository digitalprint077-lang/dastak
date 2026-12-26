import type { RecordKind } from "@/lib/api/records";
import { isFitnessVerification } from "@/lib/fitness-fees";

/** Matches old admin validity rules. */
export const CERTIFICATE_VALIDITY_MONTHS = 6;
export const FITNESS_VERIFICATION_VALIDITY_YEARS = 1;
export const PTA_PERMIT_VALIDITY_YEARS = 3;
export const RTA_PERMIT_VALIDITY_YEARS = 3;
export const PTA_RENEWAL_VALIDITY_YEARS = 1;
export const ARMS_VALIDITY_YEARS = 5;

export function certificateValidityLabel(service = "") {
  return isFitnessVerification(service)
    ? `${FITNESS_VERIFICATION_VALIDITY_YEARS} year from issue date`
    : `${CERTIFICATE_VALIDITY_MONTHS} months from issue date`;
}

export function validityLabel(kind: RecordKind, service = "") {
  if (kind === "certificate") return certificateValidityLabel(service);
  if (kind === "permit") return `${PTA_PERMIT_VALIDITY_YEARS} years from issue date`;
  if (kind === "rta_permit") return `${RTA_PERMIT_VALIDITY_YEARS} years from issue date`;
  if (kind === "pta_renewal") return `${PTA_RENEWAL_VALIDITY_YEARS} year from issue date`;
  return `${ARMS_VALIDITY_YEARS} years from issue date`;
}

function addCalendarYears(iso: string, years: number) {
  const m = String(iso ?? "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return "";
  const d = new Date(Number(m[1]) + years, Number(m[2]) - 1, Number(m[3]));
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Same calendar math as old `expiryFromIssueDate` (Date#setMonth). */
function addCalendarMonths(iso: string, months: number) {
  const m = String(iso ?? "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return "";
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const day = Number(m[3]);
  const d = new Date(y, mo - 1, day);
  if (Number.isNaN(d.getTime())) return "";
  d.setMonth(d.getMonth() + months);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function addCalendarDays(iso: string, days: number) {
  const m = String(iso ?? "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return "";
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + days);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function expiryFromIssue(kind: RecordKind, issueValue: string, service = "") {
  const issue = String(issueValue || "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(issue)) return "";
  if (kind === "certificate") {
    return isFitnessVerification(service)
      ? addCalendarYears(issue, FITNESS_VERIFICATION_VALIDITY_YEARS)
      : addCalendarMonths(issue, CERTIFICATE_VALIDITY_MONTHS);
  }
  if (kind === "permit") return addCalendarYears(issue, PTA_PERMIT_VALIDITY_YEARS);
  if (kind === "rta_permit") return addCalendarYears(issue, RTA_PERMIT_VALIDITY_YEARS);
  if (kind === "pta_renewal") return addCalendarYears(issue, PTA_RENEWAL_VALIDITY_YEARS);
  return addCalendarYears(issue, ARMS_VALIDITY_YEARS);
}

/** Apply old validity side-effects onto values when Issue Date changes. */
export function applyValidityToValues(kind: RecordKind, values: Record<string, string>) {
  const next = { ...values };
  const issue = String(next["Issue Date"] || "").trim();
  if (!issue) return next;
  const expiry = expiryFromIssue(kind, issue, next.Service || next["Certificate Type"] || "");
  if (!expiry) return next;
  next["Expiry Date"] = expiry;

  if (kind === "permit" || kind === "rta_permit" || kind === "pta_renewal") {
    next["Renewed Upto"] = expiry;
    next["Renewal Application Date"] = addCalendarDays(expiry, -30);
    next.Dated = issue;
    if (!String(next.Secretary || "").trim()) {
      next.Secretary = "Secretary\nProvincial Transport Authority\nKhyber Pakhtunkhwa";
    }
  }

  if (kind === "certificate") {
    const isRenewal =
      String(next.Service || "").toLowerCase().includes("renewal") ||
      String(next["Certificate Type"] || "").includes("RENEWAL");
    if (isRenewal) {
      // Keep Form-I renewal line in sync with the 6-month window.
      next["Renewal From"] = issue;
      next["Renewal To"] = expiry;
    }
  }

  return next;
}
