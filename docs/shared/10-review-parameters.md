# AIVO — Bảng tham số cần review

**2026-12-26 · DRAFT.** Phụ lục của [master plan](../plans/AIVO-MASTER-IMPLEMENTATION-PLAN.md), [Decision Review Matrix](../plans/AIVO-DECISION-REVIEW-MATRIX.md) và [validation matrix](09-validation-matrix.md). Người dùng đã chọn hướng A R01–R10 với giới hạn R07/R09/R10; không đồng nghĩa numeric/business parameters được duyệt hoặc verification PASS. Các ô OPEN không phải defaults.

## 1. Health/business bounds — R01 / D18

Technical parse/type/finite/units khác business ranges và medical safety. Không tự đề xuất numeric medical thresholds từ ví dụ UI hoặc AI. Mỗi giá trị review phải có đơn vị, đối tượng áp dụng, nguồn, người chịu trách nhiệm và effective version.

| Nhóm field | Technical rule có căn cứ | Business min/max/required | Health safety limits | Nguồn / người duyệt | Gate |
|---|---|---|---|---|---|
| Height / weight / body measurements | Finite, canonical cm/kg; body-fat theo declared unit; unknown không thành 0 | OPEN theo từng field | OPEN, không tự đặt | OPEN | T02/T05/T07/T18 phụ thuộc bounds BLOCKED |
| Calories / macros / portions | Nullable nutrients, finite known values, canonical kcal/g, provenance | OPEN; không ép calorie bằng 4/4/9 | OPEN; không calorie deficit tự động | OPEN | T06/T08 validation phần phụ thuộc BLOCKED |
| Water amount / target | Canonical ml, actual khác target | OPEN; approved target version bắt buộc với target intent | OPEN | OPEN | T07/T15 target evaluation BLOCKED khi thiếu target |
| Sleep duration / target | Start/end UTC hợp lệ, wake-date; half-open overlap rejection | OPEN duration bounds/target | OPEN | OPEN | T07/T15 phần phụ thuộc BLOCKED |
| Workout reps / sets / duration | Typed records, checkpoint/version/audit; không fake confirmed reps | OPEN exact end/achievement requirements | OPEN, không form-safety claims | OPEN | T11–T16 completion phụ thuộc BLOCKED |
| DOB / timezone | 18+ date-only DOB theo ngày hiện tại ở reporting timezone được xác nhận; thiếu/sai dữ liệu chưa complete health onboarding | Hướng đã duyệt; leap-day convention OPEN | Không thêm tuổi hoặc medical policy khác | User đã duyệt scope; leap-day chưa chọn | T02/T05 leap-day case BLOCKED |

Không coi cả row là PASS chỉ vì technical parse hợp lệ. Không bịa tên reviewer hoặc nguồn tham khảo y khoa.

### Inventory field OPEN và nguồn tham khảo đề xuất

Đây là **nguồn cần reviewer tra cứu**, chưa phải evidence đã đọc/xác minh edition, applicability hoặc numeric limits trong lượt này. Không lấy population recommendation làm input rejection limit. Technical parsing do engineering review; business bounds do product owner duyệt; medical/safety interpretation cần chuyên gia phù hợp được người dùng chỉ định. Chưa có reviewer/source cụ thể cho từng bound → BLOCKED.

