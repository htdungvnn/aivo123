# AIVO Mobile — Settings: Account & Application Logic Specification

**Version:** 1.0 · **Source:** HTML Stitch Settings do người dùng cung cấp · **Status:** đặc tả triển khai, không khẳng định code đã có các chức năng này.

**Ràng buộc:** source chưa có Settings domain screen; cần tạo faithful native UI từ Stitch, giữ dark theme, orange `#ff6b00`, Inter/Manrope, sections/cards/toggles/navigation. [Governance](../shared/08-documentation-governance.md) áp dụng cho toàn bộ DTO/prompt dưới đây. Chưa có coding approval; mọi endpoint domain chỉ là đề xuất, không thay auth hiện có.

## 1. Ownership và ranh giới dữ liệu

| Domain           | Owner ghi                      | Settings làm gì                                     | Consumer khác        |
| ---------------- | ------------------------------ | --------------------------------------------------- | -------------------- |
| Identity/session | Better Auth                    | Hiển thị/sửa trường được hỗ trợ, logout             | Header toàn app      |
| Health Profile   | Health Profile Core            | Chỉnh input nền tảng, hạn chế, dị ứng               | Planner, Coach, Meal |
| Weight history   | Health Tracking Core           | Hiển thị latest, điều hướng add measurement         | Home, Planner        |
| Goals            | Goals Core                     | Edit goals qua flow riêng nếu có                    | Home, Planner        |
| Preferences      | Preferences Core               | Lưu language/theme/units/notifications/voice/camera | UI toàn app, Coach   |
| Subscription     | Billing/Entitlement service    | Đọc plan thật, mở manage/restore                    | Feature gates        |
| Privacy          | Account/Data lifecycle service | Export/delete/permissions/logout                    | Toàn app             |

**Không lưu trùng:** Settings không tạo bản sao `currentWeight` trong profile; lấy latest measurement từ Health Tracking. Không sửa session token hoặc entitlement trực tiếp ở client. Khi đổi health inputs, Planner được đánh dấu `needs_review`, **không tự ghi đè active plan**.

## 2. UI-to-logic mapping theo HTML

Get the 1 selected screen from my Stitch project using `npx @google/stitch`. See https://stitch.google.com/docs/cli/overview/ if you need to install or sign in.

Project:
Title: htdung-aivo
ID: 15267765262943648802

Screens:

1. AIVO — 05. Settings: Account & Application
   ID: 340ea1f038ab4da6a4418983dbcf265d

| UI Section         | HTML demo                                                            | Data source                                  | User action và xử lý                               |
| ------------------ | -------------------------------------------------------------------- | -------------------------------------------- | -------------------------------------------------- |
| TopAppBar          | Avatar mẫu, `Wednesday, Oct 24`, notification dot                    | Session profile + local date + notifications | Avatar/account, bell nếu notification module có    |
| Account Profile    | `Alex Mercer`, email, phone, account ID                              | Better Auth + account profile                | `Edit` -> form; `Copy` -> clipboard thật           |
| Health Profile     | Height, Weight, DOB, Fitness, Activity, Limitations, Diet, Allergies | Profile Core + Health Tracking               | Tap từng row -> editor đúng field                  |
| Subscription       | `AIVO Pro`, `$19.99`, renewal date                                   | Server-verified entitlement/product catalog  | Manage/upgrade/restore; không fake active          |
| App Preferences    | Language, Theme, Units, Notifications, Voice, Camera                 | Persisted preferences + OS permissions       | Save, apply, rollback on failure                   |
| Privacy & Security | Export, Permissions, Delete, Logout                                  | Auth + data lifecycle + OS                   | Thực hiện flow có xác nhận, không chỉ navigate giả |
| BottomNavBar       | Hash anchors                                                         | Existing Expo Router/React Navigation        | 5 tab routes thật                                  |

### 2.1 TopAppBar

- Date theo timezone/locale, không hardcode Oct 24.
- Avatar từ authenticated account; fallback initials/AIVO icon, không dùng ảnh người mẫu như ảnh thật của user.
- Chấm trạng thái avatar và notification badge chỉ hiện nếu có ý nghĩa/nguồn thật. Không có notifications module -> ẩn badge hoặc disable có lý do.
- Account card và header dùng cùng `AccountProfile` query/cache.

