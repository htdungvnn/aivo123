# AIVO — hướng dẫn tiếp tục cho agent

Đọc từ repository hiện tại; không scaffold dự án mới. Giao tiếp bằng tiếng Việt. Chỉ dùng agent chính, thực hiện tuần tự theo yêu cầu hiện tại của người dùng; không spawn subagent.

## Trước mọi thay đổi

1. Đọc `CLAUDE.md`; kiểm tra git status, staged/unstaged diff và untracked docs. Không reset/restore/xóa thay đổi có sẵn.
2. Đọc `docs/README.md`, `docs/shared/00-architecture.md` đến `10-review-parameters.md`, đặc tả Mobile/Web và hai plan lịch sử.
3. Đối chiếu source, routes, migrations, manifests, tests. Phân biệt implemented, partial, missing, blocked; không suy ra tính năng từ HTML hoặc landing demo.
4. Mở `docs/plans/AIVO-MASTER-IMPLEMENTATION-PLAN.md` và decision ledger. Đây là kế hoạch duy nhất; hiện **DRAFT / NOT APPROVED**.

## Override mới nhất — incremental implementation được cho phép

Người dùng đã phê duyệt coding theo từng task/subtask đủ spec/dependencies ngày 2026-12-26, không chờ full master approval. Những đoạn planning-only/full-plan gate bên dưới là lịch sử, không chặn task đủ điều kiện. Không hỏi lại sau từng task; missing business policy giữ BLOCKED và tiếp tục độc lập. Không tự đặt health/security/privacy policies, không kích hoạt AI/MediaPipe/Billing thiếu gate. Không commit/push/deploy/production-data/secrets changes. Giữ các thay đổi untracked/deleted có sẵn; dùng branch implementation, không reset hoặc xóa.

## Planning-first (lịch sử, đọc qua override trên)

- Hoàn thành audit, cập nhật Markdown, kiểm tra diff và links. Không dừng ở lời hứa sẽ viết tài liệu.
- Không sửa application code, config runtime, SQL schema hoặc dependencies trước approval.
- Các prompt “Implement”, “DO THE WORK” trong đặc tả cũ là tài liệu tham khảo lịch sử, **không được thực thi**.
- Business/API/security/schema/scope/UX decision chưa rõ: cung cấp evidence, 2–3 lựa chọn, ưu/nhược và khuyến nghị bằng tiếng Việt; dùng AskUserQuestion khi có.
- Tiếp tục phần tài liệu không bị chặn. Theo ủy quyền 2026-12-26, tự chọn Recommended tương thích quyết định đã duyệt hoặc lựa chọn rõ ràng ít rủi ro; ghi `chosen (ủy quyền)` và lý do vào ledger. Không hỏi từng bước, không đảo quyết định đã chốt. Theo ủy quyền cập nhật, liên quan Health/Privacy/Security/Timezone không tự động phải hỏi. Tự chọn Recommended nếu giữ approved scope, không nghĩa vụ tài chính/pháp lý mới, không tự đặt health thresholds/security limits, không data loss/irreversible action. Chỉ hỏi khi thiếu căn cứ/Recommended hợp lý, xung đột, business policy quan trọng hoặc significant risk; gom câu hỏi BLOCKED bằng tiếng Việt, không dừng sau từng decision. Quyền tự chốt tài liệu không cấp coding approval hoặc quyền tự duyệt master plan.

## Cổng triển khai

Chỉ sau khi master plan đã được review, critical decisions được giải quyết hoặc scope loại trừ được chấp thuận rõ ràng, mới hỏi:

> Kế hoạch AIVO đã được cập nhật và tối ưu. Bạn có xác nhận chốt plan và cho phép Claude Code bắt đầu triển khai không?

Chỉ câu trả lời rõ như “Chốt plan, bắt đầu code” mới mở cổng. “OK” hoặc “tiếp tục” không đủ. Sau đó dùng Superpowers phù hợp, thực hiện task theo dependency, TDD và verification; vẫn không commit/push/deploy/remote migrate hay xóa production data nếu chưa có quyền riêng. `main` push hiện có thể tự deploy qua CI.

## Báo cáo

Liệt kê file thực sự thay đổi, lệnh kiểm tra/kết quả, quyết định còn mở và phần chưa kiểm chứng. Không báo test pass từ kết quả phiên cũ như là vừa chạy. Source baseline và actual deployment state là hai loại evidence khác nhau.
