# AIVO Master Implementation Plan

> **Trạng thái:** INCREMENTAL IMPLEMENTATION AUTHORIZED · toàn bộ master plan chưa được phê duyệt · cập nhật 2026-12-26 · current source baseline `05ee1b1` (main)
>
> Người dùng cho phép coding task/subtask đủ specification/dependencies ngay, không chờ toàn bộ plan approval. Policy/activation chưa đủ vẫn BLOCKED; tiếp tục task độc lập. Không commit/push/deploy, production data, secrets hoặc credentials changes. Đây vẫn là master plan duy nhất.

**Goal:** Xây AIVO thành một hệ thống health/planning xuyên Web và Mobile, dùng một API Worker và một D1 source of truth, bắt đầu từ các vertical slice manual có dữ liệu thật rồi mới mở AI, native inference, lifecycle và platform integrations.

**Architecture:** Giữ React/Vite/Tailwind Web, Expo/React Native Mobile, Hono/Cloudflare Workers, Better Auth và D1 hiện có. Domain được chia thành module owner trong cùng API Worker; Web và Mobile dùng cùng contracts, ownership rules và read models. D23 đã chọn cấu trúc `packages/contracts`, `packages/domain-core` và `packages/api-client` theo ủy quyền; các package này đã có source và verification incremental. Zod 4.6.6 đã được user cho phép, schemas/common primitives và Preferences owner đã có tests; API/Web runtime, three-target TypeScript và Metro export evidence ở execution batches. Native device acceptance và các domain/policy/atomicity gates còn mở; không coi package tồn tại là full contract baseline PASS.

**Spec:** `docs/shared/00-architecture.md`, `01-contracts.md`, `02-business-rules.md`, `03-decisions-and-gaps.md`, `04-ai-platform-services.md`, `05-repository-audit.md`, `06-stitch-ui-mapping.md`, `07-operations.md`, `08-documentation-governance.md`, cùng các đặc tả `docs/mobile/` và `docs/web/`.

## Global Constraints

- Giữ Expo/RN, React/Vite/Tailwind, Hono/Workers/D1/Better Auth và passwordless email OTP; không thêm password/social auth vào scope enabled.
- Một API Worker, một D1 source of truth; không tạo Web-only database, domain service thứ hai hoặc mutable dashboard facts.
- `Planned` khác `actual`, AI draft khác confirmed record, unknown khác zero; server lấy identity từ verified session và authorize nested links.
- API instants dùng UTC; local grouping dùng IANA timezone; DOB dùng date-only; canonical units là kg/cm/ml/g/kcal.
- Mọi retryable mutation dùng idempotency; update/delete dùng `expectedVersion`; stale write không được silent last-write-wins.
- MediaPipe pose chạy on-device; không upload raw camera frames/video và không dùng WebView.
- Không fabricate production data, health claims, accuracy, calorie prescription, entitlement, notification delivery hoặc completion.
- Giữ Stitch layout đã duyệt; mọi CTA phải có behavior thật hoặc unavailable reason; không coi HTML export là implementation evidence.
- Không chạy lệnh có thể sửa generated source, build/install device, gửi OTP thật, remote migration hoặc deploy trong planning.
- Theo ủy quyền 2026-12-26, tự chọn Recommended hoặc lựa chọn ít rủi ro tương thích approval và ghi `chosen (ủy quyền)` kèm lý do. Health/Privacy/Security/Timezone không tự động cần hỏi: tự chọn Recommended nếu giữ approved scope, không nghĩa vụ tài chính/pháp lý mới, không tự đặt health thresholds/security limits và không data loss/irreversible action. Chỉ hỏi business policy quan trọng, thiếu căn cứ/Recommended hợp lý, xung đột hoặc significant risk; gom câu hỏi BLOCKED. Task vẫn BLOCKED khi thiếu prerequisite, evidence hoặc coding approval; không tự duyệt toàn bộ plan.

## Review Focus

- **Release scope:** Manual-first, AI cùng release hay Mobile-first thay đổi thứ tự và acceptance; test gate T00/T01 trước khi giao task.
- **Ownership/version:** stale update, duplicate retry và linked-result authorization phải trả conflict, giữ input người dùng và không tạo double facts; test T03/T09.
- **Time semantics:** midnight, DST, sleep cross-midnight, workout pause và effective-dated goals phải cùng policy; test T02/T06/T07/T12/T17.
- **Unknown/completeness:** no data, zero, partial nutrients và unavailable owner phải hiển thị khác nhau; test T08/T19/T21/T24.
- **Account isolation:** logout, account switch, late response, export và revoke session không được rò dữ liệu user cũ; test T04/T28/T31.

## Decision Gates

| ID  | Trạng thái                                                            | Cần chốt trước         | Nội dung ảnh hưởng                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| --- | --------------------------------------------------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D17 | CHOSEN: A                                                             | T01, T19+              | Release đầu tiên là manual-first Web + Mobile; AI/native/billing/lifecycle nâng cao giữ gate sau                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| D18 | CHOSEN: A                                                             | T05, T06, T08          | 18+ theo DOB (người dùng trực tiếp chọn); user-entered targets; explanatory numeric BMI; no diagnostic labels/automatic calorie deficit. Missing/invalid DOB or under-18 blocks health-onboarding completion with explanation and correction of wrong DOB, not auth-account lock/delete. Age uses the current date in the user's reporting timezone (chosen A). Missing/invalid reporting timezone: chosen A under updated delegation, require user confirmation of valid IANA timezone before health-onboarding completion; no UTC fallback/account lock/delete. Numeric health bounds remain OPEN; final copy follows approved semantics without a separate per-word approval gate. |
| D19 | CHOSEN: A                                                             | T06, T14, T18          | Goals Core owns effective-dated targets and versions; Planner snapshots reviewed versions. Reset to Default is disabled until approved defaults exist.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| D04 | CHOSEN: A                                                             | T11–T15                | Persisted paused lifecycle, Save & Exit reason, one active session/user, recoverable set checkpoints.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| D05 | CHOSEN cardinality + intent semantics; exact thresholds OPEN          | T09, T11–T18           | Zero-rep/partial-set không auto-complete Planner; session end khác planned achievement. Water/sleep: persisted actual = logging complete; achieved approved target khác logging; Planner explicit log intent cần actual, target intent cần đạt approved planned target. Không suy intent/double-count/multiple primary links; unclear intent và numeric thresholds còn OPEN.                                                                                                                                                                                                                                                                                                          |
| D06 | CHOSEN                                                                | T09, T14–T16           | Actual after skip is stored; no auto-reopen; explicit audited/idempotent reopen; re-evaluate completion only after valid reconciliation; non-cancelled denominator includes skipped; past plans corrected through owner + audit; no auto-complete at day end; `occurredAt` ≠ `recordedAt`.                                                                                                                                                                                                                                                                                                                                                                                            |
| D07 | CHOSEN                                                                | T09, T12, T15          | Linked actual edit/delete recomputes status/progress with provenance + audit; no cascade delete actual; no auto-reopen skipped; uncertainty is pending/unavailable, not completed. Retention remains D14.                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| D08 | CHOSEN                                                                | T02, T07, T09, T12–T18 | Immutable UTC instants; reporting timezone regroups on read; plan timezone fixed at creation; sleep uses wake-date; workout uses start-date; no extra late-entry policy inferred.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| D09 | CHOSEN                                                                | T22–T24                | Manual fallback; external health/media processing gated by consent/minimization/retention/region; current-doc provider/model selection; bounded limits; validated draft-only output.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| D10 | CHOSEN POLICY; FEASIBILITY BLOCKED / NOT TESTED                       | T25–T27                | Feasibility trước package/bridge; scope 1 exercise/device-OS/angle; thresholds/protocol/accuracy/performance/thermal-battery criteria cần duyệt; rep counting và form assessment validation độc lập; test thực tế trước PASS/claims.                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| D11 | CHOSEN: A mở rộng                                                     | T08, T22–T24           | Manual-first + AI-assisted Entry; grounded AI draft → review/confirm; nullable nutrients; user-entered/AI-estimated/catalog-verified provenance; catalog optional for initial release, future source/license/reliability/update policy needs approval. D09 and provider/model/API approval gates remain.                                                                                                                                                                                                                                                                                                                                                                              |
| D12 | CHOSEN: A                                                             | T30 deferred           | Billing ngoài release đầu; giữ thiết kế, Upgrade/Manage/Restore unavailable có lý do; không giả Free/Pro, giá hoặc entitlement.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| D13 | CHOSEN: A                                                             | T29                    | Local reminders trước, không push infrastructure; opt-in khác OS permission. Schedule/quiet hours/timezone cần chốt trước khi bật; không tự mở rộng D17 scope.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| D14 | CHOSEN: A (principles)                                                | T21, T28, T31–T32      | Explicit confirmation + recent OTP reauth, category-scoped export without auth secrets, authorized expiring download, audited delete job. Enable remains BLOCKED pending retention/cancel window/cleanup approval.                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| D15 | CHOSEN: A                                                             | T03, T20, T32          | User-scoped read cache + local drafts; no automatic mutation queue; health persistence requires approved storage/encryption; timeout reconcile before retry; conflict review. Concrete storage/encryption still unapproved.                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| D20 | CHOSEN A ownership (ủy quyền); formulas OPEN                          | T06, T07, T17–T21      | Health Tracking explicit check-ins; no log = unknown; Planner reminders không actual. Habit schedule/denominator/formula chưa duyệt.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| D21 | CHOSEN conservative scope (ủy quyền)                                  | T28, T31               | Giữ OTP/current-session logout; session list/revoke-other và connected providers unavailable. Future enablement phải security/provider/policy review.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| D22 | CHOSEN (ủy quyền)                                                     | T05, T07, T17–T21      | Web goal/profile và measurement/meal editors theo Stitch, cùng owner APIs; không Web camera Coach hoặc account/email/security scope mới.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| D23 | CHOSEN structure + approved Zod 4.6.6; compatibility PARTIAL VERIFIED | T01–T03                | Contracts/domain-core/api-client implemented subsets; strict runtime schemas on Worker/Web, three-target TypeScript and Metro iOS/Android export verified in execution record. Actual native-device runtime acceptance remains NOT VERIFIED.                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| D24 | CHOSEN A semantics (ủy quyền); security/copy OPEN                     | T28, T31–T32           | OTP-only explanation + recent OTP lifecycle reauth theo D14; không password; chưa chốt challenge attempts/expiry/binding/final copy, chưa enable controls.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |

## Dependency Graph

```text
T00 Audit baseline / decision gate
  └─ T01 Contract + validation baseline ─┬─ T04 Auth/session client safety
                                        ├─ T05 Profile / Preferences / health onboarding
                                        ├─ T06 Goals / targets
                                        ├─ T07 Tracking / time policy
                                        ├─ T08 Manual Nutrition Core
                                        └─ T11 Manual Workout Core
T05 + T06 + T07 + T08 + T11
  └─ T14 Planner + reconciliation
       └─ T19 Web/Mobile read aggregators + screen shells
T08 ── T23 Meal AI (gated)
T11 ── T25 Native pose feasibility → T26/T27
T05/T06/T07/T08/T11 ── T20–T21 analytics/reports
T04 + D14/D21/D24 ── T28/T31/T32 lifecycle/privacy
D12 ── T30 billing
D13 ── T29 notifications
```

## File ownership và mức chi tiết

Đây là **conditional master roadmap**, chưa phải executable-ready task sheet. Sau khi chốt decision, bổ sung vào chính task tương ứng: exact file/test paths, schema/signatures, test assertions và lệnh RED→GREEN theo runner đã xác minh. Không tạo plan cạnh tranh, không điền policy mở bằng default. Các đường dẫn mới dưới đây là đề xuất, không phải source đã tồn tại:

| Nhóm            | Existing integration points / proposed create                                                                                                                                                                                      |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| HTTP/domain API | Modify `apps/api/src/app.ts`, `apps/api/src/docs/openapi.ts`; propose `apps/api/src/domains/{profile,preferences,goals,tracking,nutrition,workouts,planner}/`; additive migrations dưới `apps/api/migrations/` sau schema approval |
| Shared          | Keep `packages/auth-core/src/index.ts`; propose `packages/contracts/src/`, `packages/domain-core/src/`, `packages/api-client/src/` sau D23                                                                                         |
| Web             | Keep `apps/web/src/WebEntry.tsx`, `src/auth/`, `src/landing/`, `src/worker.ts`; integrate `src/AuthenticatedApp.tsx`; propose `src/app/AuthenticatedShell.tsx`, `src/features/` theo Stitch mapping                                |
| Mobile          | Keep `apps/mobile/src/auth/`, `src/app/_layout.tsx`; modify `src/components/app-tabs.tsx` và `.web.tsx`; propose `src/features/` và domain routes theo Stitch mapping                                                              |
| Verification    | Existing `scripts/ci/deployment.test.mjs`, `scripts/ci/smoke-deployment.mjs`; domain test paths/harness phải được khóa trước execution, không bịa runner Mobile đã có                                                              |

## Dependency/status register

Dependency graph là tóm tắt; bảng dưới là prerequisite chính thức. `chosen` trong bảng gates chỉ phần policy, không xóa blocker-register values. Các task đã duyệt ownership vẫn phải giữ các metric/activation chưa có policy ở unavailable.

