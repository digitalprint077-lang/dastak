import { amountToWords } from "./amount-words.js";
import { certNumberPrefix, certificateNumberForDistrict, certificateNumberMatches } from "../lib/cert-number.js";
import { certificatePayloadMatchesSlug, decodeCertificateUrlHash } from "./cert-url-hash.js";
import {
  buildPublishedBundle,
  buildFullPublishBundle,
  findPublishedEntry,
  findPublishedEntryPublic,
  findDeployedPublishedEntry,
  getMergedPublishedMap,
  hydrateCertificateFromApi,
  registerBuiltInCertificates,
  downloadIndividualCertFile,
  syncPublishedCertificates,
  upsertPublishedCertificate,
  removePublishedCertificate,
  deletePublishedCertificate,
} from "./publish.js";

export {
  buildFullPublishBundle,
  buildPublishedBundle,
  downloadIndividualCertFile,
  downloadPublishedBundle,
  ensurePublishedLoaded,
  findPublishedEntryPublic,
  findDeployedPublishedEntry,
  hydrateCertificateFromApi,
  hydrateCertificateFromStatic,
  hydratePublicCertificate,
  loadPublishedCertificates,
  refreshPublishedCertificates,
  waitForCertificateLive,
  findPublishedEntry,
  isPublishedSuppressed,
  resetPublishedLoadCache,
} from "./publish.js";

export const FOLLOW_TOKEN = "TvALy858l8Oc";

/** Shown on public verify/preview only — not internal save counter. */
export const FIELD_LABELS = [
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
];

export const PRINT_FIELD_LABELS = [
  "Certificate Type",
  "Vehicle Model",
  "Registered Laden Weight",
  "Seating Capacity",
  "Vehicle Fuel Type",
  "Amount",
  "Amount In Words",
  "Late Months",
  "Renewal From",
  "Renewal To",
];

export const SERIAL_NUMBER_LABEL = "Serial Number";

export const ALL_FIELD_LABELS = [...FIELD_LABELS, ...PRINT_FIELD_LABELS, SERIAL_NUMBER_LABEL];

export const DATE_FIELD_LABELS = ["Issue Date", "Expiry Date", "Renewal From", "Renewal To"];

export const CERTIFICATE_STATUS_OPTIONS = ["Issued", "Pending", "Under Review", "Revoked", "Expired"];

export const APPLICATION_STATUS_OPTIONS = [
  "Application Submitted",
  "Under Review",
  "Exam Scheduled",
  "Certificate Ready - Available for Download",
  "Rejected",
  "On Hold",
];

export const DISTRICT_OPTIONS = [
  "Peshawar",
  "Nowshera",
  "Mardan",
  "Charsadda",
  "Dir Lower",
  "Buner",
  "Malakand",
  "Swabi",
  "Karak",
  "Kohat",
];

export const FUEL_TYPE_OPTIONS = ["PETROL", "DIESEL", "CNG", "LPG"];

export const SEATING_CAPACITY_OPTIONS = Array.from({ length: 70 }, (_, i) => String(i + 1));

export const DEFAULT_SEATING_CAPACITY = "3";

/** Preset registered laden weights (kg) + custom entry in admin. */
export const LADEN_WEIGHT_CUSTOM_VALUE = "__custom__";

export const REGISTERED_LADEN_WEIGHT_OPTIONS = [
  "15000.00",
  "20000.00",
  "1250.00",
  "58500.00",
  "39500.00",
  "38500.00",
  "27000.00",
  "27500.00",
  "28000.00",
  "28500.00",
];

export const DEFAULT_LADEN_WEIGHT = REGISTERED_LADEN_WEIGHT_OPTIONS[0];

/** Service (admin) and certificate type on A4 (uppercase; synced from Service). */
export const SERVICE_TYPE_OPTIONS = ["New Fitness", "New Fitness + Verification", "Renewal"];
export const CERTIFICATE_TYPE_OPTIONS = ["NEW FITNESS", "NEW FITNESS + VERIFICATION", "RENEWAL"];

export function normalizeServiceType(value) {
  const v = String(value ?? "").trim();
  if (!v) return "Renewal";
  if (/fitness\s*\+\s*verification/i.test(v)) return "New Fitness + Verification";
  if (/^new\s*fitness$/i.test(v)) return "New Fitness";
  if (/renewal/i.test(v)) return "Renewal";
  return SERVICE_TYPE_OPTIONS.includes(v) ? v : "Renewal";
}

export function normalizeCertificateType(value) {
  const v = String(value ?? "").trim();
  if (!v) return "RENEWAL";
  if (/fitness\s*\+\s*verification/i.test(v)) return "NEW FITNESS + VERIFICATION";
  if (/^new\s*fitness$/i.test(v)) return "NEW FITNESS";
  if (/renewal/i.test(v)) return "RENEWAL";
  return CERTIFICATE_TYPE_OPTIONS.includes(v) ? v : "RENEWAL";
}

export function serviceToCertificateType(service) {
  const normalized = normalizeServiceType(service);
  if (normalized === "New Fitness + Verification") return "NEW FITNESS + VERIFICATION";
  if (normalized === "New Fitness") return "NEW FITNESS";
  return "RENEWAL";
}

export const VEHICLE_KIND_OPTIONS = ["HTV", "LTV"];

/** Default own fee + monthly late fine for fitness certificates (PKR). */
export const DEFAULT_FITNESS_FEE = {
  HTV: { ownFee: 2000, monthlyFine: 600 },
  LTV: { ownFee: 1500, monthlyFine: 400 },
};

