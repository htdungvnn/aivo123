# Shared API/data contracts — bản đề xuất thống nhất

**2026-12-25 · Chờ phê duyệt.** Chỉ mục “Hiện có” là contract source đã triển khai. DTO/route mới dưới đây là thiết kế, chưa có TypeScript/schema/migration thực. Không coding từ tài liệu này trước approval gate trong master plan.

## Implementation increment — T01b common subset

`packages/contracts` dùng direct Zod 4.6.6, có common read/version/error/expectedVersion schemas và strict Preferences/Health Profile/Health Onboarding response contracts. Preferences và Health Profile GET/PATCH cùng Health Onboarding GET/POST đã có local D1 integration tests, optimistic concurrency và typed application errors; OpenAPI chỉ công bố routes đã implemented, `$ref` integrity được test. Web `/app/settings` và Mobile Settings dùng owner Preferences qua transport/account-scoped memory, không health defaults hay persistent health cache. Health onboarding tách khỏi auth onboarding, dùng DOB date-only và reporting timezone server-managed; 29/02 dùng anniversary 28/02 trong năm không nhuận theo Approval batch. Conflict giữ input; uncertain ACK yêu cầu explicit refetch/review, không automatic replay. Web Chromium runtime và local Worker schemas đã chạy; API/Web builds, three-target TypeScript và local Metro iOS/Android exports đã có evidence trong master execution batches 4–5. Metro export không phải device/runtime acceptance; thiết bị thật offline. Full domain DTOs, durable idempotency/retention và blocked health/lifecycle owners chưa implemented. Không đổi Identity/provider response.

## 1. Hiện có: giữ nguyên contract và transport

| Method | Path thực tế | Owner/shape |
|---|---|---|
| GET | `/api/health` | service health, không health tracking |
| GET | `/api/docs`, `/api/openapi.json` | public API documentation |
| POST | `/api/auth/email-otp/send-verification-otp` | Better Auth `{email,type:"sign-in"}` |
| POST | `/api/auth/sign-in/email-otp` | Better Auth `{email,otp}` |
| GET | `/api/auth/get-session` | provider response, không bọc lại |
| GET | `/api/auth/me` | `Identity` từ `packages/auth-core/src/index.ts` |
| POST | `/api/auth/sign-out` | provider revocation |
| POST | `/api/onboarding/complete` | welcome checkpoint `{onboarding:{completed:true}}` |
| GET/PATCH | `/api/preferences` | Explicit locale/theme/unitSystem/timezone, verified owner session, versioned strict update; no_data before first save |

Identity: `{user:{id,email,displayName,emailVerified},onboarding:{completed:boolean}}`. Không bổ sung health fields ngầm vào shape này. Web dùng cookie credentials; Mobile `accountFetch` gắn cookie qua Expo adapter và `expo-origin: mobile://`. `userId` chỉ lấy từ verified server session. Không tự thêm JWT/bearer backend.

## 2. Namespace và transport đề xuất

- Mọi route ứng dụng mới có prefix `/api`. Ví dụ cũ `/health/profile` là shorthand cho **đề xuất** `/api/health/profile`, không phải route live.
- **T01a implemented local, 2026-12-26:** middleware CORS cho `GET,POST,PATCH,PUT,DELETE,OPTIONS` và `Content-Type,expo-origin,Idempotency-Key`; trusted-origin cho mutation và auth allowlist giữ nguyên, không wildcard. Đây chỉ HTTP capability, không tạo domain routes hoặc idempotency persistence; version contract vẫn chờ phần shared.
- Lỗi app: `{error:{code,message,requestId?,details?}}`; details chỉ field validation an toàn, không raw health/DB/provider. 400 malformed, 401 no session, 403 forbidden origin/operation, 404 absent hoặc non-disclosing ownership, 409 revision/idempotency conflict, 413/415 media, 422 business validation, 429 throttled, 5xx service error. Không đổi error shape của provider.
- **T01a implemented local:** `app.onError` trả generic 500 `INTERNAL_ERROR` cho unexpected error; `AuthConfigurationError` vẫn 503 `AUTH_UNAVAILABLE`, không leak error detail. Provider responses giữ nguyên. Typed domain errors nay đã có allowlisted status/code/message cùng integration tests; request-ID logging chưa triển khai, không coi T01 hoàn tất.