**Incremental override:** coding đã được user cho phép cho task/subtask đủ spec/dependencies. Không còn blanket BLOCKED vì chưa full-plan approval; vẫn BLOCKED phần thiếu business policy, dependencies, external permissions hoặc evidence. T01 HTTP boundary đủ spec; T02 pure interval độc lập đủ approved technical rule. Thứ tự số không thay dependency; việc tách subtask phải ghi rationale và verification trong execution record.

| Task | Depends on                   | Decision gate bổ sung                                                                                                    |
| ---- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| T00  | Không — READY-DOCS           | Chỉ chọn policy an toàn trong phạm vi ủy quyền; giữ các value/risk gates                                                 |
| T01  | T00                          | D17, D23; CORS/error boundary nằm T01                                                                                    |
| T02  | T01                          | D08 chosen; D18 chosen; numeric/eligibility details remain pre-implementation                                            |
| T03  | T01                          | D15 cho persistence; transport không đồng nghĩa cache persistence                                                        |
| T04  | T03                          | Preserve current auth                                                                                                    |
| T05  | T02, T04                     | D18, D22; account name wrapper cần review                                                                                |
| T06  | T02, T05                     | D19, D20                                                                                                                 |
| T07  | T02, T04                     | D07/D08/D22 chosen; D20 ownership chosen, habit formulas/schedule and D18 bounds remain open                             |
| T08  | T02, T04, T06                | D07/D11 chosen; catalog không chặn manual nullable entry, provenance theo D11                                            |
| T09  | T01, T02                     | D05–D08 chosen; protocol tests trước wiring T15                                                                          |
| T10  | T08                          | Same source revisions                                                                                                    |
| T11  | T02, T04                     | D04/D07 chosen; D05 thresholds remain open; manual không bị D10 chặn                                                     |
| T12  | T09, T11, T14                | D05/D06/D07/D08 chosen; D05 thresholds remain open                                                                       |
| T13  | T11                          | D17; camera unavailable                                                                                                  |
| T14  | T05, T06, T09                | D05 cardinality/D06/D08/D19 chosen; D05 thresholds remain open; manual draft/edit/review không cần AI                    |
| T15  | T07, T08, T12, T14           | D05/D06/D07/D08 chosen; D05 thresholds remain open                                                                       |
| T16  | T15                          | D05, D06                                                                                                                 |
| T17  | T05, T07, T11                | D22 chosen; D20 habit formula gated, không chặn shell/non-habit owner views; shell không chờ Planner                     |
| T18  | T06, T10, T17                | D19, D20, D22; Planner adherence theo T16 nếu được chọn                                                                  |
| T19  | T10, T16, T17                | D17; source chưa sẵn có phải unavailable                                                                                 |
| T20  | T07, T10, T12, T18           | D19, D20; không AI dependency                                                                                            |
| T21  | T19, T20                     | D14, D22                                                                                                                 |
| T22  | T01, T04                     | D09/D11 policy chosen; provider/model, concrete data policies/limits and D14 still require approval                      |
| T23  | T08, T22                     | D09/D11 policy chosen; D14/provider/data policy/limits remain gates; voice cần mic/STT approval riêng                    |
| T24  | T14, T22                     | D09/D18/D19 chosen where applicable; exercise catalog/constraints still require approval; D11 food catalog not mandatory |
| T25  | T11                          | D10                                                                                                                      |
| T26  | T25                          | D10 go/no-go                                                                                                             |
| T27  | T13, T26                     | D10 device acceptance                                                                                                    |
| T28  | T04                          | D14, D24; không phụ thuộc connected accounts nếu scope tách                                                              |
| T29  | T05, T14                     | D13 chosen A; schedule/quiet hours/timezone and activation scope still require approval; no push                         |
| T30  | T04                          | D12 chosen A: DEFERRED / OUT OF INITIAL RELEASE; future billing requires separate scope/provider approval                |
| T31  | T04                          | D21, D24                                                                                                                 |
| T32  | T03, T04                     | D14, D15                                                                                                                 |
| T33  | Các slice thực sự được duyệt | No remote action without separate approval                                                                               |

Mỗi implementation task sau khi mở gate phải: viết test có expected assertion → chạy RED → implement minimal slice → chạy GREEN và regression → ghi commands/results. Không commit mặc định. Kiểm chứng atomic owner write/idempotency/reconciliation trên local D1 ở T01/T09; nếu cần durable outbox, chỉ trong cùng D1 và expose pending reconciliation, không giả transaction đã được chứng minh.

## Validation matrix và completion semantics đã duyệt

Nguồn field-level: [validation matrix](../shared/09-validation-matrix.md). Tách technical validation / business bounds / health safety limits, không tự đặt medical thresholds. Unapproved limits giữ BLOCKED ở task phụ thuộc.

D05 bổ sung: session end không đồng nghĩa đạt planned workout; zero-rep/partial-set không tự complete Planner. Water/sleep có ba lớp riêng: logging complete khi valid actual persisted; target achieved khi đạt approved target; Planner theo explicit log/target intent. Không suy intent; unclear intent và thresholds chưa duyệt vẫn OPEN. Giữ D05 cardinality, D06 reopen và D07 audited reconciliation.

## Execution record — incremental batch 1

- **Historical execution context (Batch 1):** branch `feat/incremental-contracts`; source baseline `d62e4fe`; pre-existing deleted/untracked docs giữ nguyên, no commits. Đây không phải trạng thái checkout hiện tại; current plan baseline là `05ee1b1` trên `main`.
- T00 readiness subtask: latest user permission supersedes planning-only/full-plan coding gate. T01 HTTP boundary đủ requirements ở contracts §2; idempotency persistence/domain DTOs vẫn gates riêng.
- Pre-flight T01→future CRUD: CORS cần PATCH/PUT/DELETE + Idempotency-Key trước clients; mutation trusted-origin và provider allowlist giữ nguyên. Catch-all errors phải 500 unexpected / 503 configuration; provider responses giữ nguyên.
- T01a scope/files: modify `apps/api/src/app.ts`; add `apps/api/test/http-boundary.test.ts`. RED tests: trusted preflight advertises contract methods/header, denied/originless/cross-site mutation stays forbidden; unexpected error → generic 500 without sensitive detail; auth configuration → 503 unchanged; auth provider responses untouched. GREEN minimal changes, no schema/dependency/config/health policy.
- Baseline `pnpm --filter api test`: 17/17 PASS; harness warns real BETTER_AUTH_SECRET absent, isolated tests inject bindings; no live credentials/email.
- Ruling: branch-in-place preserves untracked specs; no worktree copy/reset/commit. All unrelated policy gates remain; approved execution does not imply global plan PASS.

### Batch 1 — kết quả thực thi

- **T01a completed:** `apps/api/src/app.ts` + `test/http-boundary.test.ts`; RED 2 expected failures (missing CORS methods và unexpected 503), GREEN API 22/22. Không domain endpoints/schema/auth provider changes.
- **T02a completed (pure helper only):** `packages/domain-core/src/index.ts` exports `InstantInterval` + `intervalsOverlap(first,second): boolean`. Approved half-open rule, finite/non-empty interval validation, no medical/timezone grouping policy. RED 6 missing-helper assertions, GREEN 6/6; source typecheck/declaration build/format/lint PASS. Helper chưa wire vào persisted sleep CRUD và không claim full T02 complete.
- **T01b BLOCKED external dependency permission:** auto mode denied `pnpm install --offline --ignore-scripts` cho new `@aivo/contracts` + Zod 4.6.6. Không retry/workaround. Newly authored unverified scaffold chuyển ra `/var/folders/qg/xlxrl39j3gxc6tmh65xzrwf80000gn/T/aivo-blocked-contracts-q2u257jj/contracts`, không active trong workspace; tests chưa run, không claim contract package implemented. User cần cho phép external package source/version trước nối phần này.
- Ruling T02a: mathematical interval primitive không cần Zod, profile/health bounds hoặc full T01; tách pure subtask để tiếp tục độc lập, không mở health CRUD/timezone/formula gate.
- Tooling corrections: test fixture union gây TypeScript HeadersInit error → explicit `Array<Record<string,string>>`; invalid `vp check --no-typecheck` command FAIL → dùng supported `vp check`/`--no-fmt`; lint array syntax FAIL → project convention Array<T>. Đã chạy lại typecheck/lint GREEN.
- During `pnpm exec` existing tooling, pnpm auto-synchronized workspace lockfile thêm `packages/domain-core: {}` only; không tải external dependency mới/không Zod install. Subsequent checks gọi installed binaries trực tiếp. Formatting CLI ban đầu chạy sai cwd, sau đó chạy trong API để dùng đúng tab config; final full API format/lint/typecheck PASS.
- Regression: API 22, auth-core 6, deployment 3, Web 4 (local Chromium + mock API), domain-core 6 PASS. API harness cảnh báo missing real secret vẫn có, không sửa credentials; tests dùng isolated D1/mailbox.
- NOT RUN: real device/live email/production/cloud integrations; không UI/native source changes. Shared contracts Web/Mobile consumer/bundler compatibility NOT RUN vì T01b chưa installed. API endpoint verification bằng local integration request, không remote.
- Review: self-review by author, no subagents theo repo instruction; kiểm tra diff, retained origin checks/provider allowlist, pure helper no mutation/dependencies, branch/lockfile scope. Không independent reviewer, không merge/commit.
- Next: T01b approved dependency permission; typed shared contracts/API client rồi mới dependent domain slices đủ policy. T02 timezone/health bounds, Planner thresholds/intent/templates, metrics và activation gates vẫn OPEN/BLOCKED như matrices.

### Batch 2 — T01b read/version runtime contracts

- User đã cho phép Zod 4.6.6 và tiếp tục T01b. Khôi phục `packages/contracts` từ draft, direct dependency pin `zod: 4.6.6`; không dùng transitive import như API contract.
- Offline install FAIL do pnpm thiếu metadata `@hono/swagger-ui` cho supply-chain verification. Normal `pnpm install --ignore-scripts` PASS với supply-chain checks giữ nguyên, downloaded 0, không lifecycle scripts. Lockfile có importer contracts, TypeScript bin metadata, pnpm peer-snapshot normalization và dedupe transitive Zod 4.4.3→4.6.6; không manually đổi unrelated manifests. Regression chạy lại do lock normalization.
- **T01b common read/version subset completed:** `packages/contracts/src/index.ts`, package/tsconfig và `test/contracts.test.ts`. Exports readStatus/completeness/UTC schemas, `ReadSection<T>`, `createReadSectionSchema(dataSchema)`, `versionedSchema`/`Versioned`. Runtime parsing giữ zero/null và partial metadata; không coercion, client state hoặc timezone offset trong UTC metadata; safe nonnegative integer version và nonempty ID. Không đặt medical bounds/domain defaults/cross-field availability policy mới.
- RED: 4 tests fail vì contracts chưa implemented; GREEN: 4/4. Sau GREEN đổi tests sang static import, không nuốt module errors.
- Verification fresh: shared contracts/domain/auth/deployment 19/19 PASS; API 22/22 PASS; Web 4/4 PASS (local browser/mock auth). Contracts tsc noEmit + declaration build, prettier và lint PASS. API tests vẫn warning missing real BETTER_AUTH_SECRET, isolated auth fixture unchanged.
- Self-review: no source secrets, no health schemas/defaults, no provider/API route changes; generic `ReadSection` theo candidate shape cho phép nullable data, chưa tự enforce status/data correlation chưa có approved rule. Zod parsing does not claim full calendar/business validation.
- NOT RUN: contracts as direct API/Web/Mobile consumer imports/bundles/native runtime; package chưa wire vào clients. No device/live provider tests. Đây không là full T01 done: typed domain errors, shared API client, expectedVersion mutation schemas và durable idempotency/concurrency implementation vẫn cần task riêng và policy/atomicity evidence.
- Next: consumer compatibility/type-level fixture, rồi eligible transport schemas/API client subtask; không schema/health CRUD thiếu policy. Branch `feat/incremental-contracts`, no commit/push/deploy.

### Batch 3 — compatibility + transport subset, T03 request primitive

