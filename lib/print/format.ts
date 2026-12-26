const LONG_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const PRINT_MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

function isoParts(value: string) {
  const iso = String(value ?? "").trim();
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return { y: Number(m[1]), mo: Number(m[2]), d: Number(m[3]) };
  const dmy = iso.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
  if (dmy) return { d: Number(dmy[1]), mo: Number(dmy[2]), y: Number(dmy[3]) };
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  return { y: parsed.getFullYear(), mo: parsed.getMonth() + 1, d: parsed.getDate() };
}

export function dash(value: unknown) {
  const v = String(value ?? "").trim();
  return v || "—";
}

export function formatPermitDmy(value: string) {
  const p = isoParts(value);
  if (!p) return String(value ?? "").trim();
  return `${String(p.d).padStart(2, "0")}-${String(p.mo).padStart(2, "0")}-${p.y}`;
}

export function formatPermitLongDate(value: string) {
  const p = isoParts(value);
  if (!p) return String(value ?? "").trim();
  return `${p.d} ${LONG_MONTHS[p.mo - 1] || ""} ${p.y}`.replace(/\s+/g, " ").trim();
}

export function formatPermitRoute(value: string) {
  const text = String(value ?? "").trim();
  if (!text) return "";
  if (/\(\s*divisions?\s*\)/i.test(text)) return text;
  return `${text} - (Divisions)`;
}

/** Cert A4 dates like 16-DEC-25 */
export function formatPrintDate(value: string) {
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

export function formatAmountPrintLines(amount: string, amountWords: string) {
  const num = String(amount ?? "").trim();
  const words = String(amountWords ?? "")
    .replace(/\s+ONLY\s*$/i, "")
    .trim();
  if (num && words) {
    const split = words.match(/^(.+?\bFIVE)\s+(HUNDRED)\s*$/i);
    if (split) {
      return { line1: `${num} (${split[1]}`, line2: split[2] };
    }
    return { line1: `${num} (${words})`, line2: null as string | null };
  }
  const fallback = num || words || "—";
  return { line1: fallback, line2: null as string | null };
}
