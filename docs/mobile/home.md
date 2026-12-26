# AIVO Mobile — Home / Health Dashboard: UI-to-Logic Specification

**Version:** 1.0 · **Scope:** màn hình Home theo HTML Stitch người dùng cung cấp · **Status:** thiết kế logic, chưa xác nhận đã implement.
**Nguyên tắc:** Giữ nguyên visual hiện tại (dark, orange `#ff6b00`, Inter/Manrope, card layout, bottom navigation). Chuyển các giá trị demo thành dữ liệu thật. Không redesign. Đây là đặc tả để coding agent kiểm tra repository, map component Expo hiện có, rồi implement.

## 1. Mục tiêu và ranh giới

Home là **read-only composition screen**. Không sở hữu bảng dữ liệu riêng cho weight, workout, meals, sleep hoặc goals. Các thao tác trên Home điều hướng tới feature owner hoặc mở action của feature owner. Các feature khác có thể chưa hoàn thành: mỗi card hiển thị `no_data`, `unavailable` hoặc lỗi riêng, không fake số.

| UI theo HTML                        | Owner dữ liệu                           | Read source                                              |
| ----------------------------------- | --------------------------------------- | -------------------------------------------------------- |
| TopAppBar/avatar/date/notifications | Auth, Notification (nếu có)             | Session profile, notification count                      |
| Health Overview                     | Health Tracking + Goals + Profile       | Latest measurements, active goal, calorie target         |
| Health Goals                        | Goals + latest Weight                   | Active goal + baseline/current                           |
| Daily Health Summary                | Nutrition, Workout, Health Tracking     | Confirmed daily aggregates                               |
| Health Trends                       | Health Tracking, Nutrition, Workout     | Time-series summaries                                    |
| AI Health Insights                  | Insights service (read derived metrics) | Verified aggregate facts + approved recommendation draft |
| BottomNavBar                        | Navigation                              | Existing Expo routes                                     |

## 2. UI sections và logic chi tiết

Get the 1 selected screen from my Stitch project using `npx @google/stitch`. See https://stitch.google.com/docs/cli/overview/ if you need to install or sign in.

Project:
Title: htdung-aivo
ID: 15267765262943648802

Screens:

1. AIVO — 01. Home: Health Dashboard
   ID: ccc9cf3b076f4beb991b1a7e1654d959

### 2.1 TopAppBar

**Hiện tại:** avatar tròn + chấm cam, `Wednesday, Oct 24`, `Home`, notification bell có badge.

- `displayName`, `avatarUrl` từ authenticated session; fallback avatar là initials/icon AIVO, không dùng ảnh người mẫu hardcode.
- Date format theo locale và timezone thiết bị/profile. Không hardcode Oct 24; nếu thay đổi ngày khi app mở qua nửa đêm, refetch daily queries.
- Chấm cam trên avatar chỉ hiển thị nếu có ý nghĩa đã định nghĩa (ví dụ active sync), không dùng làm giả trạng thái online.
- Notification badge chỉ xuất hiện nếu `unreadCount > 0`; khi Notification module chưa có, ẩn badge và disable nút có giải thích, không fake thông báo.
- Tap avatar -> Settings/Account; tap bell -> Notifications nếu route đã có.

### 2.2 Health Overview (5 cards)

**Current Weight** (HTML: `75.0 kg`, `-0.4 kg this week`)

- Lấy bản ghi cân nặng mới nhất theo `measuredAt`, không theo thời điểm sync.
- Weekly delta = latest weight trừ weight của bản ghi gần nhất ở hoặc trước mốc 7 ngày, nếu có. Nếu không có mốc phù hợp, hiện `Not enough history` thay vì tự suy ra.
- Tap -> Weight Tracking detail/Add measurement.

**Target Weight** (HTML: `70.0 kg`, `5.0 kg remaining`)

- Từ active weight goal, không từ latest measurement. `remainingKg = abs(targetKg - currentKg)` nhưng nhãn phải phù hợp hướng tăng/giảm; khi vượt target, hiển thị `Goal reached/Passed target` thay vì remaining âm.
- Nếu chưa có goal: `Set a goal` -> Goal setup.

