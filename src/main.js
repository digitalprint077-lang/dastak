import "./style.css";
import "./print-a4.css";
import "./permit-print.css";
import { hideAppLoader, showAppLoader } from "./loader.js";
import { bindFormMenus } from "./form-menu.js";
import { showSaveProgress, showAdminProgress, hideSaveProgress, setSaveFormBusy } from "./save-progress.js";
import { applyTheme, syncThemeToggleUI, themeToggleButton, toggleTheme } from "./theme.js";
import {
  isAdminLoggedIn,
  loginAdmin,
  adminPasswordMatches,
  requestLoginLocation,
  logoutAdmin,
  requireAdmin,
  startAdminIdleGuard,
  stopAdminIdleGuard,
  consumeIdleLogoutNotice,
  markIdleLogout,
  changeAdminPassword,
  resetAdminPassword,
  hasCustomAdminPassword,
  MIN_ADMIN_PASSWORD_LENGTH,
  getAdminSyncKey,
} from "./admin.js";
import { deleteLoginLocation, fetchLoginLocations, saveLoginLocation } from "./login-locations.js";
import { deleteScanEvent, fetchScanEvents, reportQrScan, scanKindLabel } from "./scan-events.js";
import {
  isRecordsDisabledCached,
  isSiteDisabledCached,
  refreshSiteStatus,
  renderRecordsDisabledPage,
  renderSiteDisabledPage,
  setRecordsDisabled,
  setSiteDisabled,
} from "./site-status.js";
import {
  FIELD_LABELS,
  FOLLOW_TOKEN,
  defaultCertificate,
  deleteCertificate,
  fillForm,
  followLinkPublic,
  followPath,
  followPathPublic,
  publicSiteOrigin,
  generateLinkId,
  newCertificateTemplate,
  getCertificate,
  getPublicCertificate,
  getCertificateForEdit,
  getCertificateSummary,
  findTokenByField,
  listSavedTokens,
  isCertificateSaved,
  isDefaultDemoLocalSave,
  findDeployedPublishedEntry,
  findPublishedEntry,
  findPublishedEntryPublic,
  isPublishedSuppressed,
  ensurePublishedLoaded,
  refreshPublishedCertificates,
  resetPublishedLoadCache,
  hydrateCertificateFromApi,
  hydratePublicCertificate,
  waitForCertificateLive,
  resolvePublicCertificateToken,
  findDuplicateRegistration,
  renewCertificateTemplateFrom,
  printPath,
  readFormValues,
  UPPERCASE_VEHICLE_ID_FIELDS,
  saveCertificate,
  DATE_FIELD_LABELS,
  toDateInputValue,
  CERTIFICATE_STATUS_OPTIONS,
  APPLICATION_STATUS_OPTIONS,
  DISTRICT_OPTIONS,
  FUEL_TYPE_OPTIONS,
  SEATING_CAPACITY_OPTIONS,
  DEFAULT_SEATING_CAPACITY,
  VEHICLE_MODEL_OPTIONS,
  REGISTERED_LADEN_WEIGHT_OPTIONS,
  LADEN_WEIGHT_CUSTOM_VALUE,
  LADEN_WEIGHT_CUSTOM_FIELD,
  SERVICE_TYPE_OPTIONS,
  CERTIFICATE_TYPE_OPTIONS,
  VEHICLE_KIND_OPTIONS,
  normalizeServiceType,
  normalizeCertificateType,
  normalizeVehicleKind,
  serviceToCertificateType,
  computeFitnessFee,
  inferFitnessLateMonths,
  patchStoredFitnessFee,
  formatFitnessRupees,
  getFitnessFeeSchedule,
  saveFitnessFeeSchedule,
  resetFitnessFeeSchedule,
  findPreviousFitnessExpiry,
  expiryFromIssueDate,
  compareCertsNewestFirst,
  preferNewerUpdatedAt,
  formatCertListDate,
  cssEscape,
  validateAdminRequiredFields,
  ADMIN_REQUIRED_FIELD_LABELS,
} from "./certificates.js";
import {
  readRegistryCollapsed,
  writeRegistryCollapsed,
  recordCertLastSaved,
  readCertLastSavedIso,
  formatCertLastSaved,
  formSectionSlug,
  renderCertListSkeleton,
  sortCertListItems,
  applyCertQuickFilter,
  serializeFormSnapshot,
  isFormSnapshotDirty,
} from "./admin-dashboard-ui.js";
import {
  buildLocalOverviewRows,
  buildLocalPermitOverviewRows,
  buildLocalRtaPermitOverviewRows,
  buildLocalArmsOverviewRows,
  buildLocalRenewalOverviewRows,
  renderAdminOverviewPage,
  fetchOverviewRowsMerged,
  startAdminOverviewClock,
} from "./admin-overview.js";
import { amountToWords } from "./amount-words.js";
import { renderA4PrintPage, renderA4PrintMissing } from "./print-a4.js";
import { renderPermitPrintPage, renderPermitPrintMissing } from "./permit-print.js";
import { renderPermitPrintPage as renderRenewalPrintPage, renderPermitPrintMissing as renderRenewalPrintMissing } from "./pta-renewal-print.js";
import { renderPermitPrintPage as renderRtaPermitPrintPage, renderPermitPrintMissing as renderRtaPermitPrintMissing } from "./rta-permit-print.js";
import { qrDataUrlWithLogo } from "./qr-with-logo.js";
import {
  EVENT_TYPES,
  buildFitnessTrackingRows,
  buildPermitTrackingRows,
  clearAnalyticsEvents,
  computeOverviewMetrics,
  dailyActivityBuckets,
  eventsSince,
  formatEventLabel,
  formatRelativeTime,
  getAnalyticsEvents,
  recordAnalyticsEvent,
  daysUntilExpiry,
  eventTypeMix,
  eventRecordKind,
  mergeAnalyticsRows,
  mergePermitAnalyticsRows,
  exportAnalyticsCsv,
  aggregateTokenStats,
} from "./analytics.js";
import { getLang, setLang, t, applyDocumentLang } from "./i18n.js";
import {
  checkLookupRateLimit,
  recordLookupAttempt,
  createCaptchaChallenge,
  verifyCaptchaAnswer,
  isCaptchaPassed,
} from "./rate-limit.js";
import {
  downloadTextFile,
  exportCertificatesCsv,
  exportCertificatesJson,
  importCertificatesCsv,
  importCertificatesJson,
} from "./bulk-data.js";
import {
  fetchAdminCertificateList,
  readCertListFilters,
  writeCertListFilters,
  readCertListPage,
  writeCertListPage,
  districtFilterOptionsHtml,
  statusFilterOptionsHtml,
} from "./admin-cert-api.js";
import {
  generatePermitLinkId,
  getPermitForEdit,
  getPublicPermit,
  hydratePublicPermit,
  isPermitSaved,
  listSavedPermitTokens,
  newPermitTemplate,
  publicPermitPath,
  readPermitFormValues,
  fillPermitValidityFields,
  resolvePermitToken,
  savePermit,
  deletePermit,
  fetchPermitList,
  findPermitTokenByField,
  validatePermitRequired,
} from "./permits.js";
import {
  generatePermitLinkId as generateRtaPermitLinkId,
  getPermitForEdit as getRtaPermitForEdit,
  getPublicPermit as getPublicRtaPermit,
  hydratePublicPermit as hydratePublicRtaPermit,
  isPermitSaved as isRtaPermitSaved,
  listSavedPermitTokens as listSavedRtaPermitTokens,
  newPermitTemplate as newRtaPermitTemplate,
  publicPermitPath as publicRtaPermitPath,
  readPermitFormValues as readRtaPermitFormValues,
  fillPermitValidityFields as fillRtaPermitValidityFields,
  resolvePermitToken as resolveRtaPermitToken,
  savePermit as saveRtaPermit,
  deletePermit as deleteRtaPermit,
  fetchPermitList as fetchRtaPermitList,
  findPermitTokenByField as findRtaPermitTokenByField,
  validatePermitRequired as validateRtaPermitRequired,
} from "./rta-permits.js";
import {
  generatePermitLinkId as generateRenewalLinkId,
  getPermitForEdit as getRenewalForEdit,
  getPublicPermit as getPublicRenewal,
  hydratePublicPermit as hydratePublicRenewal,
  listSavedPermitTokens as listSavedRenewalTokens,
  newPermitTemplate as newRenewalTemplate,
  publicPermitPath as publicRenewalPath,
  readPermitFormValues as readRenewalFormValues,
  fillPermitValidityFields as fillRenewalValidityFields,
  savePermit as saveRenewal,
  deletePermit as deleteRenewal,
  fetchPermitList as fetchRenewalList,
  findPermitTokenByField as findRenewalTokenByField,
  isPermitSaved as isRenewalSaved,
  validatePermitRequired as validateRenewalRequired,
} from "./pta-renewal-permits.js";
import {
  bindPermitPhotoInput,
  bindPermitChoiceSelects,
  renderPermitEditor,
  renderPermitNotFound,
  renderPermitPreview,
  renderPermitRegistry,
  bindPermitRegistry,
} from "./permit-ui.js";
import {
  bindPermitPhotoInput as bindRtaPermitPhotoInput,
  bindPermitChoiceSelects as bindRtaPermitChoiceSelects,
  renderPermitEditor as renderRtaPermitEditor,
  renderPermitNotFound as renderRtaPermitNotFound,
  renderPermitPreview as renderRtaPermitPreview,
  renderPermitRegistry as renderRtaPermitRegistry,
  bindRtaPermitRegistry,
} from "./rta-permit-ui.js";
import {
  bindPermitPhotoInput as bindRenewalPhotoInput,
  bindPermitChoiceSelects as bindRenewalChoiceSelects,
  renderPermitEditor as renderRenewalEditor,
  renderPermitNotFound as renderRenewalNotFound,
  renderPermitPreview as renderRenewalPreview,
  renderPermitRegistry as renderRenewalRegistry,
  bindRenewalRegistry,
} from "./pta-renewal-ui.js";
import {
  generateArmsLinkId,
  getArmsLicenseForEdit,
  getPublicArmsLicense,
  hydratePublicArmsLicense,
  newArmsLicenseTemplate,
  publicArmsLicensePath,
  readArmsLicenseFormValues,
  fillArmsValidityFields,
  saveArmsLicense,
  deleteArmsLicense,
  fetchArmsLicenseList,
  validateArmsLicenseRequired,
  resolveArmsLicenseForVerify,
} from "./arms-licenses.js";
import {
  bindArmsLicensePhotoInput,
  bindArmsLicenseRegistry,
  renderArmsLicenseEditor,
  renderArmsLicenseNotFound,
  renderArmsLicensePreview,
  renderArmsLicenseRegistry,
} from "./arms-license-ui.js";
import { bindDatePickers } from "./date-picker.js";

const ECITIZEN_HOME = "https://ecitizen.kp.gov.pk/";

const FORM_SECTIONS = [
  {
    title: "Applicant",
    desc: "Owner name and district for this record",
    nav: "Applicant",
    fields: ["Applicant Name", "Father Name", "District"],
  },
  {
    title: "Vehicle",
    desc: "Identity numbers, kind, and service type",
    nav: "Vehicle",
    fields: [
      "Registration Number",
      "Chassis Number",
      "Engine Number",
      "Vehicle Kind",
      "Service",
    ],
  },
  {
    title: "Certificate",
    desc: "Numbers, dates, and application workflow",
    nav: "Certificate",
    fields: [
      "Certificate Number",
      "Tracking ID",
      "Issue Date",
      "Expiry Date",
      "Application Status",
    ],
  },
  {
    title: "A4 print certificate",
    desc: "Fields that appear on the printed Form-I",
    nav: "A4 print",
    fields: [
      "Certificate Type",
      "Renewal From",
      "Renewal To",
      "Vehicle Model",
      "Registered Laden Weight",
      "Seating Capacity",
      "Vehicle Fuel Type",
      "Amount",
      "Amount In Words",
    ],
  },
];

const app = document.querySelector("#app");

function iconMessage() {
  return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M4 6h16v12H4z" stroke="currentColor" stroke-width="1.8"/>
    <path d="m4 7 8 6 8-6" stroke="currentColor" stroke-width="1.8"/>
  </svg>`;
}

function iconHelp() {
  return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8"/>
    <path d="M9.5 9.2a2.5 2.5 0 1 1 3.4 2.3c-.8.4-1.4 1-1.4 1.9v.3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
    <circle cx="12" cy="17" r="1" fill="currentColor"/>
  </svg>`;
}

function iconSvg(paths, size = 18) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" aria-hidden="true" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
}

function iconUserCheck() {
  return iconSvg(
    `<path d="M16 11a4 4 0 1 0-8 0"/><path d="M3 20a7 7 0 0 1 14 0"/><path d="m17 8 2 2 4-4"/>`
  );
}

function iconTrack() {
  return iconSvg(`<path d="M14 2H6a2 2 0 0 0-2 2v16l8-4 8 4V8z"/>`);
}

function iconSave() {
  return iconSvg(
    `<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8"/><path d="M7 3v5h8"/>`
  );
}

function iconPlus() {
  return iconSvg(`<path d="M12 5v14"/><path d="M5 12h14"/>`);
}

function iconTrash() {
  return iconSvg(
    `<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M10 11v6"/><path d="M14 11v6"/>`
  );
}

function iconPreview() {
  return iconSvg(`<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>`);
}

function iconEyeOff() {
  return iconSvg(
    `<path d="M3 3l18 18"/><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.1A10.9 10.9 0 0 1 12 5c6 0 10 7 10 7a18.5 18.5 0 0 1-4.2 4.6"/><path d="M6.1 6.1C3.3 8.2 2 12 2 12s4 7 10 7a9.7 9.7 0 0 0 4.4-1"/>`
  );
}

function iconCopy() {
  return iconSvg(`<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>`);
}

function iconPrint() {
  return iconSvg(
    `<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>`
  );
}

function iconDownload() {
  return iconSvg(
    `<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>`
  );
}

function iconLogout() {
  return iconSvg(`<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>`);
}

function iconPower() {
  return iconSvg(`<path d="M12 2v10"/><path d="M18.4 6.6a8 8 0 1 1-12.8 0"/>`);
}

function iconRecords() {
  return iconSvg(`<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="m9 15 6-6"/>`);
}

function iconPin() {
  return iconSvg(
    `<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.4"/>`
  );
}

function iconLock() {
  return iconSvg(
    `<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>`
  );
}

function iconArrowRight() {
  return iconSvg(`<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>`);
}

function iconArrowLeft() {
  return iconSvg(`<path d="M19 12H5"/><path d="m11 6-6 6 6 6"/>`);
}

function iconChart() {
  return iconSvg(`<path d="M3 3v18h18"/><path d="M7 16v-5"/><path d="M12 16V8"/><path d="M17 16v-9"/>`);
}

function iconAlert() {
  return iconSvg(
    `<path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><path d="M12 9v4"/><path d="M12 17h.01"/>`
  );
}

function iconActivity() {
  return iconSvg(`<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>`);
}

function iconDashboard() {
  return iconSvg(
    `<rect x="3" y="3" width="8" height="8" rx="1.6"/><rect x="13" y="3" width="8" height="5" rx="1.6"/><rect x="13" y="10" width="8" height="11" rx="1.6"/><rect x="3" y="13" width="8" height="8" rx="1.6"/>`
  );
}

function iconCertificate() {
  return iconSvg(
    `<path d="M7 3.5h7.5L19 8v12.5a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 6 20.5V5A1.5 1.5 0 0 1 7.5 3.5z"/><path d="M14 3.5V8h4.5"/><path d="m9 14.5 2 2 4-4"/>`
  );
}

function iconRegistry() {
  return iconSvg(
    `<path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><circle cx="4" cy="6" r="1.2" fill="currentColor" stroke="none"/><circle cx="4" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="4" cy="18" r="1.2" fill="currentColor" stroke="none"/>`
  );
}

function iconAnalytics() {
  return iconSvg(`<path d="M3 3v18h18"/><path d="m7 14 4-4 3 3 7-8"/>`);
}

function iconMap() {
  return iconSvg(`<polygon points="1 6 9 2 15 6 23 2 23 18 15 22 9 18 1 22"/><line x1="9" x2="9" y1="2" y2="18"/><line x1="15" x2="15" y1="6" y2="22"/>`);
}

function iconPhone() {
  return iconSvg(
    `<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>`
  );
}

function iconDesktop() {
  return iconSvg(
    `<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8"/><path d="M12 17v4"/>`
  );
}

function iconTablet() {
  return iconSvg(
    `<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M11 18h2"/>`
  );
}

function deviceIconForType(deviceType) {
  const type = String(deviceType || "").toLowerCase();
  if (type.includes("phone") || type.includes("mobile")) return iconPhone();
  if (type.includes("tablet") || type.includes("ipad")) return iconTablet();
  return iconDesktop();
}

function deviceToneClass(deviceType) {
  const type = String(deviceType || "").toLowerCase();
  if (type.includes("phone") || type.includes("mobile")) return "is-phone";
  if (type.includes("tablet") || type.includes("ipad")) return "is-tablet";
  return "is-desktop";
}

function iconRoutePermit() {
  return iconSvg(
    `<path d="M5 16V8.5A2.5 2.5 0 0 1 7.5 6h9A2.5 2.5 0 0 1 19 8.5V16"/><path d="M4 16h16"/><path d="M7 10h4"/><path d="M13 10h4"/><circle cx="7.5" cy="16.5" r="1.6"/><circle cx="16.5" cy="16.5" r="1.6"/><path d="M5 13h14"/>`
  );
}

function iconPtaRenewal() {
  return iconSvg(
    `<path d="M20 12a8 8 0 0 1-13.5 5.8"/><path d="M4 12a8 8 0 0 1 13.5-5.8"/><path d="M4 16.5V12h4.5"/><path d="M20 7.5V12h-4.5"/>`
  );
}

function iconRtaPermit() {
  return iconSvg(
    `<path d="M12 21s6.5-5.4 6.5-10a6.5 6.5 0 1 0-13 0c0 4.6 6.5 10 6.5 10z"/><circle cx="12" cy="11" r="2.2"/>`
  );
}

function iconArmsLicense() {
  return iconSvg(
    `<path d="M12 3 5.5 6v5.5c0 4.6 2.8 7.2 6.5 8.5 3.7-1.3 6.5-3.9 6.5-8.5V6L12 3z"/><path d="m9 12 2 2 4-4"/>`
  );
}

function iconSearch() {
  return iconSvg(`<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>`, 16);
}

const FIELD_ICONS = {
  linkToken: `<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>`,
  status: `<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m22 4-10 10-3-3"/>`,
  "Applicant Name": `<circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.5-7 8-7s8 3 8 7"/>`,
  "Father Name": `<circle cx="9" cy="7" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 19c0-3 2.5-5 6-5"/><path d="M14 19c0-2 1.5-3.5 3.5-3.5"/>`,
  District: `<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>`,
  "Registration Number": `<rect x="3" y="7" width="18" height="10" rx="2"/><path d="M7 12h3"/><path d="M14 12h3"/>`,
  "Chassis Number": `<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h2v4H6z"/><path d="M16 10h2v4h-2z"/>`,
  "Engine Number": `<circle cx="12" cy="12" r="3"/><path d="M12 2v3"/><path d="M12 19v3"/><path d="m4.93 4.93 2.12 2.12"/><path d="m16.95 16.95 2.12 2.12"/>`,
  "Vehicle Kind": `<path d="M19 17h2c.6 0 1-.4 1-1v-3l-2-5H5L3 13v3c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>`,
  Service: `<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 10h8"/><path d="M8 14h5"/>`,
  "Serial Number": `<path d="M4 7h16"/><path d="M7 3v4"/><path d="M17 3v4"/><path d="M4 11h16"/><path d="M8 15h2"/><path d="M12 15h4"/>`,
  "Certificate Number": `<path d="M14 2H6a2 2 0 0 0-2 2v16l8-4 8 4V8z"/><path d="M14 2v6h6"/>`,
  "Tracking ID": `<path d="M4 9h16"/><path d="M4 15h16"/><path d="M10 9v6"/><path d="M14 9v6"/>`,
  "Issue Date": `<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>`,
  "Expiry Date": `<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="m9 16 6-6"/>`,
  "Application Status": `<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>`,
  "Certificate Type": `<path d="M12 2 2 7l10 5 10-5-10-5z"/><path d="m2 17 10 5 10-5"/><path d="m2 12 10 5 10-5"/>`,
  "Renewal From": `<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M7 14h4"/>`,
  "Renewal To": `<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="m13 16 4-4"/>`,
  "Vehicle Model": `<path d="M19 17h2c.6 0 1-.4 1-1v-3l-2-5H5L3 13v3c0 .6.4 1 1 1h2"/><path d="M7 11h10"/>`,
  "Registered Laden Weight": `<path d="m12 3 7 4v10l-7 4-7-4V7z"/><path d="M12 12 19 8"/><path d="M12 12v9"/><path d="M12 12 5 8"/>`,
  "Seating Capacity": `<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>`,
  "Vehicle Fuel Type": `<path d="M3 22h12"/><path d="M6 22V10l6-4v16"/><path d="M18 14v8"/><path d="M18 10h-2v4h2z"/>`,
  Amount: `<circle cx="12" cy="12" r="10"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><path d="M12 18V6"/>`,
  "Amount In Words": `<path d="M4 7h16"/><path d="M4 12h12"/><path d="M4 17h8"/>`,
};

function fieldIcon(labelOrKey) {
  const paths =
    FIELD_ICONS[labelOrKey] ||
    `<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 10h10"/>`;
  return iconSvg(paths, 17);
}

const LICENSE_TYPES = [
  { value: "arms_license", label: "Arms License" },
  { value: "arms_business_license", label: "Arms Business License" },
  { value: "drlv_license", label: "Driving License" },
  { value: "routepermits", label: "Route Permit" },
  { value: "ptarenewal", label: "PTA Renewal" },
  { value: "rtapermits", label: "RTA Permit" },
  { value: "wildlife_license", label: "WildLife License" },
  { value: "bslv_license", label: "Bus Stand License" },
  { value: "vehicle_fitness", label: "Vehicle Fitness Certificate" },
];

function isValidCnic(value) {
  return /^\d{13}$/.test(String(value).replace(/\D/g, ""));
}

function normalizeCnic(value) {
  return String(value).replace(/\D/g, "");
}

function homeCardHint() {
  return t("homeHint");
}

function langToggleMarkup() {
  return `<button class="btn btn-outline lang-toggle" type="button" data-action="toggle-lang" aria-label="Switch language">${t("langToggle")}</button>`;
}

function renderCaptchaFields(formId) {
  if (isCaptchaPassed()) return "";
  const ch = createCaptchaChallenge();
  return `
    <div class="captcha-block" data-captcha-id="${escapeHtml(ch.id)}" data-form-id="${escapeHtml(formId)}">
      <label class="form-label" for="${formId}-captcha">${t("captchaLabel")}</label>
      <p class="captcha-prompt">${t("captchaPrompt")} ${ch.a} + ${ch.b}?</p>
      <input class="home-input" id="${formId}-captcha" name="captchaAnswer" type="number" inputmode="numeric" autocomplete="off" required />
    </div>
  `;
}

function validateCaptchaForForm(form) {
  const block = form.querySelector(".captcha-block");
  if (!block) return true;
  const id = block.getAttribute("data-captcha-id");
  const answer = form.querySelector('[name="captchaAnswer"]')?.value ?? "";
  if (!verifyCaptchaAnswer(id, answer)) {
    showToast("Incorrect security check — try again");
    return false;
  }
  return true;
}

function guardPublicLookup(form) {
  const limit = checkLookupRateLimit();
  if (!limit.needCaptcha) return true;
  if (!form.querySelector(".captcha-block")) {
    showToast("Too many lookups — complete the security check below");
    const extra = form.querySelector(".home-form-extra");
    if (extra) extra.innerHTML = renderCaptchaFields(form.id || "lookup");
    return false;
  }
  return validateCaptchaForForm(form);
}

function countExpiringWithin(days) {
  return listSavedTokens().filter((token) => {
    const { values } = getCertificateForEdit(token);
    const left = daysUntilExpiry(values["Expiry Date"]);
    return left != null && left >= 0 && left <= days;
  }).length;
}

function expiryReminderHtml(expiryValue) {
  const left = daysUntilExpiry(expiryValue);
  if (left == null) return "";
  if (left < 0) {
    return `<div class="cert-banner cert-banner-danger" role="alert">${escapeHtml(t("expiryExpired"))}</div>`;
  }
  if (left <= 30) {
    return `<div class="cert-banner cert-banner-warn" role="alert">${escapeHtml(t("expirySoon30"))} <strong>(${left} days)</strong></div>`;
  }
  if (left <= 60) {
    return `<div class="cert-banner cert-banner-info" role="alert">${escapeHtml(t("expirySoon60"))} <strong>(${left} days)</strong></div>`;
  }
  return "";
}

function maybeShowAdminExpiryReminder() {
  if (!isAdminLoggedIn()) return;
  const expiring = countExpiringWithin(30);
  const expired = listSavedTokens().filter((token) => {
    const { values } = getCertificateForEdit(token);
    const left = daysUntilExpiry(values["Expiry Date"]);
    return left != null && left < 0;
  }).length;
  if (expiring === 0 && expired === 0) return;
  const key = "dastak:expiry-admin-reminder";
  if (sessionStorage.getItem(key)) return;
  sessionStorage.setItem(key, "1");
  const parts = [];
  if (expiring > 0) parts.push(`${expiring} expiring within 30 days`);
  if (expired > 0) parts.push(`${expired} expired`);
  showToast(`Reminder: ${parts.join(", ")}`);
}

function maybeShowPublicExpiryReminder(token, expiryValue) {
  const left = daysUntilExpiry(expiryValue);
  if (left == null || left > 60) return;
  const key = `dastak:expiry-public-${token}`;
  if (sessionStorage.getItem(key)) return;
  sessionStorage.setItem(key, "1");
  if (left < 0) showToast(t("expiryExpired"));
  else if (left <= 30) showToast(`${t("expirySoon30")} (${left} days)`);
  else showToast(`${t("expirySoon60")} (${left} days)`);
}

function certSidebarExpiryBadge(daysLeft) {
  if (daysLeft == null || daysLeft > 60) return "";
  if (daysLeft < 0) {
    return `<span class="cert-expiry-pill cert-expiry-pill-danger">Expired</span>`;
  }
  if (daysLeft <= 30) {
    return `<span class="cert-expiry-pill cert-expiry-pill-warn">${daysLeft}d left</span>`;
  }
  return `<span class="cert-expiry-pill cert-expiry-pill-info">${daysLeft}d left</span>`;
}

function layout(mainHtml, options = {}) {
  const { showWelcome = true, shellClass = "" } = options;
  const welcome = showWelcome
    ? `
        <div class="welcome-row">
          <div class="welcome-text">
            <h3>${t("welcomeTitle")}</h3>
            <h5>${t("welcomeSub")}</h5>
          </div>
          <div class="welcome-actions">
            <button class="btn btn-outline" type="button" data-action="feedback">Feedback ${iconMessage()}</button>
            <button class="btn btn-outline" type="button" data-action="help">Help ${iconHelp()}</button>
          </div>
        </div>
      `
    : "";

  return `
    <div class="app-shell${shellClass ? ` ${shellClass}` : ""}">
      <header class="navbar">
        <div class="navbar-fluid">
          <div class="navbar-menu-wrapper">
            <div class="navbar-left">
              <a class="nav-link" href="${ECITIZEN_HOME}" aria-label="Home">
                <img class="kp-logo" src="/images/kp-logo.png" alt="KP Logo" height="64" />
              </a>
            </div>
            <div class="navbar-brand-wrapper">
              <a class="navbar-brand" href="${ECITIZEN_HOME}" aria-label="Dastak">
                <img class="dastak-logo" src="/images/logo-dastak.png" alt="logo" />
              </a>
            </div>
            <div class="navbar-right">
              ${langToggleMarkup()}
            </div>
          </div>
        </div>
      </header>
      <main class="page">
        ${welcome}
        <div class="container">
          ${mainHtml}
        </div>
      </main>
      <footer class="footer">
        <div class="footer-wrap">
          <div class="footer-inner">
            <a class="footer-logo-link" href="https://www.kpitb.gov.pk/" target="_blank" rel="noreferrer">
              <img class="kpitb-logo d-sm-block" src="/images/kpitb-logo.png" height="48" alt="kpitb" />
            </a>
            <span class="footer-copy">
              Copyright © 2026 <a class="footer-copy-link" href="/">Dastak - KP Digital Transformation Unit</a>
            </span>
            <span class="footer-logo-end">
              <img class="dtu-logo d-sm-block" src="/images/dtu-logo.png" height="40" alt="Digital Transformation Unit" />
            </span>
          </div>
        </div>
      </footer>
      <div class="toast" id="toast"></div>
    </div>
  `;
}

function getAdminView() {
  const view = new URLSearchParams(window.location.search).get("view")?.trim();
  if (view === "analytics") return "analytics";
  if (view === "permit-analytics") return "permit-analytics";
  if (view === "rta-permit-analytics") return "rta-permit-analytics";
  if (view === "registry") return "registry";
  if (view === "permits") return "permits";
  if (view === "rta-permits") return "rta-permits";
  if (view === "pta-renewals") return "pta-renewals";
  if (view === "pta-renewal-analytics") return "pta-renewal-analytics";
  if (view === "arms-licenses") return "arms-licenses";
  return "overview";
}

function analyticsDashboardPath(kind = "fitness", extra = {}) {
  const params = new URLSearchParams();
  params.set(
    "view",
    kind === "renewal" ? "pta-renewal-analytics" : kind === "rta" ? "rta-permit-analytics" : kind === "permit" ? "permit-analytics" : "analytics"
  );
  if (extra.period) params.set("period", String(extra.period));
  if (extra.track) params.set("track", extra.track);
  if (extra.filter) params.set("filter", extra.filter);
  return `/admin/dashboard?${params.toString()}`;
}

function iconGlobe() {
  return iconSvg(`<circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>`);
}

function adminRailLinkContent(icon, label) {
  return `<span class="admin-rail-link-icon">${icon}</span><span class="admin-rail-link-label">${label}</span>`;
}