### 2.2 Account Profile

**Fields:** `displayName`, `email`, `phone?`, `avatarUrl?`, `accountId`.

**Edit flow:**

1. Tap Edit -> modal/screen với form được prefill từ account API.
2. Cho sửa displayName/avatar/phone nếu backend hỗ trợ; account ID read-only.
3. Email là passwordless OTP login identifier: **không** cho sửa email trực tiếp bằng PATCH profile thông thường. Nếu hỗ trợ đổi email, phải có verified change flow (reauthentication, verify new address, session implications); nếu chưa có, show read-only.
4. Validate name length/characters, phone format (E.164 nếu chuẩn hóa), image size/type, duplicate/verification constraints.
5. Save -> server validation + update; loading/disabled while pending; success refetch account/header; conflict/error giữ form.
6. Avatar upload phải dùng authorized storage, không nhúng base64 vô hạn vào D1; có quyền xóa avatar.

**Copy Account ID:** native clipboard API, chỉ hiển thị `Copied` sau khi clipboard write thành công. Nếu fail -> error toast; không copy private session token. Không giả định ID demo `AIVO-9482-XM71` là ID thật.

### 2.3 Health Profile (8 rows)

**Height (`182 cm`):** canonical `heightCm`; validate finite positive, reasonable configurable range; update derived BMI khi có weight. Unit UI theo preferences, storage vẫn cm.

**Weight (`78.4 kg`):** mở Health Tracking Add Weight/History. Lưu `WeightMeasurement(weightKg, measuredAt, source)` mới, **không overwrite profile weight**; latest được query lại. Nếu nhập ngày đo trong quá khứ, Home latest chỉ đổi khi record mới thực sự mới nhất theo measuredAt.

**Date of birth (`May 14, 1995`):** date-only field, không dùng UTC datetime làm lệch ngày; validate không ở tương lai; độ tuổi derive theo local date. Không đổi DOB tùy tiện nếu ảnh hưởng eligibility/health calculations mà chưa có review.

**Fitness level (`Advanced`):** enum ví dụ `beginner/intermediate/advanced`, giải thích tiêu chí; không suy ra từ số workout tự động. Update -> Planner `needs_review`.

**Activity level (`5–6x/week`):** phân biệt `plannedTrainingDaysPerWeek` với measured activity; enum/structured input, không coi số buổi dự kiến là workout đã hoàn thành.

**Training limitations (`Left knee`):** structured limitations (body area, description, severity/notes optional) + `preferAvoidExercises?`. Không chẩn đoán hoặc tự kết luận an toàn; AI Planner/Coach phải tôn trọng constraint. Đây là dữ liệu sức khỏe nhạy cảm, hạn chế logging/analytics.

**Dietary preferences (`High Protein`):** multi-select preferences, ví dụ vegetarian/high-protein; không thay thế dị ứng. Update -> future plan needs review.

**Allergies (`Peanuts, Shellfish`):** structured allergen IDs + optional custom notes; explicit `none` khác `unknown`; không tự đoán từ thực đơn. Server validate AI meal recommendations against allergies trước khi active plan, nhưng không bảo đảm an toàn thực phẩm tuyệt đối.

**Common editor flow:** tap row -> load current value -> edit -> validate -> save owner API -> refetch profile + dependent summaries; nếu active plan bị ảnh hưởng, show non-blocking `Your plan needs review` CTA. Không âm thầm regenerate plan hoặc xóa completed logs.

**`Biometric Sync On` trong HTML:** chỉ hiện nếu thật sự có device health integration, quyền truy cập và sync status. Không đồng nhất với Face ID/Touch ID hoặc passwordless auth. Nếu chưa tích hợp HealthKit/Health Connect, ẩn/đổi thành `Manual profile`.

### 2.4 Subscription

**Demo HTML:** `AIVO Pro`, `$19.99/month`, `Active Plan`, renewal `Nov 12, 2025`, 3 benefits.

**Logic:**