## 3. Common types đề xuất

```ts
type ReadStatus = 'available' | 'no_data' | 'unavailable';
type Completeness = 'complete' | 'partial' | 'unknown';
type ReadSection<T> = {
  status: ReadStatus;
  data: T | null;
  completeness: Completeness;
  updatedAt: string | null;
  sourceRevision: string | null;
};
type Versioned = { id: string; version: number; updatedAt: string };
type DayQuery = { date: string; timezone: string }; // YYYY-MM-DD, IANA
```

`error/loading/stale/offline` là trạng thái client; aggregation có thể trả section unavailable và safe reason khi một owner lỗi, không fabricate available. Không thêm backend status `needs_review` vào các enum lifecycle không liên quan: dùng `reviewRequired` riêng trên active plan, với reason/source revision.

- UTC ISO 8601 cho API instants; DOB/local date giữ date-only. DB auth timestamps giữ milliseconds như migration hiện có. **D08:** Domain records phải phân biệt `occurredAt` (actual event time) và `recordedAt` (thời điểm ghi nhận); lưu immutable UTC instants và timezone metadata lúc ghi. Reporting timezone chỉ regroup khi đọc; plan timezone cố định; sleep wake-date; workout start-date. Không tự suy diễn late-entry policy ngoài quy tắc đã chốt; conversion tại boundary phải deterministic.
- Canonical kg/cm/ml/g/kcal; số phải finite, range được chốt theo D18, không tùy agent bịa giới hạn y tế. Unknown nutrient `null`; 0 là giá trị đã biết.
- List: cursor opaque, stable `(eventTime,id)`, default 50/max 100 **đề xuất kỹ thuật**, range analytics max 366 ngày **đề xuất**; trả `nextCursor`, không offset không giới hạn. UI range 7/14/30/90 và custom theo từng export, không ép tất cả cùng bộ lọc.

## 4. Mutation/reconciliation protocol đề xuất

- POST create/confirm/accept/complete dùng `Idempotency-Key`, scoped `(user,operation,key)`, lưu payload fingerprint + status/result atomically. Fingerprint bằng thư viện chuẩn, không thuật toán tự thiết kế. Cùng key/cùng canonical payload → cùng result; khác payload → 409 `IDEMPOTENCY_CONFLICT`. TTL/cleanup phải chốt, không tự hứa retry qua thời gian vô hạn.
- Update/delete dùng **body `expectedVersion`**, thống nhất thay `If-Match`/`revision` lẫn lộn ở spec cũ. API trả `version`, client mapping cũ `revision` chưa có persisted consumers nên không migration runtime cần làm lúc này.
- `UPDATE ... WHERE user_id=? AND version=?`, tăng version một lần; 409 `VERSION_CONFLICT` kèm currentVersion/refetch hint, không tự ghi đè. Với DELETE có body nếu transport/proxy hỗ trợ và contract-test; có thể dùng explicit deletion command nếu không, không triển khai hai cách cạnh tranh.
- Không khẳng định generic interactive transaction D1. Test conditional statement + transactional batch strategy trên local D1; nếu không bảo đảm atomic owner-write/reconciliation, thêm durable outbox trong **cùng D1** và expose pending reconciliation, không giả distributed transaction.
- **D07:** linked actual edit/delete phải recompute status/progress, lưu provenance + audit trail và không cascade delete actual khi plan đổi; skipped không auto-reopen theo D06. Uncertainty trả pending reconciliation/unavailable, không completed giả. Retention vẫn thuộc D14 và chưa được quyết định. Mọi link kiểm tra cả user/type/plan version. **D05 cardinality chọn A:** mỗi action có tối đa một primary result link cho mỗi `resultType`; các owner records bổ sung không làm tăng completion. **D06:** reopen là explicit mutation có audit trail và `Idempotency-Key`; completion chỉ được đánh giá lại sau reopen + reconciliation hợp lệ. Idempotency là tính đúng chức năng, không thay authorization.

