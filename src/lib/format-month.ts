// Formats a date such as "2020-06-01" as "Jun 2020". The timezone is fixed to
// UTC so the month never shifts between server and browser.
export function formatMonthYear(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}