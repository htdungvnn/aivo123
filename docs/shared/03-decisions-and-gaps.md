# Decision ledger — AIVO

**Audit 2026-12-25, source `d62e4fe`.** `verified` = bằng chứng source/test; `chosen` = người dùng đã quyết định; `open` = cần quyết định; `blocked` = thiếu điều kiện tích hợp. Không có quyết định sản phẩm mới nào được tự đánh dấu chosen trong audit này.

## Quyền thực thi mới nhất — 2026-12-26

Người dùng cho phép incremental coding cho task/subtask đủ spec/dependencies, không cần full Master Plan approval. Planning-only/coding gates cũ chỉ còn áp dụng phần thiếu policy/evidence; không tự approve toàn bộ plan. Không commit/push/deploy/production mutation hoặc secrets/credentials changes. Tiếp tục độc lập khi business policy bị chặn; không AI/native/billing activation trước gates.

Implementation batch đầu: T01 HTTP boundary đã có approved namespace/CORS/error requirements, không phụ thuộc health bounds. Ruling: làm trên branch `feat/incremental-contracts` trong checkout hiện tại để bảo toàn untracked documentation/deletions; không chuyển worktree làm thiếu spec và không commit để di chuyển. Ruling: không dùng helper task scripts mặc định commit-range cho T00-style roadmap; ghi TDD/verification trực tiếp trong execution record của master, không tạo master mới. No subagent theo agent instructions; final review sẽ self-review được ghi rõ.

## Execution update — T01b common read/version subset

User đã cho phép Zod 4.6.6, dependency permission blocker được gỡ. `packages/contracts` common runtime read/version schemas đã RED→GREEN, typecheck/build/lint/format PASS; API/Web regressions PASS. Offline install không đủ metadata nên normal install scripts-disabled, supply-chain verification PASS; lockfile peer snapshots được pnpm normalize/dedupe và đã regression-test. Consumer API/Web/Mobile bundler/native compatibility vẫn NOT RUN; full T01/domain mutations/idempotency chưa complete. Chi tiết ở execution record master; no commit/push/deploy.

## Execution batch 3 — subset verified, không full-task PASS

T01 common transport schemas và API/Web/Mobile inherited compiler fixtures PASS; browser-targeted esbuild package-export smoke chạy Node PASS, không Metro/Worker/native runtime proof. T03a `packages/api-client` injectable transport/parser no retry/cache đã RED→GREEN + real contracts integration. Tổng regression fresh 53 tests PASS; shared typecheck/build/lint/format PASS. T01 vẫn PARTIAL (domain error wiring, durable idempotency/atomic concurrency, actual runtime consumer integration còn pending); no health/business policies tự thêm. Chi tiết master execution record, no commit/push/deploy.

## Đã xác minh/đã được yêu cầu

| ID | Trạng thái | Bằng chứng / kết luận |
|---|---|---|
| D01 | verified | `apps/{api,web,mobile}`, `packages/auth-core`; chưa domain services/shared health schemas |
| D02 | verified một phần | `apps/api/src/app.ts`: OTP-only routes; `/api/auth/me`; welcome checkpoint. Domain routes chưa có, CORS hiện GET/POST only |
| D03 | verified local source | `0001_auth.sql`: 7 tables auth/onboarding/rate limits; không health tables; production migration state chưa kiểm chứng |
| D16 | verified retrieval, implementation missing | CLI đã tải HTML 5 Mobile + 8 Web screens. Không còn blocker credentials cho lần audit này; cần visual/device verification khi implement |
| A01 | chosen (yêu cầu hiện tại) | Planning-first; không application/schema changes; chờ approval coding riêng; không commit/push/deploy theo approval cũ |
| A02 | chosen trước audit | Giữ Expo/RN, React/Vite/Tailwind, Hono/Workers/D1/Better Auth; pose on-device; không raw camera upload/WebView; không UI redesign |
| A03 | chosen trước audit | Passwordless email OTP, không passwords/social trong scope enabled; giữ identity/session contract |

