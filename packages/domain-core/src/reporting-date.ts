/** Reporting-only grouping of an existing UTC epoch instant, never a local-input parser. */
export function localDateAt(instant: number, timezone: string): string {
  const date = new Date(instant);
  if (
    !Number.isFinite(instant) ||
    !Number.isFinite(date.getTime()) ||
    !timezone ||
    /^[+-]/.test(timezone)
  ) {
    throw new RangeError(
      "A valid UTC instant and named reporting timezone are required.",
    );
  }
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    calendar: "gregory",
    numberingSystem: "latn",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = new Map(parts.map(({ type, value }) => [type, value]));
  return `${values.get("year")}-${values.get("month")}-${values.get("day")}`;
}
