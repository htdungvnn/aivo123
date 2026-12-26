# AIVO Mobile: 5 màn hình, UI mapping và business logic

**Trạng thái 2026-12-26:** đặc tả đề xuất, chưa được duyệt code. Source native chỉ có Home/Explore starter; năm domain screens cần tạo faithful từ Stitch, không chỉ binding UI có sẵn. Giữ Expo/RN, auth và approved design; MediaPipe/AI chưa implement. Toàn bộ ví dụ và prompt dưới đây chịu [governance](../shared/08-documentation-governance.md) và [master plan](../plans/AIVO-MASTER-IMPLEMENTATION-PLAN.md).

## 0. Quy ước chung để phát triển từng màn hình độc lập

### 0.1 Năm tab và quyền sở hữu dữ liệu

| Tab | Mục đích | Ghi dữ liệu thuộc owner | Đọc dữ liệu từ |
|---|---|---|---|
| Home | Health overview + progress + trends | Không ghi dữ liệu domain, chỉ điều hướng tới editor | Profile, Health Tracking, Workout, Nutrition, Planner |
| Daily Plan (nhãn UI có thể là Progress) | AI-generated daily actions, lịch tập và ăn | Plan versions, planned actions, status/overrides | Profile/Goals và summaries Health, Workout, Nutrition |
| AI Coach | Camera, pose, rep/form feedback, workout | Workout sessions/sets qua Workout Core | Exercise catalog, planned workout reference |
| Meal Plan | Thực đơn, log meal, phân tích ảnh | Confirmed meals qua Nutrition Core | Planned meals (nếu có), nutrition goals |
| Settings | Identity, health profile editor, preferences, subscription | Account/Profile/Preferences; entitlement từ billing backend | Auth, Goals, Subscription |

**D20 A (ủy quyền 2026-12-26):** explicit check-ins thuộc Health Tracking; Planner reminders không tự là actual. Không log = unknown, không failed; denominator/consistency formula/habit schedule chưa được duyệt thì không hiển thị tỷ lệ giả.

**Health Tracking Core không là tab thứ sáu:** các màn hình Weight, Body Measurements, Water, Sleep, Activity và History mở từ Health cards trong Home. Health Tracking sở hữu dữ liệu đo/nhật ký, không phải Home.

### 0.2 Nguyên tắc contract

- Mọi API dùng authenticated `userId` từ session, không tin userId do client gửi để truy cập dữ liệu người khác.
- Storage units: kg, cm, ml, gram, kcal; timestamp UTC + timezone IANA cho ngày địa phương.
- Phân biệt `planned` / `logged` / `confirmed` / `estimated`; `null` không được biến thành `0`.
- Read API trả `status: available | no_data | unavailable` cùng dữ liệu hoặc `null`; lỗi mạng có state riêng.
- Mutations có idempotency key khi có nguy cơ retry duplicate, kiểm tra version khi cập nhật kế hoạch; server validate mọi payload.
- Sau mutation thành công, invalidate/refetch query summaries. **Không** cập nhật thủ công dữ liệu thuộc owner khác trên client.
- AI output là draft phải validate và yêu cầu xác nhận; không chẩn đoán y khoa, không hứa độ chính xác pose hoặc calories tuyệt đối.
- UI cần loading skeleton, empty + CTA, permission denied, offline, retry, success; không đưa mock numbers vào production.
- Đường dẫn API dưới đây là **contract gợi ý**, phải đối chiếu route thực tế trước khi implement.

### 0.3 Quy trình implement một màn hình đã có UI

1. Inventory component, action, state hiện có; lập mapping UI section -> query/mutation -> owner.
2. Khóa schema và read/write contract, thêm migration additive nếu cần.
3. Implement domain service + validation + persistence + ownership tests.
4. Wire UI hiện tại với API thật; không đổi thiết kế, chỉ thêm trạng thái tương tác còn thiếu.
5. Test từng hành động, empty/offline/error, refetch, regression và real-device khi dùng native camera.
6. Hoàn thành feature khi nó hoạt động độc lập dù các màn hình khác chưa xong; phần dữ liệu chưa có trả `no_data`/`unavailable`.

---

# 1. HOME: Health Dashboard

**Mục đích:** nhìn nhanh sức khỏe, mục tiêu và tiến độ. **Home là read-only aggregator**, không giữ bảng health/workout/meal riêng.