function adminRailServiceSummary(icon, title, hint) {
  return `
    <summary class="admin-rail-menu-summary" aria-label="${title}">
      <span class="admin-rail-service-icon">${icon}</span>
      <span class="admin-rail-service-copy">
        <span class="admin-rail-menu-title">${title}</span>
        <em class="admin-rail-service-hint">${hint}</em>
      </span>
      <span class="admin-rail-chevron" aria-hidden="true"></span>
    </summary>
  `;
}

function adminContextIcon(activeView) {
  if (activeView === "analytics" || activeView === "permit-analytics" || activeView === "rta-permit-analytics" || activeView === "pta-renewal-analytics") {
    return iconAnalytics();
  }
  if (activeView === "registry" || activeView === "certificates") return iconCertificate();
  if (activeView === "permits" || activeView === "permit-editor") return iconRoutePermit();
  if (activeView === "pta-renewals" || activeView === "pta-renewal-editor") return iconPtaRenewal();
  if (activeView === "rta-permits" || activeView === "rta-permit-editor") return iconRtaPermit();
  if (activeView === "arms-licenses" || activeView === "arms-license-editor") return iconArmsLicense();
  return iconDashboard();
}

function adminRailNav(activeView) {
  const editorOpen = activeView === "certificates";
  const certsActive = activeView === "registry" || activeView === "analytics" || editorOpen;
  const permitsActive = activeView === "permits" || activeView === "permit-editor" || activeView === "permit-analytics";
  const renewalActive = activeView === "pta-renewals" || activeView === "pta-renewal-editor" || activeView === "pta-renewal-analytics";
  const rtaActive = activeView === "rta-permits" || activeView === "rta-permit-editor" || activeView === "rta-permit-analytics";
  const armsActive = activeView === "arms-licenses" || activeView === "arms-license-editor";
  const railOpen = window.matchMedia("(max-width: 767px)").matches ? "" : " open";

  const link = (href, label, icon, active, tone = "") =>
    `<a class="admin-rail-link${active ? " is-active" : ""}${tone ? ` admin-rail-tone-${tone}` : ""}" href="${href}">${adminRailLinkContent(icon, label)}</a>`;

  return `
    <div class="admin-rail-body">
      <div class="admin-rail-primary">
        ${link("/admin/dashboard", "Dashboard", iconDashboard(), activeView === "overview", "teal")}
      </div>

      <div class="admin-rail-workspace">
        <p class="admin-rail-section-label">Workspace</p>
        <details class="admin-rail-menu admin-rail-service admin-rail-service-certs${certsActive ? " is-active" : ""}"${certsActive ? railOpen : ""}>
          ${adminRailServiceSummary(iconCertificate(), "Certificates", "Fitness records")}
          <nav class="admin-rail-subnav" aria-label="Certificate workspace">
            ${link("/admin/dashboard?view=registry", "Registry", iconRegistry(), activeView === "registry")}
            ${link("/admin/dashboard?view=analytics", "Analytics", iconAnalytics(), activeView === "analytics")}
            <button type="button" class="admin-rail-link admin-rail-sublink admin-rail-link-btn" data-action="admin-create-new">
              ${adminRailLinkContent(iconPlus(), "New certificate")}
            </button>
            ${
              editorOpen
                ? `<span class="admin-rail-link admin-rail-sublink is-active admin-rail-link-static admin-rail-tone-teal">${adminRailLinkContent(iconPreview(), "Edit certificate")}</span>`
                : ""
            }
          </nav>
        </details>
        <details class="admin-rail-menu admin-rail-service admin-rail-service-permits${permitsActive ? " is-active" : ""}"${permitsActive ? railOpen : ""}>
          ${adminRailServiceSummary(iconRoutePermit(), "PTA Permits", "Provincial permits")}
          <nav class="admin-rail-subnav" aria-label="PTA permit workspace">
            ${link("/admin/dashboard?view=permits", "Registry", iconRegistry(), activeView === "permits" || activeView === "permit-editor")}
            ${link("/admin/dashboard?view=permit-analytics", "Analytics", iconAnalytics(), activeView === "permit-analytics")}
            <button type="button" class="admin-rail-link admin-rail-sublink admin-rail-link-btn" data-action="admin-create-permit">
              ${adminRailLinkContent(iconPlus(), "New permit")}
            </button>
          </nav>
        </details>
        <details class="admin-rail-menu admin-rail-service admin-rail-service-renewal${renewalActive ? " is-active" : ""}"${renewalActive ? railOpen : ""}>
          ${adminRailServiceSummary(iconPtaRenewal(), "PTA Renewals", "Stage carriage")}
          <nav class="admin-rail-subnav" aria-label="PTA renewal workspace">
            ${link("/admin/dashboard?view=pta-renewals", "Registry", iconRegistry(), activeView === "pta-renewals" || activeView === "pta-renewal-editor")}
            ${link("/admin/dashboard?view=pta-renewal-analytics", "Analytics", iconAnalytics(), activeView === "pta-renewal-analytics")}
            <button type="button" class="admin-rail-link admin-rail-sublink admin-rail-link-btn" data-action="admin-create-pta-renewal">
              ${adminRailLinkContent(iconPlus(), "New renewal")}
            </button>
          </nav>
        </details>
        <details class="admin-rail-menu admin-rail-service admin-rail-service-rta${rtaActive ? " is-active" : ""}"${rtaActive ? railOpen : ""}>
          ${adminRailServiceSummary(iconRtaPermit(), "RTA Permits", "Regional permits")}
          <nav class="admin-rail-subnav" aria-label="RTA permit workspace">
            ${link("/admin/dashboard?view=rta-permits", "Registry", iconRegistry(), activeView === "rta-permits" || activeView === "rta-permit-editor")}
            ${link("/admin/dashboard?view=rta-permit-analytics", "Analytics", iconAnalytics(), activeView === "rta-permit-analytics")}
            <button type="button" class="admin-rail-link admin-rail-sublink admin-rail-link-btn" data-action="admin-create-rta-permit">
              ${adminRailLinkContent(iconPlus(), "New permit")}
            </button>
          </nav>
        </details>
        <details class="admin-rail-menu admin-rail-service admin-rail-service-arms${armsActive ? " is-active" : ""}"${armsActive ? railOpen : ""}>
          ${adminRailServiceSummary(iconArmsLicense(), "Arms licenses", "Weapon licenses")}
          <nav class="admin-rail-subnav" aria-label="Arms license workspace">
            ${link("/admin/dashboard?view=arms-licenses", "Registry", iconRegistry(), activeView === "arms-licenses" || activeView === "arms-license-editor")}
            <button type="button" class="admin-rail-link admin-rail-sublink admin-rail-link-btn" data-action="admin-create-arms-license">
              ${adminRailLinkContent(iconPlus(), "New license")}
            </button>
          </nav>
        </details>
      </div>
    </div>
  `;
}

function adminDashboardShell(mainHtml, activeView = "overview") {
  const pageTitle =
    activeView === "analytics" || activeView === "permit-analytics" || activeView === "rta-permit-analytics" || activeView === "pta-renewal-analytics"
      ? "Analytics & reports"
      : activeView === "registry"
        ? "Certificate registry"
        : activeView === "certificates"
          ? "Edit certificate"
          : activeView === "permits" || activeView === "permit-editor"
            ? "PTA permits"
              : activeView === "rta-permits" || activeView === "rta-permit-editor"
              ? "RTA permits"
              : activeView === "pta-renewals" || activeView === "pta-renewal-editor"
                ? "PTA renewals"
              : activeView === "arms-licenses" || activeView === "arms-license-editor"
                ? "Arms licenses"
            : "Dashboard";
  const editorOpen = activeView === "certificates" && isAdminEditorOpen();
  const pageLead =
    activeView === "pta-renewal-analytics"
      ? "PTA renewal views, prints, expiry, and activity counted on this browser."
      : activeView === "rta-permit-analytics"
      ? "RTA permit views, prints, expiry, and activity counted on this browser."
      : activeView === "permit-analytics"
      ? "PTA permit views, prints, expiry, and activity counted on this browser."
      : activeView === "analytics"
      ? "Views, prints, expiry risk, and activity counted on this browser."
      : activeView === "registry"
        ? "Search, filter, and open a record to edit or save."
        : activeView === "permits"
          ? "Issue and manage PTA permits separately from vehicle fitness certificates."
          : activeView === "permit-editor"
            ? "Edit PTA permit fields and save. Public preview uses /routepermits."
            : activeView === "rta-permits"
              ? "Issue and manage RTA permits separately from PTA and fitness records."
              : activeView === "rta-permit-editor"
                ? "Edit RTA permit fields and save. Public preview uses /rtapermits."
                : activeView === "pta-renewals"
                  ? "Issue stage carriage renewals. Print uses P.St.P No, Section-48, and the entered route."
                  : activeView === "pta-renewal-editor"
                    ? "Edit PTA renewal fields and save. Public preview uses /ptarenewal."
                : activeView === "arms-licenses"
                  ? "Issue and manage arms licenses with eCitizen-style public preview."
                  : activeView === "arms-license-editor"
                    ? "Edit arms license fields and save. Public preview uses /armslicense."
            : editorOpen
              ? "Edit fields and save. Registry stays on its own screen."
              : "Overall, fitness, PTA, and RTA permit health plus recent public activity.";
  return `
    <div class="app-shell admin-shell admin-ui-v2">
      <aside class="admin-rail admin-rail-light" aria-label="Admin navigation">
        <div class="admin-rail-brand-block">
          <div class="admin-rail-brand">
            <span class="admin-rail-logo-wrap">
              <img class="admin-rail-logo" src="/images/logo-dastak.png" alt="Dastak" />
            </span>
            <strong class="admin-rail-wordmark">DASTAK</strong>
            <span
              id="admin-publish-health-dot"
              class="admin-rail-brand-dot admin-publish-dot admin-publish-dot-pending"
              title="Checking publish status…"
              role="status"
              aria-label="Publish status"
            ></span>
          </div>
          <p class="admin-rail-tagline">Citizens platform</p>
        </div>
        ${adminRailNav(activeView)}
        <div class="admin-rail-foot">
          <p class="admin-rail-section-label">Account</p>
          <div class="admin-rail-account">
            <button class="admin-rail-account-row admin-rail-site${isSiteDisabledCached() ? " is-off" : " is-on"}" type="button" data-action="admin-toggle-site">
              <span class="admin-rail-account-icon">${iconPower()}</span>
              <span class="admin-rail-account-copy">
                <strong>Public site</strong>
                <em>${isSiteDisabledCached() ? "Home unavailable" : "Home page"}</em>
              </span>
              <span class="admin-rail-account-pill">${isSiteDisabledCached() ? "Off" : "On"}</span>
            </button>
            <button class="admin-rail-account-row admin-rail-records${isRecordsDisabledCached() ? " is-off" : " is-on"}" type="button" data-action="admin-toggle-records">
              <span class="admin-rail-account-icon">${iconRecords()}</span>
              <span class="admin-rail-account-copy">
                <strong>Records</strong>
                <em>${isRecordsDisabledCached() ? "Unavailable" : "Available"}</em>
              </span>
              <span class="admin-rail-account-pill">${isRecordsDisabledCached() ? "Off" : "On"}</span>
            </button>
            <div class="admin-rail-account-theme">${themeToggleButton()}</div>
            <div class="admin-rail-account-actions">
              <button class="admin-rail-account-action admin-rail-password" type="button" data-action="admin-open-password">
                <span class="admin-rail-account-icon">${iconLock()}</span>
                <span>Password</span>
              </button>
              <button class="admin-rail-account-action admin-rail-logout" type="button" data-action="admin-logout">
                <span class="admin-rail-account-icon">${iconLogout()}</span>
                <span>Log out</span>
              </button>
            </div>
          </div>
        </div>
      </aside>
      <div class="admin-frame${activeView === "overview" ? " admin-frame-overview" : ""}">
        <header class="admin-context-bar">
          <div class="admin-context-text">
            <h1 class="admin-context-title"><span class="admin-title-icon">${adminContextIcon(activeView)}</span>${pageTitle}</h1>
            <p class="admin-context-lead">${pageLead}</p>
          </div>
          <div class="admin-context-aside">
            ${
              activeView === "registry" || activeView === "certificates"
                ? `<button class="btn btn-primary admin-context-cta" type="button" data-action="admin-create-new">${iconPlus()} New certificate</button>`
                : activeView === "permits" || activeView === "permit-editor"
                  ? `<button class="btn btn-primary admin-context-cta" type="button" data-action="admin-create-permit">${iconPlus()} New permit</button>`
                  : activeView === "rta-permits" || activeView === "rta-permit-editor"
                    ? `<button class="btn btn-primary admin-context-cta" type="button" data-action="admin-create-rta-permit">${iconPlus()} New permit</button>`
                    : activeView === "pta-renewals" || activeView === "pta-renewal-editor"
                      ? `<button class="btn btn-primary admin-context-cta" type="button" data-action="admin-create-pta-renewal">${iconPlus()} New renewal</button>`
                    : activeView === "arms-licenses" || activeView === "arms-license-editor"
                      ? `<button class="btn btn-primary admin-context-cta" type="button" data-action="admin-create-arms-license">${iconPlus()} New license</button>`
                  : ""
            }
          </div>
        </header>
        <div
          id="admin-save-progress"
          class="admin-save-progress"
          hidden
          role="progressbar"
          aria-live="polite"
          aria-valuemin="0"
          aria-valuemax="100"
          aria-valuenow="0"
        >
          <div class="admin-save-progress-head">
            <p class="admin-save-progress-label" id="admin-save-progress-label">Saving…</p>
            <span class="admin-save-progress-pct" id="admin-save-progress-pct">0%</span>
          </div>
          <div class="admin-save-progress-track">
            <div class="admin-save-progress-bar" id="admin-save-progress-bar"></div>
          </div>
        </div>
        <main class="admin-frame-body">
          ${
            isSiteDisabledCached()
              ? `<div class="admin-site-off-banner" role="status">The home page is unavailable. Record links stay open. Use Enable public site in the rail to turn the home page back on.</div>`
              : ""
          }
          ${
            isRecordsDisabledCached()
              ? `<div class="admin-site-off-banner" role="status">Public records are off for fitness, PTA, PTA renewal, RTA, and arms. Registries stay available here. Use Enable records in the rail to turn them back on.</div>`
              : ""
          }
          <div id="publish-health-banner" class="admin-alert-banner" hidden role="status"></div>
          ${mainHtml}
        </main>
      </div>
      <div class="toast" id="toast"></div>
      ${adminPasswordDialogHtml()}
    </div>
  `;
}

function adminPasswordField({ id, name, label, autocomplete }) {
  return `
    <label class="form-field" for="${id}">
      <span class="form-label">${label}</span>
      <div class="form-input-wrap admin-login-pw-wrap">
        <span class="form-field-icon" aria-hidden="true">${iconLock()}</span>
        <input
          id="${id}"
          class="form-control"
          name="${name}"
          type="password"
          autocomplete="${autocomplete}"
          required
        />
        <button class="admin-login-pw-toggle" type="button" data-action="admin-pw-toggle" data-pw-target="${id}" aria-label="Show password">
          ${iconPreview()}
        </button>
      </div>
    </label>
  `;
}

function adminPasswordDialogHtml() {
  const custom = hasCustomAdminPassword();
  return `
    <div id="admin-pw-overlay" class="admin-pw-overlay" hidden>
      <div class="admin-pw-card" role="dialog" aria-modal="true" aria-labelledby="admin-pw-title">
        <div class="admin-pw-head">
          <span class="admin-pw-icon" aria-hidden="true">${iconLock()}</span>
          <div class="admin-pw-copy">
            <h2 id="admin-pw-title" class="admin-pw-title">Change password</h2>
            <p class="admin-pw-lead">Saved on this computer. Use it the next time you sign in.</p>
          </div>
        </div>
        ${custom ? `<p class="admin-pw-status">Custom password is on</p>` : ""}
        <form id="admin-pw-form" class="admin-pw-form" autocomplete="off">
          ${adminPasswordField({
            id: "admin-pw-current",
            name: "current",
            label: "Current password",
            autocomplete: "current-password",
          })}
          ${adminPasswordField({
            id: "admin-pw-next",
            name: "next",
            label: "New password",
            autocomplete: "new-password",
          })}
          ${adminPasswordField({
            id: "admin-pw-confirm",
            name: "confirm",
            label: "Confirm new password",
            autocomplete: "new-password",
          })}
          <p class="admin-pw-hint">At least ${MIN_ADMIN_PASSWORD_LENGTH} characters.</p>
          <p class="admin-pw-error" id="admin-pw-error" role="alert" hidden></p>
          <div class="admin-pw-actions">
            <button class="btn btn-primary" type="submit">Save password</button>
            <button class="btn btn-ghost" type="button" data-action="admin-close-password">Cancel</button>
            ${
              custom
                ? `<button class="btn btn-outline admin-pw-reset" type="button" data-action="admin-reset-password">Reset default</button>`
                : ""
            }
          </div>
        </form>
      </div>
    </div>
  `;
}

function setAdminPasswordError(message) {
  const el = document.getElementById("admin-pw-error");
  if (!el) return;
  if (!message) {
    el.hidden = true;
    el.textContent = "";
    return;
  }
  el.hidden = false;
  el.textContent = message;
}

function openAdminPasswordDialog() {
  const overlay = document.getElementById("admin-pw-overlay");
  if (!overlay) return;
  overlay.hidden = false;
  setAdminPasswordError("");
  const form = document.getElementById("admin-pw-form");
  form?.reset();
  form?.querySelectorAll("input").forEach((input) => {
    input.type = "password";
  });
  overlay.querySelectorAll("[data-action='admin-pw-toggle']").forEach((btn) => {
    btn.innerHTML = iconPreview();
    btn.setAttribute("aria-label", "Show password");
  });
  window.setTimeout(() => document.getElementById("admin-pw-current")?.focus(), 0);
}

function closeAdminPasswordDialog() {
  const overlay = document.getElementById("admin-pw-overlay");
  if (!overlay || overlay.hidden) return;
  document.getElementById("admin-pw-form")?.reset();
  setAdminPasswordError("");
  overlay.hidden = true;
}

function refreshAdminPasswordDialog() {
  const overlay = document.getElementById("admin-pw-overlay");
  if (!overlay) return;
  overlay.outerHTML = adminPasswordDialogHtml();
}

function submitAdminPasswordChange(form) {
  const current = form.querySelector('[name="current"]')?.value ?? "";
  const next = form.querySelector('[name="next"]')?.value ?? "";
  const confirm = form.querySelector('[name="confirm"]')?.value ?? "";
  const result = changeAdminPassword({ current, next, confirm });
  if (!result.ok) {
    setAdminPasswordError(result.error);
    return;
  }
  closeAdminPasswordDialog();
  refreshAdminPasswordDialog();
  showToast("Admin password updated");
}

function submitAdminPasswordReset(form) {
  const current = form.querySelector('[name="current"]')?.value ?? "";
  const result = resetAdminPassword(current);
  if (!result.ok) {
    setAdminPasswordError(result.error);
    return;
  }
  closeAdminPasswordDialog();
  refreshAdminPasswordDialog();
  showToast("Password reset to default");
}

function fieldControl({ id, name, value, multiline = false, inputType = "text", readonly = false, required = false }) {
  const ro = readonly ? " readonly disabled" : "";
  const req = required && !readonly ? " required" : "";
  if (multiline) {
    return `<textarea id="${id}" class="form-control" name="${name}" rows="2"${ro}${req}>${escapeHtml(value)}</textarea>`;
  }
  if (inputType === "date") {
    return `<input id="${id}" class="form-control form-control-date" type="text" name="${name}" value="${escapeHtml(value)}" autocomplete="off" spellcheck="false" placeholder="YYYY-MM-DD"${ro}${req} />`;
  }
  return `<input id="${id}" class="form-control" type="${inputType}" name="${name}" value="${escapeHtml(value)}"${ro}${req} />`;
}

function fieldSelect({ id, name, value, options, readonly = false, required = true, placeholder = "" }) {
  const opts = options
    .map((opt) => {
      const sel = opt === value ? " selected" : "";
      return `<option value="${escapeHtml(opt)}"${sel}>${escapeHtml(opt)}</option>`;
    })
    .join("");
  const custom = value && !options.includes(value);
  const customOpt = custom
    ? `<option value="${escapeHtml(value)}" selected>${escapeHtml(value)} (custom)</option>`
    : "";
  const placeholderOpt =
    placeholder && !value
      ? `<option value="" selected disabled hidden>${escapeHtml(placeholder)}</option>`
      : "";
  const req = required ? " required" : "";
  return `<select id="${id}" class="form-control" name="${name}" ${readonly ? "disabled" : ""}${req}>${placeholderOpt}${customOpt}${opts}</select>`;
}

function adminFieldLabel(label) {
  const req = ADMIN_REQUIRED_FIELD_LABELS.includes(label)
    ? `<span class="form-label-required" aria-hidden="true">*</span>`
    : "";
  return `<span class="form-label">${escapeHtml(label)}${req}</span>`;
}

