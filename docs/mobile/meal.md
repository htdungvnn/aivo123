# AIVO Mobile — Meal Plan: UI-to-Logic Specification

**Version:** 1.0 · **Nguồn:** HTML Stitch Meal Plan người dùng cung cấp · **Trạng thái:** tài liệu thiết kế, chưa xác nhận đã triển khai trong repo.

**Yêu cầu:** tạo native UI faithful theo Stitch; source hiện chưa có Meal screen. Giữ dark theme, orange `#ff6b00`, Inter/Manrope, cards, FAB và bottom navigation theo design. DTO/prompt dưới đây chỉ là tham khảo chịu [governance](../shared/08-documentation-governance.md); không cấp quyền code. Manual Nutrition trước AI, contract từ shared docs và master plan, không mặc định candidate endpoints đã tồn tại.

## 1. Feature boundary và nguyên tắc

- **Nutrition Core** là source of truth cho `MealLog`, `MealFoodItem`, confirmed nutrient totals, meal history, user-entered food data.
- **AI Food Analysis** chỉ tạo **draft estimates** từ ảnh/giọng nói; không tự ghi calories vào Nutrition Core trước khi user xác nhận.
- **Daily Planner** sở hữu `PlannedMeal`/meal actions. Meal Plan đọc plan nếu có, nhưng **không phụ thuộc Planner để log bữa ăn**. Planned ≠ consumed.
- **Home** chỉ đọc `NutritionDailySummary`. Sau khi lưu/sửa/xóa meal, invalidate/refetch summaries; không ghi thẳng vào Home/Planner tables.
- User identity lấy từ Better Auth session; server kiểm tra ownership. Thời gian lưu UTC và group theo local day (IANA timezone). Không bịa số liệu dinh dưỡng khi thiếu dữ liệu.
- Giá trị AI nhận diện và khẩu phần chỉ là ước tính. Cần review/correction, không khẳng định ảnh có thể đo chính xác dầu, gia vị, trọng lượng hay macros.

## 2. UI mapping: từng section -> data -> business logic -> actions

Get the 1 selected screen from my Stitch project using `npx @google/stitch`. See https://stitch.google.com/docs/cli/overview/ if you need to install or sign in.

Project:
Title: htdung-aivo
ID: 15267765262943648802

Screens:

1. AIVO — 04. Meal Plan: AI Nutrition Assistant
   ID: ece8ffb8baa2443a86da095256550881

| Section/element HTML  | Demo hiện tại                                           | Logic thật                                                                                                                      | Action                                           |
| --------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| TopAppBar             | Avatar mẫu, `Wednesday, Oct 24`, bell badge             | Auth avatar/fallback, ngày theo timezone; notification badge chỉ nếu có unread thật                                             | Avatar -> Settings, bell -> Notifications nếu có |
| Nutrition Dashboard   | `1450/2100 kcal`, `650 left`, 69%                       | Sum confirmed actual logs của selected local date; target từ active nutrition goal; remaining = target - actual                 | Tap -> daily breakdown                           |
| Protein               | `118/150g`                                              | Sum confirmed protein (nullable/partial nếu unknown); target từ goal                                                            | Tap -> macro detail                              |
| Carbs                 | `142/210g`                                              | Tương tự, không dùng planned foods                                                                                              | Tap -> macro detail                              |
| Fat                   | `48/65g`                                                | Tương tự                                                                                                                        | Tap -> macro detail                              |
| AI Food Analysis Card | Ảnh salmon/quinoa mẫu, `540 kcal`, `Needs Confirmation` | Chỉ hiện khi có `AnalysisDraft` thực; preview ảnh user (nếu consent); estimate + confidence/limitations                         | Adjust / Confirm & Log                           |
| Today's Meal Plan     | 4 meals hardcoded                                       | Đọc planned meals từ Planner nếu có; actual confirmed logs từ Nutrition Core; match bằng `plannedMealId`/`planActionId` rõ ràng | Open meal detail / log / skip / edit             |
| Breakfast/Lunch       | `Logged`                                                | Chỉ logged khi có confirmed MealLog liên kết; thực phẩm và macros lấy từ log, không từ plan                                     | View/Edit/Delete log                             |
| Snacks                | `Skipped`                                               | Skip planned meal action, không tạo actual meal hay cộng calories                                                               | Undo skip (nếu policy cho phép)                  |
| Dinner                | `Planned`                                               | Planned food/portion/macros là recommendation, không phải consumed                                                              | Log meal / replace planned meal                  |
| FAB `+ Log Meal`      | Chỉ toggle menu                                         | Open native action sheet, close on outside/back/navigation                                                                      | Scan Food / Voice Log / Quick Search             |
| Scan Food             | Nút chưa có handler                                     | Camera/gallery -> image validation -> Worker AI -> draft review                                                                 | Take/choose photo                                |
| Voice Log             | Nút chưa có handler                                     | Speech-to-text -> parse food/quantity -> editable draft; không auto-save                                                        | Record/review                                    |
| Quick Search          | Nút chưa có handler                                     | Food catalog/search/manual entry + portion + nutrition source                                                                   | Select/add food                                  |
| BottomNavBar          | `href="#"`                                              | Expo navigation routes, selected tab đúng                                                                                       | Navigate 5 tabs                                  |