- **T01c transport schemas completed:** `expectedVersionSchema` và `applicationErrorSchema` trong contracts, 2 tests RED missing exports → GREEN. Safe nonnegative integer version không coercion; error common fields không raw details. Domain-specific safe validation details vẫn cần schema riêng.
- **T01d type compatibility completed:** `packages/contracts/test/compatibility.ts` và 3 `tsconfig.compat-*.json`; `pnpm --filter @aivo/contracts check-compat` dùng compiler API/Web/Mobile và inherited configs. Failures fixture resolution (vite/client path, native .ts imports, Worker RequestInit/Response/raw/Node types) đã sửa đúng test environment, không thay app tsconfigs. Type inference PASS dưới 3 targets. Đây không Metro/device runtime PASS.
- **Browser-targeted package-export bundle smoke PASS:** existing esbuild bundle `test/bundle-fixture.ts` qua `@aivo/contracts`, browser ESM output `/tmp/aivo-contracts-browser-fixture.mjs`; chạy export assertion bằng Node PASS. Không coi đây là real browser Zod execution hoặc Worker/Metro runtime evidence. Existing Web browser regression vẫn 4/4.
- **T03a injectable request primitive completed:** `packages/api-client` không external dependency; `createApiClient(transport)` nhận parser, giữ nguyên path/init/cookies/header/signal từ platform adapter. HTTP error chỉ expose generic message + safe-format code/status, không server message/details; success parse fail → INVALID_RESPONSE. Transport rejection/abort identity giữ nguyên; **không retry, không cache/persistence, không auth switching hoặc policy thresholds**. 4 tests RED missing helper → GREEN, thêm 2 real contracts/transport integration tests. Static imports sau GREEN; no mocked schema behavior.
- Ruling dependency split: primitive chỉ cần transport/schema interfaces đã verify, không cần idempotency storage/health DTO để forward preserved mutation intent. Chưa claim full T03 cache/account isolation/reconciliation implementation.
- Verification fresh: shared/contracts/client/domain/auth/deployment 27/27, API 22/22, Web 4/4 = **53 tests PASS**; contracts/client typecheck/declaration builds PASS; inherited 3-target type fixtures PASS; shared lint/prettier/git diff --check PASS. Existing API real-secret warnings vẫn có, tests isolated.
- Workspace link `pnpm install --offline --ignore-scripts` PASS cho dependency-free api-client, no new external dependency. Không app source integration, schema, production, secrets, deploy/commit.
- T01 **PARTIAL**, không đánh dấu full complete: actual Worker/Metro consumer runtime integration, typed server domain-error wiring, durable idempotency/atomic version conflict và domain schemas còn pending. No idempotency TTL/retention, health bounds, goal snapshot/leap-day, late-entry policy được tự đặt. T03b account-scoped cache/conflict-reconciliation lifecycle chưa implemented; needs owner/reconciliation interfaces.
- Self-review: inspected new pure client and contracts; platform-origin policy vẫn ở injected adapter, không persistent global state hoặc silent retry; compatibility declarations không phải runtime consumers. No independent reviewer theo repo no-subagent constraint.
- Next eligible: transport adapters/consumer integration có tests; không mở health CRUD hoặc AI/native/billing/lifecycle thiếu gates. Giữ các remaining policy blockers ở review matrix.

### Batch 4 — autonomous execution checkpoint (2026-12-26)

- Authority: user requests continuous T00–T33 execution, technical low-risk choices delegated; no commit/push/deploy, no security/business gate bypass. Existing branch-in-place ruling retained; no new competing plan/worktree or commit-range scripts.
- Pre-flight: T01→T03→T04 uses transport/schema/account scope, not unapproved persistent storage. T05 Preferences is independent of health numeric bounds; health Profile/onboarding remains gated. T02 reporting-only helpers do not authorize local-time parsing, late-entry windows or leap-day policy. Downstream owner/reconciliation tasks remain conditional on their exact approved parameters.
- **T01/T05 Preferences docs completed:** `PreferencesUpdate` and `PreferencesSection` now defined in OpenAPI. Added recursive local `$ref` integrity and explicit update/no-data response assertions. RED 3 expected missing-schema failures → GREEN API 31/31, TypeScript PASS, targeted diff check PASS. No new defaults/routes.
- **T01/T05 Preferences response contract completed:** strict `preferencesSectionSchema` + inferred type, separate no_data/available branches, explicit saved fields, positive version and correlated revision/timestamps. RED missing export → GREEN contracts 8/8. Actual local Worker Preferences GET/PATCH responses parsed in integration tests; API 31/31 PASS. Contracts typecheck/build and inherited API/Web/Mobile compatibility PASS.
- Ruling: Mobile inherited config did not permit shared `.ts` import paths (TS5097). Explicit `allowImportingTsExtensions: true` in Mobile config, preserving Expo architecture and noEmit workflow; compatibility RED→GREEN. Cost if wrong: compiler/bundler mismatch, so real Metro/device remains NOT VERIFIED, not claimed PASS.
- Tool availability: claude-mem and LSP discovery returned names without callable schemas in this session; two discovery attempts made, no repeated workaround. Canonical repository execution record used as fallback.
- **T03 mutation intent subset completed:** `packages/api-client/src/mutation.ts` retains immutable original body/idempotency key in account-scoped memory, 409 → conflict review, missing/invalid ACK or 5xx → reconcile_required; never retries/replays. Logout/account generation clears readable drafts; late old-resource ACK cannot overwrite newer draft. RED 4 missing-export failures + one demonstrated draft race → GREEN client 16/16, typecheck/build and three-target compatibility PASS. No production adapter/UI wiring or owner reconciliation claim.
- Ruling: 5xx is conservatively uncertain because a write may commit before the error; owner reconciliation is still required. Cost if wrong: extra refetch/review, never a duplicate automatic mutation.
- **T02/T05 pure adult eligibility subset completed:** `evaluateAdultEligibility` uses explicit current instant and reporting timezone, date-only Gregorian DOB and approved 18+ rule. Missing/invalid DOB or timezone returns correction-required; under-18 is not account lock. RED 5 missing-export failures → GREEN domain-core 19/19, typecheck/build PASS. No health profile endpoint/storage/onboarding completion enabled.
- Ruling: Feb-29 DOB on Feb-28 of the non-leap eighteenth year returns `leap_day_policy_required`; other dates are evaluated only where the open convention cannot change eligibility. Cost if wrong: that boundary remains unavailable pending approval, not falsely eligible/ineligible.
- **T04 account-memory integration subset completed:** Web/Mobile verified identity establishes account scope; session changes/unmount/signout purge reads/drafts, failed signout remains an error and revalidates identity. Web Chromium RED missing account-data module → GREEN 4/4, now covers failure/retry/logout, second account and expired-session relaunch. Web lint/build PASS. Mobile lint/typecheck and local Metro iOS+Android export PASS (`/tmp/aivo-metro-DahGCu`), actual device offline; not device acceptance. `pnpm exec` synchronized unchanged dependency graph with supply-chain validation; no new package requested.
- **T33 verification subset:** API 31, contracts 8, client 16, domain 19, auth 6, CI 6, Web 4 fresh runs green; API/Web builds PASS. API lint originally failed 30 existing/new style/type-lint issues in Preferences/docs; corrected related files, re-run API lint/typecheck/tests PASS. Shared lint and Mobile lint/types PASS. No fail skipped or full task completion inferred.
- Independent review: first reviewer could not start due model-provider configuration; fork reviewer completed read-only review, no confirmed Critical/Important issues. Owner reconciliation, real native lifecycle and blocked future scope explicitly not judged; these remain unverified, not accepted.
- Active next T05/T17: Web Preferences UI eligible independently of health Profile numeric gates. Stitch Profile export recovered locally and read as untrusted data, no scripts executed. Controls inventory: sidebar/settings navigation → existing auth gate/new settings route; identity/email → existing verified Identity; locale/theme/unitSystem/timezone → Preferences GET/PATCH; personal/health fields → disabled with missing policy/owner reason; date format/alerts/digest → unavailable contract/activation; password → OTP-only explanation; providers/session list → unavailable D21; billing/delete → unavailable D12/D14. Preserve Stitch 256px sidebar, header, profile overview, 7/5 and 6/6 card grids, danger row; no demo avatar/health values/entitlements or notification badge. Existing dark-orange tokens/type reused. No additional router, health defaults or persistent browser storage.
- Unverified: actual device/Metro runtime, live email/Cloudflare/R2/providers/production. API test harness warns missing real BETTER_AUTH_SECRET; isolated bindings remain in tests.

### Batch 5 — Preferences vertical slices (2026-12-26)

- **Web T05/T17 Preferences subset:** `/app/settings` authenticated route, Stitch Profile card/sidebar layout, verified identity, Preferences GET/PATCH using shared response/update schemas and account-scoped client. No preselected inputs, no translation/theme-rendering promise; saved values displayed with version/source/timestamp. Unknown/policy-gated controls retain unavailable reasons, no fake health/subscription/security rows. Existing `/app` content preserved.
- Browser RED missing settings route → GREEN 4/4. Expanded real Chromium acceptance covers no_data, invalid timezone prevents request, explicit save, stale conflict preserves draft and blocks replay, explicit latest-owner refetch before new save, invalid ACK after persisted write requires reconciliation without replay, reload restores version/values, responsive 320/390/768/1440, existing OTP/logout/account-switch regressions. API persistence/ownership/concurrency covered separately in local Worker tests; browser uses controlled API fixture, not live D1/backend browser end-to-end.
- Web lint/typecheck/build PASS; local screenshots `/tmp/aivo-settings-screenshots-yAYn7t/settings-{390,1440}.png` read visually. Not pixel-perfect Stitch/device acceptance. Visual review found account header hidden behind desktop sidebar; layout offset corrected, pending final regression.
- **Mobile T05 Preferences subset implemented:** native Settings route/tab, account/health/subscription/preferences/privacy card layout from existing local Stitch export. Only locale/theme/unitSystem/timezone controls enabled; same schemas, native-cookie `accountFetch`, memory-only account scope and optimistic version. Node-testable controller RED 3 missing-module failures → GREEN 3/3; no defaults, invalid input, conflict review, uncertain ACK/no replay and account-generation rejection covered. Native source lint/types PASS; final Metro iOS/Android exports PASS at `/tmp/aivo-settings-metro-ACIuy1`. Actual UI/device/accessibility/permission flows NOT VERIFIED (device offline); not full native acceptance. Node warns implicit module type for the pure controller; no package-mode change made merely to hide that warning.
- **T02 units subset completed:** explicit kg/lb and cm/in/ft conversion helpers, exact unit-definition factors, finite validation, no rounding/health bounds/persistence. RED 3 missing exports → GREEN domain 22/22, typecheck/build PASS. No unspecified fluid-ounce convention chosen.
- **T33 smoke increment:** read-only checks now include `/app/settings` shell and unauthorized `/api/preferences` JSON contract. RED 3 missing-check failures → GREEN CI 6/6. No live/remote smoke or deploy executed.
- Browser harness correction: aborted GET interception during navigation/reload can retire its CDP ID; only that exact obsolete-read protocol error is tolerated. Mutation/protocol/application errors remain test failures. Regression rerun PASS, no business test skipped.
- Final UI review: reviewer identified Save-during-pending-logout as minor; regraded Important because an unhandled rejection violates the app error contract. Reproduced with held signout response (browser RED timeout/unhandled rejection), fixed outer scope-change catch, GREEN Web 4/4; no PATCH from cleared scope. Native initial-load spinner lag is Minor, deferred; controller begins loading but screen snapshot updates only after initial GET, so initial form is disabled without spinner. No device acceptance inferred.
- Final review boundaries/rulings: owner reconciliation is an explicit user-reviewed refetch, not generic durable reconciliation; native runtime/accessibility/fidelity need device evidence; future blocked domains were not reviewed or marked complete. Cost of treating these as verified would be false release claims, so they remain pending.

### Final execution checkpoint — 2026-12-26, branch `feat/incremental-contracts`

**Fresh verification:** Node shared/Mobile-controller/CI **61/61**, Worker API **31/31**, Web **4/4** (real local Chromium, controlled auth/Preferences fixtures) = **96/96 PASS**, no skips. Web/Mobile lint, native TypeScript, API full format/lint/typecheck, contracts/client/domain typecheck/declaration build and API/Web/Mobile inherited compatibility PASS. Web production build and API Worker build PASS. Local Metro iOS/Android exports include Settings and shared Zod; these are bundle checks, not actual native interaction tests.

- Logs/screenshots: `/tmp/aivo-final-verification-20GuAr` (shared/API/Web tests, lint/type logs, API/Web build logs, Settings 390/1440 screenshots). Desktop final screenshot re-read: verified identity header no longer hidden behind sidebar. Metro logs/artifacts: `/tmp/aivo-settings-metro-ACIuy1`. Temporary artifacts are local evidence, not durable repository dependencies or release artifacts.
- Warnings retained: API real `BETTER_AUTH_SECRET` absent in harness, isolated test bindings supplied; Node implicit-module-type warning for Mobile pure controller. No credential/package-mode change made to silence warnings.
- Review fix: pending-logout Save race RED→GREEN as above; no confirmed Critical/Important left in reviewed increment. **Deferred minor:** Mobile first GET busy snapshot/spinner lag; initial disabled controls are visible but loading indicator waits for first result. Native UI/device/accessibility and exact pixel fidelity remain NOT VERIFIED.
- No commit/push/deploy, remote migrations, live OTP, raw camera uploads, production records, new health defaults or automatic mutation queue. Existing deletions/unrelated uncommitted changes preserved.

#### Remaining task disposition — dependency sweep