function fieldInput(label, value, iconKey = label, readonly = false) {
  const name = label.replace(/"/g, "&quot;");
  const id = `field-${label.replace(/\s+/g, "-").toLowerCase()}`;
  const isDate = DATE_FIELD_LABELS.includes(label);
  const isRequired = ADMIN_REQUIRED_FIELD_LABELS.includes(label);
  const displayValue = isDate ? toDateInputValue(value) : value;
  if (label === "Application Status") {
    return `
      <label class="form-field" for="${id}">
        ${adminFieldLabel(label)}
        <div class="form-input-wrap">
          <span class="form-field-icon">${fieldIcon(iconKey)}</span>
          ${fieldSelect({
            id,
            name,
            value: displayValue || APPLICATION_STATUS_OPTIONS[0],
            options: APPLICATION_STATUS_OPTIONS,
            readonly,
          })}
        </div>
      </label>
    `;
  }
  if (label === "District") {
    return `
      <label class="form-field" for="${id}">
        ${adminFieldLabel(label)}
        <div class="form-input-wrap">
          <span class="form-field-icon">${fieldIcon(iconKey)}</span>
          ${fieldSelect({
            id,
            name,
            value: displayValue || DISTRICT_OPTIONS[0],
            options: DISTRICT_OPTIONS,
            readonly,
          })}
        </div>
      </label>
    `;
  }
  if (label === "Vehicle Fuel Type") {
    return `
      <label class="form-field" for="${id}">
        ${adminFieldLabel(label)}
        <div class="form-input-wrap">
          <span class="form-field-icon">${fieldIcon(iconKey)}</span>
          ${fieldSelect({
            id,
            name,
            value: (displayValue || FUEL_TYPE_OPTIONS[0]).toUpperCase(),
            options: FUEL_TYPE_OPTIONS,
            readonly,
          })}
        </div>
      </label>
    `;
  }
  if (label === "Seating Capacity") {
    return `
      <label class="form-field" for="${id}">
        ${adminFieldLabel(label)}
        <div class="form-input-wrap">
          <span class="form-field-icon">${fieldIcon(iconKey)}</span>
          ${fieldSelect({
            id,
            name,
            value: displayValue || DEFAULT_SEATING_CAPACITY,
            options: SEATING_CAPACITY_OPTIONS,
            readonly,
          })}
        </div>
      </label>
    `;
  }
  if (label === "Vehicle Kind") {
    return `
      <label class="form-field" for="${id}">
        ${adminFieldLabel(label)}
        <div class="form-input-wrap">
          <span class="form-field-icon">${fieldIcon(iconKey)}</span>
          ${fieldSelect({
            id,
            name,
            value: normalizeVehicleKind(displayValue) || VEHICLE_KIND_OPTIONS[0],
            options: VEHICLE_KIND_OPTIONS,
            readonly,
          })}
        </div>
      </label>
    `;
  }
  if (label === "Service") {
    return `
      <label class="form-field" for="${id}">
        ${adminFieldLabel(label)}
        <div class="form-input-wrap">
          <span class="form-field-icon">${fieldIcon(iconKey)}</span>
          ${fieldSelect({
            id,
            name,
            value: normalizeServiceType(displayValue),
            options: SERVICE_TYPE_OPTIONS,
            readonly,
          })}
        </div>
      </label>
    `;
  }
  if (label === "Certificate Type") {
    return `
      <label class="form-field" for="${id}">
        ${adminFieldLabel(label)}
        <div class="form-input-wrap">
          <span class="form-field-icon">${fieldIcon(iconKey)}</span>
          ${fieldSelect({
            id,
            name,
            value: normalizeCertificateType(displayValue),
            options: CERTIFICATE_TYPE_OPTIONS,
            readonly,
          })}
        </div>
      </label>
    `;
  }
  if (label === "Vehicle Model") {
    return `
      <label class="form-field" for="${id}">
        ${adminFieldLabel(label)}
        <div class="form-input-wrap">
          <span class="form-field-icon">${fieldIcon(iconKey)}</span>
          ${fieldSelect({
            id,
            name,
            value: displayValue || VEHICLE_MODEL_OPTIONS[0] || "",
            options: VEHICLE_MODEL_OPTIONS,
            readonly,
            placeholder: "Select model year",
          })}
        </div>
      </label>
    `;
  }
  if (label === "Registered Laden Weight") {
    const raw = String(displayValue ?? "").trim();
    const isPreset = REGISTERED_LADEN_WEIGHT_OPTIONS.includes(raw);
    const selectValue = isPreset ? raw : raw ? LADEN_WEIGHT_CUSTOM_VALUE : REGISTERED_LADEN_WEIGHT_OPTIONS[0];
    const presetOpts = REGISTERED_LADEN_WEIGHT_OPTIONS.map((opt) => {
      const sel = opt === selectValue ? " selected" : "";
      return `<option value="${escapeHtml(opt)}"${sel}>${escapeHtml(opt)}</option>`;
    }).join("");
    const customSelected = selectValue === LADEN_WEIGHT_CUSTOM_VALUE ? " selected" : "";
    const customHidden = selectValue === LADEN_WEIGHT_CUSTOM_VALUE ? "" : " hidden";
    const customVal = !isPreset ? escapeHtml(raw) : "";
    const customId = `${id}-custom`;
    return `
      <label class="form-field form-field-laden-weight" for="${id}">
        ${adminFieldLabel(label)}
        <div class="form-input-wrap">
          <span class="form-field-icon">${fieldIcon(iconKey)}</span>
          <select id="${id}" class="form-control" name="${name}" data-laden-weight-select ${readonly ? "disabled" : ""} required>
            ${presetOpts}
            <option value="${LADEN_WEIGHT_CUSTOM_VALUE}"${customSelected}>Custom…</option>
          </select>
        </div>
        <div class="form-input-wrap form-laden-weight-custom-wrap"${customHidden}>
          <input
            id="${customId}"
            class="form-control form-laden-weight-custom"
            type="text"
            name="${LADEN_WEIGHT_CUSTOM_FIELD.replace(/"/g, "&quot;")}"
            value="${customVal}"
            placeholder="Enter custom weight (e.g. 30000.00)"
            inputmode="decimal"
            ${readonly ? "readonly disabled" : ""}
          />
        </div>
      </label>
    `;
  }
  if (label === "Amount") {
    return `
    <label class="form-field" for="${id}">
      ${adminFieldLabel(label)}
      <div class="form-input-wrap">
        <span class="form-field-icon">${fieldIcon(iconKey)}</span>
        ${fieldControl({
          id,
          name,
          value: displayValue,
          multiline: false,
          inputType: "text",
          readonly: true,
          required: false,
        })}
      </div>
    </label>
  `;
  }
  if (label === "Amount In Words") {
    return `
    <label class="form-field form-field-span" for="${id}">
      ${adminFieldLabel(label)}
      <div class="form-input-wrap">
        <span class="form-field-icon">${fieldIcon(iconKey)}</span>
        ${fieldControl({
          id,
          name,
          value: displayValue,
          multiline: false,
          inputType: "text",
          readonly: true,
          required: false,
        })}
      </div>
    </label>
  `;
  }
  if (label === "Expiry Date") {
    return `
    <label class="form-field" for="${id}">
      ${adminFieldLabel(label)}
      <div class="form-input-wrap form-input-wrap-date">
        <span class="form-field-icon">${fieldIcon(iconKey)}</span>
        ${fieldControl({
          id,
          name,
          value: displayValue,
          multiline: false,
          inputType: "date",
          readonly,
          required: isRequired,
        })}
      </div>
      <p class="form-field-hint" id="admin-expiry-hint">Valid for six months from issue date when auto-filled.</p>
    </label>
  `;
  }
  const upperValue =
    UPPERCASE_VEHICLE_ID_FIELDS.includes(label) && displayValue
      ? String(displayValue).toUpperCase()
      : displayValue;
  return `
    <label class="form-field" for="${id}">
      ${adminFieldLabel(label)}
      <div class="form-input-wrap${isDate ? " form-input-wrap-date" : ""}">
        <span class="form-field-icon">${fieldIcon(iconKey)}</span>
        ${fieldControl({
          id,
          name,
          value: upperValue,
          multiline: false,
          inputType: isDate ? "date" : "text",
          readonly,
          required: isRequired,
        })}
      </div>
    </label>
  `;
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/"/g, "&quot;");
}

function getEditorToken() {
  const params = new URLSearchParams(window.location.search);
  const fromQuery = params.get("token")?.trim();
  if (fromQuery) return fromQuery;
  return sessionStorage.getItem("dastak:editor-token") || FOLLOW_TOKEN;
}

function homePage() {
  const licenseOptions = LICENSE_TYPES.map(
    (item) => `<option value="${item.value}">${item.label}</option>`
  ).join("");

  return layout(`
    <div class="home-grid">
      ${
        isRecordsDisabledCached()
          ? `<div class="home-records-off" role="status">Records are off. Verify, tracking, preview, and print are paused for fitness, PTA, PTA renewal, RTA, and arms.</div>`
          : ""
      }
      <section class="home-card" id="home-verify">
        <h2 class="home-card-title">${t("verifyTitle")}</h2>
        <form id="verify-license-form" class="home-form">
          <label class="home-field" for="verify-license-type">
            <span class="home-label">${t("licenseType")}</span>
            <select class="home-input" id="verify-license-type" name="licenseType" required>
              ${licenseOptions}
            </select>
          </label>
          <label class="home-field" for="verify-document">
            <span class="home-label">${t("documentNumber")}</span>
            <input class="home-input" id="verify-document" name="documentNumber" type="text" placeholder="${escapeHtml(t("documentPlaceholder"))}" required autocomplete="off" />
          </label>
          <label class="home-field" for="verify-cnic">
            <span class="home-label">${t("cnic")}</span>
            <input
              class="home-input"
              id="verify-cnic"
              name="cnic"
              type="text"
              inputmode="numeric"
              maxlength="13"
              placeholder="${escapeHtml(t("cnicPlaceholder"))}"
              required
              autocomplete="off"
            />
          </label>
          <div class="home-form-extra"></div>
          <button class="home-btn home-btn-verify" type="submit">${iconUserCheck()} ${t("verifyBtn")}</button>
        </form>
        <p class="home-card-hint">${homeCardHint()}</p>
      </section>

      <section class="home-card" id="home-track">
        <h2 class="home-card-title">${t("trackTitle")}</h2>
        <form id="track-application-form" class="home-form">
          <label class="home-field" for="track-id">
            <span class="home-label">${t("trackingId")}</span>
            <input
              class="home-input"
              id="track-id"
              name="trackingId"
              type="text"
              placeholder="${escapeHtml(t("trackingPlaceholder"))}"
              required
              autocomplete="off"
            />
          </label>
          <label class="home-field" for="track-cnic">
            <span class="home-label">${t("cnic")}</span>
            <input
              class="home-input"
              id="track-cnic"
              name="cnic"
              type="text"
              inputmode="numeric"
              maxlength="13"
              placeholder="${escapeHtml(t("cnicPlaceholder"))}"
              required
              autocomplete="off"
            />
          </label>
          <div class="home-form-extra"></div>
          <button class="home-btn home-btn-track" type="submit">${iconTrack()} ${t("trackBtn")}</button>
        </form>
        <p class="home-card-hint">${homeCardHint()}</p>
      </section>
    </div>
    <nav class="home-mobile-bar" aria-label="Quick actions">
      <button class="home-mobile-btn" type="button" data-action="scroll-verify">${t("verifyBtn")}</button>
      <button class="home-mobile-btn home-mobile-btn-accent" type="button" data-action="scroll-track">${t("trackBtn")}</button>
    </nav>
  `);
}

function resolveVehicleFitnessByDocument(documentNumber) {
  const doc = documentNumber.trim();
  if (!doc) return null;
  return (
    findTokenByField("Certificate Number", doc) ||
    findTokenByField("Registration Number", doc) ||
    findTokenByField("Tracking ID", doc)
  );
}

async function handleTrackApplication(form) {
  if (isRecordsDisabledCached()) {
    showToast("Records are off");
    return;
  }
  if (!guardPublicLookup(form)) return;
  const trackingId = form.querySelector('[name="trackingId"]')?.value?.trim() ?? "";
  const cnic = normalizeCnic(form.querySelector('[name="cnic"]')?.value ?? "");
  if (!trackingId) {
    showToast("Enter Application Tracking ID");
    return;
  }
  if (!isValidCnic(cnic)) {
    showToast("Enter a valid 13-digit CNIC without dashes");
    return;
  }
  recordLookupAttempt();
  await hydratePublicPermit(trackingId);
  await hydratePublicRtaPermit(trackingId);
  const token =
    findTokenByField("Tracking ID", trackingId) ||
    (listSavedTokens().includes(trackingId) ? trackingId : null);
  const permitToken =
    findPermitTokenByField("Tracking ID", trackingId) ||
    findPermitTokenByField("Route Permit No", trackingId);
  const rtaPermitToken =
    findRtaPermitTokenByField("Tracking ID", trackingId) ||
    findRtaPermitTokenByField("Route Permit No", trackingId);
  if (!token && permitToken) {
    recordLookupAttempt();
    recordAnalyticsEvent(EVENT_TYPES.TRACK_LOOKUP, {
      success: true,
      trackingId,
      token: permitToken,
      kind: "permit",
    });
    navigate(publicPermitPath(permitToken));
    return;
  }
  if (!token && rtaPermitToken) {
    recordLookupAttempt();
    recordAnalyticsEvent(EVENT_TYPES.TRACK_LOOKUP, {
      success: true,
      trackingId,
      token: rtaPermitToken,
      kind: "rta",
    });
    navigate(publicRtaPermitPath(rtaPermitToken));
    return;
  }
  const renewalToken =
    findRenewalTokenByField("Tracking ID", trackingId) ||
    findRenewalTokenByField("Route Permit No", trackingId);
  if (!token && renewalToken) {
    recordLookupAttempt();
    recordAnalyticsEvent(EVENT_TYPES.TRACK_LOOKUP, {
      success: true,
      trackingId,
      token: renewalToken,
      kind: "renewal",
    });
    navigate(publicRenewalPath(renewalToken));
    return;
  }
  if (!token) {
    recordAnalyticsEvent(EVENT_TYPES.TRACK_LOOKUP, {
      success: false,
      trackingId,
      kind: "fitness",
    });
    showToast("No application found for this Tracking ID");
    return;
  }
  recordAnalyticsEvent(EVENT_TYPES.TRACK_LOOKUP, {
    success: true,
    trackingId,
    token,
    kind: "fitness",
  });
  navigate(followPath(token));
}

function resolvePermitByDocument(documentNumber) {
  const doc = String(documentNumber ?? "").trim();
  if (!doc) return null;
  const token =
    findPermitTokenByField("Route Permit No", doc) ||
    findPermitTokenByField("Vehicle Registration No", doc) ||
    findPermitTokenByField("Tracking ID", doc) ||
    resolvePermitToken(doc);
  return token ? getPublicPermit(token) : null;
}

function resolveRtaPermitByDocument(documentNumber) {
  const doc = String(documentNumber ?? "").trim();
  if (!doc) return null;
  const token =
    findRtaPermitTokenByField("Route Permit No", doc) ||
    findRtaPermitTokenByField("Vehicle Registration No", doc) ||
    findRtaPermitTokenByField("Tracking ID", doc) ||
    resolveRtaPermitToken(doc);
  return token ? getPublicRtaPermit(token) : null;
}

function applyEcitizenVerifyQuery(verifyForm) {
  if (!verifyForm) return;
  const params = new URLSearchParams(window.location.search);
  const licenseType = params.get("license_type");
  const shouldVerify = params.get("verify_license") === "1";
  if (!licenseType && !shouldVerify) return;
  const typeSel = verifyForm.querySelector('[name="licenseType"]');
  if (licenseType && typeSel && [...typeSel.options].some((opt) => opt.value === licenseType)) {
    typeSel.value = licenseType;
  }
  const tracking = params.get("tracking_id") || params.get("documentNumber") || "";
  const docInput = verifyForm.querySelector('[name="documentNumber"]');
  if (docInput && tracking) docInput.value = tracking;
  const cnicInput = verifyForm.querySelector('[name="cnic"]');
  const cnicRaw = params.get("cnic") || "";
  if (cnicInput && cnicRaw) cnicInput.value = cnicRaw.replace(/\D/g, "").slice(0, 13);
  typeSel?.dispatchEvent(new Event("change"));
  if (shouldVerify && tracking && isValidCnic(normalizeCnic(cnicRaw))) {
    void handleVerifyLicense(verifyForm);
  }
}

async function handleVerifyLicense(form) {
  if (isRecordsDisabledCached()) {
    showToast("Records are off");
    return;
  }
  if (!guardPublicLookup(form)) return;
  const licenseType = form.querySelector('[name="licenseType"]')?.value ?? "";
  const documentNumber = form.querySelector('[name="documentNumber"]')?.value?.trim() ?? "";
  const cnic = normalizeCnic(form.querySelector('[name="cnic"]')?.value ?? "");
  if (!documentNumber) {
    showToast("Enter Document Number");
    return;
  }
  if (!isValidCnic(cnic)) {
    showToast("Enter a valid 13-digit CNIC without dashes");
    return;
  }
  recordLookupAttempt();
  await hydratePublicPermit(documentNumber);
  await hydratePublicRtaPermit(documentNumber);
  await hydratePublicArmsLicense(documentNumber);
  const permit = resolvePermitByDocument(documentNumber);
  if (permit) {
    recordAnalyticsEvent(EVENT_TYPES.VERIFY_LOOKUP, {
      success: true,
      licenseType,
      token: permit.token,
      kind: "permit",
    });
    navigate(publicPermitPath(permit.token));
    return;
  }
  const rtaPermit = resolveRtaPermitByDocument(documentNumber);
  if (rtaPermit) {
    recordAnalyticsEvent(EVENT_TYPES.VERIFY_LOOKUP, {
      success: true,
      licenseType,
      token: rtaPermit.token,
      kind: "rta",
    });
    navigate(publicRtaPermitPath(rtaPermit.token));
    return;
  }
  if (licenseType === "arms_license") {
    const arms = resolveArmsLicenseForVerify(documentNumber, cnic);
    if (arms) {
      recordAnalyticsEvent(EVENT_TYPES.VERIFY_LOOKUP, {
        success: true,
        licenseType,
        token: arms.token,
        kind: "arms",
      });
      navigate(publicArmsLicensePath(arms.token));
      return;
    }
    recordAnalyticsEvent(EVENT_TYPES.VERIFY_LOOKUP, {
      success: false,
      licenseType,
      kind: "arms",
    });
    showToast("No arms license found for this tracking ID / license number and CNIC");
    return;
  }
  if (licenseType === "ptarenewal") {
    await hydratePublicRenewal(documentNumber);
    const renewalToken =
      findRenewalTokenByField("Tracking ID", documentNumber) ||
      findRenewalTokenByField("Route Permit No", documentNumber);
    const renewal = renewalToken ? getPublicRenewal(renewalToken) : null;
    if (renewal) {
      recordAnalyticsEvent(EVENT_TYPES.VERIFY_LOOKUP, {
        success: true,
        licenseType,
        token: renewal.token,
        kind: "renewal",
      });
      navigate(publicRenewalPath(renewal.token));
      return;
    }
    recordAnalyticsEvent(EVENT_TYPES.VERIFY_LOOKUP, {
      success: false,
      licenseType,
      kind: "renewal",
    });
    showToast("No PTA renewal found for this P.St.P / tracking number");
    return;
  }
  if (licenseType === "routepermits") {
    recordAnalyticsEvent(EVENT_TYPES.VERIFY_LOOKUP, {
      success: false,
      licenseType,
      kind: "permit",
    });
    showToast("No route permit found for this document number");
    return;
  }
  if (licenseType === "rtapermits") {
    recordAnalyticsEvent(EVENT_TYPES.VERIFY_LOOKUP, {
      success: false,
      licenseType,
      kind: "rta",
    });
    showToast("No RTA permit found for this document number");
    return;
  }
  if (licenseType !== "vehicle_fitness") {
    showToast("This demo supports Vehicle Fitness, Route Permit, RTA Permit, and Arms License verification");
    return;
  }
  const token = resolveVehicleFitnessByDocument(documentNumber);
  if (!token) {
    recordAnalyticsEvent(EVENT_TYPES.VERIFY_LOOKUP, {
      success: false,
      licenseType,
      kind: "fitness",
    });
    showToast("No certificate found for this document number");
    return;
  }
  recordAnalyticsEvent(EVENT_TYPES.VERIFY_LOOKUP, {
    success: true,
    licenseType,
    token,
    kind: "fitness",
  });
  navigate(followPath(token));
}

function adminLoginPage() {
  return `
    <div class="admin-login-page">
      <div class="admin-login-atmosphere" aria-hidden="true">
        <span class="admin-login-orb admin-login-orb-mint"></span>
        <span class="admin-login-orb admin-login-orb-lagoon"></span>
        <span class="admin-login-orb admin-login-orb-peach"></span>
        <span class="admin-login-watermark">DASTAK</span>
      </div>
      <header class="admin-login-bar">
        <div class="admin-login-identity">
          <span class="admin-login-logo-wrap">
            <img class="admin-login-logo" src="/images/logo-dastak.png" alt="Dastak" />
          </span>
          <span class="admin-login-identity-copy">
            <strong>DASTAK</strong>
            <em>Citizens platform</em>
          </span>
        </div>
        <div class="admin-login-bar-actions">
          <a class="admin-login-back-link" href="/">${iconGlobe()} Public site</a>
          <div class="admin-login-theme">${themeToggleButton()}</div>
        </div>
      </header>
      <div class="admin-login-center">
        <p class="admin-login-welcome">Staff workspace</p>
        <main class="admin-login-card">
          <h1 class="admin-login-heading">Sign in</h1>
          <p class="admin-login-lead">Enter your password to open the workspace for KP digital services. Location is required.</p>
          <form id="admin-login-form" class="admin-login-form" autocomplete="off">
            <label class="form-field" for="admin-password">
              <span class="form-label">Password</span>
              <div class="form-input-wrap admin-login-pw-wrap">
                <span class="form-field-icon" aria-hidden="true">${iconLock()}</span>
                <input
                  id="admin-password"
                  class="form-control"
                  name="password"
                  type="password"
                  placeholder="Enter password"
                  autocomplete="current-password"
                  required
                />
                <button class="admin-login-pw-toggle" type="button" data-action="admin-login-toggle-pw" aria-label="Show password">
                  ${iconPreview()}
                </button>
              </div>
            </label>
            <div id="admin-login-loc-banner" class="admin-login-loc-banner" hidden role="alert">
              <span class="admin-login-loc-banner-icon" aria-hidden="true">${iconPin()}</span>
              <p id="admin-login-loc-banner-text">Location permission is blocked. Click <strong>Enable Location</strong> for instructions.</p>
            </div>
            <div class="admin-login-actions" id="admin-login-actions">
              <button class="admin-login-enable-loc" id="admin-login-enable-loc" type="button" hidden>
                ${iconPin()} Enable Location
              </button>
              <button class="btn btn-primary admin-login-submit" type="submit">
                Continue ${iconArrowRight()}
              </button>
            </div>
          </form>
          <p class="admin-login-location" id="admin-login-location-note">After the password, a location popup opens. Sign-in stops if location is blocked.</p>
          <p class="admin-login-footnote">${iconLock()} Authorized staff only</p>
        </main>
      </div>
      <div id="admin-login-location-overlay" class="admin-login-loc-overlay" hidden>
        <div class="admin-login-loc-card" role="dialog" aria-modal="true" aria-labelledby="admin-login-loc-title" data-loc-mode="error">
          <div class="admin-login-loc-body" id="admin-login-loc-body"></div>
          <div class="admin-login-loc-actions" id="admin-login-loc-actions"></div>
        </div>
      </div>
      <div class="toast" id="toast"></div>
    </div>
  `;
}

function closeLoginLocationPopup() {
  const overlay = document.getElementById("admin-login-location-overlay");
  if (overlay) overlay.hidden = true;
}

const LOC_BLOCKED_FLAG = "dastak:loc-blocked";

function readLocBlockedFlag() {
  try {
    return sessionStorage.getItem(LOC_BLOCKED_FLAG) === "1";
  } catch {
    return false;
  }
}

function writeLocBlockedFlag(blocked) {
  try {
    if (blocked) sessionStorage.setItem(LOC_BLOCKED_FLAG, "1");
    else sessionStorage.removeItem(LOC_BLOCKED_FLAG);
  } catch {
    /* ignore */
  }
}

function setLoginLocationBlockedUi(blocked, reason = "denied") {
  const banner = document.getElementById("admin-login-loc-banner");
  const bannerText = document.getElementById("admin-login-loc-banner-text");
  const enableBtn = document.getElementById("admin-login-enable-loc");
  const actions = document.getElementById("admin-login-actions");
  const note = document.getElementById("admin-login-location-note");
  if (banner) banner.hidden = !blocked;
  if (enableBtn) enableBtn.hidden = !blocked;
  if (actions) actions.classList.toggle("is-loc-blocked", Boolean(blocked));
  if (bannerText) {
    bannerText.innerHTML =
      reason === "prompt"
        ? `Location is required for staff sign-in. Click <strong>Enable Location</strong> for instructions.`
        : `Location permission is blocked. Click <strong>Enable Location</strong> for instructions.`;
  }
  if (note) {
    note.textContent = blocked
      ? "Enable location, then continue with your password."
      : "After the password, a location popup opens. Sign-in stops if location is blocked.";
  }
  writeLocBlockedFlag(blocked && reason === "denied");
}

async function refreshLoginLocationPermission() {
  if (readLocBlockedFlag()) {
    setLoginLocationBlockedUi(true, "denied");
  }

  try {
    if (!navigator?.permissions?.query) {
      if (!readLocBlockedFlag()) setLoginLocationBlockedUi(true, "prompt");
      return;
    }
    const status = await navigator.permissions.query({ name: "geolocation" });
    const apply = () => {
      if (status.state === "granted") {
        writeLocBlockedFlag(false);
        setLoginLocationBlockedUi(false);
        return;
      }
      if (status.state === "denied") {
        setLoginLocationBlockedUi(true, "denied");
        return;
      }
      setLoginLocationBlockedUi(true, "prompt");
    };
    apply();
    status.onchange = apply;
  } catch {
    if (!readLocBlockedFlag()) setLoginLocationBlockedUi(true, "prompt");
  }
}

function loginLocationGuideMarkup() {
  const iconLockInline = `<span class="admin-login-loc-step-ico" aria-hidden="true">${iconLock()}</span>`;
  const iconInfoInline = `<span class="admin-login-loc-step-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 10v6"/><circle cx="12" cy="7.5" r="1" fill="currentColor" stroke="none"/></svg></span>`;
  const iconSettingsInline = `<span class="admin-login-loc-step-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9c.2.6.7 1 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg></span>`;
  return `
    <div class="admin-login-loc-guide">
      <div class="admin-login-loc-guide-hero">
        <img class="admin-login-loc-guide-logo" src="/images/logo-dastak.png" alt="" />
        <div class="admin-login-loc-guide-hero-copy">
          <p class="admin-login-loc-guide-kicker">Dastak staff access</p>
          <h2 id="admin-login-loc-title" class="admin-login-loc-guide-title">Allow location to continue</h2>
        </div>
      </div>
      <p class="admin-login-loc-guide-lead">Your browser is blocking location for this site. Turn it on once, then return here.</p>
      <div class="admin-login-loc-lang" role="tablist" aria-label="Guide language">
        <button type="button" class="admin-login-loc-lang-btn is-active" data-login-loc-lang="en" role="tab" aria-selected="true">English</button>
        <button type="button" class="admin-login-loc-lang-btn" data-login-loc-lang="ur" role="tab" aria-selected="false">اردو</button>
      </div>
      <div class="admin-login-loc-guide-panels">
        <ol class="admin-login-loc-guide-steps is-active" data-login-loc-panel="en" lang="en">
          <li>
            <span class="admin-login-loc-guide-num">1</span>
            <div>
              <strong>Open site controls</strong>
              <p>Click ${iconLockInline} lock, ${iconInfoInline} info, or ${iconSettingsInline} settings in the address bar</p>
            </div>
          </li>
          <li>
            <span class="admin-login-loc-guide-num">2</span>
            <div>
              <strong>Find Location</strong>
              <p>Open <em>Location</em> or <em>Site settings</em></p>
            </div>
          </li>
          <li>
            <span class="admin-login-loc-guide-num">3</span>
            <div>
              <strong>Switch to Allow</strong>
              <p>Change permission from Block to Allow</p>
            </div>
          </li>
          <li>
            <span class="admin-login-loc-guide-num">4</span>
            <div>
              <strong>Come back here</strong>
              <p>Refresh if needed, then tap <em>Try again</em></p>
            </div>
          </li>
        </ol>
        <ol class="admin-login-loc-guide-steps" data-login-loc-panel="ur" lang="ur" dir="rtl" hidden>
          <li>
            <span class="admin-login-loc-guide-num">1</span>
            <div>
              <strong>سائٹ کنٹرول کھولیں</strong>
              <p>ایڈریس بار میں ${iconLockInline} لاک، ${iconInfoInline} انفو یا ${iconSettingsInline} سیٹنگز پر کلک کریں</p>
            </div>
          </li>
          <li>
            <span class="admin-login-loc-guide-num">2</span>
            <div>
              <strong>لوکیشن تلاش کریں</strong>
              <p><em>Location</em> یا <em>Site settings</em> کھولیں</p>
            </div>
          </li>
          <li>
            <span class="admin-login-loc-guide-num">3</span>
            <div>
              <strong>Allow منتخب کریں</strong>
              <p>پرمیشن Block سے Allow کریں</p>
            </div>
          </li>
          <li>
            <span class="admin-login-loc-guide-num">4</span>
            <div>
              <strong>واپس آئیں</strong>
              <p>ضرورت ہو تو ریفریش کریں، پھر <em>Try again</em> دبائیں</p>
            </div>
          </li>
        </ol>
      </div>
      <a class="admin-login-loc-guide-help" href="https://support.google.com/chrome/answer/142065" target="_blank" rel="noopener noreferrer">
        ${iconHelp()} Browser help for location
      </a>
    </div>
  `;
}

function paintLoginLocationPopup(state) {
  const overlay = document.getElementById("admin-login-location-overlay");
  const card = overlay?.querySelector(".admin-login-loc-card");
  const body = document.getElementById("admin-login-loc-body");
  const actions = document.getElementById("admin-login-loc-actions");
  if (!overlay || !body || !actions) return;
  overlay.hidden = false;
  if (card) card.setAttribute("data-loc-mode", state.mode);

  if (state.mode === "ask" || state.mode === "error") {
    body.innerHTML = loginLocationGuideMarkup();
    actions.innerHTML = `
      <button class="btn btn-primary admin-login-loc-primary" type="button" data-login-loc-action="allow">Try again</button>
      <button class="btn btn-ghost admin-login-loc-secondary" type="button" data-login-loc-action="cancel">Close</button>
    `;
    return;
  }

  if (state.mode === "loading") {
    body.innerHTML = `
      <div class="admin-login-loc-guide admin-login-loc-guide-status">
        <span class="admin-login-loc-spinner" aria-hidden="true"></span>
        <h2 id="admin-login-loc-title" class="admin-login-loc-guide-title">Checking location</h2>
        <p class="admin-login-loc-guide-lead">Allow location in the browser prompt to continue.</p>
      </div>
    `;
    actions.innerHTML = `<button class="btn btn-primary admin-login-loc-primary" type="button" disabled>Waiting…</button>`;
    return;
  }

  if (state.mode === "ready") {
    body.innerHTML = `
      <div class="admin-login-loc-guide admin-login-loc-guide-status">
        <div class="admin-login-loc-guide-ok" aria-hidden="true">✓</div>
        <h2 id="admin-login-loc-title" class="admin-login-loc-guide-title">Location ready</h2>
        <p class="admin-login-loc-guide-lead">Place recorded for this staff sign-in. Open the workspace to continue.</p>
      </div>
    `;
    actions.innerHTML = `
      <button class="btn btn-primary admin-login-loc-primary" type="button" data-login-loc-action="continue">Open workspace</button>
      <button class="btn btn-ghost admin-login-loc-secondary" type="button" data-login-loc-action="cancel">Close</button>
    `;
  }
}

async function completeLoginWithLocation(password, location) {
  if (!loginAdmin(password, location)) {
    paintLoginLocationPopup({ mode: "error", message: "Location is required to sign in." });
    return;
  }
  const saved = await saveLoginLocation(location, getAdminSyncKey());
  if (!saved) showToast("Signed in. The location was not saved.");
  closeLoginLocationPopup();
  navigate("/admin/dashboard");
}

function runLoginLocationRequest() {
  const overlay = document.getElementById("admin-login-location-overlay");
  if (!overlay) return;
  paintLoginLocationPopup({ mode: "loading" });
  void requestLoginLocation()
    .then((location) => {
      writeLocBlockedFlag(false);
      setLoginLocationBlockedUi(false);
      overlay.dataset.pendingLocation = JSON.stringify(location);
      const password = overlay.dataset.pendingPassword || "";
      if (password) {
        paintLoginLocationPopup({ mode: "ready", location });
        return;
      }
      closeLoginLocationPopup();
      showToast("Location enabled. Enter your password to continue.");
    })
    .catch((error) => {
      const code = Number(error?.code);
      if (code === 1) setLoginLocationBlockedUi(true, "denied");
      else setLoginLocationBlockedUi(true, "prompt");
      paintLoginLocationPopup({ mode: "error" });
    });
}

function bindLoginLocationPopup() {
  const overlay = document.getElementById("admin-login-location-overlay");
  const enableBtn = document.getElementById("admin-login-enable-loc");
  if (enableBtn && enableBtn.dataset.bound !== "1") {
    enableBtn.dataset.bound = "1";
    enableBtn.addEventListener("click", () => {
      const form = document.getElementById("admin-login-form");
      const password = form?.querySelector('[name="password"]')?.value ?? "";
      if (overlay && password) overlay.dataset.pendingPassword = password;
      paintLoginLocationPopup({ mode: "error" });
    });
  }
  if (!overlay || overlay.dataset.bound === "1") return;
  overlay.dataset.bound = "1";
  overlay.addEventListener("click", (event) => {
    if (event.target.id === "admin-login-location-overlay") {
      closeLoginLocationPopup();
      const submit = document.querySelector(".admin-login-submit");
      if (submit) submit.disabled = false;
      return;
    }
    const langBtn = event.target.closest("[data-login-loc-lang]");
    if (langBtn) {
      const lang = langBtn.getAttribute("data-login-loc-lang");
      overlay.querySelectorAll("[data-login-loc-lang]").forEach((el) => {
        const active = el === langBtn;
        el.classList.toggle("is-active", active);
        el.setAttribute("aria-selected", active ? "true" : "false");
      });
      overlay.querySelectorAll("[data-login-loc-panel]").forEach((panel) => {
        const active = panel.getAttribute("data-login-loc-panel") === lang;
        panel.classList.toggle("is-active", active);
        panel.hidden = !active;
      });
      return;
    }
    const btn = event.target.closest("[data-login-loc-action]");
    if (!btn) return;
    const action = btn.getAttribute("data-login-loc-action");
    const submit = document.querySelector(".admin-login-submit");
    if (action === "cancel") {
      closeLoginLocationPopup();
      if (submit) submit.disabled = false;
      return;
    }
    if (action === "allow") {
      runLoginLocationRequest();
      return;
    }
    if (action === "continue") {
      let location = null;
      try {
        location = JSON.parse(overlay.dataset.pendingLocation || "null");
      } catch {
        location = null;
      }
      const password = overlay.dataset.pendingPassword || "";
      btn.disabled = true;
      void completeLoginWithLocation(password, location).finally(() => {
        if (submit) submit.disabled = false;
      });
    }
  });
}

const RENEW_DRAFT_KEY = "dastak:renew-draft";
const ANALYTICS_PERIOD_KEY = "dastak:analytics-period";
const ANALYTICS_ROWS_CACHE_KEY = "dastak:analytics-rows-cache";

function readAnalyticsPeriodDays() {
  const fromUrl = new URLSearchParams(window.location.search).get("period");
  if (fromUrl === "30") return 30;
  if (fromUrl === "7") return 7;
  const stored = parseInt(sessionStorage.getItem(ANALYTICS_PERIOD_KEY) || "7", 10);
  return stored === 30 ? 30 : 7;
}
let certListSearchTimer = null;

function readRenewDraft() {
  try {
    const raw = sessionStorage.getItem(RENEW_DRAFT_KEY);
    sessionStorage.removeItem(RENEW_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.values) return null;
    return parsed;
  } catch {
    return null;
  }
}

function normalizeSearchKey(value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[\s.\-_/]/g, "");
}

function certSearchTermMatches(term, hay, regNorm) {
  const needle = term.toLowerCase().trim();
  if (!needle) return true;
  if (hay.includes(needle)) return true;
  const compact = normalizeSearchKey(needle);
  if (!compact) return true;
  if (normalizeSearchKey(hay).includes(compact)) return true;
  if (regNorm && regNorm.includes(compact)) return true;
  return false;
}

function isRecentlySaved(token, maxAgeMs = 24 * 60 * 60 * 1000) {
  const iso = readCertLastSavedIso(token);
  if (!iso) return false;
  const t = new Date(iso).getTime();
  return Number.isFinite(t) && Date.now() - t >= 0 && Date.now() - t < maxAgeMs;
}

function localOnlyCertRows(filters) {
  const q = String(filters.q ?? "").trim();
  const district = String(filters.district ?? "").trim();
  const status = String(filters.status ?? "").trim();
  const expiringDays = filters.expiring === "30" ? 30 : 0;

  return listSavedTokens()
    .filter((token) => token !== FOLLOW_TOKEN)
    .filter((token) => !isDefaultDemoLocalSave(token))
    .filter((token) => {
      if (!isCertificateSaved(token)) return false;
      const tracking = getCertificateForEdit(token).values["Tracking ID"];
      if (!certificateLiveOnSite(token, tracking)) return true;
      return isRecentlySaved(token);
    })
    .map((token) => {
      const summary = getCertificateSummary(token);
      const { values, status: certStatus } = getCertificateForEdit(token);
      return {
        token,
        applicant: summary.applicant,
        registrationNumber: String(values["Registration Number"] ?? "").trim(),
        trackingId: String(values["Tracking ID"] ?? "").trim(),
        certificateNumber: summary.certificateNumber,
        district: String(values["District"] ?? "").trim(),
        service: String(values["Service"] ?? "").trim(),
        issueDate: String(values["Issue Date"] ?? "").trim(),
        expiryDate: String(values["Expiry Date"] ?? "").trim(),
        status: certStatus,
        daysLeft: daysUntilExpiry(values["Expiry Date"]),
        updatedAt: readCertLastSavedIso(token),
        localOnly: true,
      };
    })
    .filter((row) => {
      if (district && row.district !== district) return false;
      if (status && row.status !== status) return false;
      if (expiringDays > 0) {
        if (row.daysLeft == null || row.daysLeft < 0 || row.daysLeft > expiringDays) return false;
      }
      if (!q) return true;
      const hay = [row.applicant, row.registrationNumber, row.trackingId, row.certificateNumber, row.token]
        .join(" ")
        .toLowerCase();
      const regNorm = normalizeSearchKey(row.registrationNumber);
      const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
      return terms.every((term) => certSearchTermMatches(term, hay, regNorm));
    })
    .sort(compareCertsNewestFirst);
}

