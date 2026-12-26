# AIVO — Validation matrix

**2026-12-26 · DRAFT · Chỉ tài liệu, không implementation approval.** Người dùng đã duyệt lập matrix riêng; không tự đặt medical thresholds. [Decision ledger](03-decisions-and-gaps.md), [contracts](01-contracts.md), [business rules](02-business-rules.md) và [master plan](../plans/AIVO-MASTER-IMPLEMENTATION-PLAN.md) giữ authority tương ứng.

## Phân lớp validation

| Lớp | Mục đích | Trạng thái |
|---|---|---|
| Technical validation | Parse/type, finite numbers, date-only/UTC/IANA format, canonical units, session ownership, version/idempotency, schema consistency | Yêu cầu kỹ thuật theo contracts; exact DTO/errors/tests phải khóa trước execution. Không gọi technical validity là health safety. |
| Business bounds | Giới hạn nghiệp vụ, action intent, target versions, allowed transitions và completion requirements | Chỉ áp dụng giá trị/policy đã duyệt. Chưa có giới hạn → OPEN / BLOCKED ở phần phụ thuộc, không tự chọn default. |
| Health safety limits | Eligibility và giới hạn/khuyến cáo có ý nghĩa sức khỏe | 18+ theo DOB và timezone rules đã duyệt; numeric medical thresholds khác chưa được duyệt → BLOCKED. Không suy từ BMI/AI/các ví dụ Stitch. |

## Field/operation inventory

| Field / operation | Technical validation | Business bounds / policy | Health safety / phần chưa duyệt |
|---|---|---|---|
| DOB / health onboarding | DOB date-only hợp lệ; reporting timezone IANA được user xác nhận | 18+ theo ngày hiện tại ở reporting timezone; thiếu/sai DOB, under-18 hoặc thiếu/sai timezone chưa được complete; giải thích/cho sửa, không khóa/xóa auth account | Không thêm cutoff/verification policy khác; leap-day birthday convention chưa chốt nếu cần |
| Height, weight, body measurements | Number finite, canonical cm/kg, source và event time; BMI không tính khi thiếu/invalid input hoặc denominator không hợp lệ | Required fields và numeric input ranges còn OPEN; không gán latest weight vào Profile thay Tracking | Medical/safety ranges chưa duyệt → BLOCKED; không diagnostic BMI labels |
| Nutrition items / targets | Nullable nutrient từng field; finite known values, units/source/completeness; draft khác confirmed | Unknown giữ null; phân biệt user-entered/AI-estimated/catalog-verified; không fabricated values; configured target version theo Goals | Numeric bounds/health recommendations chưa duyệt; không tự calorie deficit |
| Water actual / target | Valid owner record, canonical ml, version, occurredAt/recordedAt | Logging complete sau persisted actual; target achieved khi đạt approved target; Planner theo explicit log/target intent | Numeric business/safety limits và target thresholds chưa duyệt vẫn OPEN; không tự tạo target |
| Sleep actual / target | Valid start/end instants; wake-date grouping; manual overlap reject với half-open `[start,end)` (R19), edit loại self, touching endpoints không overlap; không merge/delete actual | Logging complete khác target achievement; Planner log intent cần valid actual, target intent cần đạt approved planned target | Duration bounds/target thresholds chưa duyệt OPEN; không suy sleep quality hoặc safety |
| Workout result | Valid session/sets/checkpoints, versions, audit, actual persistence | Session kết thúc thực tế khác đạt planned requirements; zero-rep/partial-set không tự complete Planner action | Exact completion thresholds vẫn OPEN; không fake completion/form safety/calorie accuracy |
| Planner water/sleep intent | Typed target/result type, ownership và plan-version checks | Intent phải explicit: log hoặc target; không suy từ label/time/log. Một primary result/action/resultType theo D05, không double-count | Intent chưa rõ → OPEN, không đánh dấu completed hoặc báo actual save thất bại giả |
| Habit/check-in metrics | Explicit Tracking records; no log = unknown | Denominator, schedule và consistency formula còn OPEN | Không suy absence thành failed; không fabricated health score |
| AI/native/lifecycle/security limits | Validation theo approved contracts | Approval nguyên tắc không chọn numeric quotas/expiry/attempts/retention | D09/D10/D14/D24 gates còn giữ nguyên; không tự đặt health/security thresholds |

## Completion acceptance đã duyệt

- Persist valid water/sleep actual → logging complete; không đồng nghĩa target achieved hay Planner action completed.
- Log-intent action có valid persisted primary result → đánh giá completion theo D06/D07; skipped không tự reopen.
- Target-intent action có actual nhưng chưa đạt approved planned target → actual vẫn lưu, chưa target achieved hoặc Planner completed.
- Intent/target/threshold chưa rõ hoặc chưa approved → phần đánh giá liên quan OPEN; không đoán intent và không cản lưu actual hợp lệ bằng fake error.
- Zero-rep/partial-set workout → không auto-complete Planner; giữ checkpoints, audit và reconciliation. Session end fact phải được phân biệt với planned achievement; không tự thêm persisted status hoặc finish threshold.
- Retry/link/edit/delete không tạo duplicate completion, multiple primary links hoặc double-count; actual không bị cascade delete do plan changes.

## Cách mở các ô BLOCKED

Ghi nguồn quyết định, giá trị/đơn vị, applicability, owner, effective version và test assertions trước implementation. Numeric technical bounds không được che giấu medical threshold. Matrix này không tự duyệt schema, API, source, deployment hoặc toàn bộ master plan.
