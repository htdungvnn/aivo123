export type ActionStatus = "pending" | "in_progress" | "completed" | "skipped" | "cancelled";

/** Counts persisted statuses only. It never infers owner completion or closes a plan. */
export function summarizeActionProgress(statuses: readonly ActionStatus[]) {
  const counts = { completed: 0, pending: 0, inProgress: 0, skipped: 0, cancelled: 0 };
  for (const status of statuses) {
    switch (status) {
      case "completed": counts.completed++; break;
      case "pending": counts.pending++; break;
      case "in_progress": counts.inProgress++; break;
      case "skipped": counts.skipped++; break;
      case "cancelled": counts.cancelled++; break;
      default: throw new TypeError("Unknown persisted action status.");
    }
  }
  const total = counts.completed + counts.pending + counts.inProgress + counts.skipped;
  return { ...counts, total, percent: total ? 100 * counts.completed / total : null };
}

/** Approved directional progress formula; not a medical validation or target recommendation. */
export function weightGoalProgress(input: { baselineKg: number; targetKg: number; currentKg: number | null }) {
  const { baselineKg, targetKg, currentKg } = input;
  if (currentKg === null || !Number.isFinite(baselineKg) || !Number.isFinite(targetKg) || !Number.isFinite(currentKg) || baselineKg === targetKg) return null;
  const actualPercent = 100 * (currentKg - baselineKg) / (targetKg - baselineKg);
  if (!Number.isFinite(actualPercent)) return null;
  return { actualPercent, barPercent: Math.min(100, Math.max(0, actualPercent)) };
}