- Read entitlement từ server sau khi xác minh purchase/subscription state; UI không tự quyết định premium dựa trên local toggle.
- **D12 chosen A:** billing hoãn khỏi release đầu; giữ thiết kế nhưng Upgrade/Manage/Restore unavailable kèm lý do. Không giả Free/Pro, giá hoặc entitlement. Future provider/catalog/price/currency/period cần approval riêng; không hardcode `$19.99` hoặc renewal date.
- Benefits chỉ hiển thị nếu feature thực sự nằm trong entitlement và khả dụng; không quảng cáo `unlimited` khi backend có quota.
- Manage Subscription mở platform billing management phù hợp; Restore Purchases khi có in-app purchases; verify receipt/server notifications và xử lý renewal, cancellation, expiration, grace period.
- Không tự triển khai thanh toán ngoài store hoặc redirect tùy ý khi chưa kiểm tra quy tắc nền tảng hiện hành.
- Subscription có thể làm sau; Settings core phải chạy độc lập nếu billing chưa sẵn sàng.

### 2.5 App Preferences

**Language (`English US`):** locale ID chuẩn (`en-US`, `vi-VN`...), update app i18n nếu supported; persisted user preference, fallback device locale; không đổi dữ liệu nguồn.

**Theme (`Dark/Light`):** controlled state từ persisted preference, apply theme toàn app; rollback/toast nếu save fail. Hỗ trợ system theme nếu architecture hiện có; không chỉ đổi button class.

**Weight & Height Units (`kg/cm`, `lb/ft`):** chỉ đổi display/input conversion, canonical storage kg/cm. `lb = kg × 2.2046226218`; `in = cm / 2.54`, feet+inches conversion; không round-trip dữ liệu DB qua giá trị hiển thị đã làm tròn.

**Notifications toggle — D13 chosen A:** local reminders trước, chưa triển khai push. Preference là app opt-in, khác OS authorization; nếu denied, show rationale/Open Settings, không báo delivery/On giả. Schedule, quiet hours và timezone behavior phải được duyệt trước khi bật reminders; chưa đủ gate thì unavailable kèm lý do. Không tự xin quyền khi mở Settings hoặc thêm notification types ngoài approved scope.

**Voice feedback toggle:** persisted preference; AI Coach dùng để bật/tắt voice cues, không ảnh hưởng visual feedback. Nếu TTS không có, vẫn lưu preference nhưng UI nên chỉ rõ feature chưa sẵn sàng.

**Camera preferences (`60 fps · HD`):** đây là demo, không cam kết thiết bị hỗ trợ. Chọn camera default, resolution/FPS từ capabilities thực tế, có fallback; áp dụng ở AI Coach khi mở camera. Không mở camera khi chỉ vào Settings. Permission quản lý riêng ở Privacy.

**Toggle rule:** optimistic update chỉ khi rollback được; disabled khi saving; request failure -> revert + toast. Không để `aria-checked` thay đổi mà backend không lưu.

### 2.6 Privacy & Security

**Export Data:** chỉ enable khi backend hỗ trợ export user-owned account/health/workout/nutrition/plans. Auth + reauthentication khi cần, tạo archive an toàn, link có hạn, trạng thái pending/ready/error; không xuất token/secrets. Nếu chưa làm, disable `Coming soon`, không fake download.

**Manage Permissions:** hiển thị camera/photos/microphone/notifications/health sync (nếu có), status thật từ OS; request theo ngữ cảnh, link Open Settings khi denied. Không thể tự bật quyền đã bị OS từ chối bằng một UI toggle.

**Delete Account:** destructive, không chỉ xóa local session. Reauthentication + confirm, hiển thị phạm vi/xử lý subscription/retention, server job xóa hoặc anonymize theo policy, revoke sessions và thông báo trạng thái. Không enable nếu backend chưa hỗ trợ; không xóa D1 trực tiếp từ client.

**Logout:** confirm nếu có unsaved work, gọi Better Auth sign-out/revoke session theo implementation hiện tại, xóa local SecureStore session/cache nhạy cảm, reset navigation tới login. Nếu server offline, xử lý local sign-out an toàn và thông báo trạng thái revocation chưa xác nhận; không cho user cũ thấy cached health data sau logout.

