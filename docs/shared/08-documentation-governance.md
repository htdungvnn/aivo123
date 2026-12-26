# Quy ước tài liệu và hợp nhất đặc tả AIVO

**2026-12-26 · DRAFT.** Tài liệu này hợp nhất cách diễn giải đặc tả, không phê duyệt business policy mới. Nguồn yêu cầu gốc được bảo toàn để review; không cần duy trì 15 bản protocol/prompt thực thi riêng.

## Override thực thi mới nhất

User đã cho phép incremental implementation cho task/subtask đủ spec/dependencies ngày 2026-12-26, không chờ full-plan approval; các đoạn planning-only/full-plan gates cũ được đọc qua override này. Không tự chọn missing business/health/privacy/security policy hoặc activate AI/native/billing; task độc lập tiếp tục. Không commit/push/deploy/production-data/secrets changes. Source evidence mới được ghi trong execution record master; audit cũ vẫn là lịch sử. Không tự phê duyệt toàn bộ master.

## 1. Thẩm quyền và approval

Tuân theo `CLAUDE.md` và thứ tự tại [architecture](00-architecture.md#thứ-tự-thẩm-quyền). Source cho biết đã có gì; approved requirements cho biết phải đạt gì. Mọi phần `Implementation addendum v1.1`, `Reference priority`, `Implementation order`, `Copy-ready prompt` trong `mobile/` và `web/` phải đọc qua quy ước này. Chúng không cấp quyền code, không ghi đè approval gate và không thay master plan.

Kế hoạch duy nhất: [AIVO-MASTER-IMPLEMENTATION-PLAN.md](../plans/AIVO-MASTER-IMPLEMENTATION-PLAN.md). Hai plan auth/landing là lịch sử; giữ useful execution records, không thực thi lại checkbox. Chỉ planning được phép hiện tại. Theo ủy quyền 2026-12-26, Recommended/lựa chọn ít rủi ro phù hợp quyết định đã duyệt có thể ghi `chosen (ủy quyền)` kèm lý do; không hỏi từng bước. Ủy quyền cập nhật: Health/Privacy/Security/Timezone không tự động cần hỏi; chọn Recommended khi giữ approved scope, không nghĩa vụ tài chính/pháp lý mới, không health thresholds/security limits tự đặt và không data loss/irreversible actions. Chỉ hỏi khi thiếu căn cứ/Recommended hợp lý, xung đột, business policy quan trọng hoặc significant risk; gom các câu hỏi BLOCKED, không dừng từng decision. Không tự duyệt master plan hoặc coding.

## 2. Override bắt buộc cho bản gốc

| Bản gốc / shorthand | Diễn giải thống nhất |
|---|---|
| “UI đã build”, “wire existing UI”, “5 tabs hiện có” | Source hiện chỉ native starter Home/Explore và web authenticated starter. Phải tạo faithful domain screens từ Stitch, bảo toàn login/landing; không giả định component tồn tại. |
| `MISSING_CANVAS_CREDENTIALS` | Là lỗi lịch sử của lần tạo pack. Mapping hiện có ghi nhận lần retrieve HTML trước; phiên này chưa retrieve lại. Không kết luận credentials hiện còn tốt hoặc đang thiếu. |
| Placeholder sections khác export | `06-stitch-ui-mapping.md` là baseline cấu trúc đã ghi nhận; lấy lại export lúc triển khai, không thêm/bớt approved UI tùy ý. Fidelity chưa được chứng minh bằng đọc HTML. |
| API thiếu `/api` | Chỉ shorthand cho candidate domain routes ở `01-contracts.md`, không route live. Hiện có chỉ inventory mục 1 của contracts và service root `/`. |
| `revision`, `If-Match`, PUT/PATCH lẫn nhau | Candidate canonical protocol: response `version`, body `expectedVersion`; chờ D23/contract approval. Không thay provider auth responses. |
| `Section`, `DataState`, `HomeSummary`, `Record<string,unknown>` cũ | Ví dụ minh họa, không copy thành shared DTO song song. Dùng candidate `ReadSection<T>`, typed targets và owner schemas; khóa đầy đủ trước task triển khai. |
| `scheduled`, `needs_review`, `saved_incomplete`, `interrupted` | `scheduled` là display label; `reviewRequired` là flag, không action enum. D04 đã chọn persisted `paused` + reason; `saved_incomplete`/`interrupted` là pause reason, không status thứ hai. |
| skipped excluded / total actionable | Skipped không là completed; D05 đã chọn max một primary result link/action/resultType và owner-confirmed completion; D06 đã chốt denominator non-cancelled gồm skipped, explicit audited/idempotent reopen và không auto-complete cuối ngày. Required/optional/close-day presentation và D05 thresholds còn mở. |
| target từ Nutrition/Planner/Profile | D19 đã chọn A ngày 2026-12-26: Goals Core owns effective-dated targets; Planner chỉ snapshot target version/recommendation đã review, không âm thầm thay configured target. Reset to Default đã chọn disabled cho tới khi có approved defaults; không tự restore previous version. |
| Nutrition partial subtotal = full total | Nullable từng nutrient; known subtotal + completeness + missing count. Unknown ≠ 0; draft/planned không consumed. |
| password input / Change password trong Stitch | D24 A semantics đã chọn theo ủy quyền: giữ layout, giải thích OTP-only thay Change password; recent OTP reauth theo D14. D21 giữ session/provider controls unavailable; final copy/challenge values/security review chưa chốt, không thêm password hoặc tự bật lifecycle. |
| “Free” khi billing không có | Chỉ dùng `unavailable` nếu chưa có entitlement/catalog chứng minh Free; không giả Pro, giá hoặc plan hiện tại. |
| pose upload “by default” hoặc “nếu consent” | **Không upload raw camera frames/video; pose inference on-device, không WebView.** Không full-landmark server stream trong scope hiện tại. Meal photo là flow khác, phải qua consent/policy gate. |
| ephemeral media là fallback chưa có policy | Không tự enable remote upload dù ephemeral. D09/D14 chốt consent, retention và provider data handling trước. |
| offline checkpoint/cache “securely” | Không coi credential SecureStore là encrypted health store. D15 chốt storage, account isolation và offline logout trước persistence/queue. |
| report/share/export | Không tạo public share mặc định. Privacy JSON/CSV khác Reports CSV/PDF; authorize downloads và chờ lifecycle/retention policy. |

## Quyết định hợp nhất theo ủy quyền

- D20 chosen ownership: Health Tracking owns explicit check-ins; không log = unknown. Formula/denominator/habit schedule chưa duyệt → không phần trăm consistency giả.
- D22 chosen scope: Web goal/profile và measurement/meal editors theo Stitch đi qua owner APIs; không Web camera Coach hoặc account/email/security scope mới.
- D23 chosen structure: một runtime-schema library, ba package contracts/domain-core/api-client; hướng Zod 4 đã chọn theo local lockfile/current docs; exact version/compatibility còn OPEN, không install trong planning. Không share DOM UI sang native.
- Các D04–D19 đã duyệt giữ nguyên; D10 feasibility vẫn BLOCKED / NOT TESTED, D12 billing deferred, D13 reminders/D14 lifecycle/D15 persistence không tự bật từ approval nguyên tắc.

## Override completion — nhóm (1)–(3) đã duyệt

[Validation matrix](09-validation-matrix.md) tách technical/business/health safety; giới hạn chưa duyệt BLOCKED. Zero-rep/partial-set workout không tự complete Planner; session ended khác planned achievement. Water/sleep logging complete khác target achieved và Planner completed: explicit log intent cần persisted actual hợp lệ, target intent cần đạt approved planned target. Không suy intent từ CTA/label hoặc tạo multiple primary links/double-count; unclear intent OPEN. Override này áp dụng mọi ví dụ/prompt/boolean completion cũ trong screen packs; không tự thêm enum/DTO implementation.

## 3. Cross-screen obligations

- Một owner cho mỗi actual fact; Dashboard/Home/Reports là read composition. Không duplicate backend hoặc bảng mutable summaries chỉ cho Web.
- Server lấy user từ verified session; authorize nested IDs, list cursor, linked records, job/download. UI guards không thay API authorization.
- D07 đã chốt: linked actual edit/delete recompute status/progress với provenance + audit trail; không cascade delete actual khi plan đổi; uncertainty là pending reconciliation/unavailable, không completed giả. Skipped không auto-reopen theo D06; retention vẫn chờ D14.
- Ngày, timezone, goal effective dates và linked-result correction phải cùng một policy đã duyệt; không để mỗi màn hình tự chọn.
- Mỗi section phân biệt available/no_data/unavailable; loading/error/stale/offline là client state. Cho phép partial failure, không fabricated health metrics.
- Mỗi CTA có route thật/owner mutation hoặc unavailable reason. Không lấy nút bị disable làm bằng chứng feature đã hoàn thành.
- Client account switch/logout bỏ dữ liệu account trước, ignore late requests, không leak cached health. Offline revoke vẫn phải mô tả đúng khả năng thực tế.
- Không thay approved Stitch layout. Sai khác ngữ nghĩa vì auth/safety được ghi decision riêng để duyệt, không tự redesign.

## 4. Verification và cách giữ bằng chứng

Audit `05-repository-audit.md` có kết quả **lịch sử**. Lượt tiếp tục 2026-12-26 chỉ kiểm tra tài liệu/source và diff, chưa chạy lại app suites hoặc xác minh production. Không suy ra deployment từ commit/workflow.

Tracked docs xem `git diff`; untracked docs không xuất hiện trong diff mặc định: đối chiếu `git diff --no-index` với snapshot trước sửa hoặc `/dev/null` cho file mới. Không `git add` chỉ để xem diff. Kiểm tra local Markdown links, task IDs, decision IDs và đảm bảo không có application/schema/config thay đổi từ lượt planning.

## 5. Kế hoạch và quyết định

Master task có dependency và gate. Gate OPEN → vẫn mô tả technical deliverable/tests, nhưng không coi executable-ready; provider/native/lifecycle tasks chỉ hoàn thiện chi tiết khi điều kiện của chúng được chốt. Nếu cần đổi contract/schema/security/scope, cập nhật ledger, shared spec và task cùng lượt. Không tạo plan cạnh tranh hoặc ngầm coi conditional roadmap là final approved implementation plan.