## Quyền quyết định được ủy quyền — 2026-12-26

Người dùng ủy quyền tự chọn Recommended phù hợp các quyết định đã duyệt; nếu không có Recommended, chỉ chọn phương án rõ ràng, ít rủi ro và ghi lý do. Không đảo quyết định đã chốt. `chosen (ủy quyền)` là lựa chọn tài liệu theo quyền này, không phải người dùng trực tiếp chọn từng phương án; không đồng nghĩa implementation hoặc toàn bộ master plan được duyệt.

Ủy quyền cập nhật: tự chọn Recommended khi không mâu thuẫn approval/scope, không tạo nghĩa vụ tài chính/pháp lý, không tự đặt health thresholds/security limits và không gây mất dữ liệu hoặc irreversible action. Liên quan Health/Privacy/Security/Timezone không tự động là lý do hỏi. Chỉ hỏi khi thiếu Recommended hợp lý/căn cứ, có xung đột, cần business policy quan trọng hoặc rủi ro đáng kể không xử lý an toàn; gom câu hỏi BLOCKED thành một nhóm. Không hỏi lại DOB/timezone/local reminders/cache strategies đã có Recommended phù hợp. Chỉ Markdown được sửa, không source/schema/config/dependencies/commit/push/deploy. Các gate kỹ thuật thiếu evidence không được tự PASS. Xem danh sách blocker còn lại trong master plan.

## Quyết định sản phẩm đã xác nhận

### D17 — Scope release đầu tiên (**chosen: A**; owner: sản phẩm; 2026-12-26)

- **A — Manual-first xuyên nền tảng (đã chọn):** Profile/Preferences/Goals, health/water/sleep/activity manual, Nutrition/Workout manual, Planner manual, năm tab Mobile và tám màn hình Web với dữ liệu thật; AI/native/billing/lifecycle nâng cao có gate sau. Các CTA chưa khả dụng giữ disabled trung thực, không bỏ thiết kế.
- **B — Manual + camera/meal AI cùng release:** phương án không được chọn; phụ thuộc provider, device bridge và đánh giá accuracy.
- **C — Mobile manual trước, Web analytics sau:** phương án không được chọn; trì hoãn acceptance parity hai nền tảng.

A được chọn vì chưa có domain persistence và cần xác lập owner/data contract trước. Toàn bộ feature inventory và task AI vẫn giữ trong master plan; “phase sau” không đồng nghĩa hủy yêu cầu.

### D18 — Độ tuổi, health safety và targets (chosen: A; owner: sản phẩm + chuyên môn; 2026-12-26)

Người dùng chọn A cho release đầu: người trưởng thành, targets do người dùng nhập, BMI numeric có giải thích; không diagnostic labels và không automatic calorie deficit. **Bổ sung đã được người dùng chọn ngày 2026-12-26: đủ 18 tuổi trở lên, eligibility đánh giá theo DOB.** **Nhánh eligibility đã chọn A:** thiếu/sai DOB hoặc dưới 18 tuổi thì chưa cho hoàn tất health onboarding; giải thích lý do và cho sửa DOB sai. Không tự khóa/xóa auth account, không tự thêm quy trình xác minh/support. **Ngày đánh giá tuổi đã chọn A:** ngày hiện tại theo reporting timezone của người dùng, không mặc định ngày UTC. **Reporting timezone thiếu/không hợp lệ: chosen A theo ủy quyền cập nhật:** yêu cầu user xác nhận timezone IANA hợp lệ trước hoàn tất health onboarding; không ngầm fallback UTC hoặc khóa/xóa auth account. Lý do: giữ đúng ngày tính tuổi đã duyệt, không suy timezone từ thiết bị thành consent. Numeric health input bounds còn cần chốt; final copy là engineering/UX detail nếu không đổi semantics, không tự tạo thêm approval gate cho từng câu chữ. Không cấp quyền coding hoặc tự thêm auth/account blocking.

