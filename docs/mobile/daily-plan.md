# AIVO Mobile — Daily Plan: UI & Feature Logic Specification

**Version:** 1.0 · **Source:** HTML Daily Plan do người dùng cung cấp · **Status:** đặc tả để triển khai, chưa xác nhận đã có trong codebase.

## 0. Mục tiêu và nguyên tắc

Get the 1 selected screen from my Stitch project using `npx @google/stitch`. See https://stitch.google.com/docs/cli/overview/ if you need to install or sign in.

Project:
Title: htdung-aivo
ID: 15267765262943648802

Screens:

1. AIVO — 02. Daily Plan: AI Daily Planner
   ID: e03a8f20d1f34a9a864dfc0345f1fa72

- **Giữ approved Stitch design**, không khẳng định UI đã build trong source: tạo native screen faithful với dark/orange `#ff6b00`, Inter/Manrope, calendar/progress/AI/timeline/exercise cards và 5-tab nav. Source hiện starter; DTO/prompt là tham khảo theo [governance](../shared/08-documentation-governance.md), chỉ triển khai sau duyệt master plan.
- **Daily Plan sở hữu** `Plan`, `PlanVersion`, `DailyAction`, các điều chỉnh lịch. **Không sở hữu** actual `WorkoutSession`, `MealLog`, `SleepLog`, `WaterLog`.
- Màn hình phải dùng được **độc lập**: tạo, duyệt, xem, sửa, skip, reschedule kế hoạch. Khi AI Coach/Meal/Health Tracking chưa hoàn thành, hiển thị trạng thái `unavailable` cho thao tác liên quan, không đánh dấu completed giả.
- Plan là **dự kiến**, log là **thực tế**. Chỉ owner feature mới ghi actual logs. Backend liên kết `actionId` với `resultId` và reconcile trạng thái theo rule.
- Mọi API lấy `userId` từ Better Auth session, không tin userId từ client. D1 lưu UTC timestamp, ngày địa phương dựa trên timezone IANA. API routes bên dưới là **đề xuất**, kiểm tra repo trước khi tạo mới.

## 1. Mapping từng section UI -> dữ liệu -> logic -> interaction

| Section trong HTML | Dữ liệu cần                                                             | Business logic                                                                                                           | User action                                                 |
| ------------------ | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------- |
| TopAppBar          | `displayName`, `avatarUrl`, `selectedDate`, unread notifications        | Profile từ auth; date theo timezone; avatar fallback; badge chỉ khi có count thật                                        | Avatar -> Settings, bell -> Notifications nếu đã triển khai |
| Date strip         | 7 ngày quanh ngày chọn, `today`, `selectedDate`, plan availability      | Không hardcode 21–27/Oct 24; selected khác today; tuần vượt tháng/năm; chọn ngày load plan đúng local date               | Tap date, swipe weeks, Today shortcut nếu cần               |
| Daily Progress     | `total`, `completed`, `pending`, `skipped`, `inProgress`, `%`           | Đếm action theo status; `completed / total * 100`, skipped không completed; no plan -> N/A, không 0%/100% giả            | Tap status -> lọc timeline nếu UI hỗ trợ                    |
| AI Generated Plan  | title, focus, intensity, nutrition target, duration, status, version    | Chỉ show plan đã lưu; intensity/RPE có cấu trúc, calorie target là estimate/approved; active badge chỉ khi status active | Regenerate / Adjust -> review, không ghi đè ngay            |
| Daily Timeline     | planned time, activity type, name, description, status, owner reference | Sort theo `scheduledAt`; status từ Planner + actual link; sleep/water/meal/workout/recovery có rule riêng                | Log Meal, Skip, Start Session, open detail                  |
| Workout Plan       | exercises, equipment, difficulty, sets, reps range, rest                | Từ active plan version; exercise ID phải hợp lệ; 3 EXERCISES phải khớp list; card và timeline dùng cùng plan ID          | Open exercise detail, Start Workout                         |
| BottomNavBar       | current route                                                           | 5 tabs hiện có; selected state theo navigation, không dùng `href="#"`                                                    | Navigate Home/Plan/Coach/Meal/Settings                      |

### 1.1 Calendar Date Navigation