## 5. Canonical entities và routes đề xuất

| Domain | Required fields/relationships | Routes đề xuất |
|---|---|---|
| Health Profile | user FK, version, heightCm, dateOfBirth, fitness/equipment, dietaryPreferences, allergies `null` vs `[]` | GET/PATCH `/api/health/profile` |
| Preferences | user FK, version, locale/theme/units/timezone; dateFormat theo Web | GET/PATCH `/api/preferences` |
| Health onboarding | user FK, schemaVersion, completedAt; D18 eligibility 18+ theo DOB; thiếu/sai DOB hoặc under-18 không được hoàn tất health onboarding; trả lý do an toàn để UI giải thích/cho sửa DOB sai, không khóa/xóa auth account; tuổi đánh giá theo ngày hiện tại trong reporting timezone của user, DOB date-only; timezone thiếu/không hợp lệ phải yêu cầu user xác nhận IANA timezone hợp lệ trước complete, không fallback UTC; response codes/final copy là engineering detail theo typed errors, không tự đổi policy | GET `/api/health/onboarding`, POST `/api/health/onboarding/complete` |
| Goals | goal→goal_versions; type/unit/baseline/target/effectiveFrom/source; Goals Core owns effective-dated targets (D19 chosen A); Reset disabled until approved defaults | GET/POST `/api/goals`, GET/PATCH `/api/goals/:id`, GET history/progress |
| Tracking | owner user, measuredAt/source/version; water/sleep/activity riêng | `/api/health/measurements`, `/water`, `/sleep`, `/activity` dưới `/api/health` |
| Workout | exercise→session→set, interval/correction children; optional verified action link | `/api/exercises`, `/api/workouts/sessions`, `/:id/sets/:setId`, `/:id/complete`, `/:id/cancel`, summary/trends |
| Nutrition | meal_log→items; consumedAt, nullable nutrients, reviewed source, version | `/api/meals/logs`, `/:id`, `/api/nutrition/daily`, `/trends` |
| Planner | plan(day,timezone)→versions→actions; accepted version lock | `/api/plans/daily`, POST `/api/plans`, `/:id/versions`, `/versions/:versionId/accept`, `/reject`, `/api/plans/actions/:actionId` |
| Plan meals | view từ typed actions, không Nutrition copy | GET `/api/plans/meals` |
| Aggregation | read-only owner summaries, per-section completeness | `/api/dashboard/summary`, `/activity`, `/api/workouts/summary`, `/api/health/summary`, `/trends` |
| AI | validated drafts + snapshot/version, separate confirmed records; D09 manual fallback, consent and bounded limits | POST `/api/plans/generate`, `/:id/regenerate`, `/api/meals/analyze`, GET `/api/insights` |
| Lifecycle | D14 chosen A principles: explicit confirmation + recent OTP reauth, actor-owned/category-scoped export excluding auth secrets, authorized expiring download, audited delete job; enable blocked until retention/cancel window/cleanup approval | `/api/account/export`, `/api/account/delete`, `/api/privacy/summary`, `/requests` |
| Reports | reproducible source snapshot + range + completeness | `/api/reports`, `/api/reports/:id/export` |
| Platform | verified capabilities, no fake paid grants | `/api/subscriptions/current`; notification routes chờ scope |

Account profile edit **không có endpoint hiện tại**: re-use provider API bên trong Hono wrapper chỉ khi allowlist/security reviewed. Đề xuất GET/PATCH `/api/account/profile` giữ email read-only; không tái tạo identity. Session list/revoke-other cần verified provider support + wrapper allowlist, không expose toàn bộ Better Auth endpoints.

