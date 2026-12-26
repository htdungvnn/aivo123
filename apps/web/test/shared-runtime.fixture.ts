import {
  createReadSectionSchema,
  expectedVersionSchema,
  versionedSchema,
} from "../../../packages/contracts/src/index.ts";
import {
  AccountDataScope,
  createScopedApiClient,
} from "../../../packages/api-client/src/index.ts";
import {
  localDateAt,
  summarizeNutritionDays,
  findIntervalConflicts,
} from "../../../packages/domain-core/src/index.ts";

export async function verifySharedRuntime() {
  const schema = createReadSectionSchema(versionedSchema);
  const scope = new AccountDataScope();
  scope.beginSession("browser-runtime-user");
  const payload = {
    status: "no_data",
    data: null,
    completeness: "unknown",
    updatedAt: null,
    sourceRevision: null,
  };
  const request = createScopedApiClient(scope, async () =>
    Response.json(payload),
  );
  return {
    section: await request("/api/example", (value) => schema.parse(value)),
    rejectsStringVersion: !expectedVersionSchema.safeParse({
      expectedVersion: "1",
    }).success,
    date: localDateAt(Date.parse("2026-12-25T18:00:00Z"), "Asia/Ho_Chi_Minh"),
    nutrition: summarizeNutritionDays(
      [
        {
          id: "known",
          occurredAt: Date.parse("2026-12-25T18:00:00Z"),
          nutrients: { kcal: 0, proteinG: null, carbsG: null, fatG: null },
        },
        {
          id: "missing",
          occurredAt: Date.parse("2026-12-25T19:00:00Z"),
          nutrients: { kcal: null, proteinG: null, carbsG: null, fatG: null },
        },
      ],
      "Asia/Ho_Chi_Minh",
    ).map(({ date, summary }) => ({ date, kcal: summary.nutrients.kcal })),
    sleepConflicts: findIntervalConflicts(
      { start: 10, end: 20 },
      [
        { id: "self", start: 10, end: 20 },
        { id: "adjacent", start: 20, end: 30 },
      ],
      "self",
    ),
  };
}
