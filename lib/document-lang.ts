export function applyDocumentLang() {
  if (typeof document === "undefined") return;
  document.documentElement.lang = "en";
  document.documentElement.removeAttribute("dir");
  try {
    localStorage.removeItem("dastak:lang");
  } catch {
    /* ignore */
  }
}