function certListInitials(name) {
  const parts = String(name ?? "—")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);
  if (!parts.length) return "?";
  return parts.map((p) => p[0]?.toUpperCase() ?? "").join("");
}

function certificateLiveOnSite(token, trackingId) {
  const tracking = String(trackingId ?? "").trim();
  const id = String(token ?? "").trim();
  return (
    !!(tracking && findPublishedEntry(tracking)) ||
    !!(id && findPublishedEntry(id)) ||
    !!(tracking && findDeployedPublishedEntry(tracking)) ||
    !!(id && findDeployedPublishedEntry(id))
  );
}

function registryStatusBadge(item) {
  if (item.localOnly) {
    return `<span class="cert-badge cert-badge-local" title="On this device only — not on the website yet">Draft</span>`;
  }
  if (item.serverPublished || certificateLiveOnSite(item.token, item.trackingId)) {
    return `<span class="cert-badge cert-badge-live" title="On the live site (database / API)">Live</span>`;
  }
  return `<span class="cert-badge cert-badge-default" title="In registry but not published yet">Pending</span>`;
}

const registrySelectedTokens = new Set();

function renderCertListItemHtml(item, activeToken) {
  const daysLeft = item.daysLeft ?? daysUntilExpiry(item.expiryDate);
  const localBadge = registryStatusBadge(item);
  const issueLabel = formatCertListDate(item.issueDate);
  const service = String(item.service ?? "").trim();
  const district = String(item.district ?? "").trim();
  const registration = item.registrationNumber || "No registration";
  const selected = registrySelectedTokens.has(item.token);
  return `
    <div class="cert-list-item-row${selected ? " is-selected" : ""}" data-registry-token="${escapeHtml(item.token)}">
      <label class="cert-list-select" data-action="registry-select" data-token="${escapeHtml(item.token)}">
        <input type="checkbox" ${selected ? "checked" : ""} />
        <span class="visually-hidden">Select ${escapeHtml(item.applicant || "certificate")}</span>
      </label>
      <a
        class="cert-list-item${item.token === activeToken ? " active" : ""}${item.localOnly ? " cert-list-item-local" : ""}"
        href="/admin/dashboard?token=${encodeURIComponent(item.token)}"
      >
        <span class="cert-list-avatar" aria-hidden="true">${escapeHtml(certListInitials(item.applicant))}</span>
        <span class="cert-list-body">
          <span class="cert-list-top">
            <strong class="cert-list-name">${escapeHtml(item.applicant || "—")}</strong>
            <span class="cert-list-badges">
              ${certSidebarExpiryBadge(daysLeft)}
              ${localBadge}
            </span>
          </span>
          <span class="cert-list-reg">${escapeHtml(registration)}</span>
          <span class="cert-list-meta">
            ${district ? `<span class="cert-list-district">${escapeHtml(district)}</span>` : ""}
            ${service ? `<span class="cert-list-service">${escapeHtml(service)}</span>` : ""}
            ${issueLabel ? `<span class="cert-list-date">Issued ${escapeHtml(issueLabel)}</span>` : ""}
            <span class="cert-list-id">${escapeHtml(item.trackingId || item.token)}</span>
          </span>
        </span>
        <span class="cert-list-open">${iconArrowRight()} Open</span>
      </a>
      <div class="cert-list-row-actions">
        <button
          type="button"
          class="cert-list-action-btn"
          data-action="download-pdf"
          data-token="${escapeHtml(item.token)}"
          title="Download PDF"
          aria-label="Download PDF for ${escapeHtml(item.applicant || "certificate")}"
        >${iconDownload()}</button>
        <button
          type="button"
          class="cert-list-action-btn cert-list-renew-btn"
          data-action="renew-cert-registry"
          data-token="${escapeHtml(item.token)}"
          title="Renew certificate"
          aria-label="Renew ${escapeHtml(item.applicant || "certificate")}"
        >${iconPlus()}</button>
      </div>
    </div>
  `;
}

function certQuickFilterChip(id, label, activeQuick) {
  const active = activeQuick === id ? " is-active" : "";
  return `<button type="button" class="admin-filter-chip${active}" data-action="cert-quick-filter" data-quick="${id}">${label}</button>`;
}

function renderRegistryBulkBar() {
  const count = registrySelectedTokens.size;
  return `
    <div class="registry-bulk-bar" id="registry-bulk-bar"${count ? "" : " data-empty=1"}>
      <label class="registry-bulk-select-all" data-action="registry-select-page">
        <input type="checkbox" />
        Select page
      </label>
      <p class="registry-bulk-count" id="registry-bulk-count">${count} selected</p>
      <div class="registry-bulk-actions">
        <button class="registry-bulk-btn" type="button" data-action="registry-bulk-download" ${count ? "" : "disabled"}>
          ${iconDownload()} Download PDF
        </button>
        <button class="registry-bulk-btn registry-bulk-btn-danger" type="button" data-action="registry-bulk-delete" ${count ? "" : "disabled"}>
          ${iconTrash()} Delete
        </button>
        <button class="registry-bulk-btn registry-bulk-btn-ghost" type="button" data-action="registry-clear-selection" ${count ? "" : "disabled"}>
          Clear
        </button>
      </div>
    </div>
  `;
}

function visibleRegistryTokens() {
  return [...document.querySelectorAll("#cert-list [data-registry-token]")]
    .map((row) => row.getAttribute("data-registry-token"))
    .filter(Boolean);
}

function updateRegistryBulkBar() {
  const bar = document.getElementById("registry-bulk-bar");
  const countEl = document.getElementById("registry-bulk-count");
  const count = registrySelectedTokens.size;
  if (countEl) countEl.textContent = `${count} selected`;
  if (bar) bar.toggleAttribute("data-empty", count === 0);
  bar?.querySelectorAll("[data-action='registry-bulk-download'], [data-action='registry-bulk-delete'], [data-action='registry-clear-selection']").forEach((btn) => {
    btn.disabled = count === 0;
  });
  const visible = visibleRegistryTokens();
  const pageBox = bar?.querySelector(".registry-bulk-select-all input");
  if (pageBox) {
    pageBox.checked = visible.length > 0 && visible.every((token) => registrySelectedTokens.has(token));
    pageBox.indeterminate = visible.some((token) => registrySelectedTokens.has(token)) && !pageBox.checked;
  }
  document.querySelectorAll("#cert-list [data-registry-token]").forEach((row) => {
    const token = row.getAttribute("data-registry-token");
    const on = registrySelectedTokens.has(token);
    row.classList.toggle("is-selected", on);
    const box = row.querySelector(".cert-list-select input");
    if (box) box.checked = on;
  });
}

function renderRegistryTools() {
  return `
    <div class="admin-registry-tools-body">
      <button class="admin-list-tool" type="button" data-action="export-json">${iconDownload()} Export JSON</button>
      <button class="admin-list-tool" type="button" data-action="export-csv">${iconDownload()} Export CSV</button>
      <label class="admin-list-tool import-label">
        Import JSON
        <input type="file" accept="application/json,.json" data-import="json" hidden />
      </label>
      <label class="admin-list-tool import-label">
        Import CSV
        <input type="file" accept=".csv,text/csv" data-import="csv" hidden />
      </label>
    </div>
  `;
}

function renderCertListMessage({ title, body, action = "" }) {
  return `
    <div class="admin-registry-empty">
      <p class="admin-registry-empty-title">${escapeHtml(title)}</p>
      <p class="admin-registry-empty-body">${escapeHtml(body)}</p>
      ${action}
    </div>
  `;
}

function renderCertSidebar(activeToken, { fullPage = false } = {}) {
  const filters = readCertListFilters();
  const collapsed = !fullPage && readRegistryCollapsed();
  const sort = filters.sort || "issue-desc";
  const panelClass = fullPage ? " admin-list-panel-full" : collapsed ? " is-collapsed" : "";

  return `
    <aside class="admin-list-panel${panelClass}" id="admin-registry-panel">
      <div class="admin-list-panel-head">
        <div>
          <h2 class="admin-list-panel-title"><span class="admin-title-icon">${iconRegistry()}</span>${fullPage ? "Certificates" : "Registry"}</h2>
          <p class="admin-list-panel-count" id="cert-list-count">Loading…</p>
        </div>
        ${
          fullPage
            ? `<div class="admin-registry-head-aside">
                <div id="admin-context-kpis" class="admin-context-kpis" hidden aria-live="polite"></div>
                ${renderRegistryTools()}
              </div>`
            : `<button
          type="button"
          class="admin-registry-collapse-btn"
          data-action="toggle-registry-panel"
          aria-expanded="${collapsed ? "false" : "true"}"
          aria-controls="admin-registry-panel-body"
          title="${collapsed ? "Show registry" : "Hide registry"}"
        >${collapsed ? "Show" : "Hide"}</button>`
        }
      </div>
      <div class="admin-registry-panel-body" id="admin-registry-panel-body"${collapsed ? " hidden" : ""}>
        <div class="admin-registry-toolbar">
          <div class="admin-list-search">
            <span class="admin-list-search-icon">${iconSearch()}</span>
            <input
              id="cert-list-search"
              class="form-control admin-list-search-input"
              type="search"
              placeholder="Search name, registration, or tracking ID…"
              autocomplete="off"
              value="${escapeHtml(filters.q)}"
            />
          </div>
          <div class="admin-list-quick-filters" role="group" aria-label="Quick filters">
            ${certQuickFilterChip("", "All", filters.quick || "")}
            ${certQuickFilterChip("live", "Live", filters.quick || "")}
            ${certQuickFilterChip("local", "Local", filters.quick || "")}
            ${certQuickFilterChip("pending", "Pending", filters.quick || "")}
            ${certQuickFilterChip("expiring", "Expiring ≤30d", filters.quick || "")}
          </div>
          <div class="admin-list-filters">
            <select id="cert-list-district" class="form-control form-control-sm" aria-label="District filter">
              ${districtFilterOptionsHtml(filters.district)}
            </select>
            <select id="cert-list-status" class="form-control form-control-sm" aria-label="Status filter">
              ${statusFilterOptionsHtml(filters.status)}
            </select>
            <select id="cert-list-expiring" class="form-control form-control-sm" aria-label="Expiry filter">
              <option value=""${filters.expiring === "" ? " selected" : ""}>Any expiry</option>
              <option value="30"${filters.expiring === "30" ? " selected" : ""}>Expiring ≤ 30 days</option>
            </select>
            <select id="cert-list-sort" class="form-control form-control-sm" aria-label="Sort order">
              <option value="issue-desc"${sort === "issue-desc" ? " selected" : ""}>Newest first</option>
              <option value="expiry-asc"${sort === "expiry-asc" ? " selected" : ""}>Expiry soonest</option>
              <option value="name-asc"${sort === "name-asc" ? " selected" : ""}>Name A–Z</option>
            </select>
          </div>
        </div>
        ${renderRegistryBulkBar()}
        ${
          fullPage
            ? ""
            : `<details class="admin-registry-tools">
          <summary class="admin-registry-tools-summary">Registry tools</summary>
          ${renderRegistryTools()}
        </details>`
        }
        <div class="cert-list" id="cert-list">${renderCertListSkeleton(fullPage ? 8 : 6)}</div>
        <div class="cert-list-pager" id="cert-list-pager" hidden></div>
      </div>
    </aside>
  `;
}

async function populateAdminCertList(activeToken) {
  const listEl = document.getElementById("cert-list");
  const countEl = document.getElementById("cert-list-count");
  const pagerEl = document.getElementById("cert-list-pager");
  if (!listEl) return;

  listEl.innerHTML = renderCertListSkeleton();

  const filters = readCertListFilters();
  const page = readCertListPage();

  let data = null;
  try {
    data = await fetchAdminCertificateList({ page, limit: 25, filters });
  } catch {
    data = null;
  }

  const serverItems = (data?.items ?? [])
    .filter(
      (item) =>
        item.token !== FOLLOW_TOKEN &&
        !isPublishedSuppressed(item.token) &&
        !isPublishedSuppressed(item.trackingId)
    )
    .map((item) => ({
      ...item,
      serverPublished: true,
      updatedAt: preferNewerUpdatedAt(item.updatedAt, readCertLastSavedIso(item.token)),
    }));
  const deployedTracking = new Set(
    serverItems.map((item) => String(item.trackingId ?? "").trim()).filter(Boolean)
  );
  const localRows =
    page === 1
      ? localOnlyCertRows(filters).filter((row) => !deployedTracking.has(String(row.trackingId ?? "").trim()))
      : [];

  if (!data && !localRows.length) {
    listEl.innerHTML = renderCertListMessage({
      title: "Registry is offline",
      body: "Could not load the live list. Start the Worker APIs, or open a certificate by link ID.",
    });
    if (countEl) countEl.textContent = "Unavailable";
    if (pagerEl) pagerEl.hidden = true;
    return;
  }

  let mergedItems = [...localRows, ...serverItems];
  mergedItems = applyCertQuickFilter(mergedItems, filters.quick, (item) =>
    Boolean(item.serverPublished || certificateLiveOnSite(item.token, item.trackingId))
  );
  mergedItems = sortCertListItems(mergedItems, filters.sort || "issue-desc");
  const itemsHtml = mergedItems.map((item) => renderCertListItemHtml(item, activeToken)).join("");

  listEl.innerHTML =
    itemsHtml ||
    renderCertListMessage({
      title: "No certificates match",
      body: "Try another search, or clear filters to see the full registry.",
      action: `<button class="btn btn-ghost" type="button" data-action="cert-clear-filters">Clear filters</button>`,
    });

  if (countEl) {
    const total = (data?.total ?? 0) + (page === 1 ? localRows.length : 0);
    const totalPages = data?.totalPages ?? 1;
    countEl.textContent =
      data != null
        ? totalPages > 1
          ? `${total} certificates · page ${page} of ${totalPages}`
          : `${total} certificate${total === 1 ? "" : "s"}`
        : `${localRows.length} on this device`;
  }

  if (pagerEl && data && data.totalPages > 1) {
    pagerEl.hidden = false;
    pagerEl.innerHTML = `
      <button class="btn btn-ghost btn-sm" type="button" id="cert-list-prev" ${page <= 1 ? "disabled" : ""}>Previous</button>
      <span class="cert-list-pager-label">Page ${page} / ${data.totalPages}</span>
      <button class="btn btn-ghost btn-sm" type="button" id="cert-list-next" ${page >= data.totalPages ? "disabled" : ""}>Next</button>
    `;
  } else if (pagerEl) {
    pagerEl.hidden = true;
    pagerEl.innerHTML = "";
  }

  document.getElementById("cert-list-prev")?.addEventListener("click", () => {
    writeCertListPage(Math.max(1, readCertListPage() - 1));
    void populateAdminCertList(activeToken);
  });
  document.getElementById("cert-list-next")?.addEventListener("click", () => {
    writeCertListPage(readCertListPage() + 1);
    void populateAdminCertList(activeToken);
  });

  updateRegistryBulkBar();

  listEl.querySelectorAll(".cert-list-item").forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      if (!confirmLeaveDirtyEditor()) return;
      const url = new URL(link.href);
      sessionStorage.setItem("dastak:editor-token", url.searchParams.get("token") || FOLLOW_TOKEN);
      navigate(`${url.pathname}${url.search}`, { skipDirtyCheck: true });
    });
  });
}

function bindAdminCertListControls(activeToken) {
  const applyFilters = () => {
    const search = document.getElementById("cert-list-search");
    const district = document.getElementById("cert-list-district");
    const status = document.getElementById("cert-list-status");
    const expiring = document.getElementById("cert-list-expiring");
    const sortEl = document.getElementById("cert-list-sort");
    const prev = readCertListFilters();
    writeCertListFilters({
      q: search?.value ?? "",
      district: district?.value ?? "",
      status: status?.value ?? "",
      expiring: expiring?.value ?? "",
      sort: sortEl?.value ?? prev.sort ?? "issue-desc",
      quick: prev.quick ?? "",
    });
    writeCertListPage(1);
    void populateAdminCertList(activeToken);
  };

  const search = document.getElementById("cert-list-search");
  if (search) {
    search.addEventListener("input", () => {
      window.clearTimeout(certListSearchTimer);
      certListSearchTimer = window.setTimeout(applyFilters, 350);
    });
    search.addEventListener("search", applyFilters);
  }

  for (const id of ["cert-list-district", "cert-list-status", "cert-list-expiring", "cert-list-sort"]) {
    document.getElementById(id)?.addEventListener("change", applyFilters);
  }
}

function isRegistryLiveItem(item) {
  return Boolean(item.serverPublished || certificateLiveOnSite(item.token, item.trackingId));
}

async function refreshAdminContextKpis() {
  const el = document.getElementById("admin-context-kpis");
  if (!el) return;
  let live = 0;
  let pending = 0;
  let local = 0;
  let expiring = 0;
  try {
    const data = await fetchAdminCertificateList({ page: 1, limit: 100, filters: readCertListFilters() });
    for (const item of data?.items ?? []) {
      if (isRegistryLiveItem(item)) live += 1;
      else pending += 1;
      const d = item.daysLeft ?? daysUntilExpiry(item.expiryDate);
      if (d != null && d >= 0 && d <= 30) expiring += 1;
    }
  } catch {
    /* offline */
  }
  local = localOnlyCertRows({ q: "", district: "", status: "", expiring: "", sort: "issue-desc", quick: "" }).length;
  el.hidden = false;
  el.innerHTML = `
    <span class="admin-kpi-chip admin-kpi-live"><strong>${live}</strong> live</span>
    <span class="admin-kpi-chip admin-kpi-warn"><strong>${expiring}</strong> expiring</span>
    <span class="admin-kpi-chip"><strong>${pending}</strong> pending</span>
    <span class="admin-kpi-chip"><strong>${local}</strong> local</span>
  `;
}

function isAdminEditorOpen() {
  const params = new URLSearchParams(window.location.search);
  const view = params.get("view");
  if (
    view === "permits" ||
    view === "permit-analytics" ||
    view === "rta-permits" ||
    view === "rta-permit-analytics" ||
    view === "arms-licenses" ||
    view === "pta-renewals" ||
    view === "pta-renewal-analytics" ||
    view === "analytics"
  )
    return false;
  if (params.get("create") === "1") return true;
  return Boolean(params.get("token")?.trim());
}

function isPermitSectionOpen() {
  return new URLSearchParams(window.location.search).get("view") === "permits";
}

function isPermitEditorOpen() {
  if (!isPermitSectionOpen()) return false;
  const params = new URLSearchParams(window.location.search);
  return params.get("create") === "1" || Boolean(params.get("token")?.trim());
}

function isRenewalSectionOpen() {
  return new URLSearchParams(window.location.search).get("view") === "pta-renewals";
}

function isRenewalEditorOpen() {
  if (!isRenewalSectionOpen()) return false;
  const params = new URLSearchParams(window.location.search);
  return params.get("create") === "1" || Boolean(params.get("token")?.trim());
}

function isRtaPermitSectionOpen() {
  return new URLSearchParams(window.location.search).get("view") === "rta-permits";
}

function isRtaPermitEditorOpen() {
  if (!isRtaPermitSectionOpen()) return false;
  const params = new URLSearchParams(window.location.search);
  return params.get("create") === "1" || Boolean(params.get("token")?.trim());
}

function isArmsLicenseSectionOpen() {
  return new URLSearchParams(window.location.search).get("view") === "arms-licenses";
}

function isArmsLicenseEditorOpen() {
  if (!isArmsLicenseSectionOpen()) return false;
  const params = new URLSearchParams(window.location.search);
  return params.get("create") === "1" || Boolean(params.get("token")?.trim());
}

function renderRegistryPage() {
  return `
    <div class="admin-registry-page">
      ${renderCertSidebar("", { fullPage: true })}
    </div>
  `;
}

function isA4PrintSectionCollapsed(values) {
  try {
    const collapsedPref = sessionStorage.getItem("dastak:admin-a4-panel-collapsed");
    if (collapsedPref === "0") return false;
    if (collapsedPref === "1") return true;
  } catch {
    /* ignore */
  }
  const tmpl = newCertificateTemplate().values;
  const keys = FORM_SECTIONS.find((s) => s.title === "A4 print certificate")?.fields ?? [];
  return keys.every((k) => String(values[k] ?? "").trim() === String(tmpl[k] ?? "").trim());
}

function renderFormSectionHead(step, title, desc, extra = "") {
  return `
    <div class="admin-form-panel-head">
      <span class="admin-form-step">${step}</span>
      <div class="admin-form-panel-head-text">
        <h3 class="admin-form-panel-title">${escapeHtml(title)}</h3>
        ${desc ? `<p class="admin-form-panel-desc">${escapeHtml(desc)}</p>` : ""}
      </div>
      ${extra}
    </div>
  `;
}

function renderFormSections(data) {
  return FORM_SECTIONS.map((section, index) => {
    const slug = formSectionSlug(section.title);
    const isA4 = section.title === "A4 print certificate";
    const collapsed = isA4 && isA4PrintSectionCollapsed(data.values);
    const panelClass = isA4 ? " admin-form-panel-collapsible" : "";
    const bodyHidden = collapsed ? " hidden" : "";
    const toggleBtn = isA4
      ? `<button type="button" class="admin-form-panel-toggle" data-action="toggle-a4-panel" aria-expanded="${collapsed ? "false" : "true"}">${collapsed ? "Show" : "Hide"}</button>`
      : "";
    const fields = section.fields
      .map((label) => {
        const html = fieldInput(label, data.values[label] ?? "");
        return html;
      })
      .join("");
    const extra = section.title === "Vehicle" ? fitnessFeeCalculatorHtml(data.values["Late Months"]) : "";
    return `
      <section class="admin-form-panel${panelClass}" id="admin-section-${slug}" data-form-section="${slug}">
        ${renderFormSectionHead(index + 2, section.title, section.desc, toggleBtn)}
        <div class="form-grid admin-form-panel-body"${bodyHidden}>${fields}${extra}</div>
      </section>
    `;
  }).join("");
}

function renderEditorSectionNav() {
  const items = [
    { title: "Link", slug: "link-status" },
    ...FORM_SECTIONS.map((section) => ({
      title: section.nav || section.title,
      slug: formSectionSlug(section.title),
    })),
  ];
  const links = items
    .map(
      (item) =>
        `<button type="button" class="admin-section-nav-link" data-action="scroll-form-section" data-section="${item.slug}">${escapeHtml(item.title)}</button>`
    )
    .join("");
  return `<nav class="admin-section-nav" aria-label="Form sections">${links}</nav>`;
}

function renderEditorStickyActions() {
  return `
    <div class="admin-editor-sticky-bar" id="admin-editor-sticky-bar">
      ${renderEditorSectionNav()}
    </div>
  `;
}

function renderCertEditor(token, data, isCreate) {
  const serialRaw = String(data.values["Serial Number"] ?? "").trim();
  const serialDisplay = escapeHtml(serialRaw ? `#${serialRaw}` : "—");
  const certNo = escapeHtml(data.values["Certificate Number"] || "—");
  const trackingRaw = String(data.values["Tracking ID"] ?? "").trim();
  const tracking = escapeHtml(trackingRaw || "—");
  const publicVerifyUrl = followLinkPublic(publicSiteOrigin(), token);
  const onLiveSite = !isCreate && certificateLiveOnSite(token, trackingRaw);
  const savedLocally = !isCreate && isCertificateSaved(token);
  const statusChip = isCreate
    ? `<span class="admin-hero-chip admin-hero-chip-draft">Draft</span>`
    : onLiveSite
      ? `<span class="admin-hero-chip admin-hero-chip-live">Live on site</span>`
      : savedLocally
        ? `<span class="admin-hero-chip admin-hero-chip-local">Saved locally</span>`
        : `<span class="admin-hero-chip admin-hero-chip-draft">Not published</span>`;
  const statusDetail = isCreate
    ? "Complete the form and save to generate a public follow link."
    : onLiveSite
      ? `<span class="admin-hero-url">${escapeHtml(publicVerifyUrl)}</span>`
      : savedLocally
        ? "Saved on this device — use Save to publish to the live database."
        : "Save this record to push it to the live website.";
  const lastSaved = !isCreate ? formatCertLastSaved(token) : "";
  const tokenStats = !isCreate ? aggregateTokenStats(getAnalyticsEvents(), token) : { views: 0, prints: 0 };
  const analyticsHref = `/admin/dashboard?view=analytics${trackingRaw ? `&track=${encodeURIComponent(trackingRaw)}` : ""}`;
  const syncBits = [];
  if (lastSaved) syncBits.push(`Last saved ${escapeHtml(lastSaved)}`);
  if (onLiveSite) syncBits.push("Live on site / database");
  else if (savedLocally) syncBits.push("Saved on this device — publish with Save");
  else if (!isCreate) syncBits.push("Not published yet");
  const syncLine = syncBits.length ? `<p class="admin-editor-sync-line">${syncBits.join(" · ")}</p>` : "";
  return `
    <div class="admin-editor-page">
      <div class="admin-editor-pane">
        <a class="admin-back-registry" href="/admin/dashboard?view=registry" data-action="back-registry">${iconArrowLeft()} Back to registry</a>
        <section class="admin-editor-hero">
          <div class="admin-editor-hero-main">
            <p class="admin-editor-kicker">${isCreate ? "New record" : "Editing"}</p>
            <h2 class="admin-editor-title">${isCreate ? "New certificate" : escapeHtml(data.values["Applicant Name"] || "Certificate")}</h2>
            <div class="admin-editor-tags">
              ${statusChip}
              <span class="admin-editor-tag">${certNo}</span>
              <span class="admin-editor-tag">${tracking}</span>
            </div>
            <p class="admin-editor-status-detail">${statusDetail}</p>
            ${syncLine}
            ${
              isCreate
                ? ""
                : `<a class="admin-editor-analytics-link" href="${escapeHtml(analyticsHref)}">${iconChart()} Views &amp; prints (${tokenStats.views} / ${tokenStats.prints})</a>`
            }
          </div>
          <div class="admin-action-bar">
            <button class="admin-btn-pill" type="button" data-action="copy">${iconCopy()} Copy link</button>
            <a class="admin-btn-pill" id="open-cert-link" href="${followLinkPublic(publicSiteOrigin(), token)}" target="_blank" rel="noreferrer">${iconPreview()} Preview</a>
            <a class="admin-btn-pill" id="open-print-link" href="${printPath(token)}" target="_blank" rel="noreferrer">${iconPrint()} Print A4</a>
            <button class="admin-btn-pill admin-btn-pill-teal" type="button" data-action="download-pdf" data-token="${escapeHtml(token)}">${iconDownload()} PDF</button>
            ${
              isCreate
                ? ""
                : `<button class="admin-btn-pill" type="button" data-action="renew-cert">${iconPlus()} Renew</button>`
            }
          </div>
        </section>

        ${renderEditorStickyActions()}

        <form id="cert-editor" class="admin-editor-card" autocomplete="off">
          <div id="admin-duplicate-reg-alert" class="admin-inline-alert" hidden role="alert"></div>
          <section class="admin-form-panel admin-form-panel-accent" id="admin-section-link-status" data-form-section="link-status">
            ${renderFormSectionHead(1, "Link & status", "Public URL slug and certificate status")}
            <div class="form-row form-row-token">
              <label class="form-field" for="link-token">
                <span class="form-label">Link ID (URL slug)</span>
                <div class="form-input-wrap">
                  <span class="form-field-icon">${fieldIcon("linkToken")}</span>
                  <input id="link-token" class="form-control" name="linkToken" type="text" value="${escapeHtml(token)}" />
                </div>
              </label>
              <label class="form-field" for="cert-status">
                <span class="form-label">Certificate status</span>
                <div class="form-input-wrap">
                  <span class="form-field-icon">${fieldIcon("status")}</span>
                  ${fieldSelect({
                    id: "cert-status",
                    name: "status",
                    value: data.status || CERTIFICATE_STATUS_OPTIONS[0],
                    options: CERTIFICATE_STATUS_OPTIONS,
                  })}
                </div>
              </label>
            </div>
          </section>

          <div class="admin-form-stack">${renderFormSections(data)}</div>

          <footer class="admin-editor-footer">
            <div class="editor-save-serial">
              <span class="editor-save-serial-label">Save record</span>
              <strong class="editor-save-serial-value">${serialDisplay}</strong>
              <span class="editor-save-serial-hint">${serialRaw ? "Internal ordering on this device" : "Assigned when you save"}</span>
            </div>
            <div class="admin-editor-footer-actions">
              <button class="admin-btn-pill admin-btn-pill-primary" type="submit">
                ${iconSave()} ${isCreate ? "Create certificate" : "Save changes"}
              </button>
              ${
                isCreate
                  ? ""
                  : `<button class="admin-btn-pill admin-btn-pill-danger" type="button" data-action="delete-cert" data-delete-token="${escapeHtml(token)}">
                ${iconTrash()} Delete certificate
              </button>`
              }
            </div>
          </footer>
        </form>
      </div>
    </div>
  `;
}

function isCreateMode() {
  const params = new URLSearchParams(window.location.search);
  if (params.get("view") === "permits" || params.get("view") === "rta-permits") return false;
  return params.get("create") === "1";
}

function renderHealthBadge(health) {
  return `<span class="fitness-badge fitness-badge-${health.tone}">${escapeHtml(health.label)}</span>`;
}

function analyticsChartDayParts(key, compact) {
  const day = new Date(`${key}T12:00:00`);
  if (Number.isNaN(day.getTime())) {
    return { weekday: key.slice(5), date: "" };
  }
  if (compact) {
    return { weekday: String(day.getDate()), date: "" };
  }
  return {
    weekday: day.toLocaleDateString(undefined, { weekday: "short" }),
    date: String(day.getDate()),
  };
}