- Mặc định chọn ngày hiện tại theo timezone của user, không hardcode `Wednesday, Oct 24`.
- `selectedDate` dạng `YYYY-MM-DD` trong timezone user; `today` chỉ là label nếu bằng local today. Không dùng day-of-month (`data-date="24"`) làm ID vì trùng qua tháng.
- Khi chọn ngày: cancel/ignore stale request trước, fetch plan của ngày mới; giữ scroll position hợp lý; header và progress/timeline/workout cards cùng date.
- Past date: xem lịch sử và log thực tế; không tự regenerate plan quá khứ. Future date: xem/sửa planned actions; Start Session có thể yêu cầu xác nhận nếu khác ngày hôm nay.
- Không có plan: empty card `No plan for this day` với `Generate plan` hoặc `Create manually`, tùy quyền/feature.

### 1.2 Daily Progress Ring

HTML demo: **8 total / 4 completed / 3 pending / 1 skipped = 50%**. Nhưng timeline đang hiển thị **5 activities**, không khớp total 8. Phải xác định rõ:

- `total` là số `DailyAction` thuộc plan version được chọn, **không** phải số exercise sets hoặc số timeline cards hiển thị tùy tiện.
- `completed + pending + skipped + inProgress = total` (nếu `scheduled` là trạng thái riêng thì tính trong pending, không đếm đôi).
- `percent = total > 0 ? round(100 * completed / total) : null`.
- Nếu timeline chỉ hiển thị top 5 trong 8 actions, nhãn phải là `5 of 8 activities` + View All; nếu hiển thị tất cả thì nhãn và total phải trùng.
- Không cho một lần tap `Start Session` hoặc `Log Meal` tự tăng completed. Chỉ sau actual result được lưu hợp lệ.
- Skipped là kết quả người dùng bỏ qua, không được tính hoàn thành; skipped action vẫn tồn tại trong lịch sử.

### 1.3 AI Generated Plan Summary

HTML demo: `Metabolic & Power`, `Zone 2 + Upper`, `High (RPE 8)`, `2450 kcal`, `65 mins`, `Active`.

**Nguồn đầu vào:** active health profile + goal + equipment + training availability + dietary preferences/allergies + relevant health/workout/nutrition summaries **nếu có**.

**Generate flow:**

1. User chọn date và `Generate` hoặc `Regenerate / Adjust`.
2. Backend lấy input snapshot có version; validate required fields và constraints.
3. AI trả **structured draft** theo schema; server validate exercise IDs, sets/reps, duration, schedule conflicts, meal constraints, calories/units, unsafe/unsupported recommendations.
4. Lưu `PlanVersion(status=pending_review)` và trả draft. Không ghi đè active plan.
5. UI hiển thị diff so với active plan, cho phép user sửa, accept hoặc reject.
6. Accept thực hiện atomic compare-and-swap/version check, đánh dấu previous active `superseded` và activate bản mới; giữ nguyên completed actual logs.
7. AI timeout/invalid -> giữ active plan, hiển thị Retry/Manual adjust.

**RPE 8** chỉ hiển thị nếu plan thực sự chứa target RPE phù hợp mức kinh nghiệm. Không mặc định high intensity khi profile thiếu hoặc có limitations. Nutrition target chỉ hiển thị nếu có nguồn tính/đã được user review; không coi AI estimate là chỉ định y khoa.

### 1.4 Daily Timeline: từng activity type

**Sleep & HRV Check** (`06:30 AM`, demo Completed):

- Planned reminder là action; sleep actual từ Health Tracking `SleepLog` theo quy tắc wake-date. HRV `78ms (+6%)` chỉ hiện nếu có dữ liệu thiết bị/nguồn và baseline, không suy diễn từ sleep duration.
- Complete khi có validated log liên kết hoặc user xác nhận check-in theo rule; không tự hoàn thành vì đã qua 06:30.

**Morning Hydration** (`07:15 AM`, demo Completed):

- Plan action có `targetMl=500`; actual từ WaterLog. `400mg electrolytes` là planned text, không coi là đã tiêu thụ.
- Action completed nếu có water logs liên kết đạt target (theo rule đã chốt), hoặc explicit check-in; tránh cộng lại một log cho nhiều actions.

**Pre-Workout Fuel** (`08:00 AM`, demo Pending):

