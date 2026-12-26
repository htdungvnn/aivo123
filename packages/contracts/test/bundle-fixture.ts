import { versionedSchema, expectedVersionSchema } from "@aivo/contracts";

export function verifyContractsBundle() {
  return (
    versionedSchema.safeParse({
      id: "record-1",
      version: 1,
      updatedAt: "2026-12-26T00:00:00Z",
    }).success &&
    !expectedVersionSchema.safeParse({ expectedVersion: "1" }).success
  );
}