function renderActivityChart(buckets, periodDays) {
  const max = Math.max(1, ...buckets.map((b) => b.total));
  const compact = periodDays > 14;
  const bars = buckets
    .map((b) => {
      const parts = analyticsChartDayParts(b.key, compact);
      const stackH = Math.round((b.total / max) * 100);
      return `
        <div class="analytics-bar-col" title="${escapeHtml(b.label)}: ${b.total} events">
          <span class="analytics-bar-count">${b.total && !compact ? b.total : ""}</span>
          <div class="analytics-bar-stack${b.total ? "" : " is-empty"}" style="height: ${b.total ? Math.max(stackH, 8) : 6}%">
            <span class="analytics-bar-seg analytics-bar-views" style="flex-grow: ${b.views || 0.001}"></span>
            <span class="analytics-bar-seg analytics-bar-prints" style="flex-grow: ${b.prints || 0.001}"></span>
            <span class="analytics-bar-seg analytics-bar-lookups" style="flex-grow: ${b.lookups || 0.001}"></span>
            <span class="analytics-bar-seg analytics-bar-saves" style="flex-grow: ${b.saves || 0.001}"></span>
          </div>
          <span class="analytics-bar-label"><strong>${escapeHtml(parts.weekday)}</strong>${escapeHtml(parts.date)}</span>
        </div>
      `;
    })
    .join("");
  const hasData = buckets.some((b) => b.total > 0);
  return `
    <section class="analytics-panel analytics-chart">
      <div class="analytics-chart-head">
        <div>
          <h3 class="analytics-panel-title"><span class="admin-title-icon">${iconChart()}</span>Daily activity</h3>
          <p class="analytics-panel-desc">Last ${periodDays} days on this browser</p>
        </div>
        <ul class="analytics-legend">
          <li><span class="analytics-legend-dot analytics-bar-views"></span> Views</li>
          <li><span class="analytics-legend-dot analytics-bar-prints"></span> Prints</li>
          <li><span class="analytics-legend-dot analytics-bar-lookups"></span> Lookups</li>
          <li><span class="analytics-legend-dot analytics-bar-saves"></span> Saves</li>
        </ul>
      </div>
      ${
        hasData
          ? `<div class="analytics-bars${compact ? " analytics-bars-compact" : ""}">${bars}</div>`
          : `<div class="analytics-empty"><span class="analytics-empty-icon">${iconChart()}</span><p>No views, prints, or lookups in this window.</p></div>`
      }
    </section>
  `;
}

function renderEventMixPanel(mix, kind = "fitness") {
  const total = Math.max(1, mix.total);
  const viewLabel = kind === "rta" ? "RTA permit views" : kind === "permit" ? "Permit views" : "Certificate views";
  const rows = [
    { key: "views", label: viewLabel, value: mix.views, cls: "analytics-bar-views" },
    { key: "prints", label: "Print / PDF opens", value: mix.prints, cls: "analytics-bar-prints" },
    { key: "lookups", label: "Track & verify", value: mix.lookups, cls: "analytics-bar-lookups" },
    { key: "saves", label: "Admin saves", value: mix.saves, cls: "analytics-bar-saves" },
  ];
  const bars = rows
    .filter((r) => r.value > 0)
    .map((r) => {
      const p = Math.round((r.value / total) * 100);
      return `
      <div class="analytics-mix-row">
        <span class="analytics-mix-label">${escapeHtml(r.label)}</span>
        <div class="analytics-mix-track">
          <span class="analytics-mix-fill ${r.cls}" style="width: ${Math.max(p, 4)}%"></span>
        </div>
        <span class="analytics-mix-val">${r.value}<em>${p}%</em></span>
      </div>
    `;
    })
    .join("");
  return `
    <section class="analytics-panel analytics-mix">
      <h3 class="analytics-panel-title"><span class="admin-title-icon">${iconActivity()}</span>Event mix</h3>
      <p class="analytics-panel-desc">${mix.total} event${mix.total === 1 ? "" : "s"} in this window</p>
      ${
        mix.total
          ? `<div class="analytics-mix-list">${bars}</div>`
          : `<div class="analytics-empty"><p>No events in this window yet.</p></div>`
      }
    </section>
  `;
}

function sortAnalyticsRows(rows) {
  return [...rows].sort((a, b) => {
    const aExp = a.daysLeft ?? 9999;
    const bExp = b.daysLeft ?? 9999;
    if (aExp !== bExp) return aExp - bExp;
    return a.applicant.localeCompare(b.applicant);
  });
}

function analyticsEditorHref(row) {
  if (row.kind === "renewal") return `/admin/dashboard?view=pta-renewals&token=${encodeURIComponent(row.token)}`;
  if (row.kind === "rta") return `/admin/dashboard?view=rta-permits&token=${encodeURIComponent(row.token)}`;
  return row.kind === "permit"
    ? `/admin/dashboard?view=permits&token=${encodeURIComponent(row.token)}`
    : `/admin/dashboard?token=${encodeURIComponent(row.token)}`;
}

function renderAnalyticsTrackingRows(rows, options = {}) {
  const includePermitNo = Boolean(options.includePermitNo);
  return rows
    .map((row) => {
      const daysLabel =
        row.daysLeft == null ? "—" : row.daysLeft < 0 ? `${Math.abs(row.daysLeft)}d ago` : `${row.daysLeft}d`;
      const filterTags = [
        row.daysLeft != null && row.daysLeft < 0 ? "expired" : "",
        row.daysLeft != null && row.daysLeft >= 0 && row.daysLeft <= 30 ? "expiring" : "",
        row.views + row.prints + row.lookups > 0 ? "active" : "",
      ]
        .filter(Boolean)
        .join(" ");
      const kind = row.kind === "renewal" ? "renewal" : row.kind === "rta" ? "rta" : row.kind === "permit" ? "permit" : "fitness";
      return `
        <tr class="analytics-track-row" data-token="${escapeHtml(row.token)}" data-kind="${kind}" data-days-left="${row.daysLeft ?? ""}" data-analytics-tags="${filterTags}">
          <td><code class="analytics-code">${escapeHtml(row.trackingId)}</code></td>
          <td>${escapeHtml(row.applicant)}</td>
          ${includePermitNo ? `<td>${escapeHtml(row.permitNo || "—")}</td>` : ""}
          <td>${escapeHtml(row.district)}</td>
          <td>${renderHealthBadge(row.health)}</td>
          <td><span class="analytics-status-pill">${escapeHtml(row.certStatus || "—")}</span></td>
          <td>${escapeHtml(row.expiry || "—")}<span class="analytics-sub">${daysLabel}</span></td>
          <td class="analytics-num">${row.views}</td>
          <td class="analytics-num">${row.prints}</td>
          <td class="analytics-num">${row.lookups}</td>
          <td class="analytics-muted">${formatRelativeTime(row.lastAt)}</td>
          <td>
            <a class="analytics-open-link" href="${escapeHtml(analyticsEditorHref(row))}">Open</a>
          </td>
        </tr>
      `;
    })
    .join("");
}

function cacheAnalyticsRows(rows) {
  try {
    sessionStorage.setItem(ANALYTICS_ROWS_CACHE_KEY, JSON.stringify(rows.slice(0, 500)));
  } catch {
    /* quota */
  }
}

async function populateAnalyticsFromServer() {
  const page = document.getElementById("analytics-page");
  const body = document.getElementById("analytics-track-body");
  const countEl = document.getElementById("analytics-table-count");
  if (!body) return;
  const kind = readAnalyticsPageKind();
  if (kind === "permit" || kind === "rta" || kind === "renewal") {
    const localPermits = sortAnalyticsRows(
      kind === "renewal"
        ? buildPermitTrackingRows(listSavedRenewalTokens(), getRenewalForEdit, isRenewalSaved, "renewal")
        : kind === "rta"
          ? buildPermitTrackingRows(listSavedRtaPermitTokens(), getRtaPermitForEdit, isRtaPermitSaved, "rta")
          : buildPermitTrackingRows(listSavedPermitTokens(), getPermitForEdit, isPermitSaved)
    );
    let mergedPermits = localPermits;
    try {
      const items =
        kind === "renewal" ? await fetchRenewalList() : kind === "rta" ? await fetchRtaPermitList() : await fetchPermitList();
      mergedPermits = sortAnalyticsRows(mergePermitAnalyticsRows(localPermits, items, kind));
    } catch {
      /* offline / no API */
    }
    const emptyCopy =
      kind === "renewal" ? "No PTA renewals match." : kind === "rta" ? "No RTA permits match." : "No route permits match.";
    body.innerHTML =
      renderAnalyticsTrackingRows(mergedPermits, { includePermitNo: true }) ||
      `<tr><td colspan="12" class="analytics-muted">${emptyCopy}</td></tr>`;
    cacheAnalyticsRows(mergedPermits);
    if (countEl) {
      countEl.textContent = `${mergedPermits.length} record${mergedPermits.length === 1 ? "" : "s"} · click a row to open`;
    }
    bindAnalyticsTableInteractions();
    return;
  }
  try {
    const data = await fetchAdminCertificateList({ page: 1, limit: 100, filters: {} });
    const localRows = sortAnalyticsRows(
      buildFitnessTrackingRows(listSavedTokens(), getCertificateForEdit, isCertificateSaved)
    );
    const merged = sortAnalyticsRows(mergeAnalyticsRows(localRows, data?.items ?? []));
    body.innerHTML =
      renderAnalyticsTrackingRows(merged) ||
      `<tr><td colspan="11" class="analytics-muted">No certificates match.</td></tr>`;
    cacheAnalyticsRows(merged);
    if (countEl) {
      countEl.textContent = `${merged.length} record${merged.length === 1 ? "" : "s"}${data?.total > merged.length ? ` (${data.total} on server)` : ""} · click a row to open`;
    }
    bindAnalyticsTableInteractions();
  } catch {
    /* offline / no API */
  }
}

function readAnalyticsPageKind() {
  const kind = document.getElementById("analytics-page")?.getAttribute("data-analytics-kind");
  if (kind === "permit" || kind === "rta" || kind === "renewal") return kind;
  return "fitness";
}

function renderAnalyticsDashboard(kind = "fitness") {
  const isPermit = kind === "permit";
  const isRta = kind === "rta";
  const isRenewal = kind === "renewal";
  const isPermitLike = isPermit || isRta || isRenewal;
  const periodDays = readAnalyticsPeriodDays();
  sessionStorage.setItem(ANALYTICS_PERIOD_KEY, String(periodDays));

  const rows = sortAnalyticsRows(
    isRenewal
      ? buildPermitTrackingRows(listSavedRenewalTokens(), getRenewalForEdit, isRenewalSaved, "renewal")
      : isRta
      ? buildPermitTrackingRows(listSavedRtaPermitTokens(), getRtaPermitForEdit, isRtaPermitSaved, "rta")
      : isPermit
      ? buildPermitTrackingRows(listSavedPermitTokens(), getPermitForEdit, isPermitSaved)
      : buildFitnessTrackingRows(listSavedTokens(), getCertificateForEdit, isCertificateSaved)
  );
  cacheAnalyticsRows(rows);

  const eventsWindow = eventsSince(periodDays).filter((event) => eventRecordKind(event) === kind);
  const metrics = computeOverviewMetrics(rows, eventsWindow, { kind });
  const buckets = dailyActivityBuckets(periodDays, kind);
  const mix = eventTypeMix(eventsWindow);
  const recent = getAnalyticsEvents(15).filter((event) => eventRecordKind(event) === kind);

  const maxDistrict = Math.max(1, ...metrics.topDistricts.map(([, count]) => count));
  const districtList = metrics.topDistricts
    .map(([name, count]) => {
      const width = Math.round((count / maxDistrict) * 100);
      return `
        <li class="analytics-district-row">
          <span class="analytics-district-name">${escapeHtml(name)}</span>
          <div class="analytics-district-track"><span style="width: ${Math.max(width, count ? 4 : 0)}%"></span></div>
          <strong>${count}</strong>
        </li>`;
    })
    .join("");

  const trackingRows = renderAnalyticsTrackingRows(rows, { includePermitNo: isPermitLike });

  const activityItems = recent
    .map((event) => {
      const meta = [event.trackingId, event.token].filter(Boolean).join(" · ");
      return `
        <li class="analytics-activity-item">
          <span class="analytics-activity-dot" aria-hidden="true"></span>
          <div>
            <p class="analytics-activity-title">${escapeHtml(formatEventLabel(event))}</p>
            ${meta ? `<p class="analytics-activity-meta">${escapeHtml(meta)}</p>` : ""}
          </div>
          <time class="analytics-activity-time" datetime="${escapeHtml(event.at)}">${formatRelativeTime(event.at)}</time>
        </li>
      `;
    })
    .join("");

  const periodBtn = (days, label) =>
    `<button type="button" class="analytics-period-btn${periodDays === days ? " is-active" : ""}" data-action="analytics-period" data-days="${days}">${label}</button>`;

  const lookupHint =
    metrics.lookupSuccessRate != null
      ? `${metrics.successfulLookups7d} matched · ${metrics.lookupSuccessRate}% hit`
      : `${metrics.successfulLookups7d} matched`;
  const activeCount = Math.max(0, metrics.total - metrics.expired - metrics.expiringSoon);
  const attentionLabel = isRenewal
    ? "PTA renewals need attention."
    : isRta
      ? "RTA permits need attention."
      : isPermit
        ? "Permits need attention."
        : "Fitness needs attention.";
  const attentionHtml =
    metrics.expiringSoon || metrics.expired
      ? `
      <button type="button" class="analytics-attention" data-action="analytics-filter" data-filter="${metrics.expiringSoon ? "expiring" : "expired"}">
        <span class="analytics-attention-icon">${iconAlert()}</span>
        <span class="analytics-attention-copy"><strong>${attentionLabel}</strong> ${metrics.expiringSoon} expiring within 30 days · ${metrics.expired} expired.</span>
        <span class="analytics-attention-go">Filter table</span>
      </button>`
      : "";

  const tableTitle = isRenewal
    ? "PTA renewal activity"
    : isRta
      ? "RTA permit activity"
      : isPermit
        ? "Permit activity"
        : "Certificate activity";
  const emptyTable = isRenewal
    ? "No PTA renewals yet."
    : isRta
      ? "No RTA permits yet."
      : isPermit
        ? "No route permits yet."
        : "No certificates yet.";
  const colSpan = isPermitLike ? 12 : 11;
  const personCol = isPermitLike ? "Holder" : "Applicant";
  const healthCol = isPermitLike ? "Validity" : "Fitness";
  const registryLabel = isRenewal ? "PTA renewal registry" : isRta ? "RTA permit registry" : isPermit ? "Permit registry" : "Registry";
  const riskLabel = isRenewal ? "PTA renewal risk" : isRta ? "RTA permit risk" : isPermit ? "Permit risk" : "Fitness risk";
  const riskSub = isPermitLike ? "Expiring within 30 days" : "Expiring within 30 days";
  const districtDesc = isRenewal
    ? "PTA renewals in the current list"
    : isRta
      ? "RTA permits in the current list"
      : isPermit
        ? "Permits in the current list"
        : "Certificates in the current list";
  const searchPlaceholder = isPermitLike
    ? "Search tracking ID, holder, permit no, district…"
    : "Search tracking ID, name, district…";

  return `
    <div id="analytics-page" class="analytics-page admin-analytics-page analytics-v3" data-analytics-kind="${kind}">
      <div class="analytics-toolbar">
        <div class="analytics-toolbar-left">
          <div class="analytics-period-toggle" role="group" aria-label="Activity period">
            ${periodBtn(7, "7 days")}
            ${periodBtn(30, "30 days")}
          </div>
          <p class="analytics-toolbar-hint">Counted on this browser</p>
        </div>
        <div class="analytics-toolbar-actions">
          <button class="analytics-tool-btn" type="button" data-action="analytics-export">${iconDownload()} Export CSV</button>
          <button class="analytics-tool-btn analytics-tool-btn-muted" type="button" data-action="analytics-clear">${iconTrash()} Clear log</button>
        </div>
      </div>

      ${attentionHtml}

      <div class="analytics-summary-grid">
        <article class="analytics-summary-card analytics-card-teal">
          <div class="analytics-summary-top">
            <span class="analytics-summary-icon">${iconSave()}</span>
            <p class="analytics-summary-label">${registryLabel}</p>
          </div>
          <p class="analytics-summary-value">${metrics.total}</p>
          <p class="analytics-summary-sub">${metrics.saved} saved on this device</p>
          <div class="analytics-summary-pills">
            <span class="analytics-summary-pill">${isPermitLike ? "Valid" : "Active"} <strong>${activeCount}</strong></span>
            <span class="analytics-summary-pill analytics-summary-pill-info">90-day window <strong>${metrics.renewalWindow}</strong></span>
            <span class="analytics-summary-pill">Saves <strong>${metrics.adminSaves}</strong></span>
          </div>
        </article>
        <button type="button" class="analytics-summary-card analytics-card-warn" data-action="analytics-filter" data-filter="expiring">
          <div class="analytics-summary-top">
            <span class="analytics-summary-icon">${iconAlert()}</span>
            <p class="analytics-summary-label">${riskLabel}</p>
          </div>
          <p class="analytics-summary-value">${metrics.expiringSoon}</p>
          <p class="analytics-summary-sub">${riskSub}</p>
          <div class="analytics-summary-pills">
            <span class="analytics-summary-pill analytics-summary-pill-danger">Expired <strong>${metrics.expired}</strong></span>
          </div>
        </button>
        <button type="button" class="analytics-summary-card analytics-card-activity" data-action="analytics-filter" data-filter="active">
          <div class="analytics-summary-top">
            <span class="analytics-summary-icon">${iconActivity()}</span>
            <p class="analytics-summary-label">Public activity</p>
          </div>
          <p class="analytics-summary-value">${metrics.views7d + metrics.prints7d}</p>
          <p class="analytics-summary-sub">Views and prints · last ${periodDays} days · ${lookupHint}</p>
          <div class="analytics-summary-pills">
            <span class="analytics-summary-pill">Views <strong>${metrics.views7d}</strong></span>
            <span class="analytics-summary-pill">Prints <strong>${metrics.prints7d}</strong></span>
            <span class="analytics-summary-pill analytics-summary-pill-info">Lookups <strong>${metrics.lookups7d}</strong></span>
          </div>
        </button>
      </div>

      <div class="analytics-grid-2">
        ${renderActivityChart(buckets, periodDays)}
        ${renderEventMixPanel(mix, kind)}
      </div>

      <div class="analytics-grid-2 analytics-grid-split">
        <section class="analytics-panel">
          <div class="analytics-panel-head">
            <div>
              <h3 class="analytics-panel-title"><span class="admin-title-icon">${iconGlobe()}</span>By district</h3>
              <p class="analytics-panel-desc">${districtDesc}</p>
            </div>
          </div>
          <ul class="analytics-district-list">${districtList || '<li class="analytics-empty-row">No district counts yet.</li>'}</ul>
        </section>
        <section class="analytics-panel">
          <div class="analytics-panel-head">
            <div>
              <h3 class="analytics-panel-title"><span class="admin-title-icon">${iconActivity()}</span>Recent activity</h3>
              <p class="analytics-panel-desc">Latest events on this device</p>
            </div>
          </div>
          <ul class="analytics-activity-list">${activityItems || '<li class="analytics-empty-row">No events yet — previews, prints, and lookups appear here.</li>'}</ul>
        </section>
      </div>

      <section class="analytics-table-wrap analytics-panel" id="analytics-table-wrap">
        <div class="analytics-table-head">
          <div>
            <h3 class="analytics-panel-title"><span class="admin-title-icon">${iconRegistry()}</span>${tableTitle}</h3>
            <p class="analytics-panel-desc" id="analytics-table-count">${rows.length} record${rows.length === 1 ? "" : "s"} · click a row to open</p>
          </div>
        </div>
        <div class="analytics-table-tools">
          <label class="analytics-search-wrap analytics-table-search">
            <span class="admin-list-search-icon">${iconSearch()}</span>
            <span class="visually-hidden">Filter tracking table</span>
            <input id="analytics-track-filter" class="form-control analytics-search-input" type="search" placeholder="${escapeHtml(searchPlaceholder)}" autocomplete="off" />
          </label>
          <div class="analytics-table-filters" role="group" aria-label="Table filters">
            <button type="button" class="analytics-filter-chip is-active" data-action="analytics-filter" data-filter="all">All</button>
            <button type="button" class="analytics-filter-chip" data-action="analytics-filter" data-filter="expiring">Expiring</button>
            <button type="button" class="analytics-filter-chip" data-action="analytics-filter" data-filter="expired">Expired</button>
            <button type="button" class="analytics-filter-chip" data-action="analytics-filter" data-filter="active">With activity</button>
          </div>
        </div>
        <div class="analytics-table-scroll">
          <table class="analytics-table">
            <thead>
              <tr>
                <th>Tracking ID</th>
                <th>${personCol}</th>
                ${isPermitLike ? "<th>Permit No</th>" : ""}
                <th>District</th>
                <th>${healthCol}</th>
                <th>Status</th>
                <th>Expiry</th>
                <th>Views</th>
                <th>Prints</th>
                <th>Lookups</th>
                <th>Last activity</th>
                <th></th>
              </tr>
            </thead>
            <tbody id="analytics-track-body">${trackingRows || `<tr><td colspan="${colSpan}" class="analytics-muted">${emptyTable}</td></tr>`}</tbody>
          </table>
        </div>
      </section>
    </div>
  `;
}

