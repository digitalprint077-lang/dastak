const STRINGS = {
  welcomeTitle: "Welcome! We're delighted to have you here!",
  welcomeSub: "You are one step close to digital platform.",
  verifyTitle: "Verify Your License",
  trackTitle: "Track Your Application",
  licenseType: "License type",
  documentNumber: "Document number",
  documentPlaceholder: "Enter document number",
  cnic: "CNIC number",
  cnicPlaceholder: "13 digits without dashes (e.g. 3520212345678)",
  trackingId: "Application tracking ID",
  trackingPlaceholder: "Enter application tracking ID",
  verifyBtn: "Verify License",
  trackBtn: "Track Application",
  homeHint:
    "Use your <strong class=\"home-hint-em\">Tracking / Application ID</strong> and <strong class=\"home-hint-em\">CNIC</strong>. CNIC is checked on this device only and is not stored.",
  certTitle: "Vehicle Fitness Certificate",
  certStatus: "Certificate status",
  appTimeline: "Application progress",
  backHome: "Back to Home",
  downloadPdf: "Download PDF",
  printForm: "Print Form-I",
  scanVerify: "Scan to verify",
  expiryExpired: "This certificate has expired. Please renew with your district transport office.",
  expirySoon30: "Expires within 30 days — plan your renewal soon.",
  expirySoon60: "Expires within 60 days — consider renewing early.",
  captchaLabel: "Security check",
  captchaPrompt: "What is",
};

export function t(key) {
  return STRINGS[key] ?? key;
}

export function applyDocumentLang() {
  document.documentElement.lang = "en";
  document.documentElement.removeAttribute("dir");
  try {
    localStorage.removeItem("dastak:lang");
  } catch {
    /* ignore */
  }
}
