import { differenceInDays } from "date-fns";

export function formatPrice(ron: number): string {
  return new Intl.NumberFormat("ro-RO").format(ron) + " RON";
}

export function formatDate(date: Date | string): string {
  return new Intl.DateTimeFormat("ro-RO", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(typeof date === "string" ? serverDate(date) : date);
}

/** A time from the server. SQLite's "2026-12-22 12:18:33" names no zone and is UTC; any other form says its own. */
export function serverDate(value: string): Date {
  const zoneless = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(value);
  return new Date(zoneless ? `${value.replace(" ", "T")}Z` : value);
}

/** The whole days left until a listing expires, in words. Less than a day is today. */
export function expiryLabel(expiresAt: string): string {
  const days = differenceInDays(serverDate(expiresAt), new Date());
  if (days < 1) return "Expiră astăzi";
  if (days === 1) return "Expiră în 1 zi";
  return `Expiră în ${days} ${days % 100 >= 20 || (days >= 100 && days % 100 === 0) ? "de zile" : "zile"}`;
}