## 6. Enums/shape cần khóa trước migration

- `WorkoutSession.status` (D04 chosen A): `created|active|paused|completed|cancelled`; interrupted/saved-incomplete là pause reason, không status thứ hai. Một user chỉ có một active session; set checkpoints phải recoverable. Set `active|completed|skipped`. `candidateRep` không persisted total; corrections audit source riêng. `activeDurationSeconds` là computed from interval policy, không tin tổng client để grant completion.
- `PlanVersion.status`: `draft|pending_review|active|completed|superseded|rejected|cancelled`; D06 không tự chuyển active plan thành completed khi hết ngày; close/completion threshold details còn D05/D07. `reviewRequired` không làm mất active plan.
- `Action.status`: `pending|in_progress|completed|skipped|cancelled`. `scheduled` chỉ display. `plannedTarget` discriminated theo `meal|workout|water|sleep|recovery|custom`, không arbitrary JSON. Mọi result link có `resultType` + owner record ID và service ownership checks; không FK giả trỏ nhiều bảng.
- `Nutrition` (D11 chosen A mở rộng): confirmed logs độc lập AI draft; `items[].nutrients` nullable từng field, giữ provenance phân biệt user-entered values, AI-estimated values, verified catalog values; mixed-source edits không mất nguồn gốc. Unknown giữ `null`, không fabricate; user confirmation không nâng AI estimate thành catalog-verified. AI chỉ đề xuất tên món/thành phần/khẩu phần/calories/macros có căn cứ, review/confirm trước owner write. Tổng field known và completeness field riêng; không gán partial sum là fully known total. Catalog không bắt buộc release đầu; future integration cần approved data source/license/reliability/update policy. DTO/schema chi tiết vẫn là proposal, không tạo API hoặc chọn provider/model trước approval; D09 áp dụng đầy đủ.
- `GoalVersion`: ngày hiệu lực + timezone, baseline immutable; định nghĩa enum/type formula theo D19 trước khi wire Save/Reset.

## Phạm vi contract theo ủy quyền — 2026-12-26

- D20: check-in actual thuộc Health Tracking, không Planner reminder. Contract phải phân biệt explicit record với unknown/no record; chưa chọn schema fields/habit schedule hoặc denominator/formula. Không tự thêm enum/route parallel, không trả fabricated consistency percentage.
- D22: Web goal/profile và measurement/meal editor dùng chính owner contracts; new account/email/security operations không được ngầm cấp bởi phạm vi này.
- D21: session list/revoke-other và connected-provider operations chưa enabled; giữ unavailable, không expose provider routes ngoài allowlist. Current-session logout hiện hữu giữ nguyên.
- D24 A: recent OTP reauth là hướng semantics theo D14, không password reauth; expiry/attempts/challenge-binding mechanics và copy còn security review. Approval này không tạo endpoint hoặc tự cho generic sign-in quyền delete/export.
- D23: runtime DTO/schema tại contracts, pure calculations tại domain-core, transport-injected client tại api-client; một runtime-schema library theo hướng Zod 4 đã chọn; exact version/exports/target compatibility còn cần kiểm chứng, chưa tạo package. Source existing vẫn là bằng chứng route đã triển khai.

## Nhóm Recommended đã chọn theo ủy quyền cập nhật

- D18: missing/invalid reporting timezone yêu cầu user xác nhận IANA timezone hợp lệ trước complete; không fallback UTC, không auth lock/delete.
- D08: manual sleep create/edit overlap với record khác cùng user phải bị từ chối, giữ draft; không tự union/merge/delete actual. Test update không conflict với chính record đang sửa và conflict không thay persisted data. Technical boundary đã chọn: half-open `[start,end)`, overlap khi `startA < endB && startB < endA`; edit loại self, touching intervals không overlap. Contract tests phải pin adjacent/overlapping/edit-self cases; không thêm health duration bounds hoặc provider sync scope.
- D15: health cache/drafts memory-only trước approved storage/encryption; không queue, không hứa restart recovery. Contract transport không được tự ghi health vào persistent browser/device cache.

