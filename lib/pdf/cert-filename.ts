/** Downloaded certificate PDFs are named with the vehicle registration number. */
export function certificatePdfFilename(registration: string, fallback = "certificate") {
  const cleaned = String(registration || "")
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (cleaned && cleaned !== "—") return `${cleaned}.pdf`;
  const stem = String(fallback || "certificate")
    .replace(/[^\w-]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return `${stem || "certificate"}.pdf`;
}