### 2.1 Nutrition Dashboard: calculation policy

- `consumedKcal = Σ confirmedMealItem.caloriesKcal` cho ngày chọn; `proteinG`, `carbsG`, `fatG` tương tự, nhưng cần flag incomplete khi nutrient thiếu.
- `remainingKcal = targetKcal - consumedKcal`; nếu âm hiển thị `X kcal over`, không clamp text về 0.
- Progress bar `min(max(consumed/target, 0), 1) * 100%` chỉ khi target > 0. Nếu không có target: show consumed, CTA `Set nutrition target`, không hiển thị % giả.
- Meal logs chưa xác nhận, planned meals và AI drafts **không cộng** vào consumed.
- Calories có thể lấy từ food reference riêng, không ép phải bằng `4P+4C+9F` do làm tròn, fiber, alcohol và dữ liệu nguồn; nếu mismatch lớn, flag để review.
- Ngày không có logs: phân biệt `no_data` với số 0 thực sự đã được ghi nhận; unknown nutrients không thay bằng 0.
- Target cần `source`, `effectiveDate`, `version`; nếu target thay đổi, lịch sử nên hiển thị target có hiệu lực vào ngày tương ứng.

### 2.2 AI Food Analysis Preview Card

**State machine:**

```text
idle -> image_selected -> uploading -> analyzing -> draft_ready
                            |             |
                            v             v
                       upload_error   analysis_error

draft_ready -> editing -> ready_to_confirm -> saving -> confirmed
                   |                              |
                   +-> cancelled                save_error -> retry
```

**Flow:**

1. User chọn `Scan Food`; request camera/gallery permission khi cần.
2. Validate MIME JPEG/PNG/HEIC support, file size/pixel limits (configurable), strip EXIF/location metadata, compress/resize nếu cần; không log ảnh trong telemetry.
3. Upload qua authenticated Worker endpoint; server enforce auth, size/rate limits, short-lived processing; tránh lưu ảnh lâu dài mặc định.
4. Worker gọi vision model và trả **structured JSON draft**: danh sách món, estimated portion, optional nutrient values, uncertainties. Validate schema và reject invalid/non-food result.
5. UI hiển thị preview, `Estimate • Needs Confirmation`, editable list; cho phép thêm/xóa món, đổi tên, nhập grams/servings, sửa số liệu.
6. Khi portion thay đổi, tính lại từ nutrient-per-100g **chỉ khi có nguồn đáng tin**; nếu AI không có reference, giữ estimate/mark uncertain và yêu cầu xác nhận.
7. `Confirm & Log` gửi confirmed payload tới Nutrition Core với idempotency key; server validate ownership, units, nonnegative plausible values, meal time/type; trả saved `mealLogId`.
8. Chỉ sau server ACK mới đổi UI thành `Logged`, refresh totals/history, liên kết planned meal action nếu có. Save error giữ draft và cho retry, không đổi nhãn giả.

