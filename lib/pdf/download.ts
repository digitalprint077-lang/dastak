"use client";

/** Client-side PDF capture for a DOM node (html2canvas + jsPDF). */
export async function downloadNodePdf(node: HTMLElement, filename: string) {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import("html2canvas"), import("jspdf")]);
  const previousTransform = node.style.transform;
  const previousShadow = node.style.boxShadow;
  node.style.transform = "none";
  node.style.boxShadow = "none";
  try {
    const canvas = await html2canvas(node, {
      scale: 2,
      useCORS: true,
      backgroundColor: "#ffffff",
      scrollX: 0,
      scrollY: 0,
      width: node.offsetWidth,
      height: node.offsetHeight,
      windowWidth: node.offsetWidth,
      windowHeight: node.offsetHeight,
    });
    const img = canvas.toDataURL("image/png");
    const pdf = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    pdf.addImage(img, "PNG", 0, 0, pageWidth, pageHeight);
    pdf.save(filename);
  } finally {
    node.style.transform = previousTransform;
    node.style.boxShadow = previousShadow;
  }
}