Các phương án đã cân nhắc:

- **A (đã chọn):** người trưởng thành, targets do user nhập; BMI numeric có giải thích, không nhãn diagnostic/auto calorie deficit.
- **B (không chọn):** hỗ trợ rộng tuổi nhưng ẩn mọi BMI classification và automated targets cho nhóm chưa có policy; tăng validation/consent/UX scope.
- **C (không chọn):** automated targets với công thức/chuyên gia và eligibility policy được duyệt trước; nhiều đầu vào, safety và testing hơn.

Adult-only release và ngưỡng 18+ theo DOB đã được chọn; không tự thêm account blocking, deletion hoặc biến auth onboarding flag thành health eligibility. Numeric health input bounds và các nhánh xử lý eligibility còn thiếu chưa được duyệt.

### D19 — Target owner và goal types (**chosen: A**; owner: sản phẩm; 2026-12-26)

Người dùng chọn Goals Core làm owner tập trung của effective-dated targets. Release manual-first hỗ trợ các target type có trong Stitch theo phase: weight, workout count/minutes, calories/macros, water/sleep; habit/consistency vẫn chờ D20. Planner chỉ snapshot target version và lưu recommendation đã review. **Reset to Default = A (đã chọn):** disabled cho tới khi có approved defaults; không bịa health default và không tự đổi semantics thành restore previous version.

- **A (đã chọn):** Goals Core là owner effective-dated targets; hỗ trợ các target type thực có trong Stitch theo phase: weight, workout count/minutes, calories/macros, water/sleep; habit/consistency chờ D20. Planner chỉ snapshot/recommendation review.
- **B (không chọn):** tách targets về từng domain; Goals chỉ orchestration. Ít central schema nhưng nhiều API/logic hợp nhất, dễ trùng target.
- “Reset to Default” **đã chọn A:** disabled cho tới khi có approved default; không bịa health default, không silently restore version trước và không bật CTA chỉ vì UI có sẵn.

## Quyết định tiếp theo và tác vụ bị chặn

