const FITNESS_FEE_STORAGE_KEY = "dastak:fitness-fees";

export const DEFAULT_FITNESS_FEE = {
  HTV: { ownFee: 2000, monthlyFine: 600 },
  LTV: { ownFee: 1500, monthlyFine: 400 },
};

function parseFeeAmount(value: unknown, fallback: number) {
  const n = Math.round(Number(String(value ?? "").replace(/,/g, "").trim()));
  if (!Number.isFinite(n) || n < 0) return fallback;
  return n;
}

function cloneFeeSchedule(source: any = DEFAULT_FITNESS_FEE) {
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

export function saveFitnessFeeSchedule(schedule: any) {
  const next = cloneFeeSchedule(schedule);
  localStorage.setItem(FITNESS_FEE_STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function resetFitnessFeeSchedule() {
  localStorage.removeItem(FITNESS_FEE_STORAGE_KEY);
  return cloneFeeSchedule();
}

export function normalizeVehicleKind(value: string) {
  const v = String(value ?? "").trim().toUpperCase();
  if (v === "HTV" || v === "LTV") return v;
  if (/\bHTV\b|HEAVY/.test(v)) return "HTV";
  if (/\bLTV\b|LIGHT/.test(v)) return "LTV";
  return v;
}

export function normalizeServiceType(value: string) {
  const v = String(value ?? "").trim();
  if (!v) return "Renewal";
  if (/fitness\s*\+\s*verification/i.test(v)) return "New Fitness + Verification";
  if (/^new\s*fitness$/i.test(v)) return "New Fitness";
  if (/renewal/i.test(v)) return "Renewal";
  return v;
}

export function serviceToCertificateType(service: string) {
  const normalized = normalizeServiceType(service);
  if (normalized === "New Fitness + Verification") return "NEW FITNESS + VERIFICATION";
  if (normalized === "New Fitness") return "NEW FITNESS";
  return "RENEWAL";
}

export function isFitnessRenewal(serviceOrType: string) {
  return normalizeServiceType(serviceOrType) === "Renewal" || /renewal/i.test(String(serviceOrType || ""));
}

export function isFitnessVerification(serviceOrType: string) {
  return normalizeServiceType(serviceOrType) === "New Fitness + Verification";
}

export function formatFitnessRupees(n: number) {
  return `Rs ${Number(n).toLocaleString("en-PK")}`;
}

export function computeFitnessFee({
  kind,
  service,
  months,
  customFee,
}: {
  kind?: string;
  service?: string;
  months?: string | number;
  customFee?: string | number | null;
} = {}) {
  const normalizedKind = normalizeVehicleKind(kind || "");
  const schedule = getFitnessFeeSchedule()[normalizedKind as "HTV" | "LTV"];
  if (!schedule) return null;
  const renewal = isFitnessRenewal(service || "");
  const verification = isFitnessVerification(service || "");
  let usedMonths = 0;
  if (renewal && months != null && months !== "") {
    const parsed = Math.floor(Number(months));
    if (Number.isFinite(parsed)) usedMonths = Math.max(0, parsed);
  }
  if (!renewal) usedMonths = 0;
  const fine = renewal ? usedMonths * schedule.monthlyFine : 0;
  const custom = verification && customFee != null && String(customFee).trim() !== ""
    ? parseFeeAmount(customFee, schedule.ownFee)
    : null;
  const ownFee = custom ?? schedule.ownFee;
  return {
    kind: normalizedKind,
    renewal,
    verification,
    ownFee,
    monthlyFine: schedule.monthlyFine,
    months: usedMonths,
    fine,
    amount: ownFee + fine,
  };
}

const ONES = [
  "",
  "ONE",
  "TWO",
  "THREE",
  "FOUR",
  "FIVE",
  "SIX",
  "SEVEN",
  "EIGHT",
  "NINE",
  "TEN",
  "ELEVEN",
  "TWELVE",
  "THIRTEEN",
  "FOURTEEN",
  "FIFTEEN",
  "SIXTEEN",
  "SEVENTEEN",
  "EIGHTEEN",
  "NINETEEN",
];
const TENS = ["", "", "TWENTY", "THIRTY", "FORTY", "FIFTY", "SIXTY", "SEVENTY", "EIGHTY", "NINETY"];

function under100(n: number) {
  if (n < 20) return ONES[n];
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  return ones ? `${TENS[tens]} ${ONES[ones]}` : TENS[tens];
}

function under1000(n: number) {
  if (n < 100) return under100(n);
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  const head = `${ONES[hundreds]} HUNDRED`;
  return rest ? `${head} ${under100(rest)}` : head;
}

function integerToWords(n: number) {
  if (n === 0) return "ZERO";
  const parts = [];
  let rem = n;
  const crore = Math.floor(rem / 10000000);
  rem %= 10000000;
  const lakh = Math.floor(rem / 100000);
  rem %= 100000;
  const thousand = Math.floor(rem / 1000);
  rem %= 1000;
  if (crore) parts.push(`${under1000(crore)} CRORE`);
  if (lakh) parts.push(`${under1000(lakh)} LAKH`);
  if (thousand) parts.push(`${under1000(thousand)} THOUSAND`);
  if (rem) parts.push(under1000(rem));
  return parts.join(" ");
}

export function amountToWords(amount: string | number) {
  const raw = String(amount ?? "").trim();
  if (!raw) return "";
  const digits = raw.replace(/,/g, "").match(/^\d+(?:\.\d+)?/);
  if (!digits) return "";
  const n = Math.floor(Number(digits[0]));
  if (!Number.isFinite(n) || n < 0) return "";
  return integerToWords(n);
}

/** Drop a trailing ONLY from stored amount words. */
export function stripAmountOnly(words: string) {
  return String(words || "")
    .replace(/\s+ONLY\s*$/i, "")
    .trim();
}