| Section UI | Thông tin hiển thị | Logic và nguồn dữ liệu | Interaction |
|---|---|---|---|
| Header | Avatar, display name, ngày | Auth profile; ngày theo timezone | Avatar -> Settings/Account |
| Health Overview | Latest weight, BMI, body fat (nếu có), heart rate (nếu có) | Health latest measurements; BMI = kg / m² khi đủ height/weight; timestamp/source | Tap card -> Health Tracking detail |
| Goals | Goal type, baseline, target, progress, target date | ActiveGoal; giảm cân: `(baseline-current)/(baseline-target)` clamp 0..100; tăng cân tương ứng; không chia 0 | Tap -> Goal detail/edit ở Settings |
| Daily Summary | Workout completed, calories consumed, water, sleep, plan actions | Workout Core, confirmed Nutrition logs, Health Tracking, Planner summaries; không coi plan là actual | Tap -> đúng tab/detail |
| Trends | 7/30/90D weight, nutrition, activity | Aggregate theo local date; missing = gap, không điền 0 | Filter date range |
| AI Insights | Insight có timeframe và nguồn | Chỉ dùng dữ liệu đã lưu/được xác thực; nếu thiếu dữ liệu hiển thị chưa đủ dữ liệu | View insight details |
| Quick Actions | Log weight/water, start workout, log meal | Điều hướng tới owner screen, không viết dữ liệu trong Home | Open modal/detail |

**Read contract đề xuất:** `GET /dashboard/summary?date=YYYY-MM-DD&timezone=...` gồm `health`, `goal`, `workout`, `nutrition`, `plan`, `insights`; từng section có status riêng. Nếu Workout API lỗi, Health vẫn render được.

**Health Tracking drill-down từ Home:**
- **Weight:** Add/Edit/Delete measurement, latest theo `measuredAt`, lịch sử nhiều lần/ngày, cập nhật BMI.
- **Body:** waist/hip/chest/arm/thigh/body fat, units, source, measuredAt; không tự suy ra body fat.
- **Water:** quick add + custom ml, daily sum, edit/delete, mục tiêu người dùng tùy chỉnh.
- **Sleep:** start/end, duration, overnight handling, overlap validation, history.
- **Activity:** steps/active minutes/manual logs, nguồn dữ liệu, chống đếm trùng từ device sync.
- **History:** biểu đồ và record list có filter; đo lường không có thì hiển thị `No data`.

**Owner endpoints gợi ý:** `/health/measurements`, `/health/water`, `/health/sleep`, `/health/activity` với CRUD/summary tương ứng. Home chỉ gọi read summary.

**DoD:** Health metrics chính xác từ dữ liệu thật; edit weight/water/sleep phản ánh trên Home sau refetch; các section còn thiếu không làm hỏng dashboard; không có direct write trong Home.

---

# 2. DAILY PLAN: AI Daily Actions (Progress)

**Mục đích:** hôm nay cần làm gì, lúc nào, đã hoàn thành gì. Tên tab `Progress` nếu UI đang dùng có thể giữ tạm, nhưng ngữ nghĩa là **Daily Plan**, không phải màn hình báo cáo lịch sử.

| Section UI | Dữ liệu | Logic | Action |
|---|---|---|---|
| Date selector | Selected day, available plan | Load theo ngày địa phương; past read-only với actual results, future planned | Prev/next/today |
| Completion card | Total, completed, skipped, pending | `completed / total actionable`; no plan => no_data, không 100% | Tap status filter |
| AI Plan summary | Daily focus, workout/nutrition targets, version | Profile + goals + available summaries; schema validation, constraints | Generate/Review/Accept/Reject |
| Timeline | Time, type, title, status | Sort by local time; stable action IDs; separate planned and actual | Open action |
| Workout actions | Exercise, sets, reps, rest, equipment | Plan references exercise ID; actual completion linked to WorkoutSession | Start -> AI Coach |
| Meal actions | Meal type, foods/portion estimate | Plan references planned meal; actual meal log independent | Log -> Meal Plan |
| Other actions | Water, recovery, custom | Explicit completion rules per type | Complete/Skip/Reschedule |
| Adjust plan | Edit, regenerate, reschedule | New plan version; do not overwrite confirmed plan or delete completed logs | Review changes before activate |

**Plan lifecycle:** `draft -> pending_review -> active -> completed/superseded`; reject draft; version conflict returns error and prompts reload. `DailyAction` có `id`, `type`, `scheduledAt`, `status`, `linkedResultId?`, `planVersion`.

