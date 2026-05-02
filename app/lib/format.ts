export const CURRENCY_SYMBOL = "$";

/** Format integer cents as "$3.00" */
export function formatPrice(cents: number): string {
  return `${CURRENCY_SYMBOL}${(cents / 100).toFixed(2)}`;
}

/** Parse a "3" or "3.50" string to integer cents */
export function parsePriceToCents(raw: string): number | null {
  const v = Number(String(raw).replace(/[^\d.]/g, ""));
  if (!Number.isFinite(v) || v < 0) return null;
  return Math.round(v * 100);
}

export function normalizeSku(raw: string): string {
  return raw.trim().toUpperCase();
}

export function formatTime(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