| Task(s) | Status after this execution                                                                                                                                                   | Blocking prerequisite / reason                                                                                                                                                                                                                                                       |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| T00     | Incremental coding authority recorded; not global plan approval                                                                                                               | Full master review is not inferred; explicit business/security gates remain                                                                                                                                                                                                          |
| T01     | PARTIAL: common schemas, typed errors, CORS, runtime/compatibility, Preferences/OpenAPI verified                                                                              | Durable idempotency lifetime/cleanup and atomic owner-result protocol need approved contract/retention; other owner DTOs depend on product parameters                                                                                                                                |
| T02     | PARTIAL: intervals, reporting-date/DST grouping, adult eligibility, mass/length helpers and approved DOB leap-day product-date convention verified at policy level            | Local-time input disambiguation/cutover evidence, goal timezone snapshot implementation/evidence and late-entry cutoff remain open; no hidden defaults                                                                                                                               |
| T03     | PARTIAL: account memory, stale generation rejection, single-attempt conflict/uncertain intent and Preferences consumers verified                                              | Remaining owner-specific cache/reconciliation interfaces unavailable; persistence/encryption and offline lifecycle still D15 gates                                                                                                                                                   |
| T04     | Web continuity/isolation verified; Mobile source/Metro verified only                                                                                                          | Actual-device cookie persistence/expiry/relaunch/logout not testable while device offline                                                                                                                                                                                            |
| T05     | Preferences + Health Profile + Health Onboarding API/Web contracts and local D1 persistence verified; native Settings controller/build verified, native UI acceptance pending | Health Profile supported-field completeness/bounds, `reviewRequired` propagation to active plans, and account-edit wrapper remain unavailable; health persistence is local/test-enabled only and production activation remains gated by privacy/retention/deletion/security approval |
| T06     | BLOCKED; approved pure weight-progress helper exists                                                                                                                          | Goal DTO/types, effective-date timezone snapshot implementation, target semantics/formulas and approved target bounds; Reset remains disabled                                                                                                                                        |
| T07      | IMPLEMENTED / LOCALLY VERIFIED / PRODUCTION UNVERIFIED: approved manual water, sleep and explicit check-in persistence/API slice completed with local D1 evidence                                                                 | Measurement records, target achievement, amount/duration bounds, late-entry window, metric formulas, UI drill-down and production privacy/retention/deletion activation remain OPEN; no invented medical limits                  |
| T08      | BLOCKED owner writes                                                                                                  | Field-level nutrition/portion bounds, required values, exact DTO/provenance semantics and target parameters remain unresolved; no invented medical limits                                  |
| T09     | BLOCKED persisted reconciliation protocol                                                                                                                                     | Owner tables/records and exact link replacement/history/intent representation are not ready/approved; no name/time matching or fake reconciliation                                                                                                                                   |
| T10     | BLOCKED                                                                                                                                                                       | Nutrition owner T08                                                                                                                                                                                                                                                                  |
| T11     | BLOCKED manual owner lifecycle                                                                                                                                                | Exact persisted Finish/partial/session mappings, exercise requirements and count/duration parameters remain open; D10 is not used to block manual logging                                                                                                                            |
| T12–T13 | BLOCKED                                                                                                                                                                       | T09/T11/T14 for reconciliation, T11 for manual Coach; camera controls remain unavailable                                                                                                                                                                                             |
| T14–T16 | BLOCKED                                                                                                                                                                       | Profile/Goals/owner links and approved action-template intents/required membership/targets; cannot infer completion from Start/Finish/log labels                                                                                                                                     |
| T17–T19 | PARTIAL Settings shell only; owner screens/aggregators BLOCKED                                                                                                                | Missing Tracking/Workout/Nutrition/Goals/Planner owners; no fake dashboard facts/percentages added                                                                                                                                                                                   |
| T20–T21 | BLOCKED                                                                                                                                                                       | Owner read models, metric definitions, reproducible report snapshots and export/retention authorization policy                                                                                                                                                                       |
| T22–T24 | BLOCKED / not activated                                                                                                                                                       | D09 provider/model/consent/data-retention/region/budget/media limits and upstream owners; no external health data sent                                                                                                                                                               |
| T25–T27 | BLOCKED / NOT TESTED                                                                                                                                                          | Approved exercise/device/angle/protocol/accuracy/thermal criteria + actual feasibility evidence; no bridge/package selected                                                                                                                                                          |
| T28     | BLOCKED activation; unavailable UI supplied                                                                                                                                   | D14 retention/cancel/cleanup and D24 recent-OTP challenge policy                                                                                                                                                                                                                     |
| T29     | BLOCKED activation; unavailable UI supplied                                                                                                                                   | D13 schedule/quiet-hours/timezone/dedupe and reminder activation scope                                                                                                                                                                                                               |
| T30     | DEFERRED / out of initial release                                                                                                                                             | Billing controls unavailable with reasons, no fabricated plan/price/entitlement                                                                                                                                                                                                      |
| T31     | Conservative UI/current logout retained; future controls BLOCKED                                                                                                              | D21/provider/security approval for session list/revoke-other/linking; OTP-only explanation supplied                                                                                                                                                                                  |
| T32     | Memory-only safety subset verified; persistence/offline lifecycle BLOCKED                                                                                                     | D15 storage/encryption and offline revocation/restart policy, D14 lifecycle exclusions                                                                                                                                                                                               |
| T33     | Local verification subset completed                                                                                                                                           | Actual device and live email/Cloudflare/R2/provider/cross-platform live-data acceptance unavailable; deployment separately prohibited                                                                                                                                                |

No remaining independently specified owner implementation is opened by these increments; future scaffolding cannot be used to silently choose blocked health/security/retention parameters. To resume the next manual-owner batch, obtain field-level bounds/required-field approval (or explicit scoped exclusion), historical-entry cutoff, and the exact workout/Planner parameters in `docs/shared/10-review-parameters.md`. Leap-day/goal snapshot and metric formulas are scoped gates, not defaults. Do not request phase-later AI/billing budgets as a prerequisite for manual core.

### Batch 6 — spinner, module warning and cross-client integration (2026-12-26)

- Authority: continue approved autonomous incremental execution; no new plan, no policy/threshold assumptions, no commit/push/deploy. Remaining T00–T33 disposition table above remains authoritative for blocked owners; this batch does not open those gates.
- **Mobile spinner fixed:** `loadSettingsPreferences` publishes the pending snapshot synchronously and the settled snapshot after GET; Settings effect consumes these snapshots while mounted. RED 2 missing lifecycle-helper assertions → GREEN Mobile 5/5. Tests hold the real controller transport pending, then resolve/reject, proving busy true before response and false afterward; account switch suppresses settled old-account data. Native lint/types PASS. Device/UI acceptance **NOT RUN**, not inferred from this controller test.
- **Module warning resolved in narrow scope:** `apps/mobile/src/features/settings/package.json` declares `type: module` only for Settings pure controller/components; root Expo package/config mode unchanged. Before: reproducible Node MODULE_TYPELESS_PACKAGE_JSON warning; after: Mobile tests 5/5 without that warning. Metro verification required below before claiming bundler compatibility.
- **Cross-client local integration added:** Worker test runs shared Web request/mutation primitives and actual Mobile SettingsPreferences controller against the same Hono/local D1 owner with verified test-session cookie. Web Origin and native expo-origin paths both exercised; tests prove no_data equality, explicit native save/Web read equality, real stale-version conflict/input retention, explicit refetch/new save, owner commit with invalid ACK/no replay, final version equality, other-account isolation and logout scope rejection. API **32/32 PASS**. This is controller/transport→Worker→local D1 integration, **not** browser/native-device end-to-end acceptance.
- API missing-secret warning intentionally retained for now: global test secret would change absent-auth-configuration test conditions; isolated auth bindings already provide public test-only fixtures. No real credentials or production config changed merely to silence the warning.
- **Final verification batch 6:** Node shared/controller/CI **63/63**, local Worker API **32/32**, real Chromium Web **4/4** = **99/99 PASS**, no skips. API full format/lint/typecheck, Web/Mobile lint, Mobile TypeScript and inherited three-target compatibility PASS. Web production build, API Worker build, local Metro iOS/Android export PASS. Evidence logs/artifacts `/tmp/aivo-batch6-verification-08GOE6`. Scoped module declaration works in both Metro bundles; Node module-type warning absent. API missing-secret harness warning remains visible, not suppressed.
- Spinner deferred minor from batches 4–5 is **CLOSED** by this batch, superseding the historical deferred entry. Current changes reviewed inline for loading success/failure/session-switch behavior; actual native spinner display/device lifecycle acceptance **NOT RUN**. Metro is bundle evidence only, not device PASS.
- Remaining-task sweep: no new owner becomes READY from a spinner/config/test-only increment. T00–T33 disposition above remains unchanged except T05/T33 now have additional controller→real local Worker/D1 cross-client evidence. Native SecureStore/cookie relaunch/expiry/logout/UI/accessibility on device remain NOT RUN. Health bounds/required fields, late-entry cutoff, goal snapshot/leap-day convention, Workout/Planner requirements, metrics and security/activation gates remain BLOCKED; T30 remains deferred.
- Stop condition reached: remaining independently specified work from the checkpoint (spinner, narrow module warning, local integration/regression) is completed; next manual owner requires user-approved field bounds/required fields or explicit scoped exclusions and historical-entry cutoff. No global security/health defaults selected. No reset/revert/clean, commit/push/deploy or remote action performed.

### Batch 7 — independent Manual Core subtask execution (2026-12-26)

- Latest user direction overrides the prior blanket stop rationale: missing health bounds/late-entry policy blocks only dependent writes/evaluation, not independently specified pure data logic. No late-entry window, medical bound, required health default or business threshold is selected.
- **T08/T10 pure Nutrition subtotal subset:** `summarizeNutrients` summarizes an owner-selected confirmed-item collection, with per-nutrient known subtotal/count, missing count and completeness; no items → no_data; known 0 stays 0; partial values never become full totals; no calorie derivation from macros, target/portion/provenance conversion or claim of complete daily intake. Finite/type/null/overflow validation is technical only, not medical safety. RED 4 missing-helper tests → GREEN domain 26/26, typecheck/build PASS. No endpoint/table/confirmed write or candidate policy enabled.
- **T07 pure overlap-collection subset:** `findIntervalConflicts` returns conflicting owner IDs from a caller-authorized snapshot, excludes only an explicitly edited record ID, accepts touching half-open endpoints, validates empty-candidate cases, and never auto-merges/deletes/rewrites records. RED 3 missing-helper tests → GREEN domain 29/29, typecheck/build PASS. This is not an atomic D1 write guard; serialization remains eventual owner responsibility. No health-duration or late-entry limit chosen.
- **T10 pure daily grouping subset:** `summarizeNutritionDays` groups confirmed owner snapshots by immutable occurredAt + explicit reporting zone; no implicit current time/UTC fallback, no absent-day zero fill, no daily-intake-completeness claim. Duplicate record IDs rejected; stable event/id order makes aggregation deterministic across client input order; reporting date helper extracted without changing behavior. RED 3 missing-helper tests → GREEN domain 32/32, typecheck/build PASS; midnight/regroup/DST repeated-time cases covered. Not persisted Nutrition CRUD or production endpoint.
- Worker runtime assertions and real Chromium bundle fixture extended with matching fixed partial-zero Nutrition and adjacent/edit-self sleep cases. No UI health metrics added before owner data/policies exist.
- **Fresh batch 7 verification:** shared/controller/CI **73/73**, Worker API **33/33**, Web Chromium **4/4** = **110/110 PASS**, no skips. Domain typecheck/declaration build, inherited three-target compatibility, Mobile TypeScript, API full format/lint/typecheck, Web/Mobile/domain lint, Web/API builds and `git diff --check` PASS. Logs `/tmp/aivo-batch7-verification-EgumFw`. Device tests **NOT RUN**; no new Metro/device acceptance claimed. Existing API missing-secret harness warning remains. Read-only independent review found no important correctness defects in new pure helpers; persisted CRUD, medical policy and production endpoints explicitly not reviewed/implemented.
- Scope result: T07/T08/T10 now have additional verified pure Manual Core logic, independent of numeric bounds and late-entry windows. These tasks are **PARTIAL**, not blanket blocked and not full owner/API complete. Remaining writes/targets/reconciliation are gated per prerequisite, not all technical work globally. No arbitrary extra helper/scaffold is created to imply completion of unspecified contracts. No medical bounds/defaults or late-entry cutoff were selected; no commit/push/deploy.

### Batch 8 — HP-01 contract regression (2026-12-26)

- **Scope:** Added the HP-01 invalid-calendar-date regression only. `packages/contracts/test/contracts.test.ts` now rejects impossible dates (`2024-02-30`) and invalid non-leap February 29 (`1995-02-29`) while preserving the existing future/date-only checks. No schema, business rule, catalog, timezone, persistence, API, UI, onboarding, migration or Batch 7 implementation was reopened.
- **Verification:** focused Health Profile/package tests **12/12 PASS**; `pnpm --filter @aivo/contracts check-types` PASS; `build` PASS; `check-compat` PASS; `git diff --check` PASS. Editor diagnostics for `node:test`/`node:assert/strict` are outside `packages/contracts/tsconfig.json` (which includes `src` only); package commands remain green and no dependency was added.
- **Remaining blockers:** catalog ID enforcement, reporting-timezone DOB cutover, numeric health bounds, Health Profile persistence/API, health onboarding, leap-day product convention and sensitive client storage remain unresolved or out of this slice. No device tests, commit, push or deploy.

### Batch 9 — approved MVP unblock decisions (2026-12-26)