**Completion policy (D05/D06/D07 đã chốt):** workout hoàn thành dựa trên persisted completed session hợp lệ; meal action có thể liên kết confirmed meal; water/sleep cần owner-confirmed actual. Mỗi action tối đa một primary result link theo `resultType`; extra owner records không tăng completion lần nữa. Actual ghi sau skipped vẫn lưu; không auto-reopen, chỉ explicit reopen + reconciliation hợp lệ mới đánh giá lại completion, có audit/idempotency. Edit/delete actual phải recompute status/progress với provenance + audit; không cascade delete actual khi plan đổi; uncertainty là pending/unavailable, không completed giả. Threshold/partial-workout policy còn mở; các custom actions được mark manually theo policy riêng. Không cho một lần nhấn `Start` tự hoàn thành bài tập. Khi Workout/Nutrition chưa sẵn sàng, action cho biết unavailable và cho phép sửa plan, không fake completed.

**Endpoints gợi ý:** `GET /plans/daily`, `POST /plans/generate`, `POST /plans/:id/accept`, `PATCH /plans/actions/:id`, `POST /plans/:id/regenerate`.

**DoD:** generate -> review -> accept -> daily timeline; skip/reschedule; regenerate không mất logs; liên kết actual results khi owner module sẵn sàng; version/idempotency/timezone tests.

---

# 3. AI COACH: Camera Workout

**Mục đích:** hướng dẫn tập, đếm rep, feedback form và lưu workout thật. **AI Coach là input adapter của Workout Core**, không tạo database workout thứ hai.

| Section UI | Dữ liệu | Logic | Action |
|---|---|---|---|
| Workout preparation | Exercise, target sets/reps, demo, camera guide | Load exercise catalog; kiểm tra camera permission/model availability | Select/Start |
| Camera preview | Video, pose overlay | On-device MediaPipe; landmark confidence, orientation, lifecycle | Switch front/back, camera on/off |
| Rep counter | Current set, reps, target | Exercise-specific state machine + hysteresis; chỉ count full cycle, không double count | Manual +/- reps |
| Form feedback | One short cue, confidence/availability | Rules theo exercise và góc camera; cooldown; low confidence => unable to assess | Voice toggle |
| Workout controls | Timer, pause, resume, stop, next set | Persist session state; pause timer/count; camera off => manual mode | Start/Pause/Stop/Next |
| Workout summary | Duration, sets/reps, notes | Save via Workout Core; link `planActionId` nếu từ Daily Plan | Confirm finish/view history |

**Workout Core cần có trước:** exercise catalog, `WorkoutSession`, `WorkoutSet`, CRUD, session state `created/active/paused/completed/cancelled`, history và daily summary. **D04 chọn A:** một active session/user; Save & Exit persisted paused + reason; set checkpoints recoverable. Manual tracking phải dùng được không có MediaPipe.

**Pipeline:** camera frame -> MediaPipe landmarks -> confidence validation -> movement phase -> rep count -> form cue -> workout result -> Workout Core API. Không upload video mặc định. Nếu camera bị thu hồi/background: dừng tracking, bảo toàn session và cho manual fallback.

**Endpoints gợi ý:** `GET /exercises`, `POST /workouts/sessions`, `PATCH /workouts/sessions/:id`, `POST /workouts/sessions/:id/complete`, `GET /workouts/summary`.

**DoD:** test state machine bằng landmark fixtures; manual workout end-to-end; camera permission states; test rep/form trên iPhone thật với bài tập/góc quay đã chọn; completed session xuất hiện trong Workout History; Daily Plan/Home chỉ đọc summary.

---

# 4. MEAL PLAN: Nutrition + AI Food Analysis

**Mục đích:** xem kế hoạch ăn, ghi lại món đã ăn và ước tính dinh dưỡng bằng ảnh. **Nutrition Core là owner của confirmed meal logs.**

| Section UI | Dữ liệu | Logic | Action |
|---|---|---|---|
| Nutrition summary | Target, consumed kcal, protein/carbs/fat | Sum confirmed meal items theo local date; unknown values = null; planned ≠ consumed | View daily details |
| Today's meal plan | Breakfast/lunch/dinner/snacks, suggested foods | Read Planner planned meals; không tự log khi đến giờ | View/Replace/Log |
| Meal log list | Actual meals + time/status | Nutrition Core confirmed records, independent of plan | Edit/Delete |
| Log meal sheet | Photo, gallery, manual | Permissions; upload validation; manual entry luôn sẵn | Choose method |
| AI analysis | Detected foods, estimated portion/macros | Cloudflare Worker AI -> validate structured response -> draft only; retry/timeout/error | Edit items |
| Confirm meal | Food, grams, kcal/macros, totals | Recalculate from trusted per-100g data khi có; user confirmation required | Save |
| History | Date list, trends, macro chart | Aggregate confirmed logs; edits update summaries | Filter/details |