| ID | Cần chốt | Đề xuất để xem xét (không phải approval) | Task bị chặn |
|---|---|---|---|
| D04 | paused/interrupted/saved incomplete, active-session cardinality (**chosen: A; 2026-12-26**) | lifecycle `created → active ↔ paused → completed/cancelled`; `Save & Exit` persists `paused` with reason; one active session/user; preserve set checkpoints for resume | T11–T13 |
| D05 | completion workout/meal/water/sleep; multi-result links (**chosen cardinality + completion semantics; 2026-12-26**) | workout zero-rep/partial-set không auto-complete Planner; session end khác planned achievement, giữ checkpoint/audit/reconciliation. Water/sleep: valid persisted actual = logging complete; approved target đạt = target achieved; Planner explicit log intent cần actual, target intent cần đạt approved planned target. Không suy intent; max một primary result/action/resultType, không double-count. Exact thresholds và unclear intents vẫn OPEN. | T09, T11–T18 |
| D06 | skip→log, cancelled denominator, close day/past edit (**chosen: 2026-12-26**) | actual sau skip vẫn lưu; không auto-reopen; reopen explicit + audit/idempotency; completion chỉ đánh giá lại sau reopen và reconciliation hợp lệ; denominator gồm mọi non-cancelled actions kể cả skipped; past plan không sửa trực tiếp, correction qua domain owner + audited reconciliation; không auto-complete khi hết ngày; phân biệt `occurredAt` và `recordedAt`. Late-entry details vẫn chờ D08. | T09, T14–T16 |
| D07 | linked actual edit/delete, audit (**chosen: 2026-12-26**) | edit/delete actual phải recompute action status/progress với provenance + audit trail; không cascade delete actual khi plan đổi; skipped không auto-reopen theo D06; uncertainty là pending reconciliation/unavailable, không completed giả; retention theo D14 | T09, T12, T15 |
| D08 | timezone travel, cross-midnight, effective dates (**chosen: 2026-12-26**) | immutable UTC instants; reporting timezone chỉ regroup khi đọc; plan timezone cố định tại lúc tạo, không tự reschedule khi travel; sleep group theo wake-date; workout group theo start-date. Không tự thêm late-entry policy ngoài quy tắc được chốt. | T02, T06–T18 |
| D09 | provider/model/cost/consent/AI limits (**chosen: 2026-12-26**) | manual fallback luôn hoạt động; health/media không gửi external nếu chưa consent + minimization + retention + region; provider/model chọn bằng current official docs khi implement; bounded input/output/token/cost/timeout/retry/quota; AI output validated draft, không tự ghi owner data | T22–T24 |
| D10 | native MediaPipe feasibility (**chosen policy: 2026-12-26; gate BLOCKED / NOT TESTED**) | feasibility trước chọn package/native bridge; scope 1 exercise + 1 device/OS + 1 angle; thresholds/hysteresis/protocol/accuracy/performance/thermal-battery criteria phải được duyệt, không tự đặt; rep counting/form assessment acceptance độc lập; low confidence không auto-rep/assessment chắc chắn, chỉnh camera + manual fallback; test lighting/cameras/occlusion/angle/out-of-frame/thermal; không raw frame/video upload hoặc full landmark persistence; không public claims/PASS khi chưa đo thực tế | T25–T27 |
| D11 | Manual-first + AI-assisted Entry (**chosen: A mở rộng; 2026-12-26**) | luôn cho nhập thủ công; AI hỗ trợ tên món/thành phần/khẩu phần và calories/macros khi có căn cứ, chỉ draft → user review/confirm; unknown nutrient = null; phân biệt user-entered / AI-estimated / verified catalog values; catalog không bắt buộc release đầu, tích hợp sau phải duyệt source/license/reliability/update policy; AI tuân D09, manual không phụ thuộc AI; không tự chọn provider/model hoặc triển khai API trước approval | T08, T22–T23 |
| D12 | billing release scope (**chosen: A; 2026-12-26**) | hoãn billing khỏi release đầu; giữ thiết kế, Upgrade/Manage/Restore unavailable kèm lý do; không giả Free/Pro, giá hoặc entitlement; provider/products/server verification cần approval riêng ở phase sau | T30 deferred; Settings/Profile unavailable states trong release đầu |
| D13 | notification channels/schedule/quiet hours (**chosen: A; 2026-12-26**) | local reminders trước; app opt-in tách biệt OS permission; chưa triển khai push infrastructure. Schedule, quiet hours và timezone behavior phải được chốt trước khi bật; lựa chọn này không cấp coding approval hoặc tự đổi D17 release scope | T29 |
| D14 | account export/delete principles (**chosen: A; 2026-12-26**) | explicit confirmation + recent OTP reauth; category-scoped export không chứa auth secrets; download có authorization/expiry; delete qua audited job. Chưa bật tới khi retention, cancel window và cleanup policy được duyệt; không tự đặt thời hạn hoặc coi nguyên tắc là integration PASS. | T28, T31, T32 |
| D15 | offline encryption/queue/conflict policy (**chosen: A; 2026-12-26**) | read cache + local drafts scoped user; không automatic mutation queue; health persistence chỉ sau approved storage/encryption; timeout reconcile trước retry, conflict cần review. Chưa chọn storage/encryption cụ thể; không persist health vào generic web storage chưa review. | T03, T20, T32 |
| D20 | habit/check-in ownership (**chosen A, ủy quyền; 2026-12-26; formulas OPEN**) | chọn khuyến nghị: Health Tracking owns explicit check-ins; Planner reminders không actual; không log = unknown, không failed. Lý do: một owner và không suy dữ liệu thiếu thành thất bại. Denominator, lịch habit, công thức consistency và numeric thresholds vẫn cần phê duyệt trước hiển thị tỷ lệ. | T07, T17, T18, T21 |
| D21 | account connected providers/session management (**chosen conservative scope, ủy quyền; 2026-12-26**) | giữ OTP/current-session logout; connected providers, session list/revoke-other chưa có backend vẫn unavailable. Lý do: không mở rộng auth/attack surface hoặc social scope A03; không tự chọn policy revocation/linking. Future enablement cần security review, provider support và explicit approval. | T28, T31 |
| D22 | phạm vi write trên Web (**chosen, ủy quyền; 2026-12-26**) | chọn scope theo export: goal/profile edits + measurement/meal owner editors cần thiết; không Web camera Coach mới. Lý do: giữ parity/Stitch và owner APIs, không tạo backend/logic song song. Không tự thêm editor ngoài approved design hoặc cho phép account/email mutation mới. | T17–T21 |
| D23 | baseline API validation/package boundaries (**chosen structure + Zod 4 direction, ủy quyền; 2026-12-26; compatibility OPEN**) | 1 runtime-schema library (Zod 4) + 3 packages contracts/domain-core/api-client; giữ auth-core/UI riêng. Lý do: typed runtime schemas từ cùng nguồn, không thêm ecosystem validation khác; root/API lockfiles đã có Zod 4 gián tiếp (không phải direct shared dependency). Đã tra official docs qua Context7; exact version/exports/strict-mode/typecheck/bundle compatibility còn cần kiểm chứng trên 3 targets, không tự PASS hoặc install/upgrade trong planning. | T01–T03 |
| D24 | OTP-only semantic replacement (**chosen A for semantics, ủy quyền; 2026-12-26**) | chọn khuyến nghị khớp A03/D14: Change password giải thích OTP-only; lifecycle reauth dùng recent OTP khi các gate được mở, không thêm password. Lý do: giữ layout nhưng không triển khai auth trái scope. Attempts/expiry, challenge binding cụ thể, UX copy và security review vẫn OPEN; lifecycle/session controls chưa có backend vẫn unavailable. | T28, T31, T32 |