**BMI** (HTML: `24.5`, `Normal`, `Optimal range`)

- `BMI = weightKg / (heightCm / 100)^2`, chỉ khi weight/height hợp lệ. Làm tròn 1 chữ số thập phân.
- Với người trưởng thành, nhãn phân loại nếu có phải dựa trên chính sách sản phẩm được xác nhận và có giải thích; không gọi BMI là đánh giá sức khỏe toàn diện. Với người dưới 18 tuổi, không dùng ngưỡng BMI người lớn.
- Thay `Optimal range` bằng nhãn trung lập/giải thích khi chưa đủ thông tin.
- Tap -> BMI detail/source explanation.

**Body Fat** (HTML: `18.2%`, `-0.6% vs last mo`)

- Chỉ đọc measurement body fat có nguồn, timestamp; không tính từ ảnh/weight mặc định.
- Monthly delta chỉ khi có dữ liệu so sánh phù hợp; biểu thị **percentage points** (ví dụ `-0.6 pp`) thay vì `%` dễ hiểu nhầm.
- Tap -> Body Measurements.

**Daily Calorie Target** (HTML: `2,100 kcal/day`, badge `Deficit`)

- Đọc target đang active từ Nutrition Goal/Planner hoặc user-configured target, có `source` và `effectiveDate`.
- `Deficit` chỉ hiển thị nếu target strategy đã được lưu là deficit; không suy luận chỉ từ số 2,100.
- Không tự đưa ra mức calorie deficit cho người dùng khi thiếu dữ liệu và không dùng mục tiêu không phù hợp cho trẻ em, người mang thai hoặc các trường hợp cần tư vấn chuyên môn.
- Tap -> Nutrition Goal / Settings.

**State của từng card:** `loading` skeleton; `no_data` CTA; `available` value + unit + source/last updated; `unavailable` retry; `stale` cho phép hiển thị dữ liệu cache có nhãn thời gian.

### 2.3 Health Goals

**Hiện tại:** `Lose Weight`, target date `Dec 15, 2024`, current `75.0`, target `70.0`, start `80.0`, `50% Complete`, progress bar 50%.

**Vấn đề trong demo:** Với start 80, current 75, target 70, progress đúng là 50%. Nhưng các số là **sample**, không phải dữ liệu user.

- Đọc `activeGoal` gồm `type`, `baselineValue`, `targetValue`, `startedAt`, `targetDate`, `version`.
- Giảm cân: `progress = clamp((baseline-current)/(baseline-target)*100, 0, 100)`.
- Tăng cân: `progress = clamp((current-baseline)/(target-baseline)*100, 0, 100)`.
- Baseline bằng target -> trạng thái goal invalid/needs review, không chia 0.
- Goal không liên quan weight cần công thức/đơn vị riêng, không áp dụng weight formula.
- Nếu current chưa có -> progress unknown, không 0%; nếu goal chưa có -> CTA `Set Health Goal`.
- Không tự cập nhật baseline khi user log weight mới; thay goal tạo version mới.
- Tap card -> Goal detail, edit qua Goals owner.

### 2.4 Daily Health Summary (5 rows)

**Calories** (HTML: `1450 / 2100 kcal`, 69%)

- `consumedKcal = sum(calories of confirmed meal items for selected local date)`.
- `targetKcal` từ active nutrition target. `ratio = consumed / target`, chỉ khi target > 0; progress visual clamp 0..100%, nhưng text giữ số thật khi vượt target.
- Không tính planned meals, AI drafts, calories burned vào consumed.
- Tap -> Meal Plan / nutrition details.

**Workout** (HTML: `45 / 60 min`, 75%)

- Actual duration từ completed/validated Workout Core sessions trong ngày; target duration từ Daily Plan hoặc configured activity target.
- Nếu workout chưa có, `0 min` chỉ khi xác nhận không có completed logs và query thành công; nếu service chưa sẵn sàng -> unavailable.
- Tránh cộng chồng overlapping sessions; không suy ra duration từ rep count.
- Tap -> AI Coach / Workout History.

**Nutrition** (HTML: `118g / 150g Protein`, 78%)

