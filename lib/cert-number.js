const AUTO_CERT_NUMBER = /^(?:PES001|NOW020|MRD001)VF(\d{8})$/i;

/** District office prefix used on Form-I certificate numbers. */
export function certNumberPrefix(district) {
  const name = String(district || "").trim().toLowerCase();
  if (name === "nowshera") return "NOW020VF";
  if (name === "mardan") return "MRD001VF";
  return "PES001VF";
}

/** PES001VF / NOW020VF / MRD001VF + 8 digits. */
export function generateCertNumber(district = "") {
  const seq = String(Math.floor(10_000_000 + Math.random() * 90_000_000));
  return `${certNumberPrefix(district)}${seq}`;
}

/** Keep an auto-generated serial and swap only the district prefix. */
export function certificateNumberForDistrict(number, district) {
  const raw = String(number || "").trim().toUpperCase();
  const prefix = certNumberPrefix(district);
  const match = raw.match(AUTO_CERT_NUMBER);
  if (match) return `${prefix}${match[1]}`;
  if (!raw) return generateCertNumber(district);
  return String(number || "").trim();
}

/** Match a stored number or the district-prefixed number shown on Form-I. */
export function certificateNumberMatches(values, query) {
  const id = String(query || "").trim().toUpperCase();
  if (!id || !values) return false;
  const stored = String(values["Certificate Number"] ?? "").trim();
  if (stored.toUpperCase() === id) return true;
  const shown = certificateNumberForDistrict(stored, values.District || "");
  return String(shown || "").trim().toUpperCase() === id;
}