## Nhóm Recommended theo ủy quyền cập nhật

- **D18 timezone = A:** yêu cầu user xác nhận IANA reporting timezone hợp lệ khi thiếu/sai trước hoàn tất health onboarding; không fallback UTC. Không đổi DOB/18+ hoặc auth scope.
- **D08 manual sleep overlap = reject (chosen, ủy quyền):** chọn khuyến nghị sẵn có trong business rules; từ chối create/edit gây overlap với record sleep hiện có của cùng user, giữ input để chỉnh; không tự union/merge/xóa record. Lý do: không double-count, không thay actual hoặc tạo data loss. Exact interval boundary, edit-self exclusion và conflict tests là engineering detail; provider imports vẫn ngoài scope nếu chưa duyệt.
- **D15 persistence pending review:** cache/drafts nhạy cảm chỉ ở memory cho tới khi approved storage/encryption; không tự bật disk/browser persistence hoặc queue. Đây là hiện thực hóa gate D15, không đảo lựa chọn read cache + drafts; chưa hứa survive restart.
- **UX copy/error wording:** hoàn thiện trong semantics đã duyệt, không cần hỏi từng label. Không dùng copy để thêm consent/legal/security policy hoặc bỏ integration gates.

## Nhóm (1)–(3) đã được người dùng xác nhận — 2026-12-26