## 3. Data contracts đề xuất

```ts
interface AccountProfile {
  id: string;
  displayName: string;
  email: string;
  emailVerified: boolean;
  phoneE164?: string | null;
  avatarUrl?: string | null;
  updatedAt: string;
}
interface HealthProfileInput {
  heightCm: number | null;
  dateOfBirth: string | null; // YYYY-MM-DD
  fitnessLevel: "beginner" | "intermediate" | "advanced" | null;
  plannedTrainingDaysPerWeek: number | null;
  trainingLimitations: Array<{ id: string; area?: string; note?: string }>;
  dietaryPreferences: string[];
  allergies: string[] | null; // null = unknown; [] = explicitly none
  version: number;
}
interface UserPreferences {
  locale: string;
  theme: "dark" | "light" | "system";
  unitSystem: "metric" | "imperial";
  notificationsEnabled: boolean;
  voiceFeedbackEnabled: boolean;
  camera?: {
    facing?: "front" | "back";
    preferredFps?: number;
    quality?: string;
  };
  version: number;
}
interface SubscriptionSnapshot {
  status:
    "free" | "active" | "trial" | "grace_period" | "expired" | "unavailable";
  planId: string | null;
  entitlements: string[];
  currency?: string;
  priceMinorUnits?: number;
  billingPeriod?: string;
  renewalAt?: string;
  verifiedAt?: string;
}
```

**Note:** UI account ID có thể là public-facing ID khác Better Auth internal ID. Nếu cần, backend phát hành stable public ID; không tự chế mã từ dữ liệu nhạy cảm.

## 4. API contracts gợi ý (reuse existing routes)

| Method    | Endpoint                                  | Responsibility                          |
| --------- | ----------------------------------------- | --------------------------------------- |
| GET       | `/account/profile`                        | Authenticated account summary           |
| PATCH     | `/account/profile`                        | Update permitted identity fields        |
| GET       | `/health/profile`                         | Health profile inputs                   |
| PATCH     | `/health/profile`                         | Update health fields, version check     |
| GET       | `/health/measurements/latest?type=weight` | Latest weight                           |
| POST      | `/health/measurements`                    | Add weight record via Health Tracking   |
| GET/PATCH | `/preferences`                            | Load/save preferences                   |
| GET       | `/subscriptions/current`                  | Verified entitlement snapshot           |
| POST      | `/account/export`                         | Request export if supported             |
| POST      | `/account/delete`                         | Verified deletion workflow if supported |
| POST      | Existing Better Auth sign-out endpoint    | Logout/session revoke                   |

**Security:** server derives user from session; verify ownership; validate all inputs; version/concurrency on profile/preferences; sensitive health fields excluded from ordinary logs; rate limit account operations; no secrets in client.

## 5. UI states & cross-feature updates

| State                     | UI                                                        |
| ------------------------- | --------------------------------------------------------- |
| Initial loading           | Skeleton rows/cards, no sample values                     |
| No profile                | `Complete health profile` CTA                             |
| Missing weight            | `Not recorded`, link Health Tracking                      |
| Save pending              | Disable repeat save/toggle, show spinner                  |
| Save failed               | Preserve edits, retry, rollback optimistic toggle         |
| Offline                   | Cached settings marked stale; no fake server confirmation |
| Billing unavailable       | Unavailable card with reason; no fabricated Free/Pro, price or entitlement |
| Permission denied         | Explanation + Open OS Settings                            |
| Export/Delete unsupported | Disabled with clear status, no fake success               |
| Logout success            | Clear sensitive caches, return login                      |

**Cache invalidation:**

- Account edit -> account/header queries.
- Height/weight edit -> health summary, BMI, Home; weight via Health Tracking owner.
- Fitness/activity/limitations/allergies/preferences -> profile queries; mark active AI plan `needs_review` if affected, not overwrite.
- Theme/locale/units -> app-wide rendering; source DB remains canonical.
- Subscription verified update -> entitlement query + feature gates.
- Logout -> clear user-scoped query cache and local secure session.

