"use client";

/** ~150 DPI keeps Form-I text readable without a multi-megabyte PNG page. */
const PDF_CAPTURE_SCALE = 1.5;
const PDF_JPEG_QUALITY = 0.82;

/** Client-side PDF capture for a DOM node (html2canvas + jsPDF). */
export async function downloadNodePdf(node: HTMLElement, filename: string) {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import("html2canvas"), import("jspdf")]);
  const previousTransform = node.style.transform;
  const previousShadow = node.style.boxShadow;
  node.style.transform = "none";
  node.style.boxShadow = "none";
  try {
    const canvas = await html2canvas(node, {
      scale: PDF_CAPTURE_SCALE,
      useCORS: true,
      backgroundColor: "#ffffff",
      scrollX: 0,
      scrollY: 0,
      width: node.offsetWidth,
      height: node.offsetHeight,
      windowWidth: node.offsetWidth,
      windowHeight: node.offsetHeight,
    });
    const img = canvas.toDataURL("image/jpeg", PDF_JPEG_QUALITY);
    const pdf = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4", compress: true });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    pdf.addImage(img, "JPEG", 0, 0, pageWidth, pageHeight, undefined, "MEDIUM");
    pdf.save(filename);
  } finally {
    node.style.transform = previousTransform;
    node.style.boxShadow = previousShadow;
  }
}