**Không lưu trực tiếp response AI như confirmed record.** Có thể lưu draft tạm theo policy để recover khi app background, nhưng tách khỏi confirmed logs.

### 2.3 Today's Meal Plan + Actual Meal Logs

- `PlannedMeal`: `id`, `planVersionId`, `mealType`, `scheduledAt`, `suggestedItems`, `estimatedNutrition`, `status` (planned/skipped). Owner Planner.
- `MealLog`: `id`, `mealType`, `consumedAt`, `confirmedItems`, `source`, `plannedMealId?`, `planActionId?`. Owner Nutrition Core.
- Display order: breakfast, lunch, snacks, dinner theo planned time; hỗ trợ meal ngoài kế hoạch và nhiều meals cùng type.
- **Logged:** confirmed log thực tế. Nếu ăn khác plan, hiển thị món đã ăn, không ghi đè plan recommendation.
- **Skipped:** chỉ là trạng thái planned action. Người dùng vẫn có thể log snack thực tế sau đó; reconciliation phải xử lý skipped -> completed theo policy với xác nhận, không âm thầm đổi lịch sử.
- **Planned:** hiển thị estimate tách biệt actual, CTA Log Meal.
- Edit/Delete actual meal -> Nutrition Core recompute totals và reconcile linked action; không sửa planned meal.
- Nếu Planner chưa triển khai: hiển thị `No meal plan yet`, nhưng FAB/manual/photo logging và meal history vẫn hoạt động độc lập.

### 2.4 FAB actions

**Scan Food:** open camera/gallery, validate/upload/analyze, show editable draft. If permission denied: explain + Open Settings + manual fallback.

**Voice Log:** microphone permission, record/stop, speech transcription, parse structured food candidates; require review. Nếu STT chưa có thì disable với `Coming soon`, không fake voice log. Không ghi audio dài hạn mặc định.

**Quick Search:** search food database (debounce/pagination), show source/nutrients per 100g, select serving/grams, add multiple items, calculate totals, confirm. Nếu catalog chưa có, manual custom food entry với nutrient fields tùy chọn.

**FAB behavior:** tap mở/đóng; close khi chọn action, back button, tap outside hoặc navigate; tránh che bottom navigation/safe area; loading/permission states có focus management/accessibility labels.

## 3. Data model / contracts đề xuất

```ts
type MealType = "breakfast" | "lunch" | "dinner" | "snack" | "other";
type MealSource = "manual" | "photo_ai_reviewed" | "voice_reviewed" | "catalog";
interface Nutrients {
  caloriesKcal: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
}
interface MealFoodItem {
  id: string;
  name: string;
  portionGrams: number | null;
  servingDescription?: string;
  nutrients: Nutrients;
  nutritionSource?: string;
  estimated: boolean;
}
interface ConfirmedMealLog {
  id: string;
  consumedAt: string; // UTC ISO
  mealType: MealType;
  source: MealSource;
  items: MealFoodItem[];
  plannedMealId?: string;
  planActionId?: string;
  version: number;
}
interface AnalysisDraft {
  id: string;
  status: "draft" | "needs_review";
  imagePreviewUri?: string; // local ephemeral
  foods: MealFoodItem[];
  warnings: string[];
  generatedAt: string;
}
interface NutritionDailySummary {
  date: string;
  timezone: string;
  actual: Nutrients;
  target: Nutrients | null;
  confirmedMealCount: number;
  completeness: "complete" | "partial" | "unknown";
  updatedAt: string;
}
```