- `Log Meal` -> Meal Plan log flow với `planActionId`, `plannedMealId?`; user chụp ảnh/manual, review, confirm -> Nutrition Core tạo confirmed meal -> Planner reconcile action.
- `Skip` -> confirm dialog, `reason?`, save action status `skipped`; không xóa planned meal và không tạo consumed calories.
- Demo `520 kcal` là planned estimate, không phải consumed.

**Upper Body Power** (`05:30 PM`, demo Pending):

- `Start Session` -> AI Coach với `planActionId`, `workoutTemplateId`, `planVersion`; Workout Core tạo/resume session idempotently.
- Status `in_progress` khi session active; `completed` khi session hoàn tất theo rule, không phải khi mở camera.
- Nếu camera unavailable -> manual workout mode; nếu Workout Core chưa có -> unavailable CTA, không fake timer.

**Mobility & Breathwork** (`09:00 PM`, demo Scheduled):

- Nếu chưa có tracking chuyên dụng, cho phép `Mark Complete` manual với timestamp và optional notes; không tự xác nhận chỉ vì đã tới giờ.
- `Scheduled` là UI label cho `pending` ở tương lai, không phải status backend độc lập trừ khi đã định nghĩa rõ.

**Common action controls:**

- `Skip`: confirmation + idempotent PATCH; completed action không skip nếu không có explicit undo/reopen flow.
- `Reschedule`: validate local time, preserve date/timezone, conflict check; không sửa actual logs.
- `Edit`: thay đổi plan action qua versioning hoặc audited override; không sửa exercise catalog/meal logs.
- `Undo`: nếu được hỗ trợ, chỉ undo manual completion/skip; không xóa confirmed workout/meal actual records.

### 1.5 Workout Plan Exercise Cards

HTML demo có **2 exercise cards** (`Incline Dumbbell Press`, `Weighted Pull-Ups`) nhưng label là **3 EXERCISES**. Fix bằng count thực tế hoặc render đầy đủ items.

- Exercise plan item: `exerciseId`, `name`, `equipment[]`, `difficulty`, `sets`, `repsMin`, `repsMax`, `restSeconds`, `order`, `instructions?`.
- Validate `sets > 0`, reps range hợp lệ, rest non-negative; equipment/limitations phải phù hợp user profile.
- `Start Workout` cùng behavior với timeline `Start Session`; một `planActionId` không tạo hai session active do double tap/retry.
- Nếu selectedDate không phải today, yêu cầu user xác nhận session date hoặc chỉ mở preview.
- Actual sets/reps ghi bởi Workout Core; Planner chỉ giữ target và liên kết `sessionId`.
- Nút demo JS đổi thành `Workout Active · 00:01` **không phải thực thi thật**: chỉ đổi UI khi backend trả session active, timer dựa trên start/pause timestamps, resume khi app relaunch.

## 2. State machine và data ownership

### 2.1 Plan status

```text
draft -> pending_review -> active -> completed
                     \-> rejected
active -> superseded (khi bản mới được accept)
active -> cancelled (nếu user hủy theo policy)
```

- Một ngày có tối đa **một active plan** cho user theo rule được chọn; versions khác vẫn lưu để audit.
- Plan `completed` khi tất cả required actions đã được xử lý theo completion policy; `skipped` không được tính completed progress, nhưng có thể cho phép kết thúc ngày với trạng thái `closed_with_skips` nếu product cần. Không tự mark completed chỉ vì hết ngày.

### 2.2 DailyAction status

```text
pending -> in_progress -> completed
pending -> skipped
in_progress -> skipped/cancelled (nếu policy cho phép)
```

`scheduled` chỉ là derived UI label của pending action trong tương lai. `completed` chỉ có nguồn `manual_confirmation` cho manual tasks hoặc `linked_actual_result` cho workout/meal/sleep/water, với server verification.

### 2.3 Ownership và cross-feature integration

| Dữ liệu                    | Owner ghi            | Planner chỉ làm gì                           |
| -------------------------- | -------------------- | -------------------------------------------- |
| Profile, goals, allergies  | Profile/Goals        | Đọc snapshot cho generation                  |
| Sleep, HRV, water          | Health Tracking      | Đọc summary, link verified logs              |
| Workout session/sets/reps  | Workout Core         | Lưu planned workout và `sessionId` reference |
| Confirmed meal/macros      | Nutrition Core       | Lưu planned meal và `mealLogId` reference    |
| Daily action/plan versions | Planner              | Ghi, version, audit                          |
| Home metrics               | Dashboard read model | Đọc summaries, không ghi                     |