/** Built-in defaults. Live rates come from getFitnessFeeSchedule(). */
export const FITNESS_FEE = DEFAULT_FITNESS_FEE;

const FITNESS_FEE_STORAGE_KEY = "dastak:fitness-fees";

function parseFeeAmount(value, fallback) {
  const n = Math.round(Number(String(value ?? "").replace(/,/g, "").trim()));
  if (!Number.isFinite(n) || n < 0) return fallback;
  return n;
}

function cloneFeeSchedule(source = DEFAULT_FITNESS_FEE) {
  return {
    HTV: {
      ownFee: parseFeeAmount(source?.HTV?.ownFee, DEFAULT_FITNESS_FEE.HTV.ownFee),
      monthlyFine: parseFeeAmount(source?.HTV?.monthlyFine, DEFAULT_FITNESS_FEE.HTV.monthlyFine),
    },
    LTV: {
      ownFee: parseFeeAmount(source?.LTV?.ownFee, DEFAULT_FITNESS_FEE.LTV.ownFee),
      monthlyFine: parseFeeAmount(source?.LTV?.monthlyFine, DEFAULT_FITNESS_FEE.LTV.monthlyFine),
    },
  };
}

export function getFitnessFeeSchedule() {
  try {
    const raw = localStorage.getItem(FITNESS_FEE_STORAGE_KEY);
    if (!raw) return cloneFeeSchedule();
    return cloneFeeSchedule(JSON.parse(raw));
  } catch {
    return cloneFeeSchedule();
  }
}