- Protein thực tế = sum protein của confirmed meal items có nutrient value. Nếu một phần thực phẩm không rõ protein, summary cần đánh dấu `partialEstimate`/incomplete, không trình bày như tổng đầy đủ.
- Target protein từ active nutrition goal; ratio như calories.
- Tap -> Meal Plan macro detail.

**Water** (HTML: `1.8 / 2.5 L`, 72%)

- Sum water logs theo local date; canonical storage ml, UI đổi sang L với số thập phân phù hợp.
- Quick log chỉ thực hiện qua Health Tracking Water owner; Home row tap mở sheet hoặc screen.
- Goal phải là user-configured, không mặc định khẳng định nhu cầu nước cá nhân.

**Sleep** (HTML: `7h20 / 8h`, 91%)

- Sleep duration từ validated sleep interval(s), group theo quy tắc `wakeDate`/sleep day được chốt trong Health Tracking.
- Hỗ trợ giấc ngủ qua nửa đêm, không double count overlapping intervals; goal tùy chỉnh.
- Tap -> Sleep Tracking.

**Quy tắc progress bars:** giá trị không hợp lệ/target 0 -> no progress; `ratio` giới hạn khi render nhưng số liệu thật vẫn hiển thị; có accessibility label cho số và target.

### 2.5 Health Trends

**Hiện tại:** range buttons `7D/30D/90D`, metric tabs `Weight (kg)`, `Calories (kcal)`, `Workout (freq)`, SVG chart, labels, headline/delta. JS đang dùng `chartData` hardcoded và cập nhật DOM.

**Thay thế logic:**

1. `selectedMetric = weight | calories | workout`, `range = 7D | 30D | 90D` là state của React Native component.
2. Fetch trend contract theo metric/range/timezone; dùng query cache key có cả ba tham số.
3. Weight: điểm đo thực tế theo ngày, nếu nhiều lần/ngày chọn quy tắc daily last; ngày không đo là `null`/gap, không tự interpolate.
4. Calories: sum confirmed meal logs theo ngày; ngày không có logs cần phân biệt `no logs` và `0 consumed`.
5. Workout frequency: số completed sessions theo ngày; thống nhất cách tính sessions trùng/overlap.
6. Headline: giá trị gần nhất hoặc aggregate phù hợp metric; delta = difference với mốc có dữ liệu so sánh, thiếu thì `N/A`.
7. X-axis labels lấy từ actual dates; 30D/90D có thể aggregate tuần để tránh rối, nhưng label phải đúng khoảng.
8. Empty chart khi không có points; chart library native phù hợp stack hiện có, không giữ DOM/SVG JS web nguyên xi nếu Expo không hỗ trợ.

**Contract mẫu:**

```ts
type TrendMetric = "weight" | "calories" | "workout";
type TrendRange = "7D" | "30D" | "90D";
interface TrendPoint {
  date: string;
  value: number | null;
}
interface TrendResult {
  metric: TrendMetric;
  range: TrendRange;
  unit: "kg" | "kcal" | "sessions";
  points: TrendPoint[];
  latest: number | null;
  delta: number | null;
  completeness: "complete" | "partial" | "unknown";
}
```

**Tests:** switching metric/range, timezone boundary, sparse data, no data, outliers, latest/delta calculation, refetch after logging.

### 2.6 AI Health Insights

**Hiện tại:** `Optimal Fat-Loss Velocity Detected`, `High Impact`, deficit `-420 kcal`, `Recovery Score 88% Optimal`, CTA `Apply +15g Protein to Dinner`.

**Vấn đề nghiêm trọng cần sửa trước khi bật production:**

- Không đủ dữ liệu để khẳng định `preserved lean mass`, `accelerating fat oxidation`, `optimal fat-loss velocity` hay `recovery score 88%`. Đây là **claim giả định từ demo**.
- Không suy ra calorie deficit từ intake alone; cần energy expenditure estimate đáng tin cậy và vẫn chỉ là estimate.
- Không tự động áp dụng thay đổi khẩu phần/plan từ một CTA trên Home.

**Logic đề xuất:**