**MVP integration:** sau owner mutation thành công, backend reconcile `planActionId` với actual result (idempotent, ownership checked); mobile invalidate `['dailyPlan', date]`, `['dashboard', date]` và owner summary. Nếu không có planActionId, không tự đoán action nào được hoàn thành chỉ từ cùng giờ hoặc tên.

## 3. Data contracts đề xuất

```ts
type ActionType =
  "sleep" | "water" | "meal" | "workout" | "recovery" | "custom";
type ActionStatus =
  "pending" | "in_progress" | "completed" | "skipped" | "cancelled";
type PlanStatus =
  | "draft"
  | "pending_review"
  | "active"
  | "completed"
  | "superseded"
  | "rejected"
  | "cancelled";

interface DailyAction {
  id: string;
  planVersionId: string;
  type: ActionType;
  title: string;
  description?: string;
  scheduledAt: string; // UTC ISO timestamp
  status: ActionStatus;
  plannedTarget?: Record<string, unknown>; // validate by action type on server
  referenceId?: string; // exercise/meal template ID, if applicable
  actualResultId?: string; // only after owner verifies result
  completionSource?: "manual_confirmation" | "linked_actual_result";
  completedAt?: string;
  skippedAt?: string;
  version: number;
}
interface PlannedExercise {
  exerciseId: string;
  name: string;
  equipment: string[];
  difficulty?: string;
  sets: number;
  repsMin: number;
  repsMax: number;
  restSeconds: number;
  order: number;
}
interface DailyPlanView {
  date: string; // YYYY-MM-DD in user timezone
  timezone: string;
  planId: string | null;
  versionId: string | null;
  status: PlanStatus | "no_plan";
  title?: string;
  focus?: string;
  targetRpe?: number;
  nutritionTargetKcal?: number;
  plannedDurationMinutes?: number;
  actions: DailyAction[];
  exercises: PlannedExercise[];
  summary: {
    total: number;
    completed: number;
    pending: number;
    inProgress: number;
    skipped: number;
    progressPct: number | null;
  };
  updatedAt?: string;
}
```

**Note:** `plannedTarget` nên dùng discriminated union/schema per action type trong implementation, không để `Record<string, unknown>` không validate ở runtime.

### 3.1 API gợi ý (reuse existing routes trước)

| Method | Endpoint                                    | Logic                                               |
| ------ | ------------------------------------------- | --------------------------------------------------- |
| GET    | `/plans/daily?date=YYYY-MM-DD&timezone=...` | Load plan view, actions, summary, exercises         |
| POST   | `/plans/generate`                           | Generate validated draft (idempotent, rate-limited) |
| GET    | `/plans/:id/versions/:versionId`            | Review draft + diff                                 |
| POST   | `/plans/:id/versions/:versionId/accept`     | Atomic activate, version check                      |
| POST   | `/plans/:id/versions/:versionId/reject`     | Reject draft, keep active                           |
| PATCH  | `/plans/actions/:actionId`                  | Skip/reschedule/manual complete, version check      |
| POST   | `/plans/:id/regenerate`                     | New draft, not overwrite active                     |

**API rules:** session-derived identity; verify ownership of plan/action/linked result; validate date/timezone and all numeric targets; idempotency keys for generate/accept/start; server-side rate limits for AI; errors `401/403/404/409/422/429/5xx` with typed codes. Do not expose raw health data in logs.

## 4. UI state & navigation

| State                    | UI behavior                                                                            |
| ------------------------ | -------------------------------------------------------------------------------------- |
| Loading selected day     | Skeleton progress/plan/timeline/cards; calendar remains usable                         |
| No plan                  | `No plan for this day`, CTA Generate/Create; progress N/A                              |
| Draft pending review     | Review/Accept/Reject CTA; no Active badge                                              |
| Active plan              | Real summary, actions and workout cards                                                |
| AI generation running    | Disable duplicate requests, progress + cancel UI if supported                          |
| AI failure               | Keep old active plan, retry/manual adjust                                              |
| Owner feature missing    | Action displays `Not available yet`, does not mark completed                           |
| Offline with cached plan | Show cached timestamp; edits queued only if conflict-safe, otherwise disable mutations |
| Conflict (409)           | Refetch latest version, prompt review, never silently overwrite                        |
| Past date                | Historical view; disable future-only mutations according to policy                     |
| Empty exercise list      | Hide Start Workout; show `No workout planned`                                          |