- **Authority:** User approved the consolidated AIVO MVP decision batch. This opens eligible manual owner slices while preserving all production activation, privacy, security and external-provider gates.
- **A1:** numeric validation is technical-only; apply intrinsic type/domain constraints and do not invent medical thresholds or target formulas.
- **B1/B2:** reporting timezone is server-managed with snapshots; product date calculations use 28 February for a 29 February anniversary in non-leap years. This is not a new legal age-verification rule.
- **C1:** historical entries are allowed without an arbitrary cutoff; preserve `occurredAt`, `createdAt`, ownership, versioning and correction integrity.
- **D1/D2:** Goals Core owns targets and effective-date timezone snapshots; no unapproved bounds or formulas.
- **E1/E2:** explicit Workout Finish is required for completed state; partial remains distinct; Planner uses explicit owner links and reconciliation records.
- **F1:** server-side D1 persistence may be implemented for local/test execution. No persistent client health cache. Production health-data storage remains inactive until privacy, retention, deletion and security requirements are separately approved.
- **G1:** external AI calls and production pose/media processing are deferred from MVP; no raw camera frame/video upload or persistence.
- **Reclassification:** T05/T06/T07/T08/T09/T11 and their eligible manual subtasks are no longer blocked by the consolidated gates above. Remaining field-specific formulas, medical bounds, privacy activation, external providers, device evidence and lifecycle activation remain gated. T30 stays deferred.
- **Next execution slice:** T05 Health Profile server-side owner persistence/API, using the approved HP-01 contract and existing D1 ownership/version patterns; no client persistence or production activation.
- **Execution:** Added `health_profiles` D1 table and authenticated `GET/PATCH /api/health/profile` owner routes. PATCH preserves `null` versus `[]`, rejects invalid HP-01 payloads, uses server-owned version/timestamp and returns version conflicts without silent overwrite. No userId input, client cache, onboarding completion, production activation or health bounds were added.
- **Verification:** Health Profile API tests **3/3 PASS**; full API suite **36/36 PASS**; API `typecheck` PASS; `git diff --check` PASS. Test harness retained the existing missing real `BETTER_AUTH_SECRET` warning and used isolated test bindings. No remote migration, device test, commit, push or deploy.
- **Contract/docs follow-up:** Added `healthProfileSectionSchema` and `HealthProfileSection` to shared contracts; OpenAPI now publishes strict `HealthProfileUpdate`, `HealthProfileSection` and `/api/health/profile` GET/PATCH operations. Contracts **13/13 PASS**, typecheck/build/three-target compatibility PASS; API docs/regression **36/36 PASS** and typecheck PASS.
- **Historical record:** Health onboarding persistence/completion was implemented in Batch 9 using approved adult eligibility, reporting timezone and leap-day product-date rules. The current next eligible owner slice is not health onboarding; it is a manually specified Tracking/Nutrition/Goals/Workout subtask whose DTO and correction semantics are complete. No automatic account lock/delete, production activation or client health cache was added.
- **Health onboarding execution:** Added separate `health_onboarding` D1 persistence and authenticated `GET /api/health/onboarding` plus `POST /api/health/onboarding/complete`. Completion reads only server-owned Health Profile and Preferences, applies 18+ DOB eligibility in the saved reporting timezone, applies the approved 29/02→28/02 product-date convention, rejects missing/invalid profile or timezone with `422 VALIDATION_FAILED`, and never mutates auth onboarding or locks/deletes accounts. OpenAPI publishes both routes and their status schema.
- **Verification:** Health onboarding focused regression **4/4 PASS** (included in API **40/40 PASS**); API typecheck PASS; domain-core eligibility regression **32/32 PASS** with check-types/build PASS; contracts **13/13 PASS** with check-types/build/compatibility PASS; OpenAPI reference tests PASS; `git diff --check` PASS. Existing missing real `BETTER_AUTH_SECRET` harness warning remains; no remote migration, device test, commit, push or deploy.
- **Next eligible slice:** T08 Manual Nutrition contract/readiness is documented in [`docs/superpowers/specs/2026-12-27-t08-manual-nutrition-core-design.md`](../superpowers/specs/2026-12-27-t08-manual-nutrition-core-design.md). It is not implementation authorization: exact DTO approval is required before contracts, migration, API or UI code. No client health cache or production activation.

### Batch 10 — T07 Manual Tracking Core execution checkpoint (2026-12-27)

- **Scope completed:** Implemented the approved manual Tracking MVP slice for water actuals, sleep actuals and explicit check-ins: shared strict Zod/TypeScript DTOs, additive D1 migration, owner-scoped CRUD, verified-session ownership, UTC timestamps, server-derived sleep `occurredAt`, half-open overlap rejection, optimistic `expectedVersion` conflicts, append-only correction revisions, soft-delete tombstones, server-authoritative Preferences timezone reporting, safe errors and OpenAPI documentation. Target achievement, metrics/percentages, Planner reconciliation, recommendations, provider/AI integrations, client health cache, automatic replay, medical bounds and late-entry cutoffs remain excluded.
- **D1 atomicity evidence:** Sleep create/update use the owner mutation-lock row and guarded overlap predicates inside one `DB.batch()` boundary; rejected overlap mutations therefore do not persist a record/revision. No standalone SELECT → application decision → INSERT protocol was introduced.
- **Verification:** Contracts tracking tests **18/18 PASS**; API focused tracking/repository/docs tests **53/53 PASS**; contracts typecheck and API compatibility PASS; API format/lint/typecheck **25/25 files PASS**; API Worker build PASS (**793 modules transformed**); `git diff --check` PASS. The first post-refactor focused run exposed a persisted update decoder regression; it was fixed by excluding server-owned `id` and `expectedVersion` from `data_json`, then the fresh focused run passed **53/53**.
- **Warnings and limits:** API test harness retains the existing missing real `BETTER_AUTH_SECRET` warning and uses isolated test bindings. D1 behavior is verified against the local test Worker/database only; production database migration, live deployment, device/native interaction, browser production behavior and real user data were not tested. No commit, push, PR, remote migration or deploy was performed.
- **Remaining T07 blockers:** T07 remains PARTIAL at the master-plan level because measurement records, target evaluation, metrics/formulas, UI drill-down and production privacy/retention/deletion activation are outside this approved slice. The implemented manual Tracking slice is ready for independent review; next action is final branch review/checkpoint completion, not scope expansion.

#### Approval inputs for dependent Manual Core slices (not prerequisites for the pure subsets above)

| Slice affected                     | Exact decision/value still needed                                                                                                                                                                                     | Already safe/implemented without it                                                                                 |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Profile/measurement writes T05/T07 | Supported field set + required/nullability and approved min/max per heightCm, weightKg, each circumference/bodyFat field; identify approver/source/effective version or explicitly exclude each bound-dependent field | Explicit preferences, date-only/adult eligibility except ambiguous anniversary, unit conversion, reporting grouping |
| Manual nutrient/portion writes T08 | Required vs optional portion fields; approved bounds/applicability per portionG, kcal, proteinG, carbsG, fatG (unknown stays null); no 4/4/9-derived calorie rule                                                     | Per-field finite/null validation, known/partial totals, local-day grouping and duplicate-ID rejection               |
| Water/sleep writes T07             | Actual DTO fields/requiredness and correction semantics for the selected MVP record types; target evaluation, duration/amount bounds and late-entry exception/cutoff policy remain separate OPEN decisions | Technical validation, UTC half-open overlap and edit-self conflicts, wake-date/reporting-date primitives; valid actual persistence is eligible under the MVP contract |
| Goals temporal T02/T06             | Goal timezone snapshot source (reporting zone at save vs explicit selection); leap-day anniversary 28/2 vs 1/3; exceptional local-midnight cutover behavior                                                           | Immutable instants, reporting regroup, unresolved leap-day boundary remains policy-required                         |
| Workout/Planner T09/T11–T16        | Exact Finish/partial persisted mapping; required set/rep/duration per exercise/template; explicit log/target intent per action/template; required/optional membership; unlink/relink/history policy                   | Existing pure progress/count invariants, actual fact remains distinct from achievement                              |
| Metrics T06/T07/T17–T21            | Per metric: schedule/eligible occurrences, numerator, denominator, missing-day handling, target/tolerance and approved formula/version                                                                                | Explicit raw facts/subtotals and unknown/partial metadata; no invented percentages                                  |
| Retryable owner mutations T01/T09  | Idempotency retention/retry guarantee and cleanup policy, plus exact owner mutation/reconciliation signatures                                                                                                         | No automatic replay; version conflict and uncertain-ACK handling already tested                                     |

Later-phase D09/D10/D13/D14/D15 activation decisions remain in the existing blocker register; they are **not** requested as prerequisites for pure/manual-independent work. Device acceptance requires an available authorized device and actual execution, never a Metro-build PASS.

## Tasks

### T00: Baseline and approval gate

**Files:** Create/update only planning Markdown; no application, SQL, config or dependency files.

- [ ] Confirm source baseline, current feature inventory and historical verification limits from `shared/05-repository-audit.md`.
- [ ] Record decisions as direct user approval or `chosen (ủy quyền)` under the 2026-12-26 mandate; preserve partial/value/evidence blockers and all prior approvals. Không tự approve master plan.
- [ ] Approve contract namespace, ownership table, time semantics and error vocabulary before implementation work.
- [ ] Exit condition: master plan reviewed; coding approval remains a separate explicit gate.

### T01: Shared contracts and validation baseline

**Produces:** canonical DTOs, runtime schemas, typed errors, `ReadSection<T>`, version/idempotency primitives and API client transport boundary.

- [ ] Lock `version`, body `expectedVersion`, `Idempotency-Key`, cursor and error envelope contracts.
- [ ] D23 chọn Zod 4 ở mức kế hoạch. Trước implementation, khóa exact version/import exports và kiểm chứng strict/type inference/DTO parsing trên API/Web/Mobile; không dùng transitive import làm dependency contract. Chỉ thêm direct dependency/lockfile sau coding approval, không upgrade stack để ép compatibility.
- [ ] Write contract tests for malformed payloads, ownership, version conflict, idempotency same/different payload and CORS methods/headers.
- [x] Verify OpenAPI lists implemented routes only (local API docs tests, recursive `$ref` integrity; batches 4–5).
- **Gate:** D23 and contract approval.

### T02: Time, units and deterministic calculation core

**Produces:** pure date/time grouping and unit helpers; no persistence.

- [ ] Implement UTC instant, IANA local-day, DOB date-only, reporting timezone and fixed plan timezone semantics after D08.
- [ ] Cover midnight, DST, sleep wake-date, workout start-date, measurement ordering and effective dates. D08 acceptance: sleep 23:00→07:00 thuộc wake-date; workout 23:50→00:20 thuộc start-date; đổi reporting timezone không sửa UTC instants; travel không tự reschedule plan. Giữ `occurredAt` khác `recordedAt`; DST ambiguous/nonexistent local input, effective-date cutover và late-entry limits còn cần định nghĩa, không tự coi đã được duyệt.
- [ ] Keep health formulas explicit; no diagnostic labels or auto calorie deficit without D18.
- **Gate:** D08 and D18.

### T03: Request client, cache and failure primitives

**Produces:** transport-injected Web/Mobile request primitives with user/date/timezone/source-version cache keys.

- [ ] Implement loading/error/stale/offline state mapping, abort/late-response rejection, 409 form retention and retry intent preservation.
- [ ] Test account switch, logout purge, uncertain timeout reconciliation and no cross-user cache reuse.
- [ ] D15 chosen A: do not create an automatic mutation queue; user-scoped read cache/local drafts only. Verify health cache/draft persistence remains disabled until storage/encryption approval; timeout reconciles before retry and conflicts retain input for review.
- **Gate:** D15 policy chosen; concrete storage/encryption approval required before health persistence; coding approval remains separate.

### T04: Auth/session continuity

**Files:** existing auth wrappers plus focused tests; preserve Better Auth routes and identity shape.

- [ ] Verify Web cookie and Mobile native cookie adapter behavior across relaunch, expiry, sign-out and unauthorized responses.
- [ ] Keep OTP-only identity contract; do not add password or bearer auth.
- [ ] Add account-switch/session cache isolation tests and safe telemetry redaction.

### T05: Health Profile, Preferences and health onboarding

**Produces:** owner services and additive schema for profile/preferences/onboarding version.

- [ ] Implement validated profile, preference, locale/units/timezone and health onboarding without reusing welcome `onboarding.completed` as health completion.
- [ ] Preserve explicit null vs empty list and mark active plans `reviewRequired` when source profile changes.
- [ ] Test D18 eligibility A: missing/invalid DOB and under-18 cannot complete health onboarding; UI explains and permits correction of wrong DOB. Refusal does not lock/delete auth account or mark health onboarding completed. Evaluate age from date-only DOB against the current date in the user's reporting timezone. Test the day before/on the 18th birthday and an instant when UTC and reporting-zone dates differ; use reporting-zone date. Test missing/invalid reporting timezone requires explicit confirmation of a valid IANA timezone before completion; never silently fallback UTC or lock/delete auth account. Final error copy follows these semantics.
- [ ] Add Web Profile and Mobile Settings vertical slices with real persistence, unavailable states and partial-save reporting.
- **Gate:** D18, D22 and D23.

### T06: Goals and target versions

**Produces:** effective-dated Goals owner, immutable baseline/version history and progress calculations.