**Server rules:** Better Auth session-derived user, ownership on all CRUD, validate units/portion, canonical grams/kcal, `consumedAt` timezone mapping, no duplicate idempotency key, optimistic concurrency on edit. Preserve audit/update timestamps; deletion policy may soft-delete with recomputation.

## 4. API contracts gợi ý (reuse existing routes)

| Method | Endpoint                                 | Purpose                                  |
| ------ | ---------------------------------------- | ---------------------------------------- |
| GET    | `/nutrition/daily?date=...&timezone=...` | Confirmed totals + target + completeness |
| GET    | `/meals/logs?date=...&timezone=...`      | Actual meal logs                         |
| POST   | `/meals/logs`                            | Confirm reviewed/manual meal, idempotent |
| PATCH  | `/meals/logs/:id`                        | Edit confirmed meal, version check       |
| DELETE | `/meals/logs/:id`                        | Delete/soft-delete and recalculate       |
| POST   | `/meals/analyze`                         | Authenticated image -> AI draft only     |
| GET    | `/foods/search?q=...`                    | Catalog search if available              |
| GET    | `/plans/meals?date=...`                  | Optional planned meals from Planner      |

**Errors:** `401/403` auth/ownership, `413/415` invalid image, `422` validation, `409` edit conflict, `429` AI rate limit, `5xx` provider failure. Never claim saved on timeout; retry same idempotency key and query existing result if uncertain.

## 5. Integration without coupling other screens

```text
Manual entry / AI reviewed photo / Voice reviewed
       -> Nutrition Core createConfirmedMeal
       -> D1 MealLog + MealFoodItem
       -> NutritionDailySummary
       -> Home read/refetch
       -> Daily Plan reconcile ONLY if planActionId is linked
```

- Meal Plan must work without Home, Daily Plan or AI provider. Manual logging is the baseline.
- Query keys: `['nutrition', userId, date, timezone]`, `['mealLogs', userId, date, timezone]`; invalidate Home and linked Daily Plan after confirmed mutation.
- Avoid optimistic fake totals on server uncertainty; if optimistic UI used, rollback on failure and show pending state.
- Do not write directly into Planner or Dashboard tables from Meal Plan. Reconciliation belongs to backend application service with explicit link IDs.

## 6. UI states

| State                   | UI behavior                                                 |
| ----------------------- | ----------------------------------------------------------- |
| Loading                 | Skeleton nutrition card and meal list, no demo numbers      |
| No target               | Show consumed + `Set target` CTA, hide invalid progress     |
| No confirmed meals      | `No meals logged today`, FAB still works                    |
| No plan                 | `No meal plan yet`, actual logs still shown                 |
| Image permission denied | Explain + Settings + Quick Search/manual fallback           |
| Upload/analyze pending  | Progress and cancel if supported; disable duplicate analyze |
| AI uncertain/no food    | Ask user to edit/manual entry; no auto-save                 |
| Draft ready             | `Estimate • Needs Confirmation`, editable foods             |
| Saving                  | Disable Confirm button; keep draft                          |
| Save error/offline      | Keep draft, retry with same key; no fake success            |
| Confirmed               | Show `Logged`, refresh totals and actual meal card          |
| Partial nutrient data   | Show `~`/unknown indicator, no false precision              |

## 7. Issues found in supplied HTML

1. Header date/avatar/notification badge are static demo content.
2. `1450 kcal`, macro totals, targets, progress bars and `650 left` are hardcoded, not computed from confirmed logs.
3. AI analysis preview uses a stock food photo and fixed salmon/quinoa values; no user photo or Worker request.
4. `Confirm & Log` only replaces button HTML with `Logged to Today's Nutrition`; **no API, DB save or recalculation**.
5. `Adjust` has no handler or editable portion flow.
6. FAB opens menu, but `Scan Food`, `Voice Log`, `Quick Search` have no handlers.
7. `4 Meals` and statuses are hardcoded; planned vs logged may be confused.
8. Skipped snack still shows `280 kcal`; this must be labeled planned estimate and **excluded** from consumed totals.
9. Example confirmed breakfast (420 kcal) + lunch (610 kcal) = 1030 kcal, while dashboard says 1450 kcal; there may be other unlisted logs, but UI must derive all numbers from the same source and indicate additional logs if applicable.
10. Bottom navigation `href="#"` must become real Expo routes.
11. Floating menu needs safe-area/backdrop/outside-tap/accessibility handling.