**Photo flow:** capture/select -> image validation -> Worker AI -> draft estimate -> user edits portion/foods -> confirm -> Nutrition Core `createMeal` with idempotency key -> refetch nutrition summary. Ảnh không cần lưu dài hạn mặc định; làm rõ consent/retention.

**Manual flow phải hoạt động trước AI:** select/enter food -> portion -> nutrition calculation -> confirm -> save. Nếu không có nutrition reference, cho phép giá trị chưa biết thay vì bịa số.

**Endpoints gợi ý:** `GET /nutrition/daily`, `POST /meals/logs`, `PATCH /meals/logs/:id`, `DELETE /meals/logs/:id`, `POST /meals/analyze` (draft only).

**DoD:** manual log/edit/delete + totals chính xác; photo AI có editable review, không auto-save; retry không tạo meal trùng; planned/actual phân biệt; Home/Planner đọc kết quả đã xác nhận.

---

# 5. SETTINGS: Account, Health Profile, Preferences, Subscription

**Mục đích:** quản lý định danh và cấu hình. **Home hiển thị sức khỏe; Settings chỉnh sửa thông tin nền tảng**.

| Section UI | Dữ liệu | Logic | Action |
|---|---|---|---|
| Account | Name, avatar, email, phone | Auth account là owner; email/phone change cần verification nếu là login identifier | Edit profile |
| Health profile | Height, DOB, activity level, experience, limitations, allergies | Validate inputs; thay đổi ảnh hưởng plan => mark `needs_review`, không overwrite active plan | Edit/save |
| Goals | Goal type, baseline, target, timeframe | Version goal; historical goals preserved | Create/change goal |
| Preferences | Language, theme, units, voice, notifications | Persist user preferences; unit display khác canonical storage | Toggle/select |
| Permissions | Camera, photos, optional health integrations | OS permissions, explain purpose, fallback when denied | Open system settings |
| Subscription | Current plan, entitlements, renewal, restore | Server-verified entitlement, no client-only premium flag; billing provider integration theo platform | Upgrade/manage/restore |
| Privacy & Security | Logout, export/delete account (nếu implemented) | Revoke session; account deletion/export chỉ bật khi backend flow hoàn thiện | Confirm action |

**Onboarding (nested flow, không tab mới):** welcome -> basic health -> goal -> fitness preferences -> dietary preferences -> review -> save profile. Passwordless login đã có theo báo cáo; **full health onboarding chưa được xác nhận hoàn thành**. Không trộn onboarding status với completion của workout/meal.

**Endpoints gợi ý:** `GET/PATCH /account/profile`, `GET/PUT /health/profile`, `GET/POST/PATCH /goals`, `GET/PATCH /preferences`, `GET /subscriptions/current`. Tận dụng auth endpoints hiện hữu thay vì tạo lại.

**DoD:** profile/preferences survive relaunch/login; invalid inputs rejected; goal versioning; logout clears session; subscription chỉ hiển thị verified entitlements; chưa triển khai export/delete thì disable rõ ràng, không fake success.

---

# 6. Thứ tự nối logic vào UI đã build

| Step | Hoàn thành màn hình/feature | Đầu ra độc lập để màn hình khác đọc | Không cần chờ |
|---|---|---|---|
| 0 | Audit UI + contracts + session/auth | Shared typed contracts, query conventions | Không |
| 1 | Settings: Profile + Goals + Onboarding | ProfileSnapshot, ActiveGoal | Workout, Nutrition |
| 2 | Home drill-down: Health Tracking | HealthDailySummary, trends | AI Coach, Meal AI |
| 3 | Meal Plan full vertical slice | NutritionDailySummary, confirmed meal logs | Daily Plan/Home |
| 4 | AI Coach full vertical slice (Workout Core trước) | WorkoutDailySummary, session history | Daily Plan/Home |
| 5 | Daily Plan full vertical slice | DailyPlanSnapshot, action statuses | Home |
| 6 | Home aggregation + Health Overview | DashboardSummary | Không |
| 7 | Settings subscription + cross-screen E2E | Entitlements + verified integration | Các core features |

**Có thể song song:** Health Tracking, Nutrition Core và Workout Core sau khi shared contracts đã khóa. Daily Planner chỉ cần summary contracts của các core, không bắt buộc chờ MediaPipe/AI photo hoạt động.

## 7. Kiểm thử cross-screen tối thiểu

