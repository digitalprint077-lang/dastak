"use client";

import QRCode from "qrcode";

const LOGO_SRC = "/images/logo-dastak-qr-only.jpg";
const imageCache = new Map<string, Promise<HTMLImageElement>>();

function loadImage(src: string) {
  const hit = imageCache.get(src);
  if (hit) return hit;
  const pending = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
  imageCache.set(src, pending);
  return pending;
}

function fitRect(innerW: number, innerH: number, aspect: number) {
  let w = innerW;
  let h = w / aspect;
  if (h > innerH) {
    h = innerH;
    w = h * aspect;
  }
  return { w, h };
}

/** QR with centered Dastak mark (white patch + logo). */
export async function qrDataUrlWithLogo(text: string, { size = 240 }: { size?: number } = {}) {
  const ecLevel = String(text).length > 180 ? "M" : "H";
  const canvas = document.createElement("canvas");
  await QRCode.toCanvas(canvas, text, {
    width: size,
    margin: 2,
    errorCorrectionLevel: ecLevel,
    color: { dark: "#000000", light: "#ffffff" },
  });

  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas.toDataURL("image/png");

  let logo: HTMLImageElement;
  try {
    logo = await loadImage(LOGO_SRC);
  } catch {
    return canvas.toDataURL("image/png");
  }

  const patchRatio = 0.3;
  const whiteRing = Math.max(2, Math.round(size * 0.012));
  const patchSize = Math.round(size * patchRatio);
  const totalClear = patchSize + whiteRing * 2;
  const clearX = Math.round((size - totalClear) / 2);
  const clearY = clearX;
  const pad = Math.round(patchSize * 0.1);
  const innerX = clearX + whiteRing + pad;
  const innerY = clearY + whiteRing + pad;
  const innerW = patchSize - pad * 2;
  const innerH = patchSize - pad * 2;

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(clearX, clearY, totalClear, totalClear);

  const aspect = logo.width / logo.height;
  const { w: drawW, h: drawH } = fitRect(innerW, innerH, aspect);
  const drawX = innerX + (innerW - drawW) / 2;
  const drawY = innerY + (innerH - drawH) / 2;
  ctx.drawImage(logo, 0, 0, logo.width, logo.height, drawX, drawY, drawW, drawH);

  return canvas.toDataURL("image/png");
}