- [ ] Lock goal types, formula/denominator, target ownership and Reset semantics under D19/D20.
- [ ] Implement numeric progress with missing/invalid/zero-denominator states; preserve actual text when UI bar clamps.
- [ ] Add Web Goals and Mobile goal editing acceptance, including historical version behavior.
- **Gate:** D18–D20.

### T07: Health Tracking Core

**Produces:** measurements, water, sleep, activity/check-in owner records and summaries.

**MVP contract mở theo Batch 9:** manual owner persistence/API chỉ nhận các record types và fields có technical contract rõ; không bật target achievement, health recommendations, consistency percentages hoặc production health-data activation. Server lấy identity từ verified session; client không gửi `userId`. Mọi record giữ `occurredAt`, server-owned `createdAt`/`recordedAt` khi áp dụng, source metadata, version và correction provenance. Historical `occurredAt` được phép ở mức C1; chưa có numeric late-entry cutoff, nên không tự thêm cutoff hoặc claim unlimited policy.

- [ ] Khóa exact DTO/schema cho MVP record types: measurement actual, water actual, sleep actual và explicit activity/check-in; required/nullability chỉ theo field contract đã được duyệt, không thêm health-bound rejection. Target fields/target evaluation, unsupported measurement fields và provider-import records không thuộc slice này.
- [ ] Implement manual CRUD with server-owned identity, versions, source metadata, correction provenance and deterministic ordering. Update/delete require `expectedVersion`; stale writes return conflict and preserve the submitted draft. No automatic retry/replay or client health persistence.
- [ ] Implement D08 grouping; manual sleep overlap chosen reject: reject conflicting create/edit against another record, preserve draft, no auto union/merge/delete. R19 technical choice: half-open `[start,end)`, `startA < endB && startB < endA`; test touching endpoints accepted, true overlap rejected, edit-self exclusion and persisted data unchanged on rejection. No invented health duration/amount bounds; duplicate activity/provider import remains gated. D20 explicit check-ins belong to Tracking; missing log remains unknown and reminder alone creates no actual. Do not emit consistency percentage until denominator/formula/schedule approved.
- [ ] Add focused API/contract tests for ownership isolation, version conflict, historical correction, deterministic ordering, no-data/partial states and cross-midnight read grouping. UI drill-down remains a follow-up slice and must show unavailable reasons for unsupported target/metric states.
- **Gate:** D08, D20 and D22 for this scoped manual contract; R01/R07/R10 remain gates for bounds, late-entry policy and metrics.

### T08: Manual Nutrition Core

**Produces:** confirmed meal logs/items, nullable nutrients and daily/trend read models.

**2026-12-27 implementation checkpoint:** Manual confirmed meal CRUD/API primitives are implemented on branch `feat/t08-manual-nutrition-core` as uncommitted work: strict shared DTOs, D1 meal/item/revision tables, verified-session owner routes, UTC `consumedAt`, server timestamps, optimistic concurrency, append-only revisions, soft-delete tombstones and OpenAPI publication. Concurrent update/delete regression coverage now verifies one winner, one `VERSION_CONFLICT`, no duplicate revisions and no item replacement side effects; a unique `(user_id, meal_id, source_version, operation)` revision index makes the mutation batch rollback on competing writes. Verification: contracts 19/19, API 49/49, API worker/type/lint/format check PASS, contract compatibility PASS, workspace check-types/lint/build PASS, `git diff --check` PASS. Daily/trend summaries, Planner reconciliation, targets, percentages, AI/catalog provenance expansion, device verification and production migration remain out of scope and unverified.

- [ ] Implement manual create/edit/delete with canonical units, per-field unknowns, source and completeness metadata.
- [ ] Keep planned meals and confirmed meals separate; no total derived from missing values and no forced 4/4/9 calories.
- [ ] Add Mobile Meal and Web Nutrition slices before photo/voice AI; test retry/idempotency and owner summaries.
- [ ] Test D11 provenance: unknown nutrient remains null; user-entered, AI-estimated and verified catalog values remain distinguishable through review/edit/save; confirm does not convert estimate into verified value. No AI/catalog availability required for manual log.
- **Gate:** D11 and D19 for targets.

### T09: Reconciliation and linked-result protocol

**Produces:** typed result links and reconciliation service used by Planner, Nutrition and Workout.

- [ ] Validate `(user, resultType, owner record, planVersion)` on every link; never match by name/time.
- [ ] Define edit/delete recomputation, skipped-then-log and explicit reopen behavior under D05–D07.
- [ ] Test concurrent linking, duplicate retry, stale links and historical plan regeneration. R05 approved: cùng primary actual không complete nhiều actions; preserve independent owner records/read aggregation, no automatic link migration.
- **Gate:** D05–D07.

### T10: Nutrition read models and cross-screen equality

**Produces:** daily/trend summaries consumed by Home, Dashboard, Nutrition and Reports.

- [ ] Build summaries from Nutrition Core only, exposing no-data, partial and known-zero distinctly.
- [ ] Verify same user/local date/timezone/source revision yields identical totals on Web and Mobile.

### T11: Manual Workout Core

**Produces:** exercise catalog, sessions, sets, pause/checkpoints, history and summaries without camera.

- [ ] Lock lifecycle, active-session cardinality, pause reason, partial completion and duration policy under D04/D05.
- [ ] Implement manual rep/set entry, version checks and auditable corrections.
- [ ] Test zero-rep/partial-set does not automatically complete Planner; distinguish persisted session-end fact from planned requirement achievement; preserve checkpoints/audit/reconciliation. Exact finish/completion thresholds remain OPEN, no invented status or fake completed result.
- [ ] Add tests for interruption, pause, cancellation, overlap and completed-session summary. R02 approved: resume hoặc explicit end/cancel paused trước session mới; R03 explicit Finish phải giữ actual end fact khác planned achievement. Exact persistence/status mapping/requirements chờ parameter review; không fake completion.
- **Gate:** D04–D05 and D10 for any camera-dependent claim.

### T12: Workout reconciliation and read models

- [ ] Link completed sessions to typed plan actions only after server ACK.
- [ ] Recompute plan status/progress after actual edit/delete, with provenance + audit trail; preserve actual records when plans regenerate. Test skipped stays skipped unless explicitly reopened; uncertain reconciliation is pending/unavailable, not completed. Retention remains D14.
- [ ] Expose Fitness summaries/history with pagination, filters and unavailable motion-quality state.
- **Gate:** D05–D08.

### T13: Mobile Coach manual vertical slice

- [ ] Implement Coach screen using Manual Log Rep and Workout Core; camera controls remain unavailable until native gate.
- [ ] Test session state, manual fallback, permission denied and safe navigation.

### T14: Planner versions and daily actions

**Produces:** daily plan/version/action persistence and review lifecycle.

- [ ] Implement draft → pending_review → active → completed/superseded with reject preserving active version.
- [ ] Implement date/timezone query, `reviewRequired`, action statuses and typed targets after D04–D08.
- [ ] Use idempotent accept/reject/update; enforce one active version per user/local day/plan timezone.
- **Gate:** D04–D08, D19 and D20.

### T15: Planner reconciliation and Daily Plan UI

- [ ] Implement explicit meal/workout/water/sleep result links and completion policy; Start never auto-completes.
- [ ] Water/sleep tests: valid persisted actual completes logging, not necessarily target achievement; log-intent action needs valid actual, target-intent action needs approved planned target achieved. Intent unknown or target/threshold unapproved stays OPEN; no label-based guessing, multiple primary links or double-count. Preserve actual save independently of pending Planner reconciliation.
- [ ] Test D06: lưu actual sau skip nhưng giữ skipped; retry explicit reopen có cùng result/audit intent, không duplicate completion; chỉ reconciliation hợp lệ sau reopen mới đánh giá lại completion. Verify skipped nằm denominator, cancelled không nằm denominator, past plan không sửa trực tiếp và không tự completed lúc hết ngày. Giữ `occurredAt`/`recordedAt` riêng; áp dụng D07/D08 đã chốt, không tự bổ sung late-entry policy.
- [ ] Add Mobile Daily Plan and its conflict/retry/regenerate/skip acceptance tests.
- [ ] Keep unavailable upstream actions honest and preserve historical actuals.

### T16: Planner cross-platform read contract

- [ ] Provide daily plan snapshots and action counts to Home, Dashboard and Goals. R06 approved: explicit close giữ counts/progress, closed không là completed; required/optional/metadata còn OPEN, không midnight auto-close hoặc tự thêm status.
- [ ] Verify denominator, cancelled display, skipped behavior and partial source failure after D05/D06.

### T17: Web Profile/Wellness/Fitness vertical slices

- [ ] Implement shared authenticated shell, route boundaries and date/unit controls without introducing a router unless reviewed.
- [ ] Map every visible control to owner query/mutation and test responsive/keyboard/focus behavior.
- [ ] Preserve Stitch sections and show unavailable reasons where owner or policy is absent.

### T18: Web Nutrition and Goals vertical slices

- [ ] Wire Nutrition to confirmed meal read models and Goals to versioned target/progress contracts.
- [ ] Test filters, nullable metrics, target reset gate, effective dates and edit ownership.

### T19: Home and Dashboard aggregators

- [ ] Build Mobile Home and Web Dashboard as read-only compositions with independent section failure.
- [ ] Do not add mutable summary tables or demo arrays; test cross-screen equality, gaps, no-data and unavailable states.
- [ ] Add accessible chart/table fallback and source/completeness metadata.

### T20: Analytics and Insights

- [ ] Add Web reports-ready analytics for Fitness/Wellness/Nutrition using owner summaries and bounded cursor/range queries.
- [ ] Insight text may describe deterministic facts with IDs/timeframe/completeness only; suggestions require user review.
- **Gate:** D18–D20 and report scope approval.

### T21: Reports and export distinction

- [ ] Implement Reports CSV/PDF only after reproducible snapshot and authorization policy; keep Privacy JSON/CSV separate.
- [ ] Test custom/weekly/monthly ranges, compare periods, missing vs zero, formula-injection mitigation and authorized download.
- **Gate:** D14 and D22.

### T22: AI platform boundary

- [ ] Choose provider/model only after D09, consent, retention, region, quota/cost and structured-output policy are approved.
- [ ] Implement server adapter with bounded input/output/retry, snapshot source versions, redacted logs and draft-only response.
- [ ] Keep manual flows fully usable when AI is unavailable.
- **Gate:** D09/D11/D18.

### T23: Meal photo/voice AI

- [ ] Add validated media limits, consent, EXIF handling and ephemeral retention only after policy approval.
- [ ] D11: support food name recognition, ingredient analysis, portion estimation and grounded calorie/macro suggestions as editable draft only; explicit review/confirmation creates Nutrition record with idempotency key, preserving source provenance. Unknowns remain null; no fabricated nutrients or required first-release catalog. Provider/model/API remain approval-gated under D09; catalog integration later requires source/license/reliability/update policy approval.
- [ ] Test invalid media, timeout, uncertain result and no automatic save.

### T24: Planner AI generation

- [ ] Generate validated plan drafts from profile/goals/catalog/allergies and source revisions.
- [ ] Changed source revision produces `reviewRequired`; accept remains optimistic-concurrency protected.
- [ ] Test provider failure and manual plan fallback.

### T25: Native pose feasibility

**Status: BLOCKED / NOT TESTED.** D10 policy chosen, không phải feasibility PASS; coding chưa được phép. Gate này phải thực hiện trước package selection/native bridge implementation; cách chạy feasibility tối thiểu phải được review, không ngầm cài package hoặc scaffold bridge để vượt gate.

- [ ] Sau authorization, kiểm tra current official docs cho SDK/device compatibility; xác định một exercise, một device/OS target và một camera angle.
- [ ] Trình duyệt confidence thresholds, hysteresis rules, test protocol, rep-counting accuracy targets, performance targets và thermal/battery acceptance criteria; không tự đặt giá trị.
- [ ] Tách rep counting và form assessment thành acceptance/validation độc lập; không suy form PASS từ rep PASS.
- [ ] Test thực tế: normal/low lighting, front/back camera, partial occlusion, camera angle variation, out-of-frame movement và thermal throttling; đo battery/thermal theo criteria đã duyệt.
- [ ] Produce evidence-backed go/no-go record với device/OS, exercise/angle, approved criteria, measured results và unverified conditions. Không PASS khi chưa có actual test; không công bố accuracy/form safety/calorie accuracy chưa đo.

### T26: On-device MediaPipe adapter

- [ ] Implement lifecycle-safe camera/permission/inference adapter with no raw frame upload and no persisted per-frame streams.
- [ ] Freeze inference/timer on background, lock or permission revoke; retain manual fallback.
- [ ] Test allowed redacted fixtures and resource release on actual device.

### T27: Pose-to-workout acceptance

- [ ] Integrate confidence-gated full-cycle rep state machine with Workout Core checkpoints.
- [ ] Test unsupported angle, low confidence, jitter, partial cycle and manual correction. Low confidence không auto-count hoặc đưa form assessment chắc chắn; phải hướng dẫn chỉnh camera và giữ manual fallback.
- [ ] Record independent rep-counting and form-assessment results; neither result grants the other acceptance. Không persist full landmark streams hoặc upload raw frames/video.
- **Gate:** D10 policy chosen; actual feasibility/criteria/device acceptance still BLOCKED, không tự PASS.