1. Health input bounds: lập [validation matrix](09-validation-matrix.md) riêng, phân biệt technical validation, business bounds và health safety limits. Không tự đặt medical thresholds; giới hạn chưa duyệt vẫn BLOCKED.
2. Workout: zero-rep/partial-set không tự complete Planner action. Phân biệt session kết thúc thực tế với đạt planned requirements; giữ checkpoint/audit/reconciliation, không fake completed. Numeric completion thresholds chưa duyệt giữ OPEN.
3. Water/sleep: logging completion (valid actual persisted), target achievement (đạt approved target) và Planner action completion là ba khái niệm khác nhau. Explicit log intent cần valid actual; explicit target intent cần đạt approved planned target. Không suy intent, không double-count/multiple primary links trái D05; unclear intent giữ OPEN. Quy tắc này thay thế mọi đề xuất blanket “có log là đạt target” hoặc “mọi action đều cần đạt target”. D06 skipped/reopen và D07 reconciliation giữ nguyên.

## Technical review bổ sung — 2026-12-26

**R19 / D08 chosen-technical theo ủy quyền:** manual sleep dùng half-open intervals `[start,end)`; overlap khi `startA < endB && startB < endA`, edit bỏ chính record đó khỏi so sánh. Chọn thay closed intervals vì hai intervals chỉ chạm đầu/cuối không có shared duration; không merge/delete actual, không thêm duration/health threshold hoặc late-entry rule. Domain-specific duration limits vẫn OPEN.

Toàn bộ B01–B11 được tách thành R01–R24 trong [Decision Review Matrix](../plans/AIVO-DECISION-REVIEW-MATRIX.md), gồm phương án, Recommended, trade-offs, risk và tasks. Đây là phụ lục review, không phải execution plan mới. R20–R24 còn verification/approval, không tự PASS; các Recommended sản phẩm chưa chosen được giữ OPEN để user review theo nhóm.

## R01–R10 — người dùng duyệt hướng A với điều kiện

- R01: bounds matrix có nguồn/người duyệt; numeric health/business values chưa duyệt vẫn BLOCKED.
- R02: paused session phải resume hoặc explicit end/cancel trước session mới. R03: explicit Finish ghi actual end fact và kết quả riêng achievement; exact thresholds/status mapping chưa khóa.
- R04: duyệt hướng explicit intent mapping table, không tự gán intent từng template. R05: một primary actual chỉ complete một action phù hợp; không giới hạn read aggregation dùng lại cùng fact. R06: explicit close, giữ progress/counts, closed không đồng nghĩa completed; required/optional/representation còn OPEN.
- R07: hướng A cho actual quá khứ qua owner/audit, **không duyệt unlimited late-entry hoặc numeric cutoff**.
- R08: user chọn offset khi local time ambiguous; sửa nonexistent local time; không normalize ngầm.
- R09: goal hiệu lực start-of-local-date ở timezone snapshot; nguồn snapshot/exceptional midnight còn engineering/policy detail, **leap-day eligibility convention OPEN**.
- R10: metric-definition review trước percentages; **percentages unavailable khi formula chưa được duyệt**, không bỏ layout/history.

Đã chuẩn bị [bảng bounds/completion/temporal/metrics](10-review-parameters.md). Ba trạng thái được tách: approved direction / unresolved parameters / verification gates. Không tự đánh dấu BLOCKED thành PASS hoặc tự approve Master Plan.

## Review preparation bổ sung — chưa duyệt parameters

[10-review-parameters.md](10-review-parameters.md) đã bổ sung inventory field OPEN, nguồn đáng tin cậy **đề xuất để reviewer tra** (WHO/CDC NHANES/USDA FoodData Central/National Academies/EFSA/AASM/SRS/ACSM); không claim đã kiểm chứng edition/applicability hoặc approved numeric medical limits. Chưa có nguồn/reviewer cụ thể cho bound → BLOCKED.

Candidate action mapping tách ended/logged/achieved/Planner complete, giữ D04–D07 và reverse-primary exclusivity. Candidate metric definitions cho habits/activity/workout/nutrition/water/sleep là **PROPOSED / NOT APPROVED**; missing = unknown, kèm coverage; percentages unavailable trước formula approval. Weight goal và Planner progress giữ nguyên.