## 6. Demo-only issues found in supplied HTML

1. Avatar, `Alex Mercer`, email, phone, account ID, height/weight/DOB/fitness/allergies are hardcoded.
2. Account `Edit` and all Health Profile rows have no handlers.
3. `Copy` shows `Copied` even if clipboard API fails.
4. `Biometric Sync On` is asserted without device health sync evidence.
5. `AIVO Pro`, `$19.99`, renewal date and unlimited benefits are fabricated demo data until billing is configured.
6. Theme and units buttons only change CSS classes, not app-wide settings or persistence.
7. Notification/voice toggles only change `aria-checked` and visuals, not OS permission or server preferences.
8. Camera `60 fps · HD` is not capability-checked.
9. Export, Permissions, Delete, Logout buttons have no logic.
10. Bottom nav hash links are not Expo routes; notification badge may be fake.
11. Weight displayed here (`78.4 kg`) conflicts with Home demo (`75.0 kg`); both must read the same latest measurement source.

## 7. Tests / Definition of Done

### Account & health

- [ ] Auth account renders real name/email/avatar; edit permitted fields persists after relaunch.
- [ ] Email change is verified or read-only; account ID immutable; clipboard error handled.
- [ ] Height/weight/DOB/fitness/activity/limitations/diet/allergies validation works.
- [ ] Weight edit creates measurement, Home and Settings read same latest record.
- [ ] Goal/health input changes mark active plan for review without rewriting completed logs.
- [ ] Cross-user access to profile/health data is rejected.

### Preferences

- [ ] Theme, locale, units, voice, notifications persist and reflect actual state.
- [ ] kg/lb and cm/ft conversion tests; no storage precision loss.
- [ ] OS notification/camera permission denied is not shown as enabled.
- [ ] Save errors rollback UI and preserve edits.

### Subscription/privacy

- [ ] Subscription card shows verified plan/price/renewal only; no fake Pro status.
- [ ] Entitlement checks happen server-side; restore/manage tested when implemented.
- [ ] Export/Delete disabled if backend absent, otherwise verified end-to-end.
- [ ] Logout clears session, SecureStore and sensitive caches; restored session behavior tested on device.
- [ ] Loading/offline/error/empty states, typecheck/lint/API tests/native builds pass.

## 8. Implementation order for Settings (independent vertical slice)

1. Audit existing Expo Settings UI, Better Auth, account APIs, D1 schema, profile/preferences owners.
2. Account read/edit + copy ID + logout (auth/session persistence verified).
3. Health Profile editor, latest weight integration with Health Tracking, input validation, versioning.
4. Preferences persistence, app-wide theme/locale/units, voice toggle, OS notification/camera permission state.
5. Subscription read-only verified entitlement; billing manage/restore only when real provider ready.
6. Privacy: permission management, export/delete only when complete backend exists; otherwise explicitly unavailable.
7. Cross-screen invalidation and tests; verify iPhone/Android behavior.

## 9. Copy-ready Claude Code prompt

```text
Implement real business logic for the EXISTING AIVO Settings mobile screen.
Use AIVO-Settings-Feature-Logic.md and the provided Stitch HTML.

First inspect repo rules, Expo Settings components/navigation,
Better Auth, SecureStore, Cloudflare Worker/D1, shared contracts,
Health Tracking and existing profile/preferences services.
Do not redesign the UI or replace existing architecture.

Wire all existing sections to real data and actions:
- Account profile read/edit, verified email rules, copy account ID, logout.
- Health profile field editors and latest weight from Health Tracking.
- Persisted theme, language, units, notifications, voice, camera preferences.
- OS permission management and app-wide preference propagation.
- Server-verified subscription/entitlements, no hardcoded Pro claims.
- Export/delete only if full secure backend flow exists; otherwise disable.

Preserve user-scoped ownership, versioning, validation, loading/empty/error,
offline states, retry and cache invalidation. Never duplicate weight or
workout/nutrition data in Settings. Mark plans needs_review after material
profile changes, never silently overwrite active plans.

Remove demo-only account, health and billing values from production.
Run focused unit/integration tests, typecheck, lint and relevant builds.
Report changed files, APIs/migrations, verified flows and blockers.
Do not commit, push or deploy without approval.
```