### T28: Privacy, account export and delete

**D14 chosen A principles; activation BLOCKED.** Require explicit confirmation + recent OTP reauth, category-scoped export without auth secrets, authorized expiring downloads and audited delete jobs. Không bật cho tới khi retention, cancel window và cleanup policy được duyệt; không tự đặt thời hạn hoặc báo integration PASS. D21/D24 và coding approval vẫn là gate riêng.

- [ ] Lock D14 retention, categories, reauth, job/archive and legal exceptions before implementation.
- [ ] Implement D14 recent OTP reauth after approving challenge details and D24 UX; never add password reauth. Test missing confirmation, missing/stale reauth, cross-user job/download, expiry, exclusion of auth secrets and audited deletion failure/pending states; controls remain unavailable before retention/cancel window/cleanup approval.
- [ ] Implement same-user bounded export, expiring download and explicit delete job only after lifecycle policy exists.
- **Gate:** D14, D21, D24.

### T29: Notifications

**D13 chosen A:** local reminders trước; push infrastructure ngoài scope này. Task vẫn BLOCKED vì chưa có coding approval, chưa chốt schedule/quiet hours/timezone và activation scope.

- [ ] Chốt schedule, quiet hours, timezone/travel behavior, dedupe, cancellation/reschedule và deep links; không tự suy reminder behavior từ D08.
- [ ] Sau approval, implement local reminders với app opt-in tách biệt OS permission; không claim delivery từ toggle, không fake badge/unread state.
- [ ] Test opt-out, OS permission denied, pending schedule, plan version changes, dedupe/cancel và timezone/quiet-hours behavior theo policy được duyệt; không gọi push provider.
- **Gate:** D13 policy chosen; concrete reminder policies, activation scope và coding approval vẫn bắt buộc.

### T30: Billing and entitlements

**D12 = A: DEFERRED / OUT OF INITIAL RELEASE.** Giữ roadmap, không triển khai billing ở release đầu. Settings/Profile phải giữ thiết kế nhưng Upgrade/Manage/Restore unavailable kèm lý do; không fabricate Free/Pro, giá hay entitlement. Test initial-release UI không gọi purchase/manage/restore flow hoặc báo fake success. Các checkbox integration dưới đây chỉ được thực hiện sau scope/provider approval riêng.

- [ ] Select provider/products/storefront and server verification under D12.
- [ ] Implement idempotent callbacks, renew/cancel/grace/restore and unavailable UI until entitlement is verified.
- [ ] Never hardcode Pro, price or paid access.

### T31: Session management and connected accounts

- [ ] Verify Better Auth provider support before exposing list/revoke-other/connected-account wrappers.
- [ ] D21 selected conservative scope: no new session/connected-provider endpoints or enabled controls in this handoff. Preserve existing logout; test unavailable states contain no fake rows/actions. Future session list/revoke-other/linking requires separate security/policy/provider evidence and approval, then ownership/account-switch/revocation tests.
- **Gate:** D21/D24.

### T32: Offline and lifecycle hardening

- [ ] Choose cache storage/encryption/browser threat model under D15; preserve credentials in existing approved storage.
- [ ] D15 release scope has no automatic mutation queue. Any future queue needs separate scope approval; preserve timeout intent/idempotency for reconciliation, not automatic offline replay. Test user-scoped cache/drafts, persistence approval gate, uncertain timeout and manual 409 review.
- [ ] Test offline local logout/revocation pending, restart, account switch and deletion/export exclusions.
- **Gate:** D14/D15.

### T33: Verification and release smoke

- [ ] Expand smoke beyond root shell and unauthorized `/api/auth/me` to `/login`, landing interactions, authenticated route gate and approved API health checks.
- [ ] Run app-specific typecheck/lint/tests/builds without treating generated source or old audit output as fresh evidence.
- [ ] Verify Web interactions with browser automation, native flows on an actual device when available, API endpoint behavior and cross-platform equality.
- [ ] Record all unverified live email, Cloudflare, R2, provider, device and production deployment conditions.
- [ ] Deploy only under separate explicit authorization; main push can trigger CI deploy/migration.

## Release Slices

### Slice A — Foundation and manual core

T00–T11 (T09 là protocol trước wiring), T13 và T17 theo dependencies; T12 wiring sau T14 ở Slice B. D17, D18 và D19 đã chọn A; D18 còn numeric bounds/eligibility mechanics, D19 đã chọn Reset disabled cho tới khi có approved defaults; goal type rollout cần chi tiết theo phase. D23 và mọi gate còn mở của task phải được chốt, hoặc task liên quan được loại khỏi release bằng quyết định rõ ràng. Deliver authenticated contracts, Profile/Preferences/Goals, Tracking, manual Nutrition and manual Workout with tests and owner read models.

### Slice B — Planner and product UI

T14–T21. Deliver Daily Plan, five Mobile screens and eight Web screens incrementally, using real data and honest unavailable states. Aggregators follow owner data; they do not wait for AI.

### Slice C — Optional integrations

T22–T27. AI meal/planner and native pose require separate provider/feasibility/consent gates. Manual flows remain release-capable without them.

### Slice D — Lifecycle and platform

T28–T32. Privacy, sessions, offline, notifications and billing require their own product/legal/provider decisions. Disabled or unavailable UI is the correct state until each backend workflow is verified.

### Slice E — Verification and release

T33 runs after each slice and again before any release candidate. Historical audit results remain historical; each new result records command, date, environment and scope.

## Decision Review Matrix

[Decision Review Matrix R01–R24](AIVO-DECISION-REVIEW-MATRIX.md) tổng hợp toàn bộ blocker B01–B11 bên dưới: Decision IDs, vấn đề, phương án, Recommended, trade-offs, risk và tasks. Đây là phụ lục quyết định của master plan này, không là execution plan cạnh tranh. R19 half-open sleep interval đã chọn technical; người dùng đã duyệt hướng A R01–R10 với giới hạn R07 không unlimited/cutoff, R09 leap-day OPEN, R10 percentages unavailable trước formula approval. [Bảng review parameters](../shared/10-review-parameters.md) tách bounds, session/intent, temporal và metric definitions. Direction APPROVED không là parameters APPROVED hoặc verification PASS. Câu hỏi cần user xác nhận được gom thành một nhóm trong matrix; không hỏi numeric activation gates của phase sau để mở manual flow.

## Blocker register — sau xử lý tự động 2026-12-26

**Không còn D20–D24 hoàn toàn chưa được phân loại; vẫn còn phần OPEN dưới đây.** Chọn policy không tự khóa numeric values hoặc chứng minh implementation. User đã cho phép incremental implementation; chỉ task/subtask thiếu policy/dependencies/permissions/evidence tiếp tục BLOCKED, không blanket chờ full-plan approval. D17 manual-first, D12 billing deferred và mọi quyết định trực tiếp trước đó giữ nguyên.

| Ref / quyết định  | Phần còn OPEN / BLOCKED                                                                                                                                                                                                                                                                                                                                                                                                   | Task ảnh hưởng             | Cách mở gate                                                                                                                                                                                                                 |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| B01 / D18         | **Đã chọn 18+ theo DOB và nhánh A:** thiếu/sai DOB hoặc under-18 không hoàn tất health onboarding, có giải thích/cho sửa DOB sai, không khóa/xóa auth account. Ngày tính tuổi đã chọn: ngày hiện tại theo reporting timezone của user. Timezone thiếu/không hợp lệ đã chọn A: yêu cầu xác nhận timezone hợp lệ, không fallback. Còn numeric health input bounds; final copy là engineering detail theo approved semantics | T02, T05–T08, T11, T18–T20 | Không tự thêm verification/support flow hoặc health/privacy values chưa duyệt                                                                                                                                                |
| B02 / D04–D05     | R02–R06 A direction APPROVED: resume/end-cancel paused trước session mới; explicit Finish end fact khác achievement; explicit intent mapping; primary actual chỉ complete một action; explicit close ≠ completed. Còn exact requirements/thresholds, per-template intent/targets, required/optional, persisted representation/relink mechanics                                                                            | T09, T11–T16               | Điền bảng parameters, không tự thêm enum/threshold hoặc bỏ checkpoints/audit; verification chưa PASS                                                                                                                         |
| B03 / D08         | R07 A direction approved nhưng window/cutoff OPEN, không unlimited; R08 user disambiguation/repair approved; R09 start-of-local-date cutover approved, server-managed goal timezone snapshot và DOB 29/02→28/02 product-date convention đã được duyệt; exceptional midnight evidence còn cần khóa. Manual sleep overlap reject giữ nguyên                                                                                 | T02, T06–T18               | Implement/test timezone snapshot và DST cutover; không tự chọn late-entry cutoff hoặc mở rộng leap-day rule thành legal policy                                                                                               |
| B04 / D20         | Habit definitions/schedule, denominator và formula consistency; goal formulas ngoài phần đã có yêu cầu                                                                                                                                                                                                                                                                                                                    | T06, T07, T17–T21          | Có metric definitions và approval trước phần trăm; owner views khác không cần fake số để unblock                                                                                                                             |
| B05 / D23         | Zod 4.6.6/direct dependency và local source/type/build boundary đã verified; actual native-device runtime acceptance còn NOT VERIFIED                                                                                                                                                                                                                                                                                     | T01–T04 consumer evidence  | Batches 2–5 có lockfile/runtime/schema/type/build evidence; Metro export không thay device test. Full domain contracts/idempotency vẫn có gates riêng                                                                        |
| B06 / D15         | Storage/encryption/browser threat model, local draft recovery/cleanup và offline logout pending-revocation UX                                                                                                                                                                                                                                                                                                             | T03, T04, T32              | Memory-only sensitive cache/drafts trước approved storage/encryption; không hứa restart recovery, không automatic mutation queue. Không hỏi lại cache strategy; chỉ hỏi khi chọn persistence tạo privacy/security policy mới |
| B07 / D09–D11     | Provider/model approval, concrete consent/minimization/retention/region, budgets/quota/timeout/media limits; catalog source/license/update nếu thêm                                                                                                                                                                                                                                                                       | T22–T24                    | Approval và provider evidence trước AI enablement; D17 manual release không chờ AI                                                                                                                                           |
| B08 / D10         | Exercise/device-OS/angle, approved thresholds/hysteresis/protocol/accuracy/performance/thermal-battery, actual measurements                                                                                                                                                                                                                                                                                               | T25–T27                    | Feasibility BLOCKED / NOT TESTED; không tự PASS. Không chặn manual Workout                                                                                                                                                   |
| B09 / D13         | Notification schedule/quiet hours/timezone/travel, dedupe/cancel và activation scope                                                                                                                                                                                                                                                                                                                                      | T29                        | Người dùng chốt values/scope trước enable; không push                                                                                                                                                                        |
| B10 / D14/D21/D24 | Export categories/expiry/retention/cancel window/cleanup, OTP attempts/expiry/binding mechanics, final UX copy, future session/linking security policy                                                                                                                                                                                                                                                                    | T21, T28, T31–T32          | Privacy/security/legal approval; lifecycle/session controls mới vẫn unavailable. D24 A chỉ chọn semantics                                                                                                                    |
| B11 / release     | Exact DTO signatures, schema constraints, migration filenames, per-task test paths/RED→GREEN assertions và full plan review                                                                                                                                                                                                                                                                                               | Mỗi slice được duyệt       | Hoàn thiện trong chính master plan sau các policy liên quan; không scaffold code/schema để lấy approval ngầm                                                                                                                 |

### Điều phối phần chưa bị chặn