1. Insights service nhận snapshot có nguồn và timeframe: weight trend, confirmed nutrition totals, completed workouts, sleep logs, goal context.
2. Tính deterministic aggregates trước; AI chỉ diễn giải các facts đã được cung cấp, không phát minh metrics hoặc kết luận y khoa.
3. Validate structured output: `title`, `summary`, `period`, `supportingMetrics`, `limitations`, `suggestedAction?`, `generatedAt`, `sourceIds`.
4. Khi dữ liệu thiếu -> `Not enough data for insights` hoặc insight trung lập như số buổi tập đã log; không hiển thị High Impact nếu không có tiêu chí định nghĩa.
5. CTA `Apply +15g Protein to Dinner`: nếu planner/nutrition adjustment flow đã có, mở review với proposed change, hiển thị ảnh hưởng, người dùng xác nhận; server validate trước khi tạo plan version. Nếu chưa có flow -> ẩn/disable CTA, không fake success.
6. Cache insight theo data version/timeframe, invalidate khi facts thay đổi; không regenerate trên mỗi render.

**DoD:** không có claims unsupported; mọi số trong insight truy xuất được nguồn; CTA chỉ cập nhật qua domain owner sau confirmation.

### 2.7 BottomNavBar

- Giữ 5 tabs `Home`, `Daily Plan`, `AI Coach`, `Meal Plan`, `Settings` và icon/active style hiện tại.
- Dùng Expo navigation routes hiện hữu, không dùng `href="#"` của HTML.
- Active tab state theo router; giữ tab state phù hợp; khi tab chưa hoàn thành có explicit unavailable screen, không redirect sai.
- Camera AI Coach pause/release resources khi chuyển tab hoặc app background.
- Support safe-area bottom, font scaling, screen readers, tap target phù hợp.

## 3. Data contracts / API integration

**Không bắt buộc tạo endpoints mới nếu repo đã có equivalents.** Một Home BFF/read aggregation endpoint giúp giảm round trips, nhưng phải gọi domain services/read repositories hiện có, không nhân bản business logic.

```ts
type DataState = "available" | "no_data" | "unavailable";
interface Section<T> {
  status: DataState;
  data: T | null;
  updatedAt?: string;
  source?: string;
}
interface HomeSummary {
  date: string; // YYYY-MM-DD local date
  timezone: string; // e.g. Asia/Ho_Chi_Minh
  header: Section<{
    displayName: string;
    avatarUrl?: string;
    unreadCount?: number;
  }>;
  health: Section<{
    weightKg: number | null;
    measuredAt?: string;
    weeklyWeightDeltaKg: number | null;
    bmi: number | null;
    bodyFatPct: number | null;
    bodyFatDeltaPoints: number | null;
  }>;
  goal: Section<{
    id: string;
    type: string;
    baseline: number | null;
    current: number | null;
    target: number | null;
    progressPct: number | null;
    targetDate?: string;
  }>;
  daily: {
    calories: Section<{ actual: number | null; target: number | null }>;
    workout: Section<{
      actualMinutes: number | null;
      targetMinutes: number | null;
    }>;
    protein: Section<{
      actualGrams: number | null;
      targetGrams: number | null;
      partial?: boolean;
    }>;
    water: Section<{ actualMl: number | null; targetMl: number | null }>;
    sleep: Section<{
      actualMinutes: number | null;
      targetMinutes: number | null;
    }>;
  };
  insights: Section<
    Array<{
      id: string;
      title: string;
      summary: string;
      periodStart: string;
      periodEnd: string;
      sourceIds: string[];
      suggestedAction?: { type: string; payload: unknown };
    }>
  >;
}
```

**Suggested reads:** `GET /dashboard/summary?date=...&timezone=...`, `GET /health/trends?metric=...&range=...&timezone=...`. Auth cookie/token theo Better Auth existing setup; server derives user identity.

**Cache/refetch:**

- Query keys: `['home', userId, date, timezone]`, `['healthTrend', userId, metric, range, timezone]`.
- Weight change -> invalidate home + weight trend; confirmed meal change -> home + calorie trend; workout complete -> home + workout trend; goal update -> home.
- Refetch on screen focus/pull-to-refresh; avoid refetch loops; handle offline cached data with `lastUpdated` label.
- Date/timezone changes -> new query keys, no mixing days.

## 4. UI state matrix

