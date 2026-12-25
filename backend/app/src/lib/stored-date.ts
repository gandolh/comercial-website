/** A time from the database. SQLite's "2026-12-22 12:18:33" names no zone and is UTC; any other form says its own. */
export function storedDate(value: string): Date {
  const zoneless = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(value);
  return new Date(zoneless ? `${value.replace(" ", "T")}Z` : value);
}