1. Update weight ở Health Tracking -> Home latest weight/BMI và trend cập nhật.
2. Update health profile/goal ở Settings -> Home goal cập nhật, active plan được yêu cầu review thay vì ghi đè.
3. Manual workout hoặc AI Coach complete -> Workout history -> Daily Plan action -> Home workout summary.
4. Manual meal hoặc AI photo confirm -> Meal history -> Nutrition totals -> Home; planned meal không tự cộng calories.
5. Delete/edit workout/meal -> summaries không double count; linked action được reconcile theo policy.
6. Regenerate Daily Plan -> previous completed results còn nguyên; không có stale active plan.
7. Logout/login + app restart -> chỉ thấy dữ liệu của user hiện tại; permission/offline/error UI không mất draft quan trọng.

## 8. Prompt ngắn dùng cho từng màn hình

```text
Implement the EXISTING AIVO mobile UI screen: <SCREEN NAME>.
Read repository rules, existing components, auth, API, D1 schema and docs first.
DO NOT redesign UI, replace navigation or rewrite unrelated features.

Map every visible section and button to real business logic:
- query/data owner, mutation, validation, loading/empty/error/offline states
- persistence and authorization
- stable typed summary contract for consumers
- idempotency/retry and query invalidation
- tests for calculations, API integration and UI interactions

Implement the screen as a complete vertical slice. Do not require unfinished
screens to function. Use explicit no_data/unavailable states, not production mocks.
Do not write into other feature domains; use their read contracts only.
Preserve existing login/session flow and native configuration.
Run focused tests, lint, typechecks and relevant builds.
Report working actions, files, migrations, API contracts, tests and blockers.
Do not commit, push or deploy without approval.
```

**Nguyên tắc cuối:** các màn hình **không cần phụ thuộc vào code nội bộ của nhau**, nhưng phải phụ thuộc vào **contract dữ liệu chung**. Đây là cách giữ UI đã build, hoàn thành từng màn hình end-to-end và vẫn có dashboard đầy đủ khi mọi owner feature đã được triển khai.


---
## Implementation addendum v1.1: mandatory agent execution contract

**Authority and status.** This file is a proposed functional specification, not proof of deployed features. Before coding, inspect `CLAUDE.md`, repository tree, package manifests, existing routes, D1 migrations, auth, tests and current UI. Existing verified code and product decisions take precedence over speculative file paths/endpoints here. Record conflicts in `shared/03-decisions-and-gaps.md`; do not silently invent policy. Keep the approved Stitch visual design and existing navigation.

**Cross-platform invariant.** Expo Mobile and React/Vite Web use the same authenticated Cloudflare Worker domain API and D1 source of truth where verified by repo audit. Reuse existing typed contracts/API client if present. Never build a parallel Web database or separate business calculations for canonical aggregates. Server derives user identity from Better Auth; authorize every record, nested link and export. Use UTC instants, IANA timezone for local date buckets, canonical kg/cm/ml/g/kcal, nullable unknowns, version checks and idempotency for retryable mutations.

**Required agent output before edits.** Create an inventory mapping each visible control to existing component, route, owner service, API, schema and test; classify `implemented | partial | missing | blocked`. Compare Stitch export if authenticated and available. If unavailable, preserve existing UI and report that visual fidelity is unverified. Never treat HTML mock interactions as production behavior.

**Completion gate.** Implement a complete vertical slice with persisted state, validated input, auth/ownership, idempotency/conflicts, loading/empty/offline/error/retry UI, cache invalidation, unit/integration tests, typecheck/lint and relevant build. No fake success or demo health metrics. Report exact commands/results and unverified native/provider functionality. Do not commit, push, deploy, destructively migrate or delete user data without explicit approval.

**Quy ước hợp nhất:** [governance](../shared/08-documentation-governance.md) áp dụng cho toàn bộ file, kể cả DTO, thứ tự thực hiện và prompt cũ; không cấp quyền code. [Master plan](../plans/AIVO-MASTER-IMPLEMENTATION-PLAN.md) là kế hoạch duy nhất. Source hiện Home/Explore starter, chưa có 5 domain screens. Manual owners trước aggregators; read aggregators không phải chờ AI/camera. Không upload raw camera frames/video.

### Feature-specific closure: Mobile orchestration
- This file is the navigation and ownership index; detailed behavior lives in individual mobile feature specs and `shared/` contracts. Do not duplicate independently maintained enums or endpoints.
- Dependency gates: auth/contracts→profile/health/goals→manual nutrition/workout→planner reconciliation→read aggregators. Camera/vision AI là nhánh có gate riêng sau manual owners, không chặn aggregators. Build independent vertical slices; unavailable upstream services must not be replaced by fabricated data.
- Every mobile-to-web consistency test must compare the same authenticated user, local date, timezone, source version and completeness; verify account switching and offline recovery.
