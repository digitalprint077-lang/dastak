export const ECITIZEN_HOME = "https://ecitizen.kp.gov.pk/";

export const LICENSE_TYPES = [
  { value: "arms_license", label: "Arms License" },
  { value: "arms_business_license", label: "Arms Business License" },
  { value: "drlv_license", label: "Driving License" },
  { value: "routepermits", label: "Route Permit" },
  { value: "ptarenewal", label: "PTA Renewal" },
  { value: "rtapermits", label: "RTA Permit" },
  { value: "wildlife_license", label: "WildLife License" },
  { value: "bslv_license", label: "Bus Stand License" },
  { value: "firms", label: "Firms Registration License" },
  { value: "vehicle_fitness", label: "Vehicle Fitness Certificate" },
] as const;

export function publicCertPath(token: string) {
  return `/vehiclefitness/${encodeURIComponent(token)}`;
}

export function publicCertPrintPath(token: string) {
  return `/vehiclefitness/${encodeURIComponent(token)}/print`;
}

export function publicPermitPath(token: string) {
  return `/routepermits/${encodeURIComponent(token)}`;
}

export function publicPermitPrintPath(token: string) {
  return `/routepermits/${encodeURIComponent(token)}/print`;
}

export function publicRtaPath(token: string) {
  return `/rtapermits/${encodeURIComponent(token)}`;
}

export function publicRtaPrintPath(token: string) {
  return `/rtapermits/${encodeURIComponent(token)}/print`;
}

export function publicRenewalPath(token: string) {
  return `/ptarenewal/${encodeURIComponent(token)}`;
}

export function publicRenewalPrintPath(token: string) {
  return `/ptarenewal/${encodeURIComponent(token)}/print`;
}

export function publicArmsPath(token: string) {
  return `/armslicense/${encodeURIComponent(token)}`;
}

export function isValidCnic(value: string) {
  return /^\d{13}$/.test(String(value).replace(/\D/g, ""));
}

export function normalizeCnic(value: string) {
  return String(value).replace(/\D/g, "");
}

export type AppRoute =
  | { name: "home" }
  | { name: "site-disabled" }
  | { name: "records-disabled" }
  | { name: "cert"; token: string; print?: boolean }
  | { name: "permit"; token: string; print?: boolean }
  | { name: "rta"; token: string; print?: boolean }
  | { name: "renewal"; token: string; print?: boolean }
  | { name: "arms"; token: string }
  | { name: "admin-login" }
  | { name: "admin"; view: string; token?: string; create?: boolean }
  | { name: "not-found" };

export function parsePath(pathname: string, search = ""): AppRoute {
  const path = pathname.replace(/\/$/, "") || "/";
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);

  if (path === "/records-off") return { name: "records-disabled" };
  if (path === "/admin") return { name: "admin-login" };
  if (path === "/admin/dashboard" || path === "/edit") {
    const view = params.get("view")?.trim() || "overview";
    const token = params.get("token")?.trim() || undefined;
    const create = params.get("create") === "1";
    return { name: "admin", view, token, create };
  }

  let m = path.match(/^\/vehiclefitness\/([^/]+)(\/print)?$/i);
  if (m) return { name: "cert", token: decodeURIComponent(m[1]), print: Boolean(m[2]) };

  m = path.match(/^\/routepermits\/([^/]+)(\/print)?$/i);
  if (m) return { name: "permit", token: decodeURIComponent(m[1]), print: Boolean(m[2]) };

  m = path.match(/^\/rtapermits\/([^/]+)(\/print)?$/i);
  if (m) return { name: "rta", token: decodeURIComponent(m[1]), print: Boolean(m[2]) };

  m = path.match(/^\/ptarenewal\/([^/]+)(\/print)?$/i);
  if (m) return { name: "renewal", token: decodeURIComponent(m[1]), print: Boolean(m[2]) };

  m = path.match(/^\/armslicense\/([^/]+)$/i);
  if (m) return { name: "arms", token: decodeURIComponent(m[1]) };

  if (path === "/" || path === "") return { name: "home" };
  return { name: "not-found" };
}