**Navigation params:** `selectedDate`, `planId`, `planVersionId`, `actionId`, `exerciseId`/`workoutTemplateId` as appropriate. Pass IDs, not mutable objects. Existing Expo Router/React Navigation implementation remains authoritative.

## 5. Test cases / Acceptance criteria

### Logic tests

- [ ] Progress 8/4/3/1 = 50%; status sum consistent; no plan = null not 100%.
- [ ] Timeline count equals rendered actions or explicitly shows partial list.
- [ ] Exercise label count matches actual exercise cards.
- [ ] Selected date works across month/year/timezone/DST; stale request does not overwrite selected day.
- [ ] Past/future/today behavior follows policy.
- [ ] AI draft schema invalid -> rejected without modifying active plan.
- [ ] Regenerate -> pending review, active plan unchanged until accept.
- [ ] Concurrent accept/edit -> version conflict, no lost updates.
- [ ] Skip action persists and does not count completed.
- [ ] Meal action only completes after confirmed MealLog linked by owner.
- [ ] Workout action only completes after valid completed WorkoutSession linked by owner.
- [ ] Start Workout double tap/retry creates at most one active session for action.
- [ ] No owner feature -> explicit unavailable, no mock completed data.
- [ ] Reload/login restores selected plan state and accurate counts.

### UI tests

- [ ] All buttons work: calendar, notifications (if implemented), Regenerate/Adjust, Log Meal, Skip, Start Session, Start Workout, tabs.
- [ ] No production hardcoded values (`Metabolic & Power`, `2450 kcal`, `HRV 78ms`, `8 total`, etc.).
- [ ] Loading/empty/error/offline/conflict states render without breaking dark UI.
- [ ] Screen uses real API and preserves existing visual layout.
- [ ] API tests, TypeScript/lint, mobile build/export pass; native device checks reported separately.

## 6. Thứ tự triển khai riêng Daily Plan (UI đã có)

1. **Audit:** inspect existing screen components, navigation, API routes, D1 tables, Better Auth, Workout/Nutrition/Health summaries.
2. **Contract + migrations:** PlanVersion, DailyAction, statuses, IDs, validation, ownership, idempotency.
3. **Manual planner first:** create/edit/skip/reschedule/accept plan without AI; screen fully functional independently.
4. **AI generation:** validated draft, review, accept/reject, versioned regenerate; never silent overwrite.
5. **Timeline integration:** link meal/workout/sleep/water actual results when owner modules exist; otherwise unavailable state.
6. **Workout cards:** real exercise catalog references, count and Start navigation; no fake active timer.
7. **State and tests:** offline, retries, conflicts, date/timezone, E2E UI flows.
8. **Verify:** targeted tests, lint, typecheck, build, report what is and is not verified.

## 7. Claude Code prompt

```text
Implement business logic for the EXISTING AIVO Daily Plan mobile screen.
Use AIVO-Daily-Plan-Feature-Logic.md and the provided Stitch HTML as specification.

First inspect repo rules, current Expo screen, navigation, Better Auth,
Cloudflare Worker/D1 schema, shared packages, and owner feature APIs.
DO NOT redesign the UI or replace existing architecture.

Wire every section and button to real data and actions:
calendar, progress ring, AI plan summary, regenerate/adjust,
timeline, log meal, skip, start session, workout cards and bottom tabs.

Daily Plan owns only plans/versions/actions. Do not write workout,
meal, sleep or water logs. Link confirmed actual results via stable IDs.
Implement manual planning independently before AI generation.
AI output must be validated and reviewed before activation.
No fake completion, hardcoded demo data or fake workout timers.

Support loading, no-plan, offline, partial failure, AI failure,
conflicts, retry, timezone boundaries and idempotent mutations.
Preserve existing auth, UI, navigation and unrelated business logic.
Run focused unit/integration/UI tests, typecheck, lint and builds.
Report files, migrations, API contracts, verified flows and blockers.
Do not commit, push or deploy unless explicitly requested.
```

