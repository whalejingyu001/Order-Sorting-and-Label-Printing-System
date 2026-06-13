import crypto from "node:crypto";

export function isUsps(channel?: string | null) {
  return (channel ?? "").toUpperCase().includes("USPS");
}

export function formatPercent(completed: number, total: number) {
  if (!total) {
    return "0%";
  }

  return `${Math.round((completed / total) * 100)}%`;
}

export function safeTrim(value: unknown) {
  if (typeof value !== "string") {
    return value == null ? "" : String(value);
  }

  return value.trim();
}

export function normalizeVisualLatinText(value?: string | null) {
  return safeTrim(value)
    .replace(/[\u0410\u0430]/g, "A")
    .replace(/[\u0412\u0432]/g, "B")
    .replace(/[\u0421\u0441]/g, "C")
    .replace(/[\u0415\u0435]/g, "E")
    .replace(/[\u041D\u043D]/g, "H")
    .replace(/[\u041A\u043A]/g, "K")
    .replace(/[\u041C\u043C]/g, "M")
    .replace(/[\u041E\u043E]/g, "O")
    .replace(/[\u0420\u0440]/g, "P")
    .replace(/[\u0422\u0442]/g, "T")
    .replace(/[\u0425\u0445]/g, "X")
    .replace(/[\u0423\u0443]/g, "Y");
}

export function normalizeToken(value?: string | null) {
  return normalizeVisualLatinText(value).replace(/\s+/g, "").toUpperCase();
}

export function normalizeTrackingNumber(value?: string | null) {
  return normalizeToken(value)
    .replace(/\/\d+$/, "")
    .replace(/[^A-Z0-9]/g, "");
}

export function buildFileHash(buffer: Buffer) {
  return crypto.createHash("sha256").update(buffer).digest("hex");
}

export function summarizeOrderSkus(items: Array<{ sku: string; quantity: number }>) {
  return items.map((item) => `${item.sku} x ${item.quantity}`).join(", ");
}

export function parseJsonInput<T>(value: string, fallback: T): T {
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export function toDateLabel(value: Date | string) {
  const date = typeof value === "string" ? new Date(value) : value;
  return date.toLocaleString("zh-CN", {
    hour12: false
  });
}
