// Formats a date string such as "2026-11-13". The timezone is fixed to UTC
// so the day never shifts between server and browser.
export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}