- D20/D22 ownership và UI mapping có thể hoàn thiện tài liệu ngay; công thức chưa duyệt chỉ chặn metric tương ứng, không ép Tracking/Wellness trở thành all-or-nothing.
- D23 structure và hướng Zod 4 là quyết định technical có căn cứ architecture/local lockfiles và official-doc review. Root lock có `zod@4.4.3`/`4.6.6`, API lock có `4.6.6` gián tiếp; không coi đó là direct shared dependency hoặc tự chốt exact version. Official docs [requirements](https://zod.dev/) và [basics](https://zod.dev/basics) được tra qua Context7 ngày 2026-12-26; kết quả current docs không bảo đảm khớp exact version. Không claim Metro/Worker/browser build PASS khi chưa test. API/Mobile/shared base có strict trong config đã đọc; Web strict cần kiểm tra effective config trước integration, không sửa config trong planning.
- B01–B04 chỉ hỏi phần numeric/important business policy thực sự còn thiếu; không hỏi lại Recommended hợp lý về timezone, DOB, overlap, local reminders hoặc cache. B06 chỉ cần approval cho persistence tạo privacy/security policy mới; memory-only cache/drafts không phát sinh gate hỏi riêng. B07–B10 thuộc integration/activation gates đã giữ unavailable; không hỏi budgets/retention/accuracy của phase sau như điều kiện bật manual logging.
- Không chọn ngầm default input bounds, retention, quota hoặc notification schedule để làm checklist xanh. Không tự phê duyệt master plan dù các Recommended đã được chọn.

## Review package bổ sung — chưa mở execution gates

[10-review-parameters.md](../shared/10-review-parameters.md) đã chuẩn bị: field inventory + candidate trustworthy references, explicit candidate action mapping, metric-definition proposals với coverage/missing handling. Không medical thresholds/minimum reps/sets/duration hoặc late-entry cutoff được tự chọn. Source/reviewer thiếu → bounds BLOCKED; intent/formula chưa approved → evaluation OPEN, percentages unavailable.

Technical review decision an toàn: tách ratio, binary target achievement, persisted actual và Planner completion; candidate evaluable-data rate bắt buộc được mô tả là observed-only và kèm coverage trong review, không diễn giải như all-days failure rate. Đây là nguyên tắc trình bày proposal, không tự approve formula. Weight goal/Planner progress approved semantics không đổi.

**Cần user approval, không tự chosen:** numeric bounds/required fields, workout requirements, action-template intent mapping, metric definitions và retryable-mutation retention/atomicity. Reporting timezone snapshot và DOB 29/02→28/02 product-date convention đã được duyệt trong MVP Batch 9; T02/T06 vẫn cần implementation/evidence cho temporal cutover. Không rewrite immutable UTC history. Candidate formulas T06/T07/T17–T21 vẫn chưa được áp dụng, T33 chưa chạy runtime verification.

## Approval matrix — A1–A7 và C1

Các mục dưới đây là **approval preparation**, không phải quyết định đã được tự phê duyệt. Batch 9 đã cho phép triển khai các owner slice có contract đủ rõ; chỉ phần contract/record types chưa khóa mới cần user chấp thuận trước khi mở. Không đưa medical thresholds, metric formulas, retention periods hoặc security limits vào mặc định.

| ID | Current contract | Proposed minimal MVP contract | Supported fields / nullability | API/DTO implication | D1 implication | Validation / remaining blocker |
|---|---|---|---|---|---|---|
| A1 | Technical-only intrinsic validation đã được duyệt; medical/business bounds còn OPEN | Cho phép parse finite/canonical values; field chưa có approved bound không bị gán threshold ngầm | Chỉ field được owner slice công bố; nullable chỉ khi contract ghi rõ; unknown khác zero | DTO phải phân biệt missing, `null`, zero và invalid; không tự thêm min/max | Store canonical values, source, occurredAt/createdAt, version; không lưu inferred health claims | Cần chốt supported field set, required/nullability và reviewer/source nếu bật bounds |
| A2 | Server-managed reporting timezone và immutable goal snapshot đã được duyệt; DST/local cutover evidence còn thiếu | Owner record nhận UTC instants; local date chỉ là derived read value từ explicit IANA timezone | `occurredAt` bắt buộc cho event records; `recordedAt` server-owned; timezone không fallback ngầm | DTO cần UTC timestamp và explicit reporting timezone/read context; không nhận local time mơ hồ như instant | Lưu UTC integer timestamps; không rewrite khi timezone đổi | Cần parser/test cho ambiguous/nonexistent local input và exceptional midnight |
| A3 | Goals Core sở hữu targets/effective versions; target formulas/bounds còn OPEN | Chưa mở target evaluation; chỉ cho owner actual persistence và raw summaries | Actual fields nullable theo owner contract; target không được fabricated | Không thêm target-achievement fields trước target contract | Owner tables tách actual khỏi target/version snapshot | Cần goal DTO, target semantics và effective-date implementation |
| A4 | Explicit Workout Finish khác achievement; partial distinct; intent mapping còn OPEN | T07 không suy Planner intent; valid actual có thể lưu độc lập với Planner | Water/sleep actual fields chỉ mở sau required-field contract; unknown giữ null | Owner DTO không chứa inferred completion; Planner link là contract riêng | Persist actual/version/audit; không tạo link nếu chưa có explicit intent | Cần action-template mapping và correction semantics |
| A5 | Retry conflict/uncertain ACK không tự replay; durable idempotency retention/atomicity còn OPEN | Single-attempt mutation, explicit reconcile trước retry; stale version trả conflict | `expectedVersion` bắt buộc cho update; idempotency key chỉ khi mutation contract yêu cầu | Error envelope phải giữ safe code/status, input draft retained; không replay tự động | Cần owner mutation table/protocol nếu durable idempotency được bật | Cần retention/cleanup và atomic owner-result decision |
| A6 | Unknown/partial/zero semantics đã được duyệt; metric formulas/schedules còn OPEN | Raw facts/subtotals và completeness được expose; percentage/score unavailable | Known zero giữ zero; unknown giữ null; partial không thành complete | Read DTO cần status/completeness/sourceRevision; không trả percentage giả | Read model derive từ owner facts, không mutable dashboard facts | Cần metric definition approval trước percentage hoặc target achievement |
| A7 | Privacy/security/lifecycle activation còn gated; no persistent client health cache | Server-side D1 local/test persistence được phép; production activation và client persistence chưa mở | Sensitive client drafts memory-only; no automatic mutation queue | API có owner authorization/versioning; không expose export/delete/session controls | Additive owner tables only after schema approval; no production migration in planning | Cần privacy/retention/deletion/storage approval cho activation |
| C1 | Historical entries được phép, không arbitrary cutoff; correction integrity bắt buộc | Cho phép `occurredAt` quá khứ; giữ `createdAt`, owner, version và audit; không sửa trực tiếp past Planner | `occurredAt` required cho actual; `createdAt` server-owned; correction fields không tự nullable nếu audit cần | Create/update DTO phải tách event time khỏi recording time và dùng expectedVersion | Preserve immutable event facts; corrections are versioned owner writes | Cần chốt correction/audit representation; không tự gọi đây là unlimited late-entry policy |

## First executable owner slice — T07 Manual Tracking Core (planning-only)

### Scope đề xuất

T07 chỉ mở một manual owner slice nhỏ: **water actual, sleep actual và explicit check-in records** nếu supported fields được approval. Measurement/body-composition fields chưa thuộc slice đầu vì required fields/bounds/provenance còn OPEN. Không có target evaluation, habit percentage, Planner link, provider import, AI hoặc client health persistence.

### Minimal DTO proposal — CHỜ APPROVAL

```ts
type TrackingSource = "user";
type TrackingRecordKind = "water" | "sleep" | "check_in";

type TrackingRecord = {
  id: string;
  kind: TrackingRecordKind;
  occurredAt: string; // UTC instant, server-validated
  recordedAt: string; // server-owned UTC instant
  source: TrackingSource;
  version: number;
  // kind-specific payload; exact fields remain open until A1/A2 approval
};

type TrackingCreate = {
  kind: TrackingRecordKind;
  occurredAt: string;
  // kind-specific payload, no inferred target/completion fields
};

type TrackingUpdate = TrackingCreate & { expectedVersion: number };
```

The discriminated kind-specific payloads must be specified before coding. No default water amount, sleep duration, check-in schedule, target, medical range or late-entry cutoff is included here.

### API and OpenAPI proposal

- `GET /api/tracking?kind=<kind>&from=<UTC>&to=<UTC>&cursor=<opaque>` — owner-scoped records, deterministic ordering, no implicit UTC/local fallback.
- `POST /api/tracking` — create one manual actual; verified session identity only; idempotency behavior remains subject to A5.
- `PATCH /api/tracking/:id` — update with `expectedVersion`; stale version returns conflict and never silently overwrites.
- `DELETE /api/tracking/:id` — version-checked owner delete; no cascade to Planner because links are not in this slice.
- OpenAPI must publish discriminated request/response schemas, safe application errors, auth requirement, cursor semantics and no-data/partial response states.

### D1 schema proposal

Proposed additive table `tracking_records`:

- `id` primary key; `user_id` owner key with index.
- `kind` constrained to approved manual kinds.
- `occurred_at` and `recorded_at` integer UTC milliseconds.
- `payload_json` strict kind-specific payload after DTO approval.
- `source` fixed to `user` for this slice.
- `version` positive integer; `created_at` and `updated_at` server-owned.
- Unique ownership/index strategy must prevent accidental cross-user access; no polymorphic Planner link in this table.

Migration filename, foreign-key details, indexes and payload columns remain proposals until DTO approval. No migration is created during planning.

### Ownership, versioning and correction semantics

- Identity comes from verified session; `userId` is never accepted from the client.
- Reads, updates and deletes filter by authenticated owner and record ID.
- Updates require `expectedVersion`; stale writes return conflict and preserve the user draft.
- `occurredAt` is the event instant; `recordedAt`/`createdAt` are server-owned recording facts.
- Historical actuals are allowed under C1; no arbitrary cutoff is selected here.
- Sleep overlap uses approved half-open `[start,end)` semantics and rejects true overlap while accepting touching endpoints; edit-self exclusion is required.
- Actual records are never auto-linked to Planner, never merged silently and never deleted by unrelated plan changes.

### T07 acceptance criteria

- Authenticated owner can create/read/update/delete only their own approved manual records.
- Unauthenticated requests are rejected with the existing safe error contract.
- Invalid kind-specific payloads are rejected without persistence.
- Known zero remains zero; unknown remains `null`; no partial record is reported as complete without the approved completeness rule.
- Historical `occurredAt` is preserved separately from server `recordedAt`.
- Same-user stale update returns version conflict; current persisted data remains unchanged.
- Cross-user read/update/delete cannot access another owner’s record.
- Sleep touching intervals are accepted; true overlaps and invalid intervals are rejected; rejected updates do not mutate persisted data.
- Retry/idempotency tests are added only after A5’s mutation contract is approved; no automatic replay is introduced by this planning slice.
- API/OpenAPI, local D1 integration, typecheck, lint, focused tests and `git diff --check` are required evidence; production/device/live-provider behavior remains unverified.

## Approval Checklist

- [ ] User has reviewed this master plan and its release slice choice.
- [x] D17 release boundary is chosen: A — manual-first Web + Mobile; AI/native/billing/lifecycle remain gated.
- [x] D18 release policy is chosen: adult users, user-entered targets, explanatory numeric BMI, no diagnostic labels/automatic calorie deficit. 18+ theo DOB đã được người dùng chọn; ngày tính tuổi dùng ngày hiện tại theo reporting timezone của user. Timezone thiếu/không hợp lệ đã chọn A: yêu cầu user xác nhận timezone hợp lệ; không fallback UTC. Numeric health bounds còn OPEN; final copy theo approved semantics.
- [x] D19 target ownership and Reset to Default semantics are chosen: Goals Core owns effective-dated targets and versions; Planner stores snapshots/reviewed recommendations; Reset stays disabled until approved defaults exist.
- [x] D04 workout lifecycle is chosen: persisted paused + reason, one active session/user, recoverable checkpoints.
- [x] D05 cardinality/completion source is chosen: owner-confirmed actuals and max one primary result link per action/resultType; extra records do not double-count.
- [x] D06 skip/reopen/denominator/past-plan rules are chosen, including audited idempotent reopen and `occurredAt` versus `recordedAt`.
- [x] D07 linked actual edit/delete rules are chosen: recompute with provenance/audit, preserve actual records, and surface uncertainty as pending/unavailable.
- [x] D08 time policies are chosen: immutable UTC instants, reporting regroup only, fixed plan timezone, sleep wake-date, workout start-date, and no inferred late-entry policy.
- [x] D09 AI boundary is chosen: manual fallback, external-processing gates, current-doc provider/model selection, bounded limits and validated draft-only output.
- [x] D10 policy is chosen; this does not pass the native feasibility gate.
- [ ] D10 actual feasibility and approved thresholds/targets have evidence-backed acceptance, or native features remain explicitly excluded from the release. Currently BLOCKED / NOT TESTED.
- [x] D11 Manual-first + AI-assisted Entry policy chosen; catalog optional for first release, provenance and review/confirmation mandatory. AI activation still subject to D09/D17 and separate approval.
- [x] D12 chosen A: billing excluded from initial release, honest unavailable Upgrade/Manage/Restore states required; future integration still needs approval.
- [x] D13 chosen A: local reminders trước, app opt-in tách biệt OS permission; chưa triển khai push.
- [ ] Reminder schedule/quiet hours/timezone and activation scope are approved before enabling; D13 policy alone does not enable reminders.
- [x] D14 principles chosen A: confirmation + recent OTP reauth, scoped export, authorized expiring download, audited delete job.
- [ ] D14 retention/cancel window/cleanup and reauth details approved before activation; currently BLOCKED.
- [x] D15 chosen A: user-scoped read cache/local drafts, no automatic mutation queue, timeout reconciliation and conflict review.
- [ ] D15 storage/encryption approved before health persistence; currently unapproved.
- [x] D20 ownership, D21 conservative unavailable scope, D22 Web write scope, D23 package structure/Zod 4 direction and D24 OTP-only semantics selected under delegated authority; reasons recorded in ledger.
- [ ] D20 formulas/schedule, remaining D23 actual-device compatibility evidence, D24 security values/final copy and all blocker-register items resolved or scoped out by explicit approval. Exact Zod 4.6.6 and local build/type/runtime evidence are already recorded, not reopened.
- [ ] Contract/API baseline and package choices are approved before creating schema or shared packages.
- [x] Coding approval is explicit for sufficiently specified tasks/subtasks (latest full-autonomous mandate); business/security gates remain, push/deploy/remote migration approval is separate and not granted.
