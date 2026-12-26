import { localDateAt } from "./reporting-date.ts";

export type ConfirmedNutrientRecord = Readonly<{
  id: string;
  occurredAt: number;
  nutrients: Nutrients;
}>;

/** Group only caller-authorized confirmed records. Does not fill absent days or infer daily completeness.
 * The owner supplies one snapshot; this helper never writes events, applies entry windows or alters instants.
 */
export function summarizeNutritionDays(
  records: ReadonlyArray<ConfirmedNutrientRecord>,
  timezone: string,
) {
  localDateAt(0, timezone); // Validate explicit timezone even for no_data.
  const ids = new Set<string>();
  const days = new Map<string, Array<Nutrients>>();
  const ordered = [...records].sort(
    (a, b) =>
      a.occurredAt - b.occurredAt || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  );
  for (const record of ordered) {
    if (!record.id || ids.has(record.id))
      throw new TypeError("Expected unique nonempty owner record IDs.");
    ids.add(record.id);
    const date = localDateAt(record.occurredAt, timezone);
    const values = days.get(date) ?? [];
    values.push(record.nutrients);
    days.set(date, values);
  }
  return [...days.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([date, values]) => ({ date, summary: summarizeNutrients(values) }));
}

export type Nutrients = Readonly<{
  kcal: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
}>;
export type NutrientSubtotal = Readonly<{
  total: number | null;
  knownSubtotal: number | null;
  knownCount: number;
  missingCount: number;
  completeness: "complete" | "partial" | "unknown";
}>;

/** Summarize an owner-selected set of confirmed items, not a claim of complete daily intake.
 * Selection, ownership, provenance and draft exclusion remain the caller's responsibility.
 * No medical bounds, targets, portion scaling or calorie derivation are applied here.
 */
export function summarizeNutrients(items: ReadonlyArray<Nutrients>): {
  status: "available" | "no_data";
  nutrients: Readonly<Record<keyof Nutrients, NutrientSubtotal>>;
} {
  function subtotal(field: keyof Nutrients): NutrientSubtotal {
    let knownSubtotal = 0;
    let knownCount = 0;
    for (const item of items) {
      const value = item[field];
      if (value === null) continue;
      if (typeof value !== "number" || !Number.isFinite(value)) {
        throw new TypeError(
          "A nutrient must be a finite number or explicit null.",
        );
      }
      knownSubtotal += value;
      if (!Number.isFinite(knownSubtotal))
        throw new RangeError("Nutrient subtotal overflow.");
      knownCount++;
    }
    const missingCount = items.length - knownCount;
    return {
      total: knownCount > 0 && missingCount === 0 ? knownSubtotal : null,
      knownSubtotal: knownCount > 0 ? knownSubtotal : null,
      knownCount,
      missingCount,
      completeness:
        knownCount === 0
          ? "unknown"
          : missingCount > 0
            ? "partial"
            : "complete",
    };
  }
  return {
    status: items.length === 0 ? "no_data" : "available",
    nutrients: {
      kcal: subtotal("kcal"),
      proteinG: subtotal("proteinG"),
      carbsG: subtotal("carbsG"),
      fatG: subtotal("fatG"),
    },
  };
}