## 8. Test cases / Definition of Done

### Calculation and data

- [ ] Confirmed meals only count toward consumed calories/macros; planned/skipped/AI drafts excluded.
- [ ] Daily target changes do not alter past actual logs; over-target remaining shows negative/over.
- [ ] Unknown nutrients remain unknown/partial; no silent zero.
- [ ] Edit/delete meal recomputes summary, Home refetches, linked Daily Plan reconciles.
- [ ] Same create request retried does not duplicate meal.
- [ ] Local day/timezone boundaries and multiple meals per type work.

### AI photo / UX

- [ ] Camera/gallery permissions and invalid formats/sizes handled.
- [ ] Worker AI response schema validated; no food/timeout/rate limit has fallback.
- [ ] User can edit/add/remove food and adjust portion before confirm.
- [ ] Confirm sends real API, waits for ACK, displays saved state only on success.
- [ ] Save failure preserves draft and allows retry without duplicate.
- [ ] Image/privacy/retention behavior matches documented policy.

### UI/integration

- [ ] Every button works or is explicitly disabled with reason.
- [ ] FAB opens/closes correctly, no bottom nav overlap.
- [ ] No hardcoded production meal values or sample avatar.
- [ ] Manual logging works even if Planner/AI unavailable.
- [ ] TypeScript/lint, unit/integration tests, relevant mobile builds pass; real-device camera tested separately.

## 9. Implementation order (screen-first, end-to-end)

1. Inspect existing Meal Plan Expo UI, shared components, API/D1 schema, Better Auth and nutrition contracts; preserve UI.
2. Build Nutrition Core persistence/CRUD + canonical nutrients + daily summary; test calculations and ownership.
3. Wire actual meal list, nutrition cards and manual Quick Search/custom food entry.
4. Add photo capture/gallery and Cloudflare Worker AI draft analysis.
5. Implement editable review/portion recalculation and real Confirm & Log.
6. Add Voice Log only if real STT path is available; otherwise disabled clearly.
7. Integrate optional planned meals and explicit `planActionId` reconciliation; Home summary invalidation.
8. Handle offline, retries, errors, timezones, accessibility and real-device verification.

## 10. Copy-ready Claude Code prompt

```text
Implement real business logic for the EXISTING AIVO Meal Plan mobile screen.
Use AIVO-Meal-Plan-Feature-Logic.md and the provided Stitch HTML as reference.

Inspect repo rules, Expo UI, navigation, Better Auth, Cloudflare Worker/D1,
existing nutrition/planner services and shared contracts first.
DO NOT redesign the UI or replace working architecture.

Implement a complete independent vertical slice:
- Nutrition Core CRUD, confirmed meals, nutrient calculations, history.
- Real dashboard totals and planned vs actual meal states.
- Manual food entry and search, portions and corrections.
- Camera/gallery -> Cloudflare Worker AI -> validated draft -> editable review.
- Confirm & Log via real API with idempotency and server ACK.
- Voice Log only with real STT integration; otherwise disable explicitly.
- Loading, empty, permission, offline, retry and partial-data states.
- Typed summary contract for Home; optional linked action for Daily Plan.

No production mocks, no stock-photo-as-user-meal, no fake success on button tap.
AI estimates must never auto-save. Never write directly into Home or Planner.
Preserve existing auth, UI, navigation and unrelated business logic.
Run unit/integration tests, typecheck, lint, builds and real-device checks
where available. Report verified behavior and blockers.
Do not commit, push or deploy without approval.
```