function formatLoginWhen(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown time";
  return date.toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

const ACTIVITY_FEEDS_KEY = "dastak:activity-feeds-collapsed";

function isActivityFeedsCollapsed() {
  try {
    return localStorage.getItem(ACTIVITY_FEEDS_KEY) === "1";
  } catch {
    return false;
  }
}

function writeActivityFeedsCollapsed(collapsed) {
  try {
    localStorage.setItem(ACTIVITY_FEEDS_KEY, collapsed ? "1" : "0");
  } catch {
    /* ignore */
  }
}

function applyActivityFeedsCollapsed() {
  const wrap = document.getElementById("admin-activity-feeds");
  const btn = wrap?.querySelector("[data-action='toggle-activity-feeds']");
  if (!wrap || !btn) return;
  const collapsed = isActivityFeedsCollapsed();
  wrap.classList.toggle("is-collapsed", collapsed);
  btn.textContent = collapsed ? "Show" : "Hide";
  btn.setAttribute("aria-expanded", collapsed ? "false" : "true");
}

async function mountScanEvents() {
  const list = document.getElementById("admin-scan-events-list");
  if (!list || !isAdminLoggedIn()) return;
  let items = [];
  try {
    items = await fetchScanEvents(getAdminSyncKey());
  } catch {
    items = [];
  }
  if (!document.getElementById("admin-scan-events-list")) return;
  const target = document.getElementById("admin-scan-events-list");
  if (!items.length) {
    target.innerHTML = `<div class="admin-scan-events-empty">No QR scans yet.</div>`;
    return;
  }
  target.innerHTML = `<div class="admin-scan-events-feed" role="list">${items
    .map((item, index) => {
      const latitude = Number(item.latitude);
      const longitude = Number(item.longitude);
      const accuracy = Number(item.accuracy);
      const hasLocation = Number.isFinite(latitude) && Number.isFinite(longitude);
      const coords = hasLocation ? `${latitude.toFixed(5)}, ${longitude.toFixed(5)}` : "Location not shared";
      const mapHref = hasLocation
        ? `https://www.google.com/maps?q=${encodeURIComponent(`${latitude},${longitude}`)}`
        : "";
      const accuracyLabel = hasLocation && Number.isFinite(accuracy) ? `±${Math.round(accuracy)} m` : "";
      const meta = [
        item.deviceType ? ["Device", item.deviceType] : null,
        item.os ? ["OS", item.os] : null,
        item.browser ? ["Browser", item.browser] : null,
        item.screen ? ["Screen", item.screen] : null,
        item.language ? ["Lang", item.language] : null,
      ].filter(Boolean);
      const isLatest = index === 0;
      const kind = scanKindLabel(item.kind);
      const title = item.label || item.trackingId || item.token || "Record";
      const deviceLabel = item.deviceType || "Desktop";
      const deviceTone = deviceToneClass(deviceLabel);
      return `<article class="admin-scan-entry${isLatest ? " is-latest" : ""}" role="listitem">
        <div class="admin-scan-entry-rail" aria-hidden="true"><span class="admin-scan-entry-dot"></span></div>
        <div class="admin-scan-entry-body">
          <div class="admin-scan-entry-head">
            <div class="admin-scan-entry-title">
              <span class="admin-device-mark ${deviceTone}" title="${escapeHtml(deviceLabel)}" aria-label="${escapeHtml(deviceLabel)}">${deviceIconForType(deviceLabel)}</span>
              <span class="admin-scan-entry-kind">${escapeHtml(kind)}</span>
              <strong>${escapeHtml(title)}</strong>
              ${isLatest ? `<span class="admin-scan-entry-badge">Latest</span>` : ""}
            </div>
            <div class="admin-activity-entry-actions">
              ${
                mapHref
                  ? `<a class="admin-scan-entry-map" href="${escapeHtml(mapHref)}" target="_blank" rel="noopener noreferrer">${iconMap()} Map</a>`
                  : ""
              }
              <button class="admin-activity-delete" type="button" data-action="delete-scan-event" data-id="${escapeHtml(String(item.id ?? ""))}" aria-label="Delete scan">${iconTrash()}</button>
            </div>
          </div>
          <p class="admin-scan-entry-when">${escapeHtml(formatLoginWhen(item.capturedAt))}</p>
          <p class="admin-scan-entry-place">
            <span class="admin-scan-entry-coords">${escapeHtml(coords)}</span>
            ${accuracyLabel ? `<span class="admin-scan-entry-accuracy">${escapeHtml(accuracyLabel)}</span>` : ""}
            ${item.trackingId ? `<span class="admin-scan-entry-track">${escapeHtml(item.trackingId)}</span>` : ""}
          </p>
          ${
            meta.length
              ? `<dl class="admin-scan-entry-meta">${meta
                  .map(
                    ([label, value]) =>
                      `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`
                  )
                  .join("")}</dl>`
              : ""
          }
        </div>
      </article>`;
    })
    .join("")}</div>`;
}

async function mountLoginLocations() {
  const list = document.getElementById("admin-login-locations-list");
  if (!list || !isAdminLoggedIn()) return;
  let items = [];
  try {
    items = await fetchLoginLocations(getAdminSyncKey());
  } catch {
    items = [];
  }
  if (!document.getElementById("admin-login-locations-list")) return;
  const target = document.getElementById("admin-login-locations-list");
  if (!items.length) {
    target.innerHTML = `<div class="admin-login-locations-empty">No sign-in locations yet.</div>`;
    return;
  }
  target.innerHTML = `<div class="admin-login-locations-feed" role="list">${items
    .map((item, index) => {
      const latitude = Number(item.latitude);
      const longitude = Number(item.longitude);
      const accuracy = Number(item.accuracy);
      const coords = `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
      const mapHref = `https://www.google.com/maps?q=${encodeURIComponent(`${latitude},${longitude}`)}`;
      const accuracyLabel = Number.isFinite(accuracy) ? `±${Math.round(accuracy)} m` : "";
      const meta = [
        item.deviceType ? ["Device", item.deviceType] : null,
        item.os ? ["OS", item.os] : null,
        item.browser ? ["Browser", item.browser] : null,
        item.screen ? ["Screen", item.screen] : null,
        item.language ? ["Lang", item.language] : null,
      ].filter(Boolean);
      const isLatest = index === 0;
      const deviceLabel = item.deviceType || "Desktop";
      const deviceTone = deviceToneClass(deviceLabel);
      return `<article class="admin-login-entry${isLatest ? " is-latest" : ""}" role="listitem">
        <div class="admin-login-entry-rail" aria-hidden="true">
          <span class="admin-login-entry-dot"></span>
        </div>
        <div class="admin-login-entry-body">
          <div class="admin-login-entry-head">
            <div class="admin-login-entry-title">
              <span class="admin-device-mark ${deviceTone}" title="${escapeHtml(deviceLabel)}" aria-label="${escapeHtml(deviceLabel)}">${deviceIconForType(deviceLabel)}</span>
              <strong>${escapeHtml(formatLoginWhen(item.capturedAt))}</strong>
              ${isLatest ? `<span class="admin-login-entry-badge">Latest</span>` : ""}
            </div>
            <div class="admin-activity-entry-actions">
              <a class="admin-login-entry-map" href="${escapeHtml(mapHref)}" target="_blank" rel="noopener noreferrer">
                ${iconMap()} Map
              </a>
              <button class="admin-activity-delete" type="button" data-action="delete-login-location" data-id="${escapeHtml(String(item.id ?? ""))}" aria-label="Delete location">${iconTrash()}</button>
            </div>
          </div>
          <p class="admin-login-entry-place">
            <span class="admin-login-entry-coords">${escapeHtml(coords)}</span>
            ${accuracyLabel ? `<span class="admin-login-entry-accuracy">${escapeHtml(accuracyLabel)}</span>` : ""}
          </p>
          ${
            meta.length
              ? `<dl class="admin-login-entry-meta">${meta
                  .map(
                    ([label, value]) =>
                      `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`
                  )
                  .join("")}</dl>`
              : ""
          }
        </div>
      </article>`;
    })
    .join("")}</div>`;
}

function bindAdminOverviewLinks() {
  document.querySelectorAll(".admin-overview-page a[href^='/']").forEach((link) => {
    if (link.dataset.ovBound === "1") return;
    link.dataset.ovBound = "1";
    link.addEventListener("click", (event) => {
      event.preventDefault();
      const href = link.getAttribute("href");
      if (href) navigate(href);
    });
  });
  startAdminOverviewClock();
}

function bindAnalyticsTableInteractions() {
  document.querySelectorAll("#analytics-track-body .analytics-track-row, #analytics-permit-body .analytics-track-row").forEach((row) => {
    row.addEventListener("click", (event) => {
      if (event.target.closest("a, button")) return;
      const token = row.getAttribute("data-token");
      if (!token) return;
      const kind = row.getAttribute("data-kind");
      if (kind === "renewal") {
        navigate(`/admin/dashboard?view=pta-renewals&token=${encodeURIComponent(token)}`);
        return;
      }
      if (kind === "permit") {
        navigate(`/admin/dashboard?view=permits&token=${encodeURIComponent(token)}`);
        return;
      }
      if (kind === "rta") {
        navigate(`/admin/dashboard?view=rta-permits&token=${encodeURIComponent(token)}`);
        return;
      }
      sessionStorage.setItem("dastak:editor-token", token);
      navigate(`/admin/dashboard?token=${encodeURIComponent(token)}`);
    });
  });
}

function applyAnalyticsTableFilter(mode) {
  const trackFilter = document.getElementById("analytics-track-filter");
  const q = trackFilter?.value.trim().toLowerCase() ?? "";
  document.querySelectorAll(".analytics-track-row").forEach((row) => {
    const tags = row.getAttribute("data-analytics-tags") || "";
    let tagOk = true;
    if (mode === "expiring") tagOk = tags.includes("expiring");
    if (mode === "expired") tagOk = tags.includes("expired");
    if (mode === "active") tagOk = tags.includes("active");
    const text = row.textContent?.toLowerCase() ?? "";
    const searchOk = !q || text.includes(q);
    row.hidden = !(tagOk && searchOk);
  });
  document.querySelectorAll(".analytics-filter-chip").forEach((chip) => {
    chip.classList.toggle("is-active", chip.getAttribute("data-filter") === mode);
  });
}

function adminDashboardPage() {
  const view = getAdminView();
  if (view === "analytics") {
    return adminDashboardShell(renderAnalyticsDashboard("fitness"), "analytics");
  }
  if (view === "permit-analytics") {
    return adminDashboardShell(renderAnalyticsDashboard("permit"), "permit-analytics");
  }
  if (view === "rta-permit-analytics") {
    return adminDashboardShell(renderAnalyticsDashboard("rta"), "rta-permit-analytics");
  }
  if (view === "pta-renewal-analytics") {
    return adminDashboardShell(renderAnalyticsDashboard("renewal"), "pta-renewal-analytics");
  }
  if (view === "pta-renewals") {
    if (isRenewalEditorOpen()) {
      const params = new URLSearchParams(window.location.search);
      const isCreate = params.get("create") === "1";
      const token = isCreate ? generateRenewalLinkId() : params.get("token")?.trim();
      const data = isCreate ? newRenewalTemplate() : getRenewalForEdit(token);
      return adminDashboardShell(renderRenewalEditor(token, data, isCreate), "pta-renewal-editor");
    }
    return adminDashboardShell(renderRenewalRegistry(listRenewalRegistryCache), "pta-renewals");
  }
  if (view === "rta-permits") {
    if (isRtaPermitEditorOpen()) {
      const params = new URLSearchParams(window.location.search);
      const isCreate = params.get("create") === "1";
      const token = isCreate ? generateRtaPermitLinkId() : params.get("token")?.trim();
      const data = isCreate ? newRtaPermitTemplate() : getRtaPermitForEdit(token);
      return adminDashboardShell(renderRtaPermitEditor(token, data, isCreate), "rta-permit-editor");
    }
    return adminDashboardShell(renderRtaPermitRegistry(listRtaPermitRegistryCache), "rta-permits");
  }
  if (view === "arms-licenses") {
    if (isArmsLicenseEditorOpen()) {
      const params = new URLSearchParams(window.location.search);
      const isCreate = params.get("create") === "1";
      const token = isCreate ? generateArmsLinkId() : params.get("token")?.trim();
      const data = isCreate ? newArmsLicenseTemplate() : getArmsLicenseForEdit(token);
      return adminDashboardShell(renderArmsLicenseEditor(token, data, isCreate), "arms-license-editor");
    }
    return adminDashboardShell(renderArmsLicenseRegistry(listArmsLicenseRegistryCache), "arms-licenses");
  }
  if (view === "permits") {
    if (isPermitEditorOpen()) {
      const params = new URLSearchParams(window.location.search);
      const isCreate = params.get("create") === "1";
      const token = isCreate ? generatePermitLinkId() : params.get("token")?.trim();
      const data = isCreate ? newPermitTemplate() : getPermitForEdit(token);
      return adminDashboardShell(renderPermitEditor(token, data, isCreate), "permit-editor");
    }
    return adminDashboardShell(renderPermitRegistry(listPermitRegistryCache), "permits");
  }
  if (isAdminEditorOpen()) {
    const isCreate = isCreateMode();
    const token = isCreate ? generateLinkId() : getEditorToken();
    const data = isCreate ? readRenewDraft() || newCertificateTemplate() : getCertificateForEdit(token);
    return adminDashboardShell(renderCertEditor(token, data, isCreate), "certificates");
  }
  if (view === "registry") {
    return adminDashboardShell(renderRegistryPage(), "registry");
  }
  return adminDashboardShell(
    renderAdminOverviewPage(
      buildLocalOverviewRows(),
      buildLocalPermitOverviewRows(),
      buildLocalRtaPermitOverviewRows(),
      buildLocalArmsOverviewRows(),
      buildLocalRenewalOverviewRows()
    ),
    "overview"
  );
}

function safePathSlug(segment) {
  const raw = String(segment ?? "").trim();
  if (!raw) return raw;
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

function certificatePage(token) {
  const resolved = resolvePublicCertificateToken(token) || token;
  const cert = getPublicCertificate(resolved);
  const previewLayout = { shellClass: "cert-preview-page" };
  if (!cert) {
    return layout(
      `
      <h1 class="page-title">${t("certTitle")}</h1>
      <div class="not-found">
        <p class="alert">Certificate Status: <strong>Not Found</strong></p>
        <p class="muted cert-not-found-hint">If you opened this from a new QR code, the certificate may not be on the website yet. Ask the issuer to deploy the certificate files, or try again after redeploy.</p>
        <p class="muted cert-not-found-ref">Reference: ${escapeHtml(String(token ?? ""))}</p>
        <a class="btn btn-primary" href="/">${t("backHome")}</a>
      </div>
    `,
      previewLayout
    );
  }

  const values = Object.fromEntries(cert.fields);
  const status = String(cert.status ?? "Issued").trim();
  const restricted = status === "Revoked" || status === "Expired";

  if (restricted) {
    const summaryFields = [
      ["Registration Number", values["Registration Number"]],
      ["Certificate Number", values["Certificate Number"]],
      ["Expiry Date", values["Expiry Date"]],
    ]
      .map(
        ([label, val]) => `
        <div class="field">
          <dt>${escapeHtml(label)}</dt>
          <dd>${escapeHtml(val ?? "—")}</dd>
        </div>
      `
      )
      .join("");

    return layout(
      `
      <h1 class="page-title">${t("certTitle")}</h1>
      <div class="card cert-status-card cert-status-${status.toLowerCase()}">
        <div class="card-body">
          <p class="alert cert-status-alert">${t("certStatus")}: <strong>${escapeHtml(status)}</strong></p>
          <p class="muted">This certificate is not valid for verification. Contact the issuing authority if you have questions.</p>
          <dl class="fields fields-compact">${summaryFields}</dl>
        </div>
      </div>
      <a class="btn btn-primary" href="/">${t("backHome")}</a>
    `,
      previewLayout
    );
  }

  const fields = FIELD_LABELS.map(
    (label) => `
        <div class="field">
          <dt>${label}</dt>
          <dd>${escapeHtml(values[label] ?? "")}</dd>
        </div>
      `
  ).join("");

  return layout(
    `
    <h1 class="page-title">${t("certTitle")}</h1>
    ${expiryReminderHtml(values["Expiry Date"])}
    <div class="card">
      <div class="card-body">
        <p class="alert">${t("certStatus")}: <strong>${escapeHtml(cert.status)}</strong></p>
        <dl class="fields">${fields}</dl>
      </div>
    </div>
    <a class="btn btn-primary" href="/">${t("backHome")}</a>
    <div id="cert-expiry-reminder" hidden data-token="${escapeHtml(token)}" data-expiry="${escapeHtml(values["Expiry Date"] ?? "")}"></div>
  `,
    previewLayout
  );
}

async function mountPrintQr() {
  const img = document.getElementById("cert-qr") || document.getElementById("permit-qr") || document.getElementById("pta-renewal-qr");
  if (!img) return;
  const url = img.getAttribute("data-url");
  if (!url) return;
  try {
    img.removeAttribute("src");
    img.src = await qrDataUrlWithLogo(url, { size: 240 });
    img.classList.add("is-ready");
  } catch {
    img.classList.add("is-ready");
  }
}

function showToast(message) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  window.setTimeout(() => toast.classList.remove("show"), 2200);
}

function setPublishHealthDot(tone, title) {
  const dot = document.getElementById("admin-publish-health-dot");
  if (!dot) return;
  dot.hidden = false;
  dot.className = `admin-rail-brand-dot admin-publish-dot admin-publish-dot-${tone}`;
  dot.title = title;
  dot.setAttribute("aria-label", title);
}

let publishHealthTimer = null;

function startPublishHealthWatch() {
  void refreshPublishHealthBanner();
  if (publishHealthTimer) window.clearInterval(publishHealthTimer);
  publishHealthTimer = window.setInterval(() => {
    void refreshPublishHealthBanner();
  }, 30000);
}

async function refreshPublishHealthBanner() {
  const el = document.getElementById("publish-health-banner");
  if (!isAdminLoggedIn()) return;
  try {
    const res = await fetch("/api/publish-health", { cache: "no-store" });
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || type.includes("text/html")) {
      if (el) {
        el.hidden = false;
        el.innerHTML =
          "<strong>Publish API not running.</strong> Set Cloudflare build command to <code>npm run deploy</code> and redeploy.";
      }
      setPublishHealthDot("bad", "Publish API not running");
      return;
    }
    const data = await res.json();
    if (data.d1 || data.github) {
      if (el) el.hidden = true;
      setPublishHealthDot("ok", data.d1 ? "D1 publish OK" : "GitHub publish OK");
      return;
    }
    if (el) {
      el.hidden = false;
      el.innerHTML =
        "<strong>Live publish is off.</strong> Bind D1 (<code>Dastak_binding</code>) or set <code>GITHUB_TOKEN</code> + <code>ADMIN_SYNC_KEY</code>. Build command: <code>npm run deploy</code>.";
    }
    setPublishHealthDot("warn", "Live publish not configured");
  } catch {
    if (el) {
      el.hidden = false;
      el.textContent = "Could not check publish status — try again after redeploy.";
    }
    setPublishHealthDot("bad", "Publish status unknown");
  }
}

async function savePermitFromEditor() {
  const form = document.getElementById("permit-editor");
  if (!form || saveInFlight) return;
  const token = form.querySelector('[name="linkToken"]')?.value?.trim();
  if (!token) {
    showToast("Permit link ID is required");
    return;
  }
  const payload = readPermitFormValues(form);
  const required = validatePermitRequired(payload.values);
  if (!required.ok) {
    showToast(`Required: ${required.missing.join(", ")}`);
    return;
  }
  saveInFlight = true;
  setSaveFormBusy(true);
  showAdminProgress("save", "Saving route permit…", 20);
  try {
    const result = await savePermit(token, payload);
    recordAnalyticsEvent(EVENT_TYPES.PERMIT_SAVE, {
      token,
      trackingId: payload.values["Tracking ID"] || payload.values["Route Permit No"],
      kind: "permit",
    });
    showAdminProgress("save", result.publishedOnline ? "Published" : "Saved on this device", 100);
    showToast(result.publishedOnline ? "Route permit saved" : "Saved locally — live publish when D1 is bound");
    window.setTimeout(hideSaveProgress, 400);
    navigate(`/admin/dashboard?view=permits&token=${encodeURIComponent(token)}`, { skipDirtyCheck: true });
  } catch (err) {
    console.error("Permit save failed", err);
    showToast("Could not save route permit");
    hideSaveProgress();
  } finally {
    setSaveFormBusy(false);
    saveInFlight = false;
  }
}

async function saveRenewalFromEditor() {
  const form = document.getElementById("pta-renewal-editor");
  if (!form || saveInFlight) return;
  const token = form.querySelector('[name="linkToken"]')?.value?.trim();
  if (!token) {
    showToast("Renewal link ID is required");
    return;
  }
  const payload = readRenewalFormValues(form);
  const required = validateRenewalRequired(payload.values);
  if (!required.ok) {
    showToast(`Required: ${required.missing.join(", ")}`);
    return;
  }
  saveInFlight = true;
  setSaveFormBusy(true);
  showAdminProgress("save", "Saving PTA renewal…", 20);
  try {
    const result = await saveRenewal(token, payload);
    recordAnalyticsEvent(EVENT_TYPES.RENEWAL_SAVE, {
      token,
      trackingId: payload.values["Tracking ID"] || payload.values["Route Permit No"],
      kind: "renewal",
    });
    showAdminProgress("save", result.publishedOnline ? "Published" : "Saved on this device", 100);
    showToast(result.publishedOnline ? "PTA renewal saved" : "Saved locally — live publish when D1 is bound");
    window.setTimeout(hideSaveProgress, 400);
    navigate(`/admin/dashboard?view=pta-renewals&token=${encodeURIComponent(token)}`, { skipDirtyCheck: true });
  } catch (err) {
    console.error("PTA renewal save failed", err);
    showToast("Could not save PTA renewal");
    hideSaveProgress();
  } finally {
    setSaveFormBusy(false);
    saveInFlight = false;
  }
}

async function saveArmsLicenseFromEditor() {
  const form = document.getElementById("arms-license-editor");
  if (!form || saveInFlight) return;
  const token = form.querySelector('[name="linkToken"]')?.value?.trim();
  if (!token) {
    showToast("License link ID is required");
    return;
  }
  const payload = readArmsLicenseFormValues(form);
  const required = validateArmsLicenseRequired(payload.values);
  if (!required.ok) {
    showToast(`Required: ${required.missing.join(", ")}`);
    return;
  }
  saveInFlight = true;
  setSaveFormBusy(true);
  showAdminProgress("save", "Saving arms license…", 20);
  try {
    const result = await saveArmsLicense(token, payload);
    showAdminProgress("save", result.publishedOnline ? "Published" : "Saved on this device", 100);
    showToast(result.publishedOnline ? "Arms license saved" : "Saved locally — live publish when D1 is bound");
    window.setTimeout(hideSaveProgress, 400);
    navigate(`/admin/dashboard?view=arms-licenses&token=${encodeURIComponent(token)}`, { skipDirtyCheck: true });
  } catch (err) {
    console.error("Arms license save failed", err);
    showToast("Could not save arms license");
    hideSaveProgress();
  } finally {
    setSaveFormBusy(false);
    saveInFlight = false;
  }
}

async function saveRtaPermitFromEditor() {
  const form = document.getElementById("rta-permit-editor");
  if (!form || saveInFlight) return;
  const token = form.querySelector('[name="linkToken"]')?.value?.trim();
  if (!token) {
    showToast("Permit link ID is required");
    return;
  }
  const payload = readRtaPermitFormValues(form);
  const required = validateRtaPermitRequired(payload.values);
  if (!required.ok) {
    showToast(`Required: ${required.missing.join(", ")}`);
    return;
  }
  saveInFlight = true;
  setSaveFormBusy(true);
  showAdminProgress("save", "Saving RTA permit…", 20);
  try {
    const result = await saveRtaPermit(token, payload);
    recordAnalyticsEvent(EVENT_TYPES.RTA_SAVE, {
      token,
      trackingId: payload.values["Tracking ID"] || payload.values["Route Permit No"],
      kind: "rta",
    });
    showAdminProgress("save", result.publishedOnline ? "Published" : "Saved on this device", 100);
    showToast(result.publishedOnline ? "RTA permit saved" : "Saved locally — live publish when D1 is bound");
    window.setTimeout(hideSaveProgress, 400);
    navigate(`/admin/dashboard?view=rta-permits&token=${encodeURIComponent(token)}`, { skipDirtyCheck: true });
  } catch (err) {
    console.error("RTA permit save failed", err);
    showToast("Could not save RTA permit");
    hideSaveProgress();
  } finally {
    setSaveFormBusy(false);
    saveInFlight = false;
  }
}

async function saveFromEditor(previewAfter) {
  const form = document.getElementById("cert-editor");
  if (!form || saveInFlight) return;
  const tokenInput = form.querySelector('[name="linkToken"]');
  const token = tokenInput?.value?.trim();
  if (!token) {
    showToast("Follow link ID is required");
    return;
  }
  const payload = readFormValues(form);
  const required = validateAdminRequiredFields(payload.values);
  if (!required.ok) {
    markRequiredFieldErrors(form, required.missing);
    showToast(`Required: ${required.missing.join(", ")}`);
    return;
  }
  markRequiredFieldErrors(form, []);
  const regNo = payload.values["Registration Number"];
  const duplicate = findDuplicateRegistration(token, regNo);
  if (duplicate) {
    const ok = window.confirm(
      `Registration "${regNo}" is already used on link ID "${duplicate.token}". Save anyway?`
    );
    if (!ok) return;
  }

  saveInFlight = true;
  setSaveFormBusy(true);
  showAdminProgress("save", "Saving on this device…", 10);

  let saveResult;
  try {
    saveResult = await saveCertificate(token, payload);
  } catch (err) {
    console.error("Save failed", err);
    showToast("Could not save certificate");
    hideSaveProgress();
    setSaveFormBusy(false);
    saveInFlight = false;
    return;
  }

  showAdminProgress("save", "Publishing to site…", 35);
  sessionStorage.setItem("dastak:editor-token", token);
  recordAnalyticsEvent(EVENT_TYPES.ADMIN_SAVE, { token, trackingId: payload.values["Tracking ID"] });
  if (saveResult?.publishedOnline) {
    const via = saveResult.publishVia;
    if (via === "github") {
      const liveSlug = String(payload.values["Tracking ID"] ?? "").trim() || token;
      showAdminProgress("save", "Waiting for deploy on live site…", 50);
      const live = await waitForCertificateLive(liveSlug, {
        onPoll: ({ elapsedMs, timeoutMs }) => {
          const ratio = Math.min(1, elapsedMs / timeoutMs);
          const pct = 50 + Math.round(ratio * 45);
          showAdminProgress("save", "Checking deploy progress…", pct);
        },
      });
      showToast(live ? "Live on site — QR is ready" : "Saved — deploy still running; QR may work in a few minutes");
    } else if (via === "local") {
      showAdminProgress("save", "Saved to project files", 85);
      showToast("Saved to public/certs — run git push to update the live site");
    } else if (via === "kv" || via === "d1") {
      showAdminProgress("save", "Published to live site", 90);
      showToast(
        via === "d1"
          ? "Live on site — saved to database (QR works immediately)"
          : "Live on site — certificate updated immediately"
      );
    } else {
      showAdminProgress("save", "Published to live site", 90);
      showToast("Live on site — certificate published");
    }
  } else if (saveResult?.saved) {
    showAdminProgress("save", "Saved on this device", 80);
    const why = saveResult.upsertResult?.reason || saveResult.syncResult?.reason;
    if (why === "no-api") {
      showToast("Saved locally — site API not active: set Cloudflare build to npm run deploy");
    } else if (why === "no-github") {
      showToast("Saved on this device — add GITHUB_TOKEN secret in Cloudflare (Worker → Variables)");
    } else if (why === "unauthorized") {
      showToast("Saved locally — log out and into admin again (sync key mismatch)");
    } else {
      showToast("Saved locally — publish failed; use npm run publish:import or fix Cloudflare deploy");
    }
  } else {
    showToast("Could not save certificate");
  }

  showAdminProgress("save", "Save complete", 100);
  window.setTimeout(hideSaveProgress, 600);
  setSaveFormBusy(false);
  saveInFlight = false;
  recordCertLastSaved(token);
  writeCertListPage(1);

  if (previewAfter) {
    window.open(followLinkPublic(publicSiteOrigin(), token), "_blank", "noopener,noreferrer");
  }
  navigate(`/admin/dashboard?token=${encodeURIComponent(token)}`, { skipDirtyCheck: true });
}

function syncAmountInWords(form, amountRaw) {
  const wordsInput = form.querySelector(`[name="${cssEscape("Amount In Words")}"]`);
  if (!wordsInput) return;
  wordsInput.value = amountToWords(amountRaw);
}

function fitnessFeeCalculatorHtml(storedMonths) {
  const stored = String(storedMonths ?? "").trim();
  const monthsValue = stored !== "" ? stored : "0";
  return `
    <aside class="fitness-fee-calc form-field-span" data-fitness-fee-calc>
      <div class="fitness-fee-calc-head">
        <div class="fitness-fee-calc-title-wrap">
          <span class="fitness-fee-calc-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="4" y="2" width="16" height="20" rx="2"/>
              <path d="M8 6h8"/>
              <path d="M8 10h.01"/>
              <path d="M12 10h.01"/>
              <path d="M16 10h.01"/>
              <path d="M8 14h.01"/>
              <path d="M12 14h.01"/>
              <path d="M16 14h.01"/>
              <path d="M8 18h.01"/>
              <path d="M12 18h.01"/>
              <path d="M16 18h.01"/>
            </svg>
          </span>
          <div>
            <h4 class="fitness-fee-calc-title">Fee calculator</h4>
            <p class="fitness-fee-calc-note" data-fee-note>Amount follows vehicle kind and service.</p>
          </div>
        </div>
        <div class="fitness-fee-calc-head-actions">
          <span class="fitness-fee-calc-badge" data-fee-kind-badge>HTV</span>
          <span class="fitness-fee-calc-badge fitness-fee-calc-badge-soft" data-fee-service-badge>Renewal</span>
          <button type="button" class="fitness-fee-update-btn" data-action="toggle-fitness-fee-editor" aria-expanded="false">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M12 20h9"/>
              <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>
            </svg>
            <span data-fee-update-label>Update fee</span>
          </button>
        </div>
      </div>
      <div class="fitness-fee-editor" data-fitness-fee-editor hidden>
        <p class="fitness-fee-editor-title">Update fee rates</p>
        <p class="fitness-fee-editor-hint">Use this when official prices change. Saved on this computer.</p>
        <div class="fitness-fee-editor-grid">
          <fieldset class="fitness-fee-editor-kind">
            <legend>HTV</legend>
            <label class="fitness-fee-editor-field">
              <span>Own fee</span>
              <span class="fitness-fee-editor-input">
                <span>Rs</span>
                <input class="form-control" type="number" min="0" step="1" inputmode="numeric" data-fee-edit="HTV.ownFee" />
              </span>
            </label>
            <label class="fitness-fee-editor-field">
              <span>Monthly fine</span>
              <span class="fitness-fee-editor-input">
                <span>Rs</span>
                <input class="form-control" type="number" min="0" step="1" inputmode="numeric" data-fee-edit="HTV.monthlyFine" />
              </span>
            </label>
          </fieldset>
          <fieldset class="fitness-fee-editor-kind">
            <legend>LTV</legend>
            <label class="fitness-fee-editor-field">
              <span>Own fee</span>
              <span class="fitness-fee-editor-input">
                <span>Rs</span>
                <input class="form-control" type="number" min="0" step="1" inputmode="numeric" data-fee-edit="LTV.ownFee" />
              </span>
            </label>
            <label class="fitness-fee-editor-field">
              <span>Monthly fine</span>
              <span class="fitness-fee-editor-input">
                <span>Rs</span>
                <input class="form-control" type="number" min="0" step="1" inputmode="numeric" data-fee-edit="LTV.monthlyFine" />
              </span>
            </label>
          </fieldset>
        </div>
        <div class="fitness-fee-editor-actions">
          <button type="button" class="btn btn-primary fitness-fee-editor-save" data-action="save-fitness-fees">Save fees</button>
          <button type="button" class="btn btn-outline" data-action="reset-fitness-fees">Reset default</button>
          <button type="button" class="btn btn-ghost" data-action="close-fitness-fee-editor">Cancel</button>
        </div>
      </div>
      <div class="fitness-fee-calc-metrics">
        <div class="fitness-fee-metric">
          <span class="fitness-fee-metric-label">Own fee</span>
          <strong class="fitness-fee-metric-value" data-fee-own>—</strong>
        </div>
        <div class="fitness-fee-metric">
          <span class="fitness-fee-metric-label">Monthly fine</span>
          <strong class="fitness-fee-metric-value" data-fee-rate>—</strong>
        </div>
        <div class="fitness-fee-metric fitness-fee-metric-months">
          <label class="fitness-fee-metric-label" for="fitness-late-months">Late months</label>
          <div class="fitness-fee-months">
            <button type="button" class="fitness-fee-months-btn" data-fitness-months-delta="-1" aria-label="Decrease late months">−</button>
            <input
              id="fitness-late-months"
              class="form-control fitness-fee-months-input"
              type="number"
              min="0"
              max="120"
              step="1"
              name="Late Months"
              value="${escapeHtml(monthsValue)}"
              data-stored-months="${escapeHtml(stored)}"
              inputmode="numeric"
              data-fitness-late-months
            />
            <button type="button" class="fitness-fee-months-btn" data-fitness-months-delta="1" aria-label="Increase late months">+</button>
          </div>
        </div>
      </div>
      <div class="fitness-fee-calc-fine">
        <span>Fine</span>
        <div>
          <strong data-fee-fine>—</strong>
          <small data-fee-fine-math></small>
        </div>
      </div>
      <div class="fitness-fee-calc-total">
        <div>
          <span class="fitness-fee-calc-total-label">Amount</span>
          <p class="fitness-fee-calc-words" data-fee-words></p>
        </div>
        <strong class="fitness-fee-calc-total-value" data-fee-total>—</strong>
      </div>
      <ul class="fitness-fee-calc-rate-chips">
        <li data-fee-htv-chip>HTV</li>
        <li data-fee-ltv-chip>LTV</li>
      </ul>
    </aside>
  `;
}

function paintFitnessRateChips(calc, kind = "") {
  const schedule = getFitnessFeeSchedule();
  const htvChip = calc.querySelector("[data-fee-htv-chip]");
  const ltvChip = calc.querySelector("[data-fee-ltv-chip]");
  if (htvChip) {
    htvChip.textContent = `HTV · ${formatFitnessRupees(schedule.HTV.ownFee)} + ${schedule.HTV.monthlyFine.toLocaleString("en-PK")}/mo`;
    htvChip.classList.toggle("is-active", kind === "HTV");
  }
  if (ltvChip) {
    ltvChip.textContent = `LTV · ${formatFitnessRupees(schedule.LTV.ownFee)} + ${schedule.LTV.monthlyFine.toLocaleString("en-PK")}/mo`;
    ltvChip.classList.toggle("is-active", kind === "LTV");
  }
}

function paintFitnessFeeCalculator(form, fee, { previousExpiry = "", fromMonthsInput = false } = {}) {
  const calc = form.querySelector("[data-fitness-fee-calc]");
  if (!calc) return;
  const badge = calc.querySelector("[data-fee-kind-badge]");
  const serviceBadge = calc.querySelector("[data-fee-service-badge]");
  const note = calc.querySelector("[data-fee-note]");
  const own = calc.querySelector("[data-fee-own]");
  const rate = calc.querySelector("[data-fee-rate]");
  const fine = calc.querySelector("[data-fee-fine]");
  const fineMath = calc.querySelector("[data-fee-fine-math]");
  const total = calc.querySelector("[data-fee-total]");
  const words = calc.querySelector("[data-fee-words]");
  const monthsInput = calc.querySelector("[data-fitness-late-months]");
  const monthButtons = calc.querySelectorAll("[data-fitness-months-delta]");
  paintFitnessRateChips(calc, fee?.kind || "");
  calc.classList.toggle("is-renewal", Boolean(fee?.renewal));
  calc.classList.toggle("is-new", Boolean(fee && !fee.renewal));

  if (!fee) {
    if (badge) badge.textContent = "—";
    if (serviceBadge) serviceBadge.textContent = "—";
    if (note) note.textContent = "Select HTV or LTV to calculate the fee.";
    if (own) own.textContent = "—";
    if (rate) rate.textContent = "—";
    if (fine) fine.textContent = "—";
    if (fineMath) fineMath.textContent = "";
    if (total) total.textContent = "—";
    if (words) words.textContent = "";
    if (monthsInput) {
      monthsInput.value = "0";
      monthsInput.disabled = true;
    }
    monthButtons.forEach((btn) => {
      btn.disabled = true;
    });
    return;
  }

  if (badge) badge.textContent = fee.kind;
  if (serviceBadge) serviceBadge.textContent = fee.renewal ? "Renewal" : "New fitness";
  if (own) own.textContent = formatFitnessRupees(fee.ownFee);
  if (rate) rate.textContent = formatFitnessRupees(fee.monthlyFine);
  if (fine) fine.textContent = formatFitnessRupees(fee.fine);
  if (fineMath) {
    fineMath.textContent =
      fee.renewal && fee.months > 0
        ? `${formatFitnessRupees(fee.monthlyFine)} × ${fee.months} ${fee.months === 1 ? "month" : "months"}`
        : fee.renewal
          ? "No late months"
          : "Not charged on new fitness";
  }
  if (total) total.textContent = formatFitnessRupees(fee.amount);
  if (words) words.textContent = amountToWords(fee.amount);
  if (monthsInput) {
    if (!fromMonthsInput) monthsInput.value = String(fee.months);
    monthsInput.disabled = !fee.renewal;
  }
  monthButtons.forEach((btn) => {
    btn.disabled = !fee.renewal;
  });
  if (note) {
    if (!fee.renewal) {
      note.textContent = "New fitness — own fee only.";
    } else if (previousExpiry) {
      const expiryLabel = formatCertListDate(previousExpiry) || previousExpiry;
      note.textContent = `Late months from previous expiry ${expiryLabel}.`;
    } else {
      note.textContent = "Enter late months if the previous expiry is not on file.";
    }
  }
}

function syncFitnessFee(form, { fromMonthsInput = false, preserveAmount = false } = {}) {
  if (!form) return;
  const token = form.querySelector('[name="linkToken"]')?.value?.trim() || "";
  const kind = form.querySelector(`[name="${cssEscape("Vehicle Kind")}"]`)?.value;
  const service = form.querySelector(`[name="${cssEscape("Service")}"]`)?.value;
  const issueDate = form.querySelector(`[name="${cssEscape("Issue Date")}"]`)?.value;
  const registration = form.querySelector(`[name="${cssEscape("Registration Number")}"]`)?.value;
  const previousExpiry = findPreviousFitnessExpiry(token, registration);
  const monthsInput = form.querySelector("[data-fitness-late-months]");
  if (fromMonthsInput && monthsInput) monthsInput.dataset.userSet = "1";
  const manual = fromMonthsInput || monthsInput?.dataset.userSet === "1";
  const amountInput = form.querySelector(`[name="${cssEscape("Amount")}"]`);
  const wordsInput = form.querySelector(`[name="${cssEscape("Amount In Words")}"]`);
  const keptAmount = amountInput?.value ?? "";
  const keptWords = wordsInput?.value ?? "";
  const fee = computeFitnessFee({
    kind,
    service,
    previousExpiry,
    issueDate,
    months: manual ? monthsInput?.value : undefined,
  });
  paintFitnessFeeCalculator(form, fee, { previousExpiry, fromMonthsInput: manual });
  if (!fee) return;
  if (preserveAmount) {
    if (amountInput) amountInput.value = keptAmount;
    if (wordsInput) wordsInput.value = keptWords;
    return;
  }
  if (amountInput && amountInput.value !== String(fee.amount)) {
    amountInput.value = String(fee.amount);
  }
  syncAmountInWords(form, fee.amount);
  if (manual) patchStoredFitnessFee(token, fee);
}

function initFitnessFeeForm(form) {
  const monthsInput = form.querySelector("[data-fitness-late-months]");
  if (!monthsInput) return;
  const amount = form.querySelector(`[name="${cssEscape("Amount")}"]`)?.value ?? "";
  const kind = form.querySelector(`[name="${cssEscape("Vehicle Kind")}"]`)?.value;
  const service = form.querySelector(`[name="${cssEscape("Service")}"]`)?.value;
  const stored = monthsInput.getAttribute("data-stored-months") ?? "";
  if (stored !== "" && Number(stored) > 0) {
    monthsInput.value = stored;
    monthsInput.dataset.userSet = "1";
    syncFitnessFee(form, { fromMonthsInput: true });
    return;
  }
  const inferred = inferFitnessLateMonths(amount, kind, service);
  if (inferred != null && inferred > 0) {
    monthsInput.value = String(inferred);
    monthsInput.dataset.userSet = "1";
    syncFitnessFee(form, { fromMonthsInput: true });
    return;
  }
  const auto = computeFitnessFee({
    kind,
    service,
    previousExpiry: findPreviousFitnessExpiry(
      form.querySelector('[name="linkToken"]')?.value?.trim() || "",
      form.querySelector(`[name="${cssEscape("Registration Number")}"]`)?.value
    ),
    issueDate: form.querySelector(`[name="${cssEscape("Issue Date")}"]`)?.value,
  });
  const saved = Math.round(Number(String(amount).replace(/,/g, "").trim()));
  const keepSaved = auto && Number.isFinite(saved) && String(amount).trim() !== "" && saved !== auto.amount;
  syncFitnessFee(form, { preserveAmount: Boolean(keepSaved) });
}

function adjustFitnessLateMonths(form, delta) {
  const input = form.querySelector("[data-fitness-late-months]");
  if (!input || input.disabled) return;
  const next = Math.max(0, Math.min(120, (Number(input.value) || 0) + delta));
  input.value = String(next);
  syncFitnessFee(form, { fromMonthsInput: true });
}

function fillFitnessFeeEditor(form) {
  const schedule = getFitnessFeeSchedule();
  form.querySelectorAll("[data-fee-edit]").forEach((input) => {
    const [kind, field] = String(input.getAttribute("data-fee-edit") || "").split(".");
    const value = schedule[kind]?.[field];
    input.value = value == null ? "" : String(value);
  });
}

function setFitnessFeeEditorOpen(form, open) {
  const calc = form.querySelector("[data-fitness-fee-calc]");
  const editor = form.querySelector("[data-fitness-fee-editor]");
  const toggle = form.querySelector('[data-action="toggle-fitness-fee-editor"]');
  if (!editor) return;
  editor.hidden = !open;
  calc?.classList.toggle("is-editing", open);
  if (open) fillFitnessFeeEditor(form);
  toggle?.setAttribute("aria-expanded", open ? "true" : "false");
  const label = toggle?.querySelector("[data-fee-update-label]");
  if (label) label.textContent = open ? "Close" : "Update fee";
}

function readFitnessFeeEditorSchedule(form) {
  const schedule = getFitnessFeeSchedule();
  form.querySelectorAll("[data-fee-edit]").forEach((input) => {
    const [kind, field] = String(input.getAttribute("data-fee-edit") || "").split(".");
    if (!schedule[kind] || !field) return;
    schedule[kind][field] = input.value;
  });
  return schedule;
}

function saveFitnessFeesFromEditor(form) {
  saveFitnessFeeSchedule(readFitnessFeeEditorSchedule(form));
  setFitnessFeeEditorOpen(form, false);
  syncFitnessFee(form, { fromMonthsInput: true });
  showToast("Fitness fees updated");
}

function resetFitnessFeesFromEditor(form) {
  if (!window.confirm("Restore HTV and LTV fees to the original rates?")) return;
  resetFitnessFeeSchedule();
  fillFitnessFeeEditor(form);
  syncFitnessFee(form, { fromMonthsInput: true });
  showToast("Fitness fees restored to default");
}

function syncCertificateTypeFromService(form) {
  const serviceEl = form.querySelector(`[name="${cssEscape("Service")}"]`);
  const certTypeEl = form.querySelector(`[name="${cssEscape("Certificate Type")}"]`);
  if (!serviceEl || !certTypeEl) return;
  certTypeEl.value = serviceToCertificateType(serviceEl.value);
}

function syncLadenWeightCustomField(form) {
  const select = form.querySelector("[data-laden-weight-select]");
  const wrap = form.querySelector(".form-laden-weight-custom-wrap");
  if (!select || !wrap) return;
  const show = select.value === LADEN_WEIGHT_CUSTOM_VALUE;
  wrap.hidden = !show;
}

function updateFollowLinkPreview() {
  const form = document.getElementById("cert-editor");
  if (!form) return;
  const token = form.querySelector('[name="linkToken"]')?.value?.trim() || FOLLOW_TOKEN;
  const verifyLink = followLinkPublic(publicSiteOrigin(), token);
  document.getElementById("open-cert-link")?.setAttribute("href", verifyLink);
  document.getElementById("open-print-link")?.setAttribute("href", printPath(token));
  const pdfBtn = form.closest(".admin-editor-pane")?.querySelector('[data-action="download-pdf"]');
  pdfBtn?.setAttribute("data-token", token);
}

function navigate(path, { skipDirtyCheck = false } = {}) {
  if (!skipDirtyCheck && !confirmLeaveDirtyEditor()) return;
  window.history.pushState({}, "", path);
  void render();
}

let listPermitRegistryCache = [];
let listRenewalRegistryCache = [];
let listRtaPermitRegistryCache = [];
let listArmsLicenseRegistryCache = [];
let dataActionClickBound = false;
let adminPwUiBound = false;
let adminRailMenuBound = false;
let pdfDownloadInFlight = false;
let saveInFlight = false;
let deleteInFlight = false;
let editorFormBaseline = "";
let editorBeforeUnloadBound = false;
let duplicateRegTimer = 0;
let pendingDeleteUndo = null;

function certReadyForPdf(token) {
  return Boolean(
    isCertificateSaved(token) || findPublishedEntry(token) || findPublishedEntryPublic(token)
  );
}

async function ensureCertReadyForPdf(token) {
  if (certReadyForPdf(token)) return;
  await hydrateCertificateFromApi(token);
}

async function downloadRegistryPdfs(tokens) {
  const list = [...new Set(tokens.map((t) => String(t || "").trim()).filter(Boolean))];
  if (!list.length || pdfDownloadInFlight) return;
  pdfDownloadInFlight = true;
  document.documentElement.classList.add("print-pdf-busy");
  const useAdminProgress = Boolean(document.getElementById("admin-save-progress"));
  if (useAdminProgress) showAdminProgress("save", list.length > 1 ? `PDF 1 of ${list.length}…` : "Building PDF…", 15);
  else showAppLoader();
  try {
    for (const token of list) await ensureCertReadyForPdf(token);
    const { downloadCertificatePdfs } = await import("./pdf-download.js");
    await downloadCertificatePdfs(list, {
      onProgress: ({ index, total }) => {
        if (useAdminProgress) {
          const pct = 20 + Math.round(((index + 1) / total) * 75);
          showAdminProgress("save", total > 1 ? `PDF ${index + 1} of ${total}…` : "Building PDF…", pct);
        }
      },
    });
    showToast(list.length > 1 ? `${list.length} PDFs downloaded` : "PDF downloaded");
  } catch (err) {
    console.error("PDF download failed", err);
    showToast("PDF download failed");
  } finally {
    pdfDownloadInFlight = false;
    document.documentElement.classList.remove("print-pdf-busy");
    if (useAdminProgress) window.setTimeout(hideSaveProgress, 400);
    else hideAppLoader(true);
  }
}

async function deleteSelectedRegistryCertificates() {
  const tokens = [...registrySelectedTokens];
  if (!tokens.length) {
    showToast("Select certificates first");
    return;
  }
  if (deleteInFlight || saveInFlight) return;
  if (
    !window.confirm(
      `Delete ${tokens.length} selected certificate${tokens.length === 1 ? "" : "s"}?\nThis removes local data and unpublishes from the live site when connected.`
    )
  ) {
    return;
  }
  deleteInFlight = true;
  showAdminProgress("delete", "Deleting selected certificates…", 10);
  let failed = 0;
  try {
    for (let i = 0; i < tokens.length; i += 1) {
      showAdminProgress("delete", `Deleting ${i + 1} of ${tokens.length}…`, Math.round(((i + 1) / tokens.length) * 90));
      try {
        await deleteCertificate(tokens[i]);
        registrySelectedTokens.delete(tokens[i]);
      } catch {
        failed += 1;
      }
    }
    resetPublishedLoadCache();
    await refreshPublishedCertificates();
    showAdminProgress("delete", "Delete complete", 100);
    window.setTimeout(hideSaveProgress, 500);
    showToast(failed ? `Deleted ${tokens.length - failed}. ${failed} failed.` : `Deleted ${tokens.length} certificate${tokens.length === 1 ? "" : "s"}`);
    await populateAdminCertList("");
  } catch (err) {
    console.error("Bulk delete failed", err);
    showToast("Delete failed — try again");
    hideSaveProgress();
  } finally {
    deleteInFlight = false;
  }
}

function resetEditorFormBaseline() {
  const form = document.getElementById("cert-editor");
  editorFormBaseline = form ? serializeFormSnapshot(form, readFormValues) : "";
}

function confirmLeaveDirtyEditor() {
  const form = document.getElementById("cert-editor");
  if (!form || !editorFormBaseline) return true;
  if (!isFormSnapshotDirty(form, editorFormBaseline, readFormValues)) return true;
  return window.confirm("You have unsaved changes. Leave without saving?");
}

function markRequiredFieldErrors(form, missing) {
  if (!form) return;
  form.querySelectorAll(".form-field.is-invalid").forEach((el) => el.classList.remove("is-invalid"));
  for (const label of missing) {
    const input = form.querySelector(`[name="${cssEscape(label)}"]`);
    input?.closest(".form-field")?.classList.add("is-invalid");
  }
}

function updateDuplicateRegistrationAlert(form, token) {
  const alertEl = document.getElementById("admin-duplicate-reg-alert");
  if (!form || !alertEl) return;
  const regNo = form.querySelector(`[name="${cssEscape("Registration Number")}"]`)?.value?.trim();
  if (!regNo) {
    alertEl.hidden = true;
    alertEl.innerHTML = "";
    return;
  }
  const duplicate = findDuplicateRegistration(token, regNo);
  if (!duplicate) {
    alertEl.hidden = true;
    alertEl.innerHTML = "";
    return;
  }
  alertEl.hidden = false;
  alertEl.innerHTML = `Registration <strong>${escapeHtml(regNo)}</strong> is already used on link ID <a href="/admin/dashboard?token=${encodeURIComponent(duplicate.token)}">${escapeHtml(duplicate.token)}</a>.`;
}

function scheduleDuplicateRegistrationCheck(form, token) {
  window.clearTimeout(duplicateRegTimer);
  duplicateRegTimer = window.setTimeout(() => updateDuplicateRegistrationAlert(form, token), 280);
}

function updateExpiryHint(form) {
  const hint = document.getElementById("admin-expiry-hint");
  const issue = form?.querySelector(`[name="${cssEscape("Issue Date")}"]`)?.value;
  const expiry = form?.querySelector(`[name="${cssEscape("Expiry Date")}"]`)?.value;
  if (!hint) return;
  if (issue && expiry) {
    hint.textContent = `Certificate valid until ${expiry} (six months from issue date).`;
  } else {
    hint.textContent = "Valid for six months from issue date when auto-filled.";
  }
}

function updatePermitExpiryHint(form) {
  const hint = document.getElementById("permit-expiry-hint");
  const issue = form?.querySelector(`[name="${cssEscape("Issue Date")}"]`)?.value;
  const expiry = form?.querySelector(`[name="${cssEscape("Expiry Date")}"]`)?.value;
  if (!hint) return;
  const oneYear = form?.id === "pta-renewal-editor";
  const span = oneYear ? "1 year" : "3 years";
  if (issue && expiry) {
    hint.textContent = `Permit valid until ${expiry} (${span} from issue date).`;
  } else {
    hint.textContent = `Valid for ${span} from issue date.`;
  }
}

function showToastWithUndo(message, onUndo, durationMs = 9000) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.innerHTML = `<span class="toast-text">${escapeHtml(message)}</span> <button type="button" class="toast-undo" data-action="undo-delete">Undo</button>`;
  toast.classList.add("show");
  const undoBtn = toast.querySelector(".toast-undo");
  const hideTimer = window.setTimeout(() => {
    toast.classList.remove("show");
    toast.textContent = "";
    pendingDeleteUndo = null;
  }, durationMs);
  pendingDeleteUndo = { onUndo, hideTimer };
  undoBtn?.addEventListener(
    "click",
    () => {
      window.clearTimeout(hideTimer);
      toast.classList.remove("show");
      toast.textContent = "";
      void onUndo?.();
      pendingDeleteUndo = null;
    },
    { once: true }
  );
}

function bindEditorBeforeUnload() {
  if (editorBeforeUnloadBound) return;
  editorBeforeUnloadBound = true;
  window.addEventListener("beforeunload", (event) => {
    const form = document.getElementById("cert-editor");
    if (!form || !editorFormBaseline) return;
    if (!isFormSnapshotDirty(form, editorFormBaseline, readFormValues)) return;
    event.preventDefault();
    event.returnValue = "";
  });
}

async function handleDataActionClick(el, event) {
  const action = el.getAttribute("data-action");
  if (action === "delete-cert") {
    event?.preventDefault();
    event?.stopPropagation();
  }
  if (action === "copy") {
    const token =
      document.querySelector('[name="linkToken"]')?.value?.trim() ||
      getEditorToken();
    const link = followLinkPublic(publicSiteOrigin(), token);
    try {
      await navigator.clipboard.writeText(link);
      showToast("Follow link copied");
    } catch {
      showToast(link);
    }
  }
  if (action === "download-pdf") {
    const pdfToken =
      el.getAttribute("data-token") ||
      document.querySelector('[name="linkToken"]')?.value?.trim();
    if (!pdfToken) return;
    await downloadRegistryPdfs([pdfToken]);
  }
  if (action === "download-pta-renewal-pdf") {
    const pdfToken =
      el.getAttribute("data-token") ||
      document.querySelector("#pta-renewal-editor [name='linkToken']")?.value?.trim();
    if (!pdfToken) return;
    showToast("Preparing PTA renewal PDF…");
    try {
      const { downloadPermitPdf } = await import("./pta-renewal-print.js");
      await downloadPermitPdf(pdfToken);
      showToast("PTA renewal PDF downloaded");
    } catch (err) {
      console.error(err);
      showToast("PTA renewal PDF failed — use Print A4");
    }
  }
  if (action === "download-permit-pdf") {
    const pdfToken =
      el.getAttribute("data-token") ||
      document.querySelector('[name="linkToken"]')?.value?.trim();
    if (!pdfToken) return;
    showToast("Preparing permit PDF…");
    try {
      const { downloadPermitPdf } = await import("./permit-print.js");
      await downloadPermitPdf(pdfToken);
      showToast("Permit PDF downloaded");
    } catch (err) {
      console.error(err);
      showToast("Permit PDF failed — use Print A4");
    }
  }
  if (action === "download-rta-permit-pdf") {
    const pdfToken =
      el.getAttribute("data-token") ||
      document.querySelector('[name="linkToken"]')?.value?.trim();
    if (!pdfToken) return;
    showToast("Preparing RTA permit PDF…");
    try {
      const { downloadPermitPdf } = await import("./rta-permit-print.js");
      await downloadPermitPdf(pdfToken);
      showToast("RTA permit PDF downloaded");
    } catch (err) {
      console.error(err);
      showToast("RTA permit PDF failed — use Print A4");
    }
  }
  if (action === "registry-select") {
    const token = el.getAttribute("data-token");
    const box = el.matches("input") ? el : el.querySelector("input[type='checkbox']");
    if (!token || !box) return;
    if (box.checked) registrySelectedTokens.add(token);
    else registrySelectedTokens.delete(token);
    updateRegistryBulkBar();
  }
  if (action === "registry-select-page") {
    const visible = visibleRegistryTokens();
    const selectAll = visible.some((token) => !registrySelectedTokens.has(token));
    visible.forEach((token) => {
      if (selectAll) registrySelectedTokens.add(token);
      else registrySelectedTokens.delete(token);
    });
    updateRegistryBulkBar();
  }
  if (action === "registry-clear-selection") {
    registrySelectedTokens.clear();
    updateRegistryBulkBar();
  }
  if (action === "registry-bulk-download") {
    const tokens = [...registrySelectedTokens];
    if (!tokens.length) {
      showToast("Select certificates first");
      return;
    }
    await downloadRegistryPdfs(tokens);
  }
  if (action === "registry-bulk-delete") {
    await deleteSelectedRegistryCertificates();
  }
  if (action === "toggle-lang") {
    setLang(getLang() === "ur" ? "en" : "ur");
    render();
  }
  if (action === "scroll-verify") {
    document.getElementById("home-verify")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  if (action === "scroll-track") {
    document.getElementById("home-track")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  if (action === "export-json") {
    downloadTextFile(`dastak-certificates-${Date.now()}.json`, exportCertificatesJson());
    showToast("JSON exported");
  }
  if (action === "export-csv") {
    downloadTextFile(`dastak-certificates-${Date.now()}.csv`, exportCertificatesCsv(), "text/csv");
    showToast("CSV exported");
  }
  if (action === "delete-cert") {
    if (deleteInFlight || saveInFlight) return;
    const formSlug =
      el.getAttribute("data-delete-token")?.trim() ||
      document.querySelector('[name="linkToken"]')?.value?.trim();
    if (!formSlug) {
      showToast("Could not find certificate to delete");
      return;
    }
    const entry = findPublishedEntry(formSlug);
    const token = entry?.token || formSlug;
    const snapshot = getCertificateForEdit(token);
    const applicant = snapshot.values["Applicant Name"] || token;
    const reg = snapshot.values["Registration Number"] || "—";
    if (
      !window.confirm(
        `Delete certificate for ${applicant} (${reg})?\nLink ID: ${token}\n\nThis removes local data and unpublishes from the live site when connected.`
      )
    ) {
      return;
    }
    deleteInFlight = true;
    setSaveFormBusy(true);
    showAdminProgress("delete", "Removing from this device…", 15);
    try {
      showAdminProgress("delete", "Unpublishing from site…", 40);
      const result = await deleteCertificate(token);
      showAdminProgress("delete", "Updating certificate list…", 75);
      resetPublishedLoadCache();
      await refreshPublishedCertificates();
      showAdminProgress("delete", "Delete complete", 100);
      sessionStorage.removeItem("dastak:editor-token");
      window.setTimeout(hideSaveProgress, 500);
      navigate(`/admin/dashboard?view=registry`, { skipDirtyCheck: true });
      if (token === FOLLOW_TOKEN) {
        showToastWithUndo("Default link reset", async () => {
          await saveCertificate(token, snapshot);
          showToast("Restored");
          navigate(`/admin/dashboard?token=${encodeURIComponent(token)}`, { skipDirtyCheck: true });
        });
      } else {
        showToastWithUndo("Certificate deleted", async () => {
          await saveCertificate(token, snapshot);
          resetPublishedLoadCache();
          await refreshPublishedCertificates();
          showToast("Certificate restored");
          navigate(`/admin/dashboard?token=${encodeURIComponent(token)}`, { skipDirtyCheck: true });
        });
      }
    } catch (err) {
      console.error("Delete failed", err);
      showToast("Delete failed — try again");
      hideSaveProgress();
    } finally {
      setSaveFormBusy(false);
      deleteInFlight = false;
    }
  }
  if (action === "back-registry") {
    event?.preventDefault();
    if (!confirmLeaveDirtyEditor()) return;
    navigate("/admin/dashboard", { skipDirtyCheck: true });
  }
  if (action === "admin-create-new") {
    if (!confirmLeaveDirtyEditor()) return;
    navigate("/admin/dashboard?create=1");
  }
  if (action === "admin-create-permit") {
    if (!confirmLeaveDirtyEditor()) return;
    navigate("/admin/dashboard?view=permits&create=1");
  }
  if (action === "admin-create-pta-renewal") {
    if (!confirmLeaveDirtyEditor()) return;
    navigate("/admin/dashboard?view=pta-renewals&create=1");
  }
  if (action === "admin-create-rta-permit") {
    if (!confirmLeaveDirtyEditor()) return;
    navigate("/admin/dashboard?view=rta-permits&create=1");
  }
  if (action === "admin-create-arms-license") {
    if (!confirmLeaveDirtyEditor()) return;
    navigate("/admin/dashboard?view=arms-licenses&create=1");
  }
  if (action === "delete-pta-renewal") {
    const token = el.getAttribute("data-delete-token")?.trim();
    if (!token) return;
    const snapshot = getRenewalForEdit(token);
    if (
      !window.confirm(
        `Delete PTA renewal for ${snapshot.values["Permit Holder"] || token}?\nP.St.P No: ${snapshot.values["Route Permit No"] || "—"}\n\nThis does not change fitness certificates, PTA permits, or RTA permits.`
      )
    ) {
      return;
    }
    await deleteRenewal(token);
    showToast("PTA renewal deleted");
    navigate("/admin/dashboard?view=pta-renewals", { skipDirtyCheck: true });
  }
  if (action === "delete-permit") {
    const token = el.getAttribute("data-delete-token")?.trim();
    if (!token) return;
    const snapshot = getPermitForEdit(token);
    if (
      !window.confirm(
        `Delete route permit for ${snapshot.values["Permit Holder"] || token}?\nPermit no: ${snapshot.values["Route Permit No"] || "—"}\n\nThis does not change fitness certificates.`
      )
    ) {
      return;
    }
    await deletePermit(token);
    showToast("Route permit deleted");
    navigate("/admin/dashboard?view=permits", { skipDirtyCheck: true });
  }
  if (action === "delete-rta-permit") {
    const token = el.getAttribute("data-delete-token")?.trim();
    if (!token) return;
    const snapshot = getRtaPermitForEdit(token);
    if (
      !window.confirm(
        `Delete RTA permit for ${snapshot.values["Permit Holder"] || token}?\nPermit no: ${snapshot.values["Route Permit No"] || "—"}\n\nThis does not change fitness certificates or PTA permits.`
      )
    ) {
      return;
    }
    await deleteRtaPermit(token);
    showToast("RTA permit deleted");
    navigate("/admin/dashboard?view=rta-permits", { skipDirtyCheck: true });
  }
  if (action === "delete-arms-license") {
    const token = el.getAttribute("data-delete-token")?.trim();
    if (!token) return;
    const snapshot = getArmsLicenseForEdit(token);
    if (
      !window.confirm(
        `Delete arms license for ${snapshot.values.Name || token}?\nLicense no: ${snapshot.values["License No"] || "—"}\n\nThis cannot be undone.`
      )
    ) {
      return;
    }
    await deleteArmsLicense(token);
    showToast("Arms license deleted");
    navigate("/admin/dashboard?view=arms-licenses", { skipDirtyCheck: true });
  }
  if (action === "renew-cert" || action === "renew-cert-registry") {
    const sourceToken =
      el.getAttribute("data-token")?.trim() ||
      document.querySelector('[name="linkToken"]')?.value?.trim();
    if (!sourceToken) return;
    if (!confirmLeaveDirtyEditor()) return;
    const draft = renewCertificateTemplateFrom(sourceToken);
    sessionStorage.setItem(RENEW_DRAFT_KEY, JSON.stringify(draft));
    showToast("Renewal draft ready — new link ID on save");
    navigate("/admin/dashboard?create=1");
  }
  if (action === "toggle-registry-panel") {
    const panel = document.getElementById("admin-registry-panel");
    const body = document.getElementById("admin-registry-panel-body");
    const willCollapse = !panel?.classList.contains("is-collapsed");
    writeRegistryCollapsed(willCollapse);
    panel?.classList.toggle("is-collapsed", willCollapse);
    body?.toggleAttribute("hidden", willCollapse);
    el.setAttribute("aria-expanded", willCollapse ? "false" : "true");
    el.textContent = willCollapse ? "Show" : "Hide";
  }
  if (action === "cert-quick-filter") {
    const quick = el.getAttribute("data-quick") || "";
    const prev = readCertListFilters();
    writeCertListFilters({ ...prev, quick: !quick || prev.quick === quick ? "" : quick });
    writeCertListPage(1);
    void populateAdminCertList(getEditorToken());
    document.querySelectorAll(".admin-filter-chip").forEach((chip) => {
      const value = chip.getAttribute("data-quick") || "";
      const current = readCertListFilters().quick || "";
      chip.classList.toggle("is-active", value === current);
    });
  }
  if (action === "cert-clear-filters") {
    writeCertListFilters({ q: "", district: "", status: "", expiring: "", sort: "issue-desc", quick: "" });
    writeCertListPage(1);
    const search = document.getElementById("cert-list-search");
    if (search) search.value = "";
    const district = document.getElementById("cert-list-district");
    if (district) district.value = "";
    const status = document.getElementById("cert-list-status");
    if (status) status.value = "";
    const expiring = document.getElementById("cert-list-expiring");
    if (expiring) expiring.value = "";
    const sortEl = document.getElementById("cert-list-sort");
    if (sortEl) sortEl.value = "issue-desc";
    document.querySelectorAll(".admin-filter-chip").forEach((chip) => {
      chip.classList.toggle("is-active", (chip.getAttribute("data-quick") || "") === "");
    });
    void populateAdminCertList(getEditorToken());
  }
  if (action === "scroll-form-section") {
    const slug = el.getAttribute("data-section");
    const target = document.getElementById(`admin-section-${slug}`);
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  if (action === "toggle-a4-panel") {
    const panel = document.querySelector(".admin-form-panel-collapsible");
    const body = panel?.querySelector(".admin-form-panel-body");
    const hidden = body?.hasAttribute("hidden");
    if (hidden) {
      body?.removeAttribute("hidden");
      el.setAttribute("aria-expanded", "true");
      el.textContent = "Hide";
      try {
        sessionStorage.setItem("dastak:admin-a4-panel-collapsed", "0");
      } catch {
        /* ignore */
      }
    } else {
      body?.setAttribute("hidden", "");
      el.setAttribute("aria-expanded", "false");
      el.textContent = "Show";
      try {
        sessionStorage.setItem("dastak:admin-a4-panel-collapsed", "1");
      } catch {
        /* ignore */
      }
    }
  }
  if (action === "toggle-fitness-fee-editor") {
    const form = document.getElementById("cert-editor");
    if (!form) return;
    const editor = form.querySelector("[data-fitness-fee-editor]");
    setFitnessFeeEditorOpen(form, Boolean(editor?.hidden));
  }
  if (action === "close-fitness-fee-editor") {
    const form = document.getElementById("cert-editor");
    if (form) setFitnessFeeEditorOpen(form, false);
  }
  if (action === "save-fitness-fees") {
    const form = document.getElementById("cert-editor");
    if (form) saveFitnessFeesFromEditor(form);
  }
  if (action === "reset-fitness-fees") {
    const form = document.getElementById("cert-editor");
    if (form) resetFitnessFeesFromEditor(form);
  }
  if (action === "analytics-clear") {
    if (!window.confirm("Clear all locally stored analytics events? Records are not affected.")) return;
    clearAnalyticsEvents();
    showToast("Activity log cleared");
    const kind = readAnalyticsPageKind();
    navigate(analyticsDashboardPath(kind));
  }
  if (action === "analytics-period") {
    const days = el.getAttribute("data-days") === "30" ? "30" : "7";
    sessionStorage.setItem(ANALYTICS_PERIOD_KEY, days);
    const kind = readAnalyticsPageKind();
    navigate(analyticsDashboardPath(kind, { period: days }));
  }
  if (action === "analytics-export") {
    try {
      const raw = sessionStorage.getItem(ANALYTICS_ROWS_CACHE_KEY);
      const rows = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(rows) || !rows.length) {
        showToast("No analytics data to export");
        return;
      }
      const kind = readAnalyticsPageKind();
      const filename =
        kind === "renewal"
          ? "dastak-pta-renewal-analytics.csv"
          : kind === "rta"
            ? "dastak-rta-permit-analytics.csv"
            : kind === "permit"
              ? "dastak-permit-analytics.csv"
              : "dastak-analytics.csv";
      downloadTextFile(filename, exportAnalyticsCsv(rows), "text/csv");
      showToast("Analytics CSV downloaded");
    } catch {
      showToast("Export failed");
    }
  }
  if (action === "analytics-filter") {
    const mode = el.getAttribute("data-filter") || "all";
    applyAnalyticsTableFilter(mode);
  }
  if (action === "admin-logout") {
    logoutAdmin();
    navigate("/admin", { skipDirtyCheck: true });
  }
  if (action === "admin-toggle-site") {
    const turningOff = !isSiteDisabledCached();
    if (
      turningOff &&
      !window.confirm(
        "Disable the home page? Visitors cannot open the home page. Record links stay open until you turn records off separately."
      )
    ) {
      return;
    }
    const ok = await setSiteDisabled(turningOff, getAdminSyncKey());
    if (!ok) {
      showToast("Could not update the public site");
      return;
    }
    showToast(turningOff ? "Public site disabled" : "Public site enabled");
    navigate(`${window.location.pathname}${window.location.search}`, { skipDirtyCheck: true });
  }
  if (action === "admin-toggle-records") {
    const turningOff = !isRecordsDisabledCached();
    if (
      turningOff &&
      !window.confirm(
        "Disable public records? Verify, preview, and print stop for fitness, PTA, PTA renewal, RTA, and arms until you turn records back on."
      )
    ) {
      return;
    }
    const ok = await setRecordsDisabled(turningOff, getAdminSyncKey());
    if (!ok) {
      showToast("Could not update records");
      return;
    }
    showToast(turningOff ? "Records disabled" : "Records enabled");
    navigate(`${window.location.pathname}${window.location.search}`, { skipDirtyCheck: true });
  }
  if (action === "admin-open-password") {
    openAdminPasswordDialog();
  }
  if (action === "admin-close-password") {
    closeAdminPasswordDialog();
  }
  if (action === "admin-reset-password") {
    const form = document.getElementById("admin-pw-form");
    if (form) submitAdminPasswordReset(form);
  }
  if (action === "admin-pw-toggle") {
    const input = document.getElementById(el.getAttribute("data-pw-target") || "");
    if (!input) return;
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    el.innerHTML = show ? iconEyeOff() : iconPreview();
    el.setAttribute("aria-label", show ? "Hide password" : "Show password");
  }
  if (action === "print-a4") window.print();
  if (action === "feedback") showToast("Feedback is not enabled in this app.");
  if (action === "help") showToast("Use /admin to manage certificate data.");
  if (action === "toggle-theme") {
    toggleTheme();
    showToast(document.documentElement.getAttribute("data-theme") === "dark" ? "Dark mode on" : "Light mode on");
  }
  if (action === "admin-login-toggle-pw") {
    const input = document.getElementById("admin-password");
    if (!input) return;
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    el.innerHTML = show ? iconEyeOff() : iconPreview();
    el.setAttribute("aria-label", show ? "Hide password" : "Show password");
  }
  if (action === "toggle-activity-feeds") {
    const next = !isActivityFeedsCollapsed();
    writeActivityFeedsCollapsed(next);
    applyActivityFeedsCollapsed();
  }
  if (action === "delete-login-location") {
    const id = el.getAttribute("data-id");
    if (!id || !window.confirm("Delete this sign-in location?")) return;
    el.disabled = true;
    const ok = await deleteLoginLocation(id, getAdminSyncKey());
    if (!ok) {
      el.disabled = false;
      showToast("Could not delete location");
      return;
    }
    showToast("Sign-in location deleted");
    void mountLoginLocations();
  }
  if (action === "delete-scan-event") {
    const id = el.getAttribute("data-id");
    if (!id || !window.confirm("Delete this QR scan?")) return;
    el.disabled = true;
    const ok = await deleteScanEvent(id, getAdminSyncKey());
    if (!ok) {
      el.disabled = false;
      showToast("Could not delete scan");
      return;
    }
    showToast("QR scan deleted");
    void mountScanEvents();
  }
}

function bindActions() {
  if (!adminRailMenuBound) {
    adminRailMenuBound = true;
    document.addEventListener("click", (event) => {
      if (!window.matchMedia("(max-width: 767px)").matches) return;
      const service = event.target.closest(".admin-rail-service");
      document.querySelectorAll(".admin-rail .admin-rail-service[open]").forEach((el) => {
        if (el !== service) el.open = false;
      });
    });
  }

  if (!adminPwUiBound) {
    adminPwUiBound = true;
    document.addEventListener("click", (event) => {
      if (event.target.id === "admin-pw-overlay") closeAdminPasswordDialog();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      const overlay = document.getElementById("admin-pw-overlay");
      if (!overlay || overlay.hidden) return;
      closeAdminPasswordDialog();
    });
    document.addEventListener("submit", (event) => {
      const form = event.target.closest("#admin-pw-form");
      if (!form) return;
      event.preventDefault();
      submitAdminPasswordChange(form);
    });
  }

  if (!dataActionClickBound) {
    dataActionClickBound = true;
    document.addEventListener("click", (event) => {
      const el = event.target.closest("[data-action]");
      if (!el) return;
      const action = el.getAttribute("data-action");
      if (
        action === "delete-cert" ||
        action === "delete-permit" ||
        action === "delete-pta-renewal" ||
        action === "delete-rta-permit" ||
        action === "delete-arms-license" ||
        action === "renew-cert" ||
        action === "renew-cert-registry" ||
        action === "download-pdf" ||
        action === "download-permit-pdf" ||
        action === "download-pta-renewal-pdf" ||
        action === "download-rta-permit-pdf" ||
        action === "registry-select" ||
        action === "registry-select-page" ||
        action === "registry-bulk-download" ||
        action === "registry-bulk-delete" ||
        action === "registry-clear-selection"
      ) {
        event.stopPropagation();
        if (action !== "registry-select" && action !== "registry-select-page") {
          event.preventDefault();
        }
      }
      void handleDataActionClick(el, event);
    });
  }

  const trackForm = document.getElementById("track-application-form");
  if (trackForm) {
    trackForm.addEventListener("submit", (event) => {
      event.preventDefault();
      void handleTrackApplication(trackForm);
    });
  }

  const verifyForm = document.getElementById("verify-license-form");
  if (verifyForm) {
    const typeSel = verifyForm.querySelector('[name="licenseType"]');
    const docInput = verifyForm.querySelector('[name="documentNumber"]');
    const syncVerifyPlaceholder = () => {
      if (!docInput) return;
      if (typeSel?.value === "arms_license") {
        docInput.placeholder = "Enter tracking ID or license number";
      } else if (typeSel?.value === "ptarenewal") {
        docInput.placeholder = "Enter P.St.P number";
      } else if (typeSel?.value === "routepermits" || typeSel?.value === "rtapermits") {
        docInput.placeholder = "Enter P.Pu.C / route permit number";
      } else {
        docInput.placeholder = t("documentPlaceholder");
      }
    };
    typeSel?.addEventListener("change", syncVerifyPlaceholder);
    syncVerifyPlaceholder();
    verifyForm.addEventListener("submit", (event) => {
      event.preventDefault();
      void handleVerifyLicense(verifyForm);
    });
    applyEcitizenVerifyQuery(verifyForm);
  }

  const loginForm = document.getElementById("admin-login-form");
  if (loginForm) {
    if (consumeIdleLogoutNotice()) {
      showToast("Signed out after 2 minutes idle");
    }
    bindLoginLocationPopup();
    void refreshLoginLocationPermission();
    loginForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const password = loginForm.querySelector('[name="password"]')?.value ?? "";
      if (!adminPasswordMatches(password)) {
        showToast("Incorrect password");
        return;
      }
      const submit = loginForm.querySelector(".admin-login-submit");
      if (submit) submit.disabled = true;
      const overlay = document.getElementById("admin-login-location-overlay");
      if (overlay) {
        overlay.dataset.pendingPassword = password;
        delete overlay.dataset.pendingLocation;
      }
      let permissionState = "";
      try {
        if (navigator?.permissions?.query) {
          permissionState = (await navigator.permissions.query({ name: "geolocation" })).state;
        }
      } catch {
        permissionState = "";
      }
      if (permissionState === "denied") {
        setLoginLocationBlockedUi(true, "denied");
        paintLoginLocationPopup({ mode: "error" });
        if (submit) submit.disabled = false;
        return;
      }
      let cachedLocation = null;
      try {
        cachedLocation = JSON.parse(overlay?.dataset.pendingLocation || "null");
      } catch {
        cachedLocation = null;
      }
      if (cachedLocation?.latitude != null && cachedLocation?.longitude != null) {
        void completeLoginWithLocation(password, cachedLocation).finally(() => {
          if (submit) submit.disabled = false;
        });
        return;
      }
      runLoginLocationRequest();
    });
  }

  bindDatePickers();

  const permitForm = document.getElementById("permit-editor");
  if (permitForm) {
    bindFormMenus(permitForm);
    bindPermitPhotoInput();
    bindPermitChoiceSelects();
    fillPermitValidityFields(permitForm);
    updatePermitExpiryHint(permitForm);
    permitForm.addEventListener("change", (event) => {
      if (event.target.getAttribute("name") !== "Issue Date") return;
      fillPermitValidityFields(permitForm);
      updatePermitExpiryHint(permitForm);
    });
    permitForm.addEventListener("submit", (event) => {
      event.preventDefault();
      void savePermitFromEditor();
    });
  }

  const renewalForm = document.getElementById("pta-renewal-editor");
  if (renewalForm) {
    bindFormMenus(renewalForm);
    bindRenewalPhotoInput();
    bindRenewalChoiceSelects();
    fillRenewalValidityFields(renewalForm);
    updatePermitExpiryHint(renewalForm);
    renewalForm.addEventListener("change", (event) => {
      if (event.target.getAttribute("name") !== "Issue Date") return;
      fillRenewalValidityFields(renewalForm);
      updatePermitExpiryHint(renewalForm);
    });
    renewalForm.addEventListener("submit", (event) => {
      event.preventDefault();
      void saveRenewalFromEditor();
    });
  }

  const rtaPermitForm = document.getElementById("rta-permit-editor");
  if (rtaPermitForm) {
    bindFormMenus(rtaPermitForm);
    bindRtaPermitPhotoInput();
    bindRtaPermitChoiceSelects();
    fillRtaPermitValidityFields(rtaPermitForm);
    updatePermitExpiryHint(rtaPermitForm);
    rtaPermitForm.addEventListener("change", (event) => {
      if (event.target.getAttribute("name") !== "Issue Date") return;
      fillRtaPermitValidityFields(rtaPermitForm);
      updatePermitExpiryHint(rtaPermitForm);
    });
    rtaPermitForm.addEventListener("submit", (event) => {
      event.preventDefault();
      void saveRtaPermitFromEditor();
    });
  }

  bindArmsLicenseRegistry();
  bindPermitRegistry();
  bindRenewalRegistry();
  bindRtaPermitRegistry();

  const armsLicenseForm = document.getElementById("arms-license-editor");
  if (armsLicenseForm) {
    bindFormMenus(armsLicenseForm);
    bindArmsLicensePhotoInput();
    fillArmsValidityFields(armsLicenseForm);
    armsLicenseForm.addEventListener("change", (event) => {
      if (event.target.getAttribute("name") !== "Issue Date") return;
      fillArmsValidityFields(armsLicenseForm);
    });
    armsLicenseForm.addEventListener("submit", (event) => {
      event.preventDefault();
      void saveArmsLicenseFromEditor();
    });
  }

  const form = document.getElementById("cert-editor");
  if (form) {
    bindFormMenus(form);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (event.submitter?.closest("[data-fitness-fee-editor]")) return;
      void saveFromEditor(false);
    });
    form.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" || !event.target.matches("[data-fee-edit]")) return;
      event.preventDefault();
      saveFitnessFeesFromEditor(form);
    });
    form.addEventListener("input", (event) => {
      updateFollowLinkPreview();
      const fieldName = event.target.getAttribute("name");
      if (UPPERCASE_VEHICLE_ID_FIELDS.includes(fieldName) && event.target.value != null) {
        const upper = event.target.value.toUpperCase();
        if (event.target.value !== upper) {
          const start = event.target.selectionStart;
          const end = event.target.selectionEnd;
          event.target.value = upper;
          if (start != null && end != null) {
            event.target.setSelectionRange(start, end);
          }
        }
      }
      if (fieldName === "Amount") {
        syncAmountInWords(form, event.target.value);
      }
      if (fieldName === "Registration Number") {
        const token = form.querySelector('[name="linkToken"]')?.value?.trim() || "";
        scheduleDuplicateRegistrationCheck(form, token);
        syncFitnessFee(form);
      }
      if (event.target.matches("[data-fitness-late-months]")) {
        const raw = Number(event.target.value);
        if (Number.isFinite(raw)) {
          event.target.value = String(Math.max(0, Math.min(120, Math.floor(raw))));
        }
        syncFitnessFee(form, { fromMonthsInput: true });
      }
    });
    form.addEventListener("click", (event) => {
      const monthBtn = event.target.closest("[data-fitness-months-delta]");
      if (!monthBtn || !form.contains(monthBtn)) return;
      event.preventDefault();
      adjustFitnessLateMonths(form, Number(monthBtn.getAttribute("data-fitness-months-delta")) || 0);
    });
    form.addEventListener("change", (event) => {
      if (event.target.getAttribute("name") === "Amount") {
        syncAmountInWords(form, event.target.value);
      }
      if (event.target.matches("[data-laden-weight-select]")) {
        syncLadenWeightCustomField(form);
      }
      if (event.target.getAttribute("name") === "Service") {
        syncCertificateTypeFromService(form);
        syncFitnessFee(form);
      }
      if (event.target.getAttribute("name") === "Vehicle Kind") {
        syncFitnessFee(form);
      }
      if (event.target.getAttribute("name") === "Registration Number") {
        syncFitnessFee(form);
      }
      if (event.target.getAttribute("name") === "Issue Date") {
        const expiryInput = form.querySelector(`[name="${cssEscape("Expiry Date")}"]`);
        if (expiryInput) {
          expiryInput.value = expiryFromIssueDate(event.target.value);
        }
        updateExpiryHint(form);
        syncFitnessFee(form);
      }
      if (event.target.matches("[data-fitness-late-months]")) {
        syncFitnessFee(form, { fromMonthsInput: true });
      }
    });
    syncLadenWeightCustomField(form);
    syncCertificateTypeFromService(form);
    updateExpiryHint(form);
    initFitnessFeeForm(form);
    const editorToken = form.querySelector('[name="linkToken"]')?.value?.trim() || getEditorToken();
    updateDuplicateRegistrationAlert(form, editorToken);
    resetEditorFormBaseline();
    bindEditorBeforeUnload();
  }

  if (document.getElementById("cert-list")) {
    const activeToken = new URLSearchParams(window.location.search).get("token")?.trim() || "";
    bindAdminCertListControls(activeToken);
    void populateAdminCertList(activeToken);
  }

  if (document.getElementById("admin-context-kpis")) {
    void refreshAdminContextKpis();
  }

  bindAdminOverviewLinks();
  if (document.getElementById("admin-overview-page")) {
    void (async () => {
      const { rows, permitRows, rtaPermitRows, armsLicenseRows, renewalPermitRows } = await fetchOverviewRowsMerged();
      const page = document.getElementById("admin-overview-page");
      if (page) page.outerHTML = renderAdminOverviewPage(rows, permitRows, rtaPermitRows, armsLicenseRows, renewalPermitRows);
      bindAdminOverviewLinks();
      applyActivityFeedsCollapsed();
      void mountScanEvents();
      void mountLoginLocations();
    })();
  }

  if (document.getElementById("analytics-page")) {
    bindAnalyticsTableInteractions();
    void populateAnalyticsFromServer();
    const trackFilter = document.getElementById("analytics-track-filter");
    const trackParam = new URLSearchParams(window.location.search).get("track")?.trim();
    if (trackFilter && trackParam) {
      trackFilter.value = trackParam;
    }
    if (trackFilter) {
      trackFilter.addEventListener("input", () => {
        const active =
          document.querySelector(".analytics-filter-chip.is-active")?.getAttribute("data-filter") || "all";
        applyAnalyticsTableFilter(active);
      });
      if (trackParam) {
        applyAnalyticsTableFilter(
          document.querySelector(".analytics-filter-chip.is-active")?.getAttribute("data-filter") || "all"
        );
      }
    }
    const expiringFilter = new URLSearchParams(window.location.search).get("filter");
    if (expiringFilter === "expiring") {
      applyAnalyticsTableFilter("expiring");
    }
  }

  document.querySelector(".admin-editor-analytics-link")?.addEventListener("click", (event) => {
    if (!confirmLeaveDirtyEditor()) event.preventDefault();
  });

  document.querySelectorAll("[data-import]").forEach((input) => {
    input.addEventListener("change", async () => {
      const file = input.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const kind = input.getAttribute("data-import");
        const count =
          kind === "csv" ? await importCertificatesCsv(text) : await importCertificatesJson(text);
        showToast(`Imported ${count} certificate(s)`);
        input.value = "";
        void render();
      } catch {
        showToast("Import failed — check file format");
        input.value = "";
      }
    });
  });
}

async function render() {
  await ensurePublishedLoaded();
  let path = window.location.pathname.replace(/\/$/, "") || "/";
  const isPrintRoute =
    /^\/vehiclefitness\/[^/]+\/print$/.test(path) ||
    /^\/routepermits\/[^/]+\/print$/.test(path) ||
    /^\/ptarenewal\/[^/]+\/print$/.test(path) ||
    /^\/rtapermits\/[^/]+\/print$/.test(path);
  if (!isPrintRoute) {
    document.documentElement.classList.remove("is-print-route");
    document.title = "Dastak - Citizens platform";
  }

  const redirect = requireAdmin(path);
  if (redirect) {
    navigate(redirect);
    scheduleHideAppLoader();
    return;
  }

  await refreshSiteStatus();
  const isRecordPath = /^\/(vehiclefitness|routepermits|ptarenewal|rtapermits|armslicense)(\/|$)/.test(path);
  if (!path.startsWith("/admin") && !isRecordPath && isSiteDisabledCached()) {
    document.title = "Dastak is unavailable";
    app.innerHTML = renderSiteDisabledPage();
    hideAppLoader(true);
    return;
  }
  if (!path.startsWith("/admin") && isRecordPath && isRecordsDisabledCached()) {
    document.title = "Records are off";
    app.innerHTML = renderRecordsDisabledPage();
    hideAppLoader(true);
    return;
  }

  if (path === "/edit") {
    navigate(isAdminLoggedIn() ? "/admin/dashboard" : "/admin");
    scheduleHideAppLoader();
    return;
  }

  const printMatch = path.match(/^\/vehiclefitness\/([^/]+)\/print$/);
  if (printMatch) {
    const printSlug = safePathSlug(printMatch[1]);
    await hydratePublicCertificate(printSlug);
    const printToken = resolvePublicCertificateToken(printSlug) || printSlug;
    if (!getPublicCertificate(printToken)) {
      recordAnalyticsEvent(EVENT_TYPES.CERT_PRINT, { token: printToken, success: false });
      app.innerHTML = renderA4PrintMissing(printSlug);
      bindActions();
      hideAppLoader(true);
      return;
    }
    recordAnalyticsEvent(EVENT_TYPES.CERT_PRINT, { token: printToken, success: true });
    app.innerHTML = renderA4PrintPage(printToken);
    bindActions();
    mountPrintQr();
    hideAppLoader(true);
    return;
  }

  const renewalPrintMatch = path.match(/^\/ptarenewal\/([^/]+)\/print$/);
  if (renewalPrintMatch) {
    const printSlug = safePathSlug(renewalPrintMatch[1]);
    await hydratePublicRenewal(printSlug);
    const permit = getPublicRenewal(printSlug);
    if (!permit) {
      recordAnalyticsEvent(EVENT_TYPES.RENEWAL_PRINT, {
        token: printSlug,
        success: false,
        kind: "renewal",
      });
      app.innerHTML = renderRenewalPrintMissing(printSlug);
      bindActions();
      hideAppLoader(true);
      return;
    }
    recordAnalyticsEvent(EVENT_TYPES.RENEWAL_PRINT, {
      token: permit.token,
      success: true,
      kind: "renewal",
      trackingId: permit.values?.["Tracking ID"] || permit.values?.["Route Permit No"],
    });
    app.innerHTML = renderRenewalPrintPage(permit.token);
    bindActions();
    mountPrintQr();
    hideAppLoader(true);
    return;
  }

  const permitPrintMatch = path.match(/^\/routepermits\/([^/]+)\/print$/);
  if (permitPrintMatch) {
    const printSlug = safePathSlug(permitPrintMatch[1]);
    await hydratePublicPermit(printSlug);
    const permit = getPublicPermit(printSlug);
    if (!permit) {
      recordAnalyticsEvent(EVENT_TYPES.PERMIT_PRINT, {
        token: printSlug,
        success: false,
        kind: "permit",
      });
      app.innerHTML = renderPermitPrintMissing(printSlug);
      bindActions();
      hideAppLoader(true);
      return;
    }
    recordAnalyticsEvent(EVENT_TYPES.PERMIT_PRINT, {
      token: permit.token,
      success: true,
      kind: "permit",
      trackingId: permit.values?.["Tracking ID"] || permit.values?.["Route Permit No"],
    });
    app.innerHTML = renderPermitPrintPage(permit.token);
    bindActions();
    mountPrintQr();
    hideAppLoader(true);
    return;
  }

  const rtaPermitPrintMatch = path.match(/^\/rtapermits\/([^/]+)\/print$/);
  if (rtaPermitPrintMatch) {
    const printSlug = safePathSlug(rtaPermitPrintMatch[1]);
    await hydratePublicRtaPermit(printSlug);
    const permit = getPublicRtaPermit(printSlug);
    if (!permit) {
      recordAnalyticsEvent(EVENT_TYPES.RTA_PRINT, {
        token: printSlug,
        success: false,
        kind: "rta",
      });
      app.innerHTML = renderRtaPermitPrintMissing(printSlug);
      bindActions();
      hideAppLoader(true);
      return;
    }
    recordAnalyticsEvent(EVENT_TYPES.RTA_PRINT, {
      token: permit.token,
      success: true,
      kind: "rta",
      trackingId: permit.values?.["Tracking ID"] || permit.values?.["Route Permit No"],
    });
    app.innerHTML = renderRtaPermitPrintPage(permit.token);
    bindActions();
    mountPrintQr();
    hideAppLoader(true);
    return;
  }

  const rtaPermitMatch = path.match(/^\/rtapermits\/([^/]+)$/);
  if (rtaPermitMatch) {
    const permitSlug = safePathSlug(rtaPermitMatch[1]);
    await hydratePublicRtaPermit(permitSlug);
    const permit = getPublicRtaPermit(permitSlug);
    recordAnalyticsEvent(EVENT_TYPES.RTA_VIEW, {
      token: permit?.token || permitSlug,
      success: !!permit,
      kind: "rta",
      trackingId: permit?.values?.["Tracking ID"] || permit?.values?.["Route Permit No"],
    });
    app.innerHTML = permit
      ? renderRtaPermitPreview((html, options) => layout(html, options), permit)
      : renderRtaPermitNotFound((html, options) => layout(html, options), permitSlug);
    if (permit) {
      void reportQrScan({
        kind: "rta_permit",
        token: permit.token,
        label: permit.values?.["Permit Holder"] || permit.values?.["Vehicle Registration No"] || "",
        trackingId: permit.values?.["Tracking ID"] || permit.values?.["Route Permit No"] || "",
      });
    }
    bindActions();
    syncThemeToggleUI();
    applyDocumentLang();
    scheduleHideAppLoader();
    return;
  }

  const armsLicenseMatch = path.match(/^\/armslicense\/([^/]+)$/);
  if (armsLicenseMatch) {
    const licenseSlug = safePathSlug(armsLicenseMatch[1]);
    await hydratePublicArmsLicense(licenseSlug);
    const license = getPublicArmsLicense(licenseSlug);
    recordAnalyticsEvent(EVENT_TYPES.PERMIT_VIEW, {
      token: license?.token || licenseSlug,
      success: !!license,
      kind: "arms",
      trackingId: license?.values?.["Tracking ID"] || license?.values?.["License No"],
    });
    app.innerHTML = license
      ? renderArmsLicensePreview((html, options) => layout(html, options), license)
      : renderArmsLicenseNotFound((html, options) => layout(html, options), licenseSlug);
    if (license) {
      void reportQrScan({
        kind: "arms_license",
        token: license.token,
        label: license.values?.Name || license.values?.["License No"] || "",
        trackingId: license.values?.["Tracking ID"] || license.values?.["License No"] || "",
      });
    }
    bindActions();
    syncThemeToggleUI();
    applyDocumentLang();
    scheduleHideAppLoader();
    return;
  }

  const renewalMatch = path.match(/^\/ptarenewal\/([^/]+)$/);
  if (renewalMatch) {
    const permitSlug = safePathSlug(renewalMatch[1]);
    await hydratePublicRenewal(permitSlug);
    const permit = getPublicRenewal(permitSlug);
    recordAnalyticsEvent(EVENT_TYPES.RENEWAL_VIEW, {
      token: permit?.token || permitSlug,
      success: !!permit,
      kind: "renewal",
      trackingId: permit?.values?.["Tracking ID"] || permit?.values?.["Route Permit No"],
    });
    app.innerHTML = permit
      ? renderRenewalPreview((html, options) => layout(html, options), permit)
      : renderRenewalNotFound((html, options) => layout(html, options), permitSlug);
    if (permit) {
      void reportQrScan({
        kind: "pta_renewal",
        token: permit.token,
        label: permit.values?.["Permit Holder"] || permit.values?.["Vehicle Registration No"] || "",
        trackingId: permit.values?.["Tracking ID"] || permit.values?.["Route Permit No"] || "",
      });
    }
    bindActions();
    syncThemeToggleUI();
    applyDocumentLang();
    scheduleHideAppLoader();
    return;
  }

  const permitMatch = path.match(/^\/routepermits\/([^/]+)$/);
  if (permitMatch) {
    const permitSlug = safePathSlug(permitMatch[1]);
    await hydratePublicPermit(permitSlug);
    const permit = getPublicPermit(permitSlug);
    recordAnalyticsEvent(EVENT_TYPES.PERMIT_VIEW, {
      token: permit?.token || permitSlug,
      success: !!permit,
      kind: "permit",
      trackingId: permit?.values?.["Tracking ID"] || permit?.values?.["Route Permit No"],
    });
    app.innerHTML = permit
      ? renderPermitPreview((html, options) => layout(html, options), permit)
      : renderPermitNotFound((html, options) => layout(html, options), permitSlug);
    if (permit) {
      void reportQrScan({
        kind: "permit",
        token: permit.token,
        label: permit.values?.["Permit Holder"] || permit.values?.["Vehicle Registration No"] || "",
        trackingId: permit.values?.["Tracking ID"] || permit.values?.["Route Permit No"] || "",
      });
    }
    bindActions();
    syncThemeToggleUI();
    applyDocumentLang();
    scheduleHideAppLoader();
    return;
  }

  const certMatch = path.match(/^\/vehiclefitness\/([^/]+)$/);
  if (certMatch) {
    const verifySlug = safePathSlug(certMatch[1]);
    await hydratePublicCertificate(verifySlug);
    const certToken = resolvePublicCertificateToken(verifySlug) || verifySlug;
    const cert = getPublicCertificate(verifySlug) || getPublicCertificate(certToken);
    recordAnalyticsEvent(EVENT_TYPES.CERT_VIEW, {
      token: certToken,
      success: !!cert,
    });
    if (cert) {
      const values = cert.values || {};
      void reportQrScan({
        kind: "certificate",
        token: certToken,
        label: values["Applicant Name"] || values["Vehicle Registration No"] || "",
        trackingId: values["Tracking ID"] || "",
      });
    }
    app.innerHTML = certificatePage(verifySlug);
  } else if (path === "/admin/dashboard") {
    if (isAdminLoggedIn() && isAdminEditorOpen() && !isCreateMode()) {
      const edToken = getEditorToken();
      if (edToken) await hydrateCertificateFromApi(edToken);
    }
    if (isAdminLoggedIn() && isPermitSectionOpen() && !isPermitEditorOpen()) {
      listPermitRegistryCache = await fetchPermitList();
    }
    if (isAdminLoggedIn() && isRenewalSectionOpen() && !isRenewalEditorOpen()) {
      listRenewalRegistryCache = await fetchRenewalList();
    }
    if (isAdminLoggedIn() && isRtaPermitSectionOpen() && !isRtaPermitEditorOpen()) {
      listRtaPermitRegistryCache = await fetchRtaPermitList();
    }
    if (isAdminLoggedIn() && isArmsLicenseSectionOpen() && !isArmsLicenseEditorOpen()) {
      listArmsLicenseRegistryCache = await fetchArmsLicenseList();
    }
    app.innerHTML = adminDashboardPage();
  } else if (path === "/admin") {
    app.innerHTML = isAdminLoggedIn() ? adminDashboardPage() : adminLoginPage();
  } else if (path === "/") {
    app.innerHTML = homePage();
  } else {
    app.innerHTML = homePage();
  }
  bindActions();
  syncThemeToggleUI();
  applyDocumentLang();
  if (isAdminLoggedIn() && path.startsWith("/admin")) {
    startPublishHealthWatch();
  } else if (publishHealthTimer) {
    window.clearInterval(publishHealthTimer);
    publishHealthTimer = null;
  }

  if (isAdminLoggedIn()) {
    startAdminIdleGuard(() => {
      markIdleLogout();
      logoutAdmin();
      navigate("/admin", { skipDirtyCheck: true });
    });
  } else {
    stopAdminIdleGuard();
  }

  const certReminder = document.getElementById("cert-expiry-reminder");
  if (certReminder) {
    maybeShowPublicExpiryReminder(
      certReminder.getAttribute("data-token") || "",
      certReminder.getAttribute("data-expiry") || ""
    );
  }

  if (path === "/admin/dashboard" && isAdminLoggedIn()) {
    window.setTimeout(() => maybeShowAdminExpiryReminder(), 300);
  }

  scheduleHideAppLoader();
}

function scheduleHideAppLoader() {
  requestAnimationFrame(() => {
    window.setTimeout(hideAppLoader, 220);
  });
}

window.addEventListener("popstate", () => {
  void render();
});
document.addEventListener("click", (event) => {
  const link = event.target.closest("a[href^='/']");
  if (!link || link.getAttribute("target") === "_blank") return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  window.history.pushState({}, "", link.getAttribute("href"));
  void render();
});

applyTheme();
void ensurePublishedLoaded().then(() => render());
