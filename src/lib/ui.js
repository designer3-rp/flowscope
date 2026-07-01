export function initials(name = "") {
  const p = name.trim().split(/\s+/);
  return ((p[0]?.[0] || "") + (p[1]?.[0] || "")).toUpperCase();
}
export function padNum(n) {
  if (n === null || n === undefined || n === "") return "";
  return String(n).padStart(3, "0");
}
// Normaliza cor: aceita "#CC2820", "CC2820", "cc2820"
export function hex(color, fallback = "#2F6BFF") {
  if (!color || typeof color !== "string") return fallback;
  let c = color.trim();
  if (!c) return fallback;
  if (c[0] !== "#") c = "#" + c;
  return /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/.test(c) ? c : fallback;
}
export function tint(color, alpha = "1A") {
  const c = hex(color, null);
  if (!c || c.length !== 7) return "rgba(0,0,0,0.06)";
  return c + alpha;
}