---

**Tóm tắt thay đổi:** Giữ UI Stitch; thay account/health/billing demo bằng dữ liệu thật; phân biệt identity, health inputs và weight history; biến toggles thành persisted preferences; thêm auth/security, permission, billing và privacy workflows đúng ownership để Settings hoạt động độc lập mà Home/Daily Plan vẫn đọc dữ liệu thống nhất.


---
## Implementation addendum v1.1: mandatory agent execution contract

**Authority and status.** This file is a proposed functional specification, not proof of deployed features. Before coding, inspect `CLAUDE.md`, repository tree, package manifests, existing routes, D1 migrations, auth, tests and current UI. Existing verified code and product decisions take precedence over speculative file paths/endpoints here. Record conflicts in `shared/03-decisions-and-gaps.md`; do not silently invent policy. Keep the approved Stitch visual design and existing navigation.

**Cross-platform invariant.** Expo Mobile and React/Vite Web use the same authenticated Cloudflare Worker domain API and D1 source of truth where verified by repo audit. Reuse existing typed contracts/API client if present. Never build a parallel Web database or separate business calculations for canonical aggregates. Server derives user identity from Better Auth; authorize every record, nested link and export. Use UTC instants, IANA timezone for local date buckets, canonical kg/cm/ml/g/kcal, nullable unknowns, version checks and idempotency for retryable mutations.

**Required agent output before edits.** Create an inventory mapping each visible control to existing component, route, owner service, API, schema and test; classify `implemented | partial | missing | blocked`. Compare Stitch export if authenticated and available. If unavailable, preserve existing UI and report that visual fidelity is unverified. Never treat HTML mock interactions as production behavior.

**Completion gate.** Implement a complete vertical slice with persisted state, validated input, auth/ownership, idempotency/conflicts, loading/empty/offline/error/retry UI, cache invalidation, unit/integration tests, typecheck/lint and relevant build. No fake success or demo health metrics. Report exact commands/results and unverified native/provider functionality. Do not commit, push, deploy, destructively migrate or delete user data without explicit approval.

**Quy ước hợp nhất:** [governance](../shared/08-documentation-governance.md) áp dụng cho toàn bộ file, kể cả DTO và prompt cũ; không cấp quyền code. [Master plan](../plans/AIVO-MASTER-IMPLEMENTATION-PLAN.md) là kế hoạch duy nhất. Source chưa có Settings domain screen. Không gọi Free nếu chưa có entitlement chứng minh; offline logout/storage D15, account wrappers D21, privacy D14 vẫn chờ duyệt; không báo local revocation đã có.

### Feature-specific closure: Settings / Account
- D18 timezone A chosen: missing/invalid reporting timezone requires user confirmation of a valid IANA timezone before health-onboarding completion. No silent UTC fallback or auth-account lock/delete. DOB/18+ policy stays unchanged; copy follows approved semantics.
- D21 conservative scope (ủy quyền): giữ current-session logout; connected providers và session management mới vẫn unavailable. D24 A semantics: OTP-only explanation, recent OTP lifecycle reauth theo D14; final copy/challenge values/security review còn mở, không thêm password hoặc activate lifecycle.
- Account identity is owned by Better Auth; no direct email identifier PATCH without verified change flow. Weight is always latest Health Tracking measurement, not profile duplicate. Allergies distinguish unknown (`null`) from explicitly none (`[]`).
- Separate app notification preference from OS authorization and camera preference from actual device capability. Settings must not claim 60 FPS or biometric sync without verified native integration.
- D12 chosen A: billing is deferred beyond the initial release; absent integration shows unavailable with a reason, not invented Free/Pro, pricing or entitlements. Upgrade/Manage/Restore remain unavailable. Export/delete are disabled until audited server jobs, reauthentication, retention and cross-domain deletion are implemented.
- Test logout across Web/Mobile: revoke when possible, clear user-scoped caches and sensitive local state, prevent previous-user data flashing after account switch. Profile changes affecting plans mark `needs_review`, never regenerate silently.