| State                   | Expected UI                                  | Allowed action               |
| ----------------------- | -------------------------------------------- | ---------------------------- |
| Initial loading         | Skeleton cards/charts, no fake values        | Navigate tabs                |
| No profile              | Missing health data + CTA `Complete profile` | Open Settings/onboarding     |
| No measurements         | `Log your first weight` / `No data yet`      | Open Health Tracking         |
| No active goal          | `Set a goal`                                 | Open Goals                   |
| Feature not implemented | `Not available yet` without synthetic metric | Other sections still work    |
| API partial failure     | Failed card shows Retry, others remain       | Retry only failed section    |
| Offline with cache      | Last known values + timestamp/offline badge  | View cache, avoid false sync |
| Invalid data            | `Unavailable` + diagnostics logging          | No derived formula           |
| AI unavailable          | Neutral empty insight                        | Home remains usable          |

**LIVE SYNC badge:** chỉ hiển thị khi có cơ chế sync và dữ liệu thật sự fresh. Nếu không, đổi sang `Updated ...` hoặc ẩn; không tuyên bố live sync chỉ vì query fetch thành công một lần.

## 5. Data integrity và security

- Server checks user ownership for all measurements/goals/logs; client không truyền userId làm quyền truy cập.
- Health data nhạy cảm: không log raw health values vào analytics/error traces; hạn chế retention và quyền truy cập.
- Không tạo derived health score hoặc recovery score nếu chưa có mô hình, nguồn và tiêu chí kiểm chứng.
- Không suy đoán calories burned, body fat hoặc energy deficit từ dữ liệu thiếu.
- Không hiển thị ảnh avatar placeholder người thật như dữ liệu user.
- Không tự thay đổi goals/meal plans từ AI insight; review + confirmation + versioned mutation.

## 6. Implementation order cho riêng Home

1. **Audit:** tìm Home Expo component và navigation hiện có; lập inventory hardcoded text/values/chartData.
2. **Contract:** thống nhất `HomeSummary`, `TrendResult` và domain owner sources; test null/status/timezone.
3. **Backend:** implement aggregation read path sử dụng existing services; không tạo duplicate write tables.
4. **UI binding:** thay hardcoded 75/70/24.5/18.2/2100, daily rows, chartData, insights bằng hooks/API; giữ nguyên visual.
5. **Actions:** avatar, notifications, health cards, goals, daily rows, trend tabs, AI CTA, bottom tabs đều hoạt động hoặc disabled có lý do.
6. **States:** loading, no-data, partial error, offline, retry, stale.
7. **Tests:** calculations, aggregation, cross-feature invalidation, native UI interaction, accessibility.
8. **Verify:** typecheck/lint/tests/build, iOS/Android UI smoke; báo rõ phần chưa test device.

## 7. Acceptance criteria (Home hoàn thành khi)

- [ ] Không còn hardcoded sample metrics/insights trong production render.
- [ ] Header date đúng timezone, avatar từ account hoặc fallback an toàn.
- [ ] 5 Health Overview cards lấy dữ liệu đúng owner; missing data không biến thành 0.
- [ ] Goal progress đúng cho giảm/tăng cân, baseline=target và missing data.
- [ ] 5 daily progress rows tính đúng từ confirmed actual logs và target hợp lệ.
- [ ] 3 metrics × 3 ranges có data query thật, labels đúng, sparse data không vẽ số giả.
- [ ] AI Insights không có unsupported physiological claims; CTA có review/confirmation hoặc disabled.
- [ ] Mọi tap/navigation đúng route; không có `href="#"` vô hiệu.
- [ ] Update weight/meal/workout/goal từ owner screen -> Home refetch đúng.
- [ ] Một source unavailable không làm hỏng các section khác.
- [ ] Auth/session/ownership, offline, timezone, accessibility, tests được xác minh.

## 8. Prompt giao Claude Code