## Completion/validation contract — nhóm (1)–(3) đã duyệt

- [Validation matrix](09-validation-matrix.md) là inventory tách technical validation / business bounds / health safety limits; chưa phê duyệt numeric limits hoặc medical thresholds.
- Workout contract phải phân biệt fact session ended và planned requirements achieved. Zero-rep/partial-set không tự complete Planner; giữ checkpoints, audit và reconciliation. Exact finish/threshold fields/status mappings còn phải khóa, không tự thêm enum.
- Water/sleep trả đủ dữ liệu phân biệt valid persisted actual, approved target achievement và Planner completion; không gộp ba khái niệm thành một boolean. Intent phải explicit và typed (log hoặc target); exact DTO field names/schema chưa được duyệt. Log intent cần valid persisted actual; target intent cần đạt approved planned target; unclear intent/threshold giữ OPEN, không suy từ UI label hoặc fabricate completion.
- Một primary result/action/resultType theo D05; không double-count hoặc tự aggregate nhiều primary links. Save actual thành công không đồng nghĩa target/action completed. D06/D07 và ownership/version/idempotency vẫn áp dụng.
- Tests: valid log below target, target achieved, unclear intent, zero-rep/partial-set workout, skipped without reopen, retry và edit/delete reconciliation; giữ actual khi Planner evaluation chưa đủ policy.

## R01–R10 contract direction đã duyệt

[Bảng review parameters](10-review-parameters.md) là input cần khóa trước DTO/schema execution, không schema đã triển khai. R02 resume/explicit end-cancel trước session mới; R03 actual end fact khác achievement; R05 primary actual chỉ complete một action, cần atomic exclusivity tests (không tự chọn DB constraint chưa review); R06 explicit close metadata không tự completed hoặc tự thêm enum.

R04 intent phải explicit theo approved mapping. R07 historical actual direction chưa cấp unlimited/window/cutoff. R08 local-time boundary yêu cầu disambiguation/repair của user; không default offset. R09 goal start-of-local-date theo snapshot timezone, source/cutover exceptions cần khóa; leap-day convention OPEN. R10 percentage fields không được fabricate khi formula chưa approved. Tách approved policy, unapproved parameters và unverified runtime evidence; không đổi existing auth contract.

## Candidate review inputs — NOT APPROVED

[Review parameters](10-review-parameters.md) chứa candidate action mapping và metric definitions; không được generate default intent, approved formula hoặc DTO defaults từ các bảng đó. Các outcome ended/logged/achieved/Planner complete giữ riêng, chưa khóa property names hoặc enum. Partial/missing/evaluable coverage phải phân biệt, không dùng absent logs làm failure hoặc fabricate percentage. Daily water/sleep read aggregation không cấp quyền multi-primary completion links.

Goal snapshot = reporting timezone tại save và leap-day = 1/3 ở năm không nhuận là **proposal cần user approval**, không contract active. Immutable UTC instants và existing D04–D08 policies giữ nguyên; no late-entry cutoff invented. Source URLs trong review inventory chỉ là reference candidates, không license/catalog approval hay numeric medical bound evidence.

## 7. Contract tests bắt buộc

Hai users: object/nested ID/list/export isolation; retry key cùng/khác payload; stale version update/delete; midnight Asia/Ho_Chi_Minh và DST; sleep/workout cross-midnight; target effective dates; partial nutrients; no logs vs true zero; cancelled actions denominator; logout/late response cache isolation; equality Web/Mobile cùng user/date/timezone/source versions. OpenAPI chỉ công bố route đã triển khai, không publish candidate routes trước code.