| Fields còn OPEN | Technical validation (không medical) | Nguồn tham khảo đề xuất | Review cần có |
|---|---|---|---|
| heightCm, weightKg | Finite, canonical unit, measurement provenance; BMI denominator hợp lệ | [WHO](https://www.who.int/) — anthropometry/growth/nutrition publications; [CDC NHANES](https://www.cdc.gov/nchs/nhanes/) — anthropometry measurement manuals | Chọn publication/edition và adult applicability; chuyên gia review, product duyệt input bounds; không dùng child growth charts làm adult bounds |
| waist/hip/chest/arm/thigh và bodyFat | Field/unit/source declared; không suy body fat từ ảnh | WHO anthropometry; CDC NHANES measurement protocols; instrument/manufacturer validated instructions nếu có | Measurement method, supported field set, business range và safety interpretation riêng; chưa có method thì unknown, không numeric giả |
| kcal, proteinG, carbsG, fatG, portionG | Nullable từng field, finite known values, provenance; calories không ép 4/4/9 | [USDA FoodData Central](https://fdc.nal.usda.gov/) — food composition/reference data; [National Academies](https://www.nationalacademies.org/) — dietary reference publications | Catalog source/license/update/reliability cần duyệt nếu tích hợp; dietary reference không phải exact meal truth hoặc mặc định user target |
| waterMl, water target | Actual khác target; units/concurrency/intent | National Academies dietary-reference publications; [EFSA](https://www.efsa.europa.eu/) — dietary reference values | Distinguish recorded drinking water vs total water; không tự áp population intake thành universal min/max hoặc prescribed target |
| sleep start/end/duration và target | UTC interval, wake-date, overlap rules | [AASM](https://aasm.org/) và [Sleep Research Society](https://sleepresearchsociety.org/) — adult sleep consensus publications | Age/population/method và guideline version; sleep recommendation không tự là invalid-duration boundary |
| exercise sets/reps, rest, active duration | Declared fields, checkpoints, interval semantics, audit; integer/count semantics khóa theo schema | [ACSM](https://acsm.org/) — exercise testing/prescription resources; WHO physical activity publications | Exercise-specific requirements do product/exercise reviewer xác nhận; không suy minimum rep/set/duration từ general activity advice |
| DOB, goal effective date, recording time | Date-only/UTC/IANA theo approved rules | Approved D18/D08; authoritative calendar/timezone source tại lúc chọn date implementation | 18+ đã approved; leap-day convention và late-entry window là product choices, không lấy library rollover làm approval |

Không mặc định clinical condition/limitations/allergies có thể được validated đầy đủ bằng numeric ranges. Các lựa chọn required/enums/length limits cho profile/goals cần schema/business review riêng; không tự thêm diagnosis hoặc eligibility exclusion.

## 2. Session và intent mapping — R02–R06 / D04–D06

| Đối tượng | Policy direction APPROVED | Tham số/biểu diễn còn OPEN | Acceptance cần verify sau coding approval |
|---|---|---|---|
| Paused → session mới | Resume session paused hoặc explicit end/cancel trước tạo session mới | Exact UI/DTO command mapping; không tự thêm status | Concurrent starts/resume/finish không tạo nhiều active hoặc mất checkpoint |
| Workout Finish | Explicit Finish ghi actual end fact và kết quả riêng; không đồng nghĩa planned achievement | Exact persisted status mapping, required sets/reps/duration và partial classification | Zero-rep/partial-set không auto-complete Planner; actual end/audit/checkpoints giữ nguyên |
| Reverse primary link | Một primary actual chỉ complete một action phù hợp | Link replacement/unlink/relink policy, history constraints qua các plan versions | Same-result concurrent attempts không complete hai actions; không xóa actual hoặc tự migrate link |
| Close day | Chỉ explicit close; giữ counts/progress; closed không đồng nghĩa completed | Required/optional membership, metadata/closed representation và correction/reopen presentation | Không midnight auto-close/complete; skipped vẫn denominator D06 |

### Intent table cần xác nhận theo từng action/template

Tên dưới đây là **candidate review cases**, không phải template/action đã được cấp scope hoặc cho phép tự suy intent từ label. Không tự tạo default khi generation/create thiếu intent.

| Candidate case | Intent đề xuất để review | Primary owner result | Target/reference cần điền | Trạng thái |
|---|---|---|---|---|
| Water — hành động ghi nhận intake | log | Một valid persisted water actual | Không cần target để logging complete; action/template ID OPEN | Intent mapping cụ thể OPEN |
| Water — hành động đạt lượng planned | target | Một primary water actual theo D05 | Approved planned ml + target version + aggregation semantics OPEN; không tự cộng nhiều primary links | OPEN |
| Sleep — hành động ghi nhận sleep | log | Một valid persisted sleep actual | Action/template ID OPEN; không suy chỉ từ CTA “Log” | Intent mapping cụ thể OPEN |
| Sleep — hành động đạt planned sleep | target | Một primary sleep actual theo D05 | Approved planned duration/version/achievement rule OPEN | OPEN |
| Workout planned requirements | Theo approved workout requirement contract, không tự áp water/sleep intent | Session actual end/result độc lập achievement | Exercise/required sets/reps/duration và threshold OPEN | OPEN |
| Action chưa rõ intent | Không suy; giữ OPEN | Valid owner actual vẫn lưu | User/product phải xác nhận intent và requirements | BLOCKED evaluation, không fake save failure |

Log intent cần actual hợp lệ persisted; target intent cần đạt approved planned target. D06 skipped không auto-reopen. Approved hướng R04 không tự chọn mapping của các rows này.

### Candidate mapping mở rộng — chưa approved template mapping

| Candidate template | Explicit intent đề xuất | Actual logging / session end | Achievement / Planner completion | Còn cần review |
|---|---|---|---|---|
| Record Water / Record Sleep | log | Valid persisted owner actual → logging complete | Log action đánh giá từ valid primary actual, vẫn giữ D06/D07 | Xác nhận template IDs và intent; không derive từ text label |
| Planned Water Amount / Planned Sleep Duration | target | Valid actual vẫn lưu kể cả dưới target | Chỉ khi primary actual đáp ứng approved planned requirement; không dùng daily sum nhiều records để ngầm vượt primary-link policy | Value/unit/version, applicability; aggregation/allocation nếu muốn thay đổi phải phê duyệt riêng |
| Planned Workout | Workout requirement contract riêng | Explicit Finish ghi ended fact và kết quả, zero-rep/partial không bị fabricate thành achievement | Requirement achieved theo approved exercise/set/rep/duration rules, không auto-complete từ Finish | Requirements chưa có số; session status mapping cần engineering proposal giữ D04 |
| Confirmed Meal Logging | Confirmed owner meal theo D05 hiện có | Confirmed persisted meal, AI draft không actual | Existing meal-link semantics, không ngầm thêm calorie target-intent | Meal/action ID và review linked ownership/version; meal policy mới nếu có cần approval |
| Custom / Recovery | OPEN explicit manual-confirmation policy | Không tạo workout/water/sleep fact từ generic check | Không suy generic checkbox đủ complete typed owner action | Product xác định allowed manual intent; không dùng custom để bypass owner/target requirements |

Technical detail đã chọn theo ủy quyền: review/API mapping phải có separate outcomes cho `session ended`, `actual logging persisted`, `target achievement` và `Planner completion`; đây là khái niệm, **không khóa property names/enums/schema**. Missing intent/target không được default thành log hoặc target. Server acknowledgment owner record là bằng chứng persistence; UI click không phải bằng chứng achievement. Link uniqueness chỉ phục vụ completion, không cấm legitimate read aggregation.

## 3. Lịch sử / thời gian — R07–R09

| Chủ đề | Hướng APPROVED | Cần quyết định/verify | Không được tự suy |
|---|---|---|---|
| Late entry | Cho ghi actual quá khứ với occurredAt/recordedAt, audited owner correction; không sửa trực tiếp past plan | Allowed window/cutoff và policy ngoại lệ OPEN | Không unlimited late-entry; không tự chọn numeric cutoff hoặc tự bật gate chưa đủ policy |
| DST local input | Ambiguous: user chọn offset; nonexistent: yêu cầu sửa giờ, không silently normalize | Local-time parser phải phát hiện 0/1/2 candidate instants, lưu instant/zone/offset tương ứng; library/actual tests VERIFY-LATER | Không dùng offset đầu tiên như default; không thay immutable UTC history |
| Goal cutover | Start-of-local-date trong timezone snapshot | Recommended proposal: snapshot reporting timezone tại thời điểm lưu goal version, immutable cho version đó; alternative: explicit user-selected goal timezone. Reporting-at-save giữ consistency với Preferences và historical cutover, nhưng thay preference sau save không tự đổi lịch sử. **User approval vẫn bắt buộc**; ngày có midnight gap/overlap cần timezone-library evidence và rule | Không mặc định mọi local date có 00:00 duy nhất; không âm thầm thay version đang active |
| Leap-day eligibility | OPEN — đề xuất 1/3 chưa được duyệt | Recommended proposal: 1/3 trong năm không nhuận; alternative 28/2. Lý do 1/3: không coi anniversary đã qua khi chưa tới sau ngày cuối tháng 2; đây là product convention, không khẳng định pháp lý | Phải user approve; không chọn từ runtime rollover, không đổi rule 18+ hoặc reporting-date |

## 4. Metric definitions — R10 / D19–D20

Percentages **unavailable** khi formula chưa approved. Giữ layout, explicit actual/history và source metadata; không giả 0%, failure hoặc hủy requirement.

| Metric | Owner facts | Numerator | Denominator / baseline | Missing/excluded days / schedule | Formula / source / approver | Trạng thái |
|---|---|---|---|---|---|---|
| Habit Consistency | Explicit Tracking check-ins, không Planner reminders | OPEN definition successful check-in | OPEN eligible/scheduled days | OPEN; absence vẫn unknown, không tự failed | OPEN | Percentage unavailable |
| Habit Performance | Tracking check-ins theo habit | OPEN | OPEN target/frequency | OPEN | OPEN | Percentage unavailable |
| Activity consistency | Owner activity/workout facts được duyệt | OPEN qualifying activity | OPEN period/day policy | OPEN | OPEN | Percentage unavailable |
| Workout count/minutes goal | Workout owner records + Goals version | Owner actual theo approved inclusion rules | User target version; count/duration qualification OPEN | OPEN overlap/time-range detail | OPEN formula approval | Chỉ facts có định nghĩa mới hiển thị; % gated |
| Nutrition consistency / target adherence | Confirmed Nutrition fields/completeness | OPEN definition adherence | OPEN target-effective days/tolerance | Unknown nutrients không gán 0 | OPEN tolerance/formula | Percentage unavailable |
| Water/sleep goal achievement | Tracking actual + Goals target version | OPEN actual-to-target rule theo intent | Approved target required | OPEN aggregation/period policy | OPEN | No invented %/threshold |
| Weight goal | Tracking latest + immutable Goals baseline/target | Công thức direction-aware đã có trong rules | Baseline khác target; current đủ dữ liệu | Missing current = unknown | Không thay công thức đã có; bounds vẫn chưa duyệt | Verify existing spec, không tự approve medical ranges |
| Planner action progress | Explicit persisted statuses và D06 | Completed actions | Tất cả non-cancelled, skipped gồm denominator | Zero total = null theo rules; không reuse làm habit denominator | D06 hướng đã duyệt; tests VERIFY-LATER | Không đánh dấu runtime PASS |

### Candidate formulas cho review — tất cả CHƯA APPROVED

Các công thức sau là **đề xuất sản phẩm**, không code, không authorization để hiển thị percentages. Chưa chọn schedule/tolerance hoặc numeric health thresholds. Candidate tính trên observed/evaluable data phải luôn kèm coverage; không được diễn giải missing như failed hoặc gọi observed-only rate là overall adherence.

| Metric | Definition / formula đề xuất | Missing / coverage | Trade-offs và parameters OPEN | Gate |
|---|---|---|---|---|
| Habit Consistency | `confirmed achieved scheduled occurrences / evaluable scheduled occurrences × 100`; achieved/not-achieved phải explicit theo habit rule đã duyệt | Missing = unknown; coverage `evaluable / scheduled`; denominator 0 → unavailable | Observed-only rate có selection bias, phải label rõ; recurrence, achievement evidence, exclusions, corrections và denominator chưa approved | Formula + schedule approval trước percentages |
| Habit Performance | Per-habit `known measured quantity / approved target quantity × 100` khi units và period đồng nhất; không composite nhiều habits | Missing actual/target → unavailable; không infer quantity từ check-in không định lượng | Không áp ratio cho qualitative habit; qualitative outcome riêng. Target/units/cap/overshoot display và evaluable policy OPEN | Không tự health score hoặc weighted composite |
| Activity Consistency | `qualifying observed days / evaluable eligible days × 100` | Missing logs không thành inactive; coverage ngày evaluable/eligible; chỉ explicit evidence mới phân loại ngày | Definition qualifying activity, manual/device completeness, duplicate sources và schedule OPEN; không suy inactivity từ absence | Qualification + formula approval |
| Workout Count | Raw count distinct qualifying owner sessions theo period; candidate ratio `count / approved count target × 100` | No data/partial sources không tự known zero; coverage/completeness từ owner | Session inclusion/end-vs-achievement, partial/cancelled và time grouping phải nhất quán D05/D08; chưa gán min reps | Raw facts có thể read khi contract đủ; percentage gated |
| Workout Minutes | Raw sum validated non-overlapping active intervals; candidate ratio `active minutes / approved minutes target × 100` | Missing intervals → partial/unknown, không tính pause/rest thành active | Cross-session overlap, partial session inclusion và target-period rules OPEN; không tự calorie conversion | Exact inclusion/ratio approval |
| Nutrition Adherence | Per nutrient, candidate `evaluable days within approved target band / evaluable target-effective days × 100` | Nutrient unknown hoặc incomplete không gán zero/failure; coverage theo field/ngày; không fake complete daily intake từ vài logs | **Không có tolerance band mặc định**; target exact/range/upper-lower semantics, complete-day evidence và aggregation OPEN. Không combined macro/health score | Band/denominator/complete-day policy approval |
| Water Achievement | Candidate day-level ratio `known consumed ml / approved daily target ml × 100`; binary achieved theo approved target rule | Coverage/log completeness phải hiển thị; recorded ml không tự là full-day intake | Daily read aggregation **khác** Planner target action primary-result evaluation; không reuse daily multi-log sum để violate D05 | Daily formula/target policy approval; action intent mapping riêng |
| Sleep Achievement | Candidate `validated sleep duration / approved period target × 100`; binary achieved theo approved requirement | Unknown sleep duration/target → unavailable; wake-date D08; không infer failed sleep khi không log | Multiple sleep episodes/overlap/nap inclusion và target period còn OPEN; tỷ lệ không đồng nghĩa sleep quality | Inclusion/target/formula approval |

**Weight goal và Planner progress:** giữ nguyên approved formulas/semantics ở business rules; không dùng candidate definitions này để đổi baseline, cancelled/skipped denominator hoặc zero-total handling. Không blanket clamp tất cả ratios hoặc tự coi >100% là tốt/an toàn. Ratio và binary achievement khác nhau; UI label/cap/overshoot policy cần đúng metric được duyệt.

## 5. Technical details đã tự xử lý ở mức tài liệu

- Review rows dùng ba cột tách policy / parameters / evidence; không dùng một checkbox “done” cho cả ba.
- Intent evaluation thiếu approved intent/target giữ OPEN, không rollback actual đã lưu hoặc tự đoán từ label. Đây là hệ quả của quyết định đã duyệt, không threshold mới.
- Mapping session end/close-day cần giữ fact và achievement riêng nhưng **chưa chọn** enum/column/migration mới. DTO/path/metadata được khóa trong master khi đủ parameters.
- Existing UTC event history không bị rewrite bởi DST UI hoặc đổi reporting timezone. DST test protocol phải pin ambiguous/nonexistent và user-selected candidate; không tự chọn date library hoặc claim runtime support từ tài liệu.
- Chỉ record-level primary link exclusivity đã được duyệt; không mở rộng sang “actual không xuất hiện trong Dashboard/Reports khác” — read aggregation hợp lệ vẫn được dùng cùng fact, không tạo completion trùng.

## Một nhóm thông tin cần người dùng cung cấp

1. **Bounds:** chỉ định nguồn/người duyệt và các giá trị min/max/required theo từng field ở bảng 1; nếu chưa sẵn sàng, giữ rows BLOCKED, không cần chọn lại hướng A.
2. **Completion:** điền planned requirements cho workout; xác nhận intent/action-template mapping, planned targets và required/optional actions ở bảng 2. Không dùng approval hướng làm approval giá trị.
3. **Temporal parameters:** user approval cho reporting timezone tại lúc lưu goal version làm snapshot và 1/3 cho leap-day birthday trong năm không nhuận; cả hai vẫn proposal. Late-entry window/cutoff chưa được đặt hoặc duyệt.
4. **Metrics:** điền/phê duyệt schedule, numerator, denominator, missing-day handling và formula/tolerance của bảng 4. Trong lúc chờ, percentages giữ unavailable như đã duyệt.

R11–R24 vẫn giữ phase-later/verification/coding approval gates; không yêu cầu user chọn ngân sách/retention của phase sau để unblock manual logging. Không tự phê duyệt master plan.