export function saveFitnessFeeSchedule(schedule) {
  const next = cloneFeeSchedule(schedule);
  localStorage.setItem(FITNESS_FEE_STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function resetFitnessFeeSchedule() {
  localStorage.removeItem(FITNESS_FEE_STORAGE_KEY);
  return cloneFeeSchedule();
}

export function normalizeVehicleKind(value) {
  const v = String(value ?? "").trim().toUpperCase();
  if (v === "HTV" || v === "LTV") return v;
  if (/\bHTV\b|HEAVY/.test(v)) return "HTV";
  if (/\bLTV\b|LIGHT/.test(v)) return "LTV";
  return v;
}

export function isFitnessRenewal(serviceOrType) {
  const service = normalizeServiceType(serviceOrType);
  if (service === "Renewal") return true;
  return normalizeCertificateType(serviceOrType) === "RENEWAL";
}

export function isFitnessVerification(serviceOrType) {
  return normalizeServiceType(serviceOrType) === "New Fitness + Verification";
}

function parseFeeDate(value) {
  const iso = toDateInputValue(value);
  if (!iso) return null;
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Whole months after previous expiry; a new month starts the day after the same calendar day. */
export function monthsOverdue(previousExpiry, issueDate) {
  const from = parseFeeDate(previousExpiry);
  const to = parseFeeDate(issueDate);
  if (!from || !to || to <= from) return 0;
  let months = (to.getFullYear() - from.getFullYear()) * 12 + (to.getMonth() - from.getMonth());
  if (to.getDate() > from.getDate()) months += 1;
  return Math.max(0, months);
}

export function findPreviousFitnessExpiry(token, registrationNumber) {
  const regKey = normalizeRegistrationKey(registrationNumber);
  if (!regKey) return "";
  let bestIso = "";
  let bestMs = -1;
  const tokens = new Set(listSavedTokens());
  for (const t of Object.keys(getMergedPublishedMap())) tokens.add(t);
  for (const other of tokens) {
    if (other === token) continue;
    const { values } = getCertificateForEdit(other);
    if (normalizeRegistrationKey(values["Registration Number"]) !== regKey) continue;
    const iso = toDateInputValue(values["Expiry Date"]);
    const date = parseFeeDate(iso);
    if (!date) continue;
    const ms = date.getTime();
    if (ms >= bestMs) {
      bestMs = ms;
      bestIso = iso;
    }
  }
  return bestIso;
}

export function formatFitnessRupees(n) {
  return `Rs ${Number(n).toLocaleString("en-PK")}`;
}

export function fitnessFeeRatesText(schedule = getFitnessFeeSchedule()) {
  const htv = schedule.HTV;
  const ltv = schedule.LTV;
  return `HTV ${formatFitnessRupees(htv.ownFee)} + ${htv.monthlyFine.toLocaleString("en-PK")}/month · LTV ${formatFitnessRupees(ltv.ownFee)} + ${ltv.monthlyFine.toLocaleString("en-PK")}/month`;
}

export function computeFitnessFee({
  kind,
  service,
  previousExpiry = "",
  issueDate = "",
  months,
} = {}) {
  const normalizedKind = normalizeVehicleKind(kind);
  const schedule = getFitnessFeeSchedule()[normalizedKind];
  if (!schedule) return null;
  const renewal = isFitnessRenewal(service);
  const autoMonths = renewal ? monthsOverdue(previousExpiry, issueDate) : 0;
  let usedMonths = autoMonths;
  if (renewal && months != null && months !== "") {
    const parsed = Math.floor(Number(months));
    if (Number.isFinite(parsed)) usedMonths = Math.max(0, parsed);
  }
  if (!renewal) usedMonths = 0;
  const fine = renewal ? usedMonths * schedule.monthlyFine : 0;
  return {
    kind: normalizedKind,
    renewal,
    ownFee: schedule.ownFee,
    monthlyFine: schedule.monthlyFine,
    months: usedMonths,
    autoMonths,
    fine,
    amount: schedule.ownFee + fine,
    previousExpiry: previousExpiry || "",
  };
}

export function fitnessFeeHint(fee) {
  if (!fee) return "";
  const rs = formatFitnessRupees;
  if (!fee.renewal) {
    return `${fee.kind} new fitness: ${rs(fee.ownFee)} own fee.`;
  }
  if (fee.months > 0) {
    const monthLabel = fee.months === 1 ? "month" : "months";
    return `${fee.kind} renewal: ${rs(fee.ownFee)} own fee + ${rs(fee.monthlyFine)} × ${fee.months} ${monthLabel} = ${rs(fee.amount)}.`;
  }
  if (fee.previousExpiry) {
    return `${fee.kind} renewal: ${rs(fee.ownFee)} own fee. No late months after previous expiry.`;
  }
  return `${fee.kind} renewal: ${rs(fee.ownFee)} own fee. Late fine is ${rs(fee.monthlyFine)} per month after previous expiry.`;
}

export function applyFitnessFee(values, token = "", monthsOverride) {
  if (!values) return values;
  const fee = computeFitnessFee({
    kind: values["Vehicle Kind"],
    service: values.Service || values["Certificate Type"],
    previousExpiry: findPreviousFitnessExpiry(token, values["Registration Number"]),
    issueDate: values["Issue Date"],
    months: monthsOverride,
  });
  if (!fee) return values;
  values.Amount = String(fee.amount);
  values["Amount In Words"] = amountToWords(fee.amount);
  values["Late Months"] = String(fee.months);
  return values;
}

/** Months implied by a saved amount, so reopening the editor does not drop the monthly fine. */
export function inferFitnessLateMonths(amount, kind, service) {
  const base = computeFitnessFee({ kind, service, months: 0 });
  if (!base) return null;
  const target = Math.round(Number(String(amount ?? "").replace(/,/g, "").trim()));
  if (!Number.isFinite(target)) return null;
  if (!base.renewal || base.monthlyFine <= 0) return target === base.ownFee ? 0 : null;
  const extra = target - base.ownFee;
  if (extra < 0) return null;
  if (extra === 0) return 0;
  const exact = extra / base.monthlyFine;
  if (Number.isInteger(exact)) return exact;
  return Math.max(1, Math.round(exact));
}

/** Keep Amount, words, and late months on this device so A4 print matches the calculator. */
export function patchStoredFitnessFee(token, fee) {
  const id = String(token ?? "").trim();
  if (!id || !fee) return;
  const stored = readStoredPayload(id);
  const published = findPublishedEntry(id)?.payload;
  const base = stored || (published ? { status: published.status, values: published.values } : null);
  if (!base?.values) return;
  const values = {
    ...base.values,
    Amount: String(fee.amount),
    "Amount In Words": amountToWords(fee.amount),
    "Late Months": String(fee.months),
  };
  localStorage.setItem(`${STORAGE_PREFIX}${id}`, JSON.stringify({ status: base.status || "Issued", values }));
}

/** Model year options for admin dropdown (newest first). */
export const VEHICLE_MODEL_OPTIONS = (() => {
  const years = [];
  for (let y = 2050; y >= 1970; y -= 1) years.push(String(y));
  return years;
})();

/** Vehicle fitness certificates are valid for six months from issue date. */
export const CERTIFICATE_VALIDITY_MONTHS = 6;

const DEFAULT_VALUES = {
  "Serial Number": "",
  "Certificate Number": "PES001VF00000236",
  "Tracking ID": "VF260921-0000885",
  "Applicant Name": "Fahad Jahanzaib Maqsood",
  "Father Name": "Maqsood Ahmad",
  "Registration Number": "Z 1931",
  "Chassis Number": "FD2JPB-10382",
  "Engine Number": "J08CB23642",
  "Vehicle Kind": "HTV",
  "Issue Date": "2026-09-21",
  "Expiry Date": "2027-03-21",
  Service: "Renewal",
  District: "Peshawar",
  "Application Status": "Certificate Ready - Available for Download",
  "Certificate Type": "RENEWAL",
  "Vehicle Model": "2012",
  "Registered Laden Weight": DEFAULT_LADEN_WEIGHT,
  "Seating Capacity": "3",
  "Vehicle Fuel Type": "PETROL",
  Amount: "1500",
  "Amount In Words": "ONE THOUSAND FIVE HUNDRED",
  "Late Months": "",
  "Renewal From": "",
  "Renewal To": "",
};

export const certificates = {
  [FOLLOW_TOKEN]: {
    status: "Issued",
    fields: ALL_FIELD_LABELS.map((label) => [label, DEFAULT_VALUES[label]]),
  },
};

const STORAGE_PREFIX = "dastak:cert:";
const SERIAL_COUNTER_KEY = "dastak:serial-counter";

function readStoredPayload(token) {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${token}`);
    if (raw) return JSON.parse(raw);
  } catch {
    /* ignore corrupt storage */
  }
  return null;
}

function readBuiltInPayload(token) {
  if (token !== FOLLOW_TOKEN) return null;
  return {
    status: certificates[FOLLOW_TOKEN].status,
    values: { ...DEFAULT_VALUES },
  };
}

export function publicSiteOrigin() {
  const configured = import.meta.env.VITE_PUBLIC_SITE_URL?.trim().replace(/\/$/, "");
  if (configured) return configured;
  if (typeof window !== "undefined") return window.location.origin;
  return "";
}

export function publicQrSlug(token) {
  const { values } = getCertificateForEdit(token);
  const tracking = String(values["Tracking ID"] ?? "").trim();
  return tracking || token;
}

export function followPathPublic(token = FOLLOW_TOKEN) {
  return `/vehiclefitness/${encodeURIComponent(publicQrSlug(token))}`;
}

/** Full public verify URL — used for Preview, Copy link, and QR (must match). */
export function followLinkPublic(origin = publicSiteOrigin(), token = FOLLOW_TOKEN) {
  const site = (origin || publicSiteOrigin()).replace(/\/$/, "");
  return `${site}${followPathPublic(token)}`;
}

/** @deprecated alias */
export function followLinkPublicShort(origin = publicSiteOrigin(), token = FOLLOW_TOKEN) {
  return followLinkPublic(origin, token);
}

export function resolveCertificateToken(slug) {
  const id = decodeURIComponent(String(slug ?? "").trim());
  if (!id) return null;
  if (readStoredPayload(id) || readBuiltInPayload(id)) return id;
  const published = findPublishedEntry(id);
  if (published) return published.token;
  for (const token of listSavedTokens()) {
    const { values } = getCertificateForEdit(token);
    if (String(values["Tracking ID"] ?? "").trim() === id) return token;
    if (certificateNumberMatches(values, id)) return token;
    if (String(values["Serial Number"] ?? "").trim() === id) return token;
  }
  return id;
}

function certificateFromTokenKey(token) {
  const stored = readStoredPayload(token);
  if (stored) return certificateFromStored(stored);
  if (token === FOLLOW_TOKEN) {
    return certificateFromStored(readBuiltInPayload(token));
  }
  const published = findPublishedEntry(token);
  if (published?.payload) return certificateFromStored(published.payload);
  return null;
}

export function defaultCertificate() {
  return {
    status: "Issued",
    values: { ...DEFAULT_VALUES },
  };
}

export { certNumberPrefix, certificateNumberForDistrict };

export function generateCertificateNumber(district = "") {
  for (let attempt = 0; attempt < 24; attempt++) {
    const seq = String(Math.floor(10_000_000 + Math.random() * 90_000_000));
    const number = `${certNumberPrefix(district)}${seq}`;
    if (!findTokenByField("Certificate Number", number)) return number;
  }
  return `${certNumberPrefix(district)}${String(Date.now()).slice(-8)}`;
}

export function generateTrackingId() {
  for (let attempt = 0; attempt < 24; attempt++) {
    const now = new Date();
    const yy = String(now.getFullYear()).slice(-2);
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    const seq = String(Math.floor(1_000_000 + Math.random() * 9_000_000));
    const id = `VF${yy}${mm}${dd}-${seq}`;
    if (!findTokenByField("Tracking ID", id)) return id;
  }
  return `VF${Date.now()}`;
}

function parseSerialNumberValue(value) {
  const digits = String(value ?? "")
    .trim()
    .replace(/\D/g, "");
  return digits ? parseInt(digits, 10) : 0;
}

function readStoredCounter() {
  try {
    return parseSerialNumberValue(localStorage.getItem(SERIAL_COUNTER_KEY));
  } catch {
    return 0;
  }
}

function writeStoredCounter(n) {
  try {
    localStorage.setItem(SERIAL_COUNTER_KEY, String(n));
  } catch {
    /* ignore quota */
  }
}

/** Serial only if it was saved (not the empty default merged into the form). */
function explicitSerialNumberForToken(token) {
  const stored = readStoredPayload(token);
  if (stored?.values && Object.prototype.hasOwnProperty.call(stored.values, "Serial Number")) {
    const v = String(stored.values["Serial Number"] ?? "").trim();
    if (v) return parseSerialNumberValue(v);
  }
  const published = findPublishedEntry(token);
  if (published?.payload?.values && "Serial Number" in published.payload.values) {
    const v = String(published.payload.values["Serial Number"] ?? "").trim();
    if (v) return parseSerialNumberValue(v);
  }
  return 0;
}

function maxExplicitSerialNumber(excludeToken = null) {
  let max = 0;
  const tokens = new Set(listSavedTokens());
  for (const token of Object.keys(getMergedPublishedMap())) tokens.add(token);
  for (const token of tokens) {
    if (excludeToken && token === excludeToken) continue;
    max = Math.max(max, explicitSerialNumberForToken(token));
  }
  return max;
}

function isSerialNumberInUse(n, excludeToken = null) {
  if (!Number.isFinite(n) || n < 1) return false;
  const tokens = new Set(listSavedTokens());
  for (const token of Object.keys(getMergedPublishedMap())) tokens.add(token);
  for (const token of tokens) {
    if (excludeToken && token === excludeToken) continue;
    if (explicitSerialNumberForToken(token) === n) return true;
  }
  return false;
}

/** Next unique serial: 1, 2, 3, … */
export function allocateSerialNumber(excludeToken = null) {
  const maxSaved = maxExplicitSerialNumber(excludeToken);
  const counter = readStoredCounter();
  let n = Math.max(maxSaved, counter) + 1;
  while (isSerialNumberInUse(n, excludeToken) && n < maxSaved + 100_000) n += 1;
  writeStoredCounter(n);
  return String(n);
}

export function ensureCertificateSerial(token, values) {
  const next = { ...values };
  let n = parseSerialNumberValue(next[SERIAL_NUMBER_LABEL]);
  if (n < 1) {
    const existing = explicitSerialNumberForToken(token);
    if (existing > 0) n = existing;
  }
  if (n < 1 || isSerialNumberInUse(n, token)) {
    next[SERIAL_NUMBER_LABEL] = allocateSerialNumber(token);
  } else {
    next[SERIAL_NUMBER_LABEL] = String(n);
    writeStoredCounter(Math.max(readStoredCounter(), n));
  }
  return next;
}

const NEW_CERT_EMPTY_FIELDS = [
  "Applicant Name",
  "Father Name",
  "District",
  "Registration Number",
  "Chassis Number",
  "Engine Number",
];

/** Fresh template for admin “New certificate” (unique cert # and tracking ID). */
export function newCertificateTemplate() {
  const values = {
    ...DEFAULT_VALUES,
    "Certificate Number": generateCertificateNumber(),
    "Tracking ID": generateTrackingId(),
  };
  NEW_CERT_EMPTY_FIELDS.forEach((label) => {
    values[label] = "";
  });
  const issue = todayIsoDate();
  values["Issue Date"] = issue;
  values["Expiry Date"] = expiryFromIssueDate(issue);
  values["Seating Capacity"] = DEFAULT_SEATING_CAPACITY;
  applyFitnessFee(values);
  return {
    status: "Issued",
    values,
  };
}

function normalizeRegistrationKey(value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[\s.\-_/]/g, "");
}

/** Another saved/published cert with the same registration (excluding current token). */
export function findDuplicateRegistration(token, registrationNumber) {
  const regKey = normalizeRegistrationKey(registrationNumber);
  if (!regKey) return null;
  const tokens = new Set(listSavedTokens());
  for (const t of Object.keys(getMergedPublishedMap())) tokens.add(t);
  for (const other of tokens) {
    if (other === token) continue;
    const { values } = getCertificateForEdit(other);
    if (normalizeRegistrationKey(values["Registration Number"]) === regKey) {
      return { token: other, registrationNumber: values["Registration Number"] };
    }
  }
  return null;
}

const RENEWAL_COPY_LABELS = [
  "Applicant Name",
  "Father Name",
  "District",
  "Registration Number",
  "Chassis Number",
  "Engine Number",
  "Vehicle Kind",
  "Service",
  "Certificate Type",
  "Vehicle Model",
  "Registered Laden Weight",
  "Seating Capacity",
  "Vehicle Fuel Type",
  "Application Status",
];

/** New tracking ID + dates; copy vehicle/applicant from an existing certificate. */
export function renewCertificateTemplateFrom(sourceToken) {
  const source = getCertificateForEdit(sourceToken);
  const fresh = newCertificateTemplate();
  for (const label of RENEWAL_COPY_LABELS) {
    if (source.values[label]) fresh.values[label] = source.values[label];
  }
  fresh.values.Service = "Renewal";
  fresh.values["Certificate Type"] = "RENEWAL";
  applyFitnessFee(fresh.values);
  fresh.status = "Issued";
  return fresh;
}

export function certificateFromStored(stored) {
  const merged = { ...DEFAULT_VALUES, ...(stored.values || {}) };
  return {
    status: stored.status || "Issued",
    fields: ALL_FIELD_LABELS.map((label) => [label, merged[label] ?? ""]),
  };
}

function certificateFromUrlHash(slug) {
  const payload = decodeCertificateUrlHash();
  if (!payload || !certificatePayloadMatchesSlug(payload, slug)) return null;
  return certificateFromStored({ status: payload.status, values: payload.values });
}

function certificateFromPublicTokenKey(token) {
  const builtIn = readBuiltInPayload(token);
  if (builtIn) return certificateFromStored(builtIn);
  const published = findPublishedEntryPublic(token);
  if (published?.payload) return certificateFromStored(published.payload);
  const overlay = findPublishedEntry(token);
  if (overlay?.payload) return certificateFromStored(overlay.payload);
  const stored = readStoredPayload(token);
  if (stored) return certificateFromStored(stored);
  return null;
}

function publicSlugVariants(slug) {
  const raw = String(slug ?? "").trim();
  if (!raw) return [];
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    decoded = raw;
  }
  const normalized = decoded.replace(/\u2212/g, "-").replace(/\s+/g, "");
  return [...new Set([raw, decoded, normalized].filter(Boolean))];
}

export function resolvePublicCertificateToken(slug) {
  for (const id of publicSlugVariants(slug)) {
    if (readBuiltInPayload(id)) return id;
    const published = findPublishedEntryPublic(id);
    if (published) return published.token;
    if (readStoredPayload(id)) return id;
    for (const token of listSavedTokens()) {
      const { values } = getCertificateForEdit(token);
      if (String(values["Tracking ID"] ?? "").trim() === id) return token;
      if (certificateNumberMatches(values, id)) return token;
    }
  }
  const last = publicSlugVariants(slug).pop();
  return last ?? null;
}

/** Verify / QR — published bundle, static files, then saved cert on this device. */
export function getPublicCertificate(tokenOrSlug) {
  if (!tokenOrSlug) return null;
  const fromHash = certificateFromUrlHash(tokenOrSlug);
  if (fromHash) return fromHash;

  if (typeof window !== "undefined") {
    const queryToken = new URLSearchParams(window.location.search).get("t")?.trim();
    if (queryToken) {
      const fromQuery = certificateFromPublicTokenKey(queryToken);
      if (fromQuery) return fromQuery;
    }
  }

  for (const variant of publicSlugVariants(tokenOrSlug)) {
    const resolved = resolvePublicCertificateToken(variant) || variant;
    const cert =
      certificateFromPublicTokenKey(resolved) || certificateFromPublicTokenKey(variant);
    if (cert) return cert;
  }
  return null;
}

export function getCertificate(tokenOrSlug) {
  if (!tokenOrSlug) return null;
  const fromHash = certificateFromUrlHash(tokenOrSlug);
  if (fromHash) return fromHash;

  if (typeof window !== "undefined") {
    const queryToken = new URLSearchParams(window.location.search).get("t")?.trim();
    if (queryToken) {
      const fromQuery = certificateFromTokenKey(queryToken);
      if (fromQuery) return fromQuery;
    }
  }

  const resolved = resolveCertificateToken(tokenOrSlug) || tokenOrSlug;
  return certificateFromTokenKey(resolved) || certificateFromTokenKey(tokenOrSlug);
}

export async function saveCertificate(token, { status, values: rawValues }) {
  const values = applyUppercaseVehicleIdFields(ensureCertificateSerial(token, rawValues));
  localStorage.setItem(
    `${STORAGE_PREFIX}${token}`,
    JSON.stringify({ status, values })
  );
  const bundle = buildFullPublishBundle(() =>
    listSavedTokens().map((t) => {
      const { status, values } = getCertificateForEdit(t);
      return { token: t, payload: { status, values } };
    })
  );
  const upsertResult = await upsertPublishedCertificate(token, { status, values });
  const syncResult = upsertResult?.ok
    ? upsertResult
    : await syncPublishedCertificates(bundle);
  const publishedOk = Boolean(upsertResult?.ok || syncResult?.ok);
  const publishVia = upsertResult?.ok ? upsertResult.reason : syncResult?.reason;
  return {
    saved: true,
    publishedOnline: publishedOk,
    publishVia,
    syncResult,
    upsertResult,
  };
}

export async function deleteCertificate(token) {
  const id = String(token ?? "").trim();
  if (!id) return { ok: false, reason: "bad-token" };

  localStorage.removeItem(`${STORAGE_PREFIX}${id}`);

  if (id === FOLLOW_TOKEN) {
    return { ok: true, local: true, remote: false, reason: "default-reset" };
  }

  removePublishedCertificate(id);
  const remote = await deletePublishedCertificate(id);
  return {
    ok: true,
    local: true,
    remote: remote.ok,
    reason: remote.reason,
  };
}

export function listSavedTokens() {
  const tokens = new Set([FOLLOW_TOKEN]);
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key?.startsWith(STORAGE_PREFIX)) {
      tokens.add(key.slice(STORAGE_PREFIX.length));
    }
  }
  return [...tokens];
}

export function findTokenByField(label, value) {
  const needle = String(value ?? "").trim();
  if (!needle) return null;
  for (const token of listSavedTokens()) {
    const { values } = getCertificateForEdit(token);
    if (label === "Certificate Number" ? certificateNumberMatches(values, needle) : String(values[label] ?? "").trim() === needle) return token;
  }
  for (const [token, payload] of Object.entries(getMergedPublishedMap())) {
    const values = payload?.values || {};
    if (label === "Certificate Number" ? certificateNumberMatches(values, needle) : String(values[label] ?? "").trim() === needle) return token;
  }
  return null;
}

export function isCertificateSaved(token) {
  return localStorage.getItem(`${STORAGE_PREFIX}${token}`) != null;
}

/** Local save that is only the built-in demo certificate (hide from registry). */
export function isDefaultDemoLocalSave(token) {
  if (token === FOLLOW_TOKEN) return true;
  if (!isCertificateSaved(token)) return false;
  const { values } = getCertificateForEdit(token);
  return (
    String(values["Tracking ID"] ?? "").trim() === DEFAULT_VALUES["Tracking ID"] &&
    String(values["Certificate Number"] ?? "").trim() === DEFAULT_VALUES["Certificate Number"] &&
    String(values["Applicant Name"] ?? "").trim() === DEFAULT_VALUES["Applicant Name"]
  );
}

export function generateLinkId() {
  const part = Math.random().toString(36).slice(2, 10);
  return `VF${Date.now().toString(36).slice(-4)}${part}`.slice(0, 16);
}

export function getCertificateSummary(token) {
  const data = getCertificateForEdit(token);
  return {
    token,
    status: data.status,
    applicant: data.values["Applicant Name"] || "—",
    certificateNumber: data.values["Certificate Number"] || "—",
    saved: isCertificateSaved(token),
  };
}

export function getCertificateForEdit(token) {
  const cert = getCertificate(token);
  if (cert) {
    const values = Object.fromEntries(cert.fields);
    if (!String(values["Seating Capacity"] ?? "").trim()) {
      values["Seating Capacity"] = DEFAULT_SEATING_CAPACITY;
    }
    return {
      status: cert.status,
      values,
    };
  }
  return defaultCertificate();
}

export const LADEN_WEIGHT_CUSTOM_FIELD = "Registered Laden Weight custom";

export function readLadenWeightFromForm(form) {
  const select = form.querySelector(`[name="${cssEscape("Registered Laden Weight")}"]`);
  if (!select) {
    return form.querySelector(`[name="${cssEscape(LADEN_WEIGHT_CUSTOM_FIELD)}"]`)?.value?.trim() ?? "";
  }
  const picked = select.value?.trim() ?? "";
  if (picked === LADEN_WEIGHT_CUSTOM_VALUE) {
    return form.querySelector(`[name="${cssEscape(LADEN_WEIGHT_CUSTOM_FIELD)}"]`)?.value?.trim() ?? "";
  }
  return picked;
}

export function applyLadenWeightToForm(form, rawValue) {
  const value = String(rawValue ?? "").trim();
  const select = form.querySelector(`[name="${cssEscape("Registered Laden Weight")}"]`);
  const customInput = form.querySelector(`[name="${cssEscape(LADEN_WEIGHT_CUSTOM_FIELD)}"]`);
  if (!select) {
    if (customInput) customInput.value = value;
    return;
  }
  const isPreset = REGISTERED_LADEN_WEIGHT_OPTIONS.includes(value);
  if (isPreset) {
    select.value = value;
    if (customInput) customInput.value = "";
  } else if (value) {
    select.value = LADEN_WEIGHT_CUSTOM_VALUE;
    if (customInput) customInput.value = value;
  } else {
    select.value = DEFAULT_LADEN_WEIGHT;
    if (customInput) customInput.value = "";
  }
}

/** Stored and printed in uppercase (registration, chassis, engine). */
export const UPPERCASE_VEHICLE_ID_FIELDS = [
  "Registration Number",
  "Chassis Number",
  "Engine Number",
];

export function applyUppercaseVehicleIdFields(values) {
  for (const label of UPPERCASE_VEHICLE_ID_FIELDS) {
    const raw = values[label];
    if (raw == null || raw === "") continue;
    values[label] = String(raw).trim().toUpperCase();
  }
  return values;
}

export function readFormValues(form) {
  const status = form.querySelector('[name="status"]')?.value?.trim() || "Issued";
  const values = {};
  ALL_FIELD_LABELS.forEach((label) => {
    if (label === "Registered Laden Weight") return;
    const input = form.querySelector(`[name="${cssEscape(label)}"]`);
    values[label] = input?.value?.trim() ?? "";
  });
  values["Registered Laden Weight"] = readLadenWeightFromForm(form);
  applyCertificateValidity(values);
  applyUppercaseVehicleIdFields(values);
  const token = form.querySelector('[name="linkToken"]')?.value?.trim() || "";
  const monthsOverride = form.querySelector("[data-fitness-late-months]")?.value;
  applyFitnessFee(values, token, monthsOverride);
  return { status, values };
}

export function fillForm(form, { status, values }) {
  const statusEl = form.querySelector('[name="status"]');
  if (statusEl) statusEl.value = status ?? "Issued";
  ALL_FIELD_LABELS.forEach((label) => {
    if (label === "Registered Laden Weight") return;
    const input = form.querySelector(`[name="${cssEscape(label)}"]`);
    if (!input) return;
    let raw = values?.[label] ?? "";
    if (UPPERCASE_VEHICLE_ID_FIELDS.includes(label) && raw) {
      raw = String(raw).trim().toUpperCase();
    }
    input.value = DATE_FIELD_LABELS.includes(label) ? toDateInputValue(raw) : raw;
  });
  applyLadenWeightToForm(form, values?.["Registered Laden Weight"] ?? "");
}

const PRINT_MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

/** Normalize stored date strings for HTML date inputs (YYYY-MM-DD). */
export function toDateInputValue(value) {
  if (!value) return "";
  const trimmed = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const dmy = trimmed.match(/^(\d{2})-([A-Z]{3})-(\d{2})$/);
  if (dmy) {
    const monthIdx = PRINT_MONTHS.indexOf(dmy[2]);
    if (monthIdx >= 0) {
      const year = 2000 + Number(dmy[3]);
      return `${year}-${String(monthIdx + 1).padStart(2, "0")}-${dmy[1]}`;
    }
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return "";
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, "0");
  const d = String(parsed.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function todayIsoDate() {
  return toDateInputValue(new Date().toISOString().slice(0, 10));
}

/** Expiry date = issue date + service duration (1 year for Fitness + Verification, otherwise 6 months). */
export function expiryFromIssueDate(issueValue, service = "") {
  const iso = toDateInputValue(issueValue);
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  if (isFitnessVerification(service)) date.setFullYear(date.getFullYear() + 1);
  else date.setMonth(date.getMonth() + CERTIFICATE_VALIDITY_MONTHS);
  const yy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

export function applyCertificateValidity(values) {
  if (!values || !values["Issue Date"]) return values;
  const expiry = expiryFromIssueDate(values["Issue Date"], values.Service || values["Certificate Type"] || "");
  values["Expiry Date"] = expiry;
  values["Renewal From"] = values["Issue Date"];
  values["Renewal To"] = expiry;
  return values;
}

export function formatPrintDate(value) {
  if (!value) return "—";
  if (/^\d{2}-[A-Z]{3}-\d{2}$/.test(value)) return value;
  const iso = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) {
    const day = iso[3];
    const month = PRINT_MONTHS[Number(iso[2]) - 1] || "JAN";
    const year = iso[1].slice(-2);
    return `${day}-${month}-${year}`;
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  const day = String(parsed.getDate()).padStart(2, "0");
  const month = PRINT_MONTHS[parsed.getMonth()];
  const year = String(parsed.getFullYear()).slice(-2);
  return `${day}-${month}-${year}`;
}

export function printPath(token) {
  return `/vehiclefitness/${token}/print`;
}

/** Split amount words before HUNDRED for A4 print (FIVE stays on line 1). */
export function formatAmountPrintLines(amount, amountWords) {
  const num = String(amount ?? "").trim();
  const words = String(amountWords ?? "")
    .replace(/\s+ONLY\s*$/i, "")
    .trim();
  if (num && words) {
    const split = words.match(/^(.+?\bFIVE)\s+(HUNDRED)\s*$/i);
    if (split) {
      return { line1: `${num} (${split[1]}`, line2: split[2] };
    }
    return { line1: `${num} (${words})`, line2: null };
  }
  const fallback = num || words || "—";
  return { line1: fallback, line2: null };
}

export function getPrintData(token, origin = publicSiteOrigin()) {
  const { values } = getCertificateForEdit(token);
  const v = (key) => values[key] || "";
  const district = v("District") || "Peshawar";
  applyCertificateValidity(values);
  values["Certificate Number"] = certificateNumberForDistrict(values["Certificate Number"], values.District);
  const renewalFrom = formatPrintDate(v("Renewal From") || v("Issue Date"));
  const renewalTo = formatPrintDate(v("Renewal To") || v("Expiry Date"));
  let amount = v("Amount");
  let amountWords = v("Amount In Words");
  const lateMonths = Number(v("Late Months"));
  if (Number.isFinite(lateMonths) && lateMonths > 0) {
    const liveFee = computeFitnessFee({
      kind: values["Vehicle Kind"],
      service: values.Service || values["Certificate Type"],
      months: lateMonths,
    });
    if (liveFee) {
      amount = String(liveFee.amount);
      amountWords = amountToWords(liveFee.amount);
    }
  }
  const amountPrint = formatAmountPrintLines(amount, amountWords);
  const amountLine =
    amountPrint.line2 != null
      ? `${amountPrint.line1} ${amountPrint.line2})`
      : amountPrint.line1;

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
    amountWords: amountLine,
    amountPrintLine1: amountPrint.line1,
    amountPrintLine2: amountPrint.line2,
    district,
    districtOffice: district,
    printedDate: formatPrintDate(v("Issue Date")),
    previewUrl: followLinkPublic(origin, token),
    previewPath: followPathPublic(token),
  };
}

export function cssEscape(value) {
  return CSS.escape(value);
}

function parseTimestampMs(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return 0;
  const normalized = /^\d{4}-\d{2}-\d{2} /.test(raw) ? `${raw.replace(" ", "T")}Z` : raw;
  const t = new Date(normalized).getTime();
  return Number.isNaN(t) ? 0 : t;
}

/** Last-saved / D1 updated_at — newly generated certificates rank first. */
export function parseUpdatedAtTime(item) {
  return parseTimestampMs(item?.updatedAt);
}

export function preferNewerUpdatedAt(a, b) {
  return parseTimestampMs(a) >= parseTimestampMs(b) ? a || b || "" : b || a || "";
}

/** Issue date (then tracking-ID date) when no save timestamp is present. */
export function parseCertListSortTime(item) {
  const issue = String(item.issueDate ?? "").trim();
  if (issue) {
    const iso = /^\d{4}-\d{2}-\d{2}$/.test(issue) ? `${issue}T12:00:00` : issue;
    const t = new Date(iso).getTime();
    if (!Number.isNaN(t)) return t;
  }
  const tracking = String(item.trackingId ?? "").trim();
  const m = tracking.match(/VF(\d{2})(\d{2})(\d{2})/i);
  if (m) {
    const yy = 2000 + Number(m[1]);
    const mm = Number(m[2]) - 1;
    const dd = Number(m[3]);
    const t = new Date(yy, mm, dd).getTime();
    if (!Number.isNaN(t)) return t;
  }
  return 0;
}

/** Admin save validation — shown with * on labels. */
export const ADMIN_REQUIRED_FIELD_LABELS = [
  "Applicant Name",
  "Registration Number",
  "Certificate Number",
  "Tracking ID",
  "Issue Date",
];

export function validateAdminRequiredFields(values) {
  const missing = ADMIN_REQUIRED_FIELD_LABELS.filter((label) => !String(values[label] ?? "").trim());
  return { ok: missing.length === 0, missing };
}

export function compareCertsNewestFirst(a, b) {
  const byUpdated = parseUpdatedAtTime(b) - parseUpdatedAtTime(a);
  if (byUpdated !== 0) return byUpdated;
  const byDate = parseCertListSortTime(b) - parseCertListSortTime(a);
  if (byDate !== 0) return byDate;
  return String(b.trackingId ?? b.token ?? "").localeCompare(String(a.trackingId ?? a.token ?? ""));
}

export function formatCertListDate(iso) {
  const raw = String(iso ?? "").trim();
  if (!raw) return "";
  const normalized = toDateInputValue(raw) || raw;
  const d = /^\d{4}-\d{2}-\d{2}$/.test(normalized)
    ? new Date(`${normalized}T12:00:00`)
    : new Date(normalized);
  if (Number.isNaN(d.getTime())) return raw;
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

export function followPath(token = FOLLOW_TOKEN) {
  return `/vehiclefitness/${token}`;
}

export function followLink(origin = window.location.origin, token = FOLLOW_TOKEN) {
  return `${origin}${followPath(token)}`;
}

registerBuiltInCertificates(
  Object.fromEntries(
    Object.entries(certificates).map(([token, cert]) => [
      token,
      { status: cert.status, values: Object.fromEntries(cert.fields) },
    ])
  )
);