```text
Implement real business logic for the EXISTING AIVO Home Health Dashboard.
Use the supplied Home HTML as UI/interaction reference and
AIVO-Home-Health-Dashboard-Logic.md as the functional specification.

First inspect repository rules, existing Expo Home component,
navigation, Better Auth, Cloudflare Worker/D1 schema, API routes,
shared contracts, and completed feature services.

DO NOT redesign the Home UI or replace existing architecture.
Map every current card, progress bar, chart filter, button and tab
into real typed API data, domain calculations, navigation and states.
Remove production hardcoded demo metrics and unsupported AI claims.
Home must remain read-only and never own workout/meal/health writes.
Use existing owner summaries; missing features return explicit
no_data/unavailable states without mocks.

Implement robust timezone handling, partial failures, offline/stale
states, query invalidation and tests for all calculations and filters.
AI suggestions require user review and owner-service validation.
Preserve existing auth, native config and unrelated code.
Run focused tests, typecheck, lint and relevant builds.
Report changed files, API/contracts, migrations, tested flows,
remaining blockers and real-device verification status.
Do not commit, push or deploy without approval.
```

---

**Tóm tắt thay đổi thiết kế logic:** giữ UI Stitch hiện tại, thay toàn bộ số mẫu và chart JS hardcoded bằng dữ liệu domain có nguồn; sửa các claim sức khỏe quá mức; bổ sung điều hướng, empty/error states, contract và test để Home hoạt động độc lập dù các feature khác chưa xong.


---
## Implementation addendum v1.1: mandatory agent execution contract

**Authority and status.** This file is a proposed functional specification, not proof of deployed features. Before coding, inspect `CLAUDE.md`, repository tree, package manifests, existing routes, D1 migrations, auth, tests and current UI. Existing verified code and product decisions take precedence over speculative file paths/endpoints here. Record conflicts in `shared/03-decisions-and-gaps.md`; do not silently invent policy. Keep the approved Stitch visual design and existing navigation.

**Cross-platform invariant.** Expo Mobile and React/Vite Web use the same authenticated Cloudflare Worker domain API and D1 source of truth where verified by repo audit. Reuse existing typed contracts/API client if present. Never build a parallel Web database or separate business calculations for canonical aggregates. Server derives user identity from Better Auth; authorize every record, nested link and export. Use UTC instants, IANA timezone for local date buckets, canonical kg/cm/ml/g/kcal, nullable unknowns, version checks and idempotency for retryable mutations.

**Required agent output before edits.** Create an inventory mapping each visible control to existing component, route, owner service, API, schema and test; classify `implemented | partial | missing | blocked`. Compare Stitch export if authenticated and available. If unavailable, preserve existing UI and report that visual fidelity is unverified. Never treat HTML mock interactions as production behavior.

**Completion gate.** Implement a complete vertical slice with persisted state, validated input, auth/ownership, idempotency/conflicts, loading/empty/offline/error/retry UI, cache invalidation, unit/integration tests, typecheck/lint and relevant build. No fake success or demo health metrics. Report exact commands/results and unverified native/provider functionality. Do not commit, push, deploy, destructively migrate or delete user data without explicit approval.

**Quy ước hợp nhất:** [governance](../shared/08-documentation-governance.md) áp dụng cho toàn bộ file, kể cả DTO, implementation order và prompt cũ. Chúng là tham khảo, không cấp quyền code. Source domain UI chưa có; [Stitch mapping](../shared/06-stitch-ui-mapping.md) và [master plan](../plans/AIVO-MASTER-IMPLEMENTATION-PLAN.md) xác định phạm vi; policy Dxx vẫn chờ duyệt.

### Feature-specific closure: Mobile Home
- Compose read-only `HomeSummary` from domain owner summaries; never insert dashboard copies of weight, meals, workout, goals. Distinguish `no_data` (query succeeded, no records) from `unavailable` (source absent) and `error` (failed read); stale cache requires timestamp.
- The same local-date/timezone, target effective date, completeness and unit rules must produce equal values on Web Dashboard, Wellness, Nutrition and Fitness. Contract-test cross-screen weight, BMI, confirmed calories, workout minutes and plan progress.
- Query invalidation matrix: measurement→health/home/trend; meal CRUD→nutrition/home/trend; workout completion/edit→workout/home/plan; goal/profile→goals/home/plan-needs-review. Verify no infinite refetch loop.
- AI insights require source IDs, period, limitations and review-before-mutation. Unsupported health claims remain hidden.