---

**Thiết kế logic thay đổi gì:** giữ UI Stitch, thay các giá trị demo và JS chỉ đổi nhãn bằng state/persistence thật; sửa lệch `8 actions` vs `5 timeline cards`, `3 exercises` vs `2 cards`; tách kế hoạch khỏi actual logs; bắt buộc review khi AI regenerate; bảo đảm mỗi action hoàn thành theo nguồn dữ liệu xác thực.


---
## Implementation addendum v1.1: mandatory agent execution contract

**Authority and status.** This file is a proposed functional specification, not proof of deployed features. Before coding, inspect `CLAUDE.md`, repository tree, package manifests, existing routes, D1 migrations, auth, tests and current UI. Existing verified code and product decisions take precedence over speculative file paths/endpoints here. Record conflicts in `shared/03-decisions-and-gaps.md`; do not silently invent policy. Keep the approved Stitch visual design and existing navigation.

**Cross-platform invariant.** Expo Mobile and React/Vite Web use the same authenticated Cloudflare Worker domain API and D1 source of truth where verified by repo audit. Reuse existing typed contracts/API client if present. Never build a parallel Web database or separate business calculations for canonical aggregates. Server derives user identity from Better Auth; authorize every record, nested link and export. Use UTC instants, IANA timezone for local date buckets, canonical kg/cm/ml/g/kcal, nullable unknowns, version checks and idempotency for retryable mutations.

**Required agent output before edits.** Create an inventory mapping each visible control to existing component, route, owner service, API, schema and test; classify `implemented | partial | missing | blocked`. Compare Stitch export if authenticated and available. If unavailable, preserve existing UI and report that visual fidelity is unverified. Never treat HTML mock interactions as production behavior.

**Completion gate.** Implement a complete vertical slice with persisted state, validated input, auth/ownership, idempotency/conflicts, loading/empty/offline/error/retry UI, cache invalidation, unit/integration tests, typecheck/lint and relevant build. No fake success or demo health metrics. Report exact commands/results and unverified native/provider functionality. Do not commit, push, deploy, destructively migrate or delete user data without explicit approval.

**Quy ước hợp nhất:** [governance](../shared/08-documentation-governance.md) áp dụng cho toàn bộ file, kể cả DTO, implementation order và prompt cũ. Chúng là tham khảo, không cấp quyền code. Source domain UI chưa có; [Stitch mapping](../shared/06-stitch-ui-mapping.md) và [master plan](../plans/AIVO-MASTER-IMPLEMENTATION-PLAN.md) xác định phạm vi. **D05 đã chọn A cho cardinality:** mỗi action tối đa một primary result link theo `resultType`; completion cần owner-confirmed actual. Denominator, completion threshold/reopen và các policy D06–D07 vẫn chờ duyệt.

### Feature-specific closure: Daily Planner
- D05 bổ sung đã duyệt: water/sleep logging completion, approved target achievement và Planner completion là ba lớp riêng. Explicit log intent cần valid persisted actual; explicit target intent cần đạt approved planned target. Không suy intent từ UI; unclear intent/threshold OPEN. Zero-rep/partial-set workout không auto-complete action; session end không đồng nghĩa planned achievement. Giữ cardinality D05, reopen D06 và audit/reconciliation D07; xem `shared/09-validation-matrix.md`.
- `PlanVersion` draft→pending_review→active or rejected; accepting a new version atomically supersedes previous active version. Enforce at most one active plan per user/local date via transaction/constraint as supported by actual D1 schema.
- Define typed action target discriminated unions (`meal`, `workout`, `water`, `sleep`, `recovery`, `custom`) instead of unvalidated `Record<string,unknown>`. All completion decisions occur server-side after verifying linked owner result or explicit permitted manual confirmation.
- Preserve historical action IDs and completed actual logs when regenerating. **D07:** edits/deletes of linked actual records recompute action status/progress with provenance and audit, never cascade-delete actuals; do not auto-reopen skipped actions. If reconciliation remains uncertain, expose pending/unavailable rather than fabricate completion.
- Test double accept, stale revision 409, duplicate session launch, skip→log later, deleted linked log, timezone/DST, concurrent Web/Mobile edits and generation failure leaving active plan unchanged.
