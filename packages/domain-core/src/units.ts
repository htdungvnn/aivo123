export type MassUnit = "kg" | "lb";
export type LengthUnit = "cm" | "in" | "ft";

function convert(value: number, fromFactor: number, toFactor: number): number {
  if (
    !Number.isFinite(value) ||
    !Number.isFinite(fromFactor) ||
    !Number.isFinite(toFactor)
  ) {
    throw new RangeError("Finite values and supported units are required.");
  }
  const result = value * (fromFactor / toFactor);
  if (!Number.isFinite(result))
    throw new RangeError("The converted value is not finite.");
  return result;
}

/** Exact unit definitions, not clinical bounds. No rounding or persistence of display values. */
export function convertMass(
  value: number,
  from: MassUnit,
  to: MassUnit,
): number {
  const kgPerUnit = { kg: 1, lb: 0.45359237 };
  return convert(value, kgPerUnit[from], kgPerUnit[to]);
}

export function convertLength(
  value: number,
  from: LengthUnit,
  to: LengthUnit,
): number {
  const cmPerUnit = { cm: 1, in: 2.54, ft: 30.48 };
  return convert(value, cmPerUnit[from], cmPerUnit[to]);
}