Hai đề xuất R09 trước đây đã được **supersede bởi Approval batch MVP ngày 2026-12-26**: reporting timezone tại lúc lưu goal version là immutable snapshot; DOB 29/02 dùng 28/02 trong năm không nhuận cho product date calculations. Đây không phải legal age-verification rule mới. Late-entry cutoff vẫn không được tự đặt. Immutable UTC timestamps không đổi.

## Approval batch MVP — 2026-12-26

Người dùng đã phê duyệt một batch quyết định duy nhất để mở các manual owner slices:

- **A1 = A:** technical-only validation; không invent medical thresholds, chỉ intrinsic type/domain constraints.
- **B1 = A:** server-managed reporting timezone với snapshots.
- **B2 = A:** DOB 29/02 dùng anniversary 28/02 trong năm không nhuận cho product date calculations; không mặc định coi đây là legal age-verification rule.
- **C1 = A:** historical entries không arbitrary cutoff; giữ `occurredAt`, `createdAt`, ownership, versioning và correction integrity.
- **D1 = A:** Goals Core sở hữu targets và effective-date timezone snapshots.
- **D2 = A:** không unapproved medical bounds hoặc target formulas.
- **E1 = A:** explicit Finish mới completed; partial và completed khác nhau.
- **E2 = A:** Planner dùng explicit owner links và reconciliation records.
- **F1 = A có điều kiện:** server-side D1 persistence được implement; không persistent client health cache; chưa activate production health-data storage trước privacy, retention, deletion và security approval.
- **G1 = DEFER:** không external AI provider calls hoặc production pose/media processing trong MVP.

Các quyết định này chỉ mở implementation slices có owner/spec/dependency đủ; không tự PASS các verification gate, không mở billing/notification/offline sensitive persistence/privacy activation và không tạo health-safety policy mới.

## Phần còn mở sau lựa chọn tự động

D20 ownership, D21 unavailable scope, D22 writes, D23 package structure và D24 semantics đã chọn theo ủy quyền; **không** tự coi denominator/exact library version/compatibility/challenge values đã duyệt. Xem [blocker register trong master plan](../plans/AIVO-MASTER-IMPLEMENTATION-PLAN.md): B01–B04 là health/completion/time/formula choices còn chặn manual release; B05 cần technical compatibility evidence; B06–B10 là privacy/integration/activation gates; B11 là executable detail và full-plan review. Giữ nguyên mọi lựa chọn D04–D19 đã chốt.

## Blockers không phải quyết định sản phẩm

- Không có UI domain native/web trong source dù spec ghi “UI đã build”: cần implement faithful từ Stitch, không chỉ binding.
- Chưa có R2/AI/queues binding local. Không claim existing R2 integration. Trước thêm binding phải kiểm tra resource và auth riêng.
- Chưa kiểm chứng deployment `d62e4fe`, actual device, live email, OS permissions, native inference. Local tests không thay thế.
- API allowlist không expose session management/account change/delete; phải thêm scoped wrappers/tests, không gọi endpoint giả.
- Docs đang di chuyển; không xóa/khôi phục file user đã đánh dấu delete. Bản operations hợp nhất được tạo từ Git để giữ useful setup details.

## Cách cập nhật

Mỗi user reply: ghi ngày, nội dung quyết định, ID và phạm vi. Theo ủy quyền 2026-12-26, có thể chuyển phần an toàn open→chosen (ủy quyền), ghi phương án và lý do; không gộp phần numeric/security/health còn mở thành đã duyệt. Cập nhật shared rules/contracts, feature-specific closure và master task gates cùng lượt. “OK”, “tiếp tục”, “update plan” không cấp coding approval. Approval cuối chỉ hỏi khi checklist ready hết; task còn blocked phải giữ blocked, không handoff như executable.
