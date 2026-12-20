const STRINGS: Record<string, string> = {
  welcomeTitle: "Welcome! We're delighted to have you here!",
  welcomeSub: "You are one step close to digital platform.",
  verifyTitle: "Verify Your License",
  trackTitle: "Track Your Application",
  licenseType: "License type",
  documentNumber: "Document number",
  documentPlaceholder: "Enter Document Number",
  cnic: "CNIC number",
  cnicPlaceholder: "Enter CNIC# without dashes (e.g. 3520212345678)",
  trackingId: "Application tracking ID",
  trackingPlaceholder: "Enter Application Tracking ID",
  verifyBtn: "Verify License",
  trackBtn: "Track Application",
  homeHint:
    'Track your application by entering the <strong class="home-hint-em">Tracking / Application ID</strong> and your <strong class="home-hint-em">CNIC #</strong>.',
  certTitle: "Vehicle Fitness Certificate",
  certStatus: "Certificate status",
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

export function t(key: string) {
  return STRINGS[key] ?? key;
}
