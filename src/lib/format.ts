import type { IsoDate, Money } from "@/shared/types";

/** Formatters are built once and reused; creating Intl objects is slow. */
const usdWhole = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

/** Fares are shown rounded to the dollar, like most airline sites do. */
export function formatMoney(money: Money): string {
  return usdWhole.format(money.amountMinor / 100);
}

/**
 * timeZone: "UTC" matters. Without it, "2027-01-15" (parsed as midnight
 * UTC) prints as Jan 14 for anyone west of London.
 */
const shortDate = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
const tinyDate = new Intl.DateTimeFormat("en-US", { month: "numeric", day: "numeric", timeZone: "UTC" });

export function formatDate(date: IsoDate): string {
  return shortDate.format(new Date(`${date}T00:00:00Z`));
}

export function formatAxisDate(date: IsoDate): string {
  return tinyDate.format(new Date(`${date}T00:00:00Z`));
}

/**
 * createdAt is a moment in time (a full timestamp), not a calendar date,
 * so this one is shown in the user's own timezone. No timeZone option.
 */
const savedAt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });

export function formatSavedAt(timestamp: string): string {
  return savedAt.format(new Date(timestamp));
}

export function formatDuration(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

/** "07:45" → "7:45 AM" */
export function formatClock(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  const suffix = h < 12 ? "AM" : "PM";
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function formatStops(stops: number): string {
  return stops === 0 ? "Nonstop" : stops === 1 ? "1 stop" : `${stops} stops`;
}
