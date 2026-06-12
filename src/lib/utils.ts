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

export function normalizeToken(value?: string | null) {
  return safeTrim(value).replace(/\s+/g, "").toUpperCase();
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
