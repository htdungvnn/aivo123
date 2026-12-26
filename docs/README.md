# AIVO — chỉ mục tài liệu chính thức

**Cập nhật 2026-12-26 · source baseline `d62e4fe` · incremental implementation được phép cho task/subtask đủ điều kiện; toàn bộ master vẫn chưa được duyệt.**

## Bắt đầu

1. Đọc `CLAUDE.md` và [quy trình agent](AGENT-START.md).
2. Đọc [audit repository](shared/05-repository-audit.md), [kiến trúc](shared/00-architecture.md), [contracts](shared/01-contracts.md), [business rules](shared/02-business-rules.md).
3. Xem [decision ledger](shared/03-decisions-and-gaps.md): đề xuất không phải quyết định đã duyệt.
4. Review **[AIVO master implementation plan](plans/AIVO-MASTER-IMPLEMENTATION-PLAN.md)** — kế hoạch duy nhất; user đã cho phép incremental coding cho task/subtask đủ spec/dependencies.
5. Đối chiếu [Stitch mapping](shared/06-stitch-ui-mapping.md), rồi đặc tả màn hình liên quan.

## Bản đồ tài liệu

| Nội dung | Nguồn duy nhất / phạm vi |
|---|---|
| Kiến trúc, ownership, thứ tự thẩm quyền | `shared/00-architecture.md` |
| Route hiện có và contract đề xuất | `shared/01-contracts.md` |
| Invariants và policy chờ duyệt | `shared/02-business-rules.md` |
| Quyết định, owner, blocker | `shared/03-decisions-and-gaps.md` |
| AI/native/offline/billing/privacy gates | `shared/04-ai-platform-services.md` |
| Evidence source và giới hạn verification | `shared/05-repository-audit.md` |
| 5 Mobile + 8 Web Stitch → control → task | `shared/06-stitch-ui-mapping.md` |
| Auth, API docs, local checks, CI/CD | `shared/07-operations.md` |
| Cách đọc đặc tả cũ, contract override, approval gate | `shared/08-documentation-governance.md` |
| Technical validation / business bounds / health safety limits và completion acceptance | `shared/09-validation-matrix.md` |
| Bounds, session/intent mapping, temporal và metric parameters cần review | `shared/10-review-parameters.md` — phụ lục R01–R10 |
| Home/Plan/Coach/Meal/Settings và mobile orchestration | `mobile/*.md` |
| Dashboard/Fitness/Wellness/Nutrition/Goals/Profile/Privacy/Reports | `web/*.md` |
| Dependency, tasks, acceptance, verification | `plans/AIVO-MASTER-IMPLEMENTATION-PLAN.md` |
| Blocker review: options, Recommended, risk, task mapping và câu hỏi nhóm | `plans/AIVO-DECISION-REVIEW-MATRIX.md` — phụ lục, không là execution plan thứ hai |

## Tài liệu lịch sử

Hai plan `superpowers/plans/2026-12-25-passwordless-auth.md` và `2026-12-25-web-landing.md` chỉ lưu quyết định và execution record đã có. Không chạy lại checkbox cũ. Auth design tại `superpowers/specs/2026-12-25-passwordless-auth-design.md` giữ quyết định OTP đã duyệt; các hướng dẫn vận hành hiện tại xem `shared/07-operations.md`.

Giữ nội dung gốc của 15 đặc tả màn hình để truy nguyên yêu cầu; các code block DTO/prompt cũ không là contract hoặc permission thực thi. Mọi override thống nhất tại `shared/08-documentation-governance.md`; không tạo thêm implementation plan cạnh tranh.

## Approval và trạng thái

- User đã cho phép incremental implementation, tests và updates liên quan. Không commit/push/deploy/production data/secrets changes. External dependency permissions vẫn phải tuân thủ tool approval; không gửi health/media ra ngoài trước consent/policy gates.
- “OK”, “tiếp tục”, “update plan” chỉ cho phép tiếp tục planning.
- Critical decisions còn mở → task liên quan **BLOCKED**, không tự chọn policy.
- Task/subtask đủ điều kiện được coding ngay theo approval mới, không chờ toàn bộ plan. Missing policy giữ BLOCKED phần liên quan; chưa tự approve master; push/deploy cần quyền riêng.
- Kết quả test cũ có ngày/evidence riêng; lượt rà soát tài liệu không chứng minh production hay actual-device behavior.