---

**Tóm tắt thay đổi:** Giữ UI Stitch, thay demo data và button-only interactions bằng Nutrition Core + AI draft review + confirmed logging thật. Dữ liệu của Meal Plan được sở hữu độc lập và cung cấp summary ổn định cho Home/Daily Plan.


---
## Implementation addendum v1.1: mandatory agent execution contract

**Authority and status.** This file is a proposed functional specification, not proof of deployed features. Before coding, inspect `CLAUDE.md`, repository tree, package manifests, existing routes, D1 migrations, auth, tests and current UI. Existing verified code and product decisions take precedence over speculative file paths/endpoints here. Record conflicts in `shared/03-decisions-and-gaps.md`; do not silently invent policy. Keep the approved Stitch visual design and existing navigation.

**Cross-platform invariant.** Expo Mobile and React/Vite Web use the same authenticated Cloudflare Worker domain API and D1 source of truth where verified by repo audit. Reuse existing typed contracts/API client if present. Never build a parallel Web database or separate business calculations for canonical aggregates. Server derives user identity from Better Auth; authorize every record, nested link and export. Use UTC instants, IANA timezone for local date buckets, canonical kg/cm/ml/g/kcal, nullable unknowns, version checks and idempotency for retryable mutations.

**Required agent output before edits.** Create an inventory mapping each visible control to existing component, route, owner service, API, schema and test; classify `implemented | partial | missing | blocked`. Compare Stitch export if authenticated and available. If unavailable, preserve existing UI and report that visual fidelity is unverified. Never treat HTML mock interactions as production behavior.

**Completion gate.** Implement a complete vertical slice with persisted state, validated input, auth/ownership, idempotency/conflicts, loading/empty/offline/error/retry UI, cache invalidation, unit/integration tests, typecheck/lint and relevant build. No fake success or demo health metrics. Report exact commands/results and unverified native/provider functionality. Do not commit, push, deploy, destructively migrate or delete user data without explicit approval.

**Quy ước hợp nhất:** [governance](../shared/08-documentation-governance.md) áp dụng cho toàn bộ file, kể cả DTO và prompt cũ; không cấp quyền code. [Master plan](../plans/AIVO-MASTER-IMPLEMENTATION-PLAN.md) là kế hoạch duy nhất. Unknown nutrient là null; partial known subtotal không là full total. D11 đã chọn A mở rộng: manual-first + AI-assisted entry; AI hỗ trợ tên món/thành phần/khẩu phần/calories/macros có căn cứ dưới dạng draft, review/confirm trước lưu. Phân biệt user-entered / AI-estimated / verified catalog values; unknown giữ null; catalog không bắt buộc release đầu, future source/license/reliability/update policy cần duyệt. D09 policy đã chốt nhưng concrete consent/minimization/retention/region/limits, provider/model và API vẫn cần approval trước photo/voice upload, kể cả ephemeral; D14/D15 retention/checkpoint còn mở. D17 manual-first release không tự thay đổi.

### Feature-specific closure: Nutrition Core
- Confirmed MealLog is the only source for actual intake; planned meals and AI drafts never contribute to totals. Preserve nullable nutrients and completeness metadata; document handling when only some items have known kcal/macros.
- For photo AI: enforce upload limits, strip EXIF, authenticate Worker, bound AI cost/timeout, validate structured draft, show user-editable portion and source, and require explicit confirmation before idempotent save. Never silently infer allergen safety or nutrient precision from a photo.
- Manual logging and edit/delete must work without Planner, food catalog or vision provider. Define stable IDs and audit/version behavior for edit/delete; recalculate daily totals and linked plan action, including retry-after-timeout.
- Specify approved consent/minimization/retention/region and storage policy before enabling image/audio processing, even ephemeral. Without approval, keep upload/AI unavailable and manual entry usable; do not promise permanent image history.
