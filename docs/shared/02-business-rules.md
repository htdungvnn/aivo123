# Business rules và state machines — hợp nhất

**Trạng thái:** invariants từ yêu cầu được giữ; các policy đánh dấu Dxx là đề xuất **chưa được người dùng duyệt**. Không lấy safe fallback làm chính sách sản phẩm cuối cùng. Contract tại [01-contracts.md](01-contracts.md); execution gate tại master plan.

## 1. Invariants

- Planned ≠ actual; AI draft ≠ confirmed. Chỉ owner mutation được server ACK mới mang nhãn persisted. Mở camera/Start/Log Meal/đến giờ không hoàn thành action.
- Một domain owner cho mỗi fact; Dashboard/Home/Reports không mutable copy counters. Mọi record và nested reference authorize theo server session.
- Unknown không bằng 0. Report phần thiếu dữ liệu và nguồn; không dùng demo/ước đoán làm dữ liệu thật.
- MediaPipe on-device; không upload raw camera frames. Không khẳng định safety, diagnosis, exact calories hay recovery scores chưa có methodology.
- Email OTP hiện hữu là login duy nhất enabled; không thêm password/change-password theo HTML. Export/delete/paid AI/billing cần approval và integration gate riêng.

## 2. Ngày, thời gian và lịch sử — D08

**D08 đã được người dùng chốt ngày 2026-12-26:** user có reporting timezone IANA lưu Preferences; records lưu immutable UTC event instants và timezone metadata lúc ghi. Query date/range dùng timezone rõ ràng; đổi reporting timezone chỉ regroup read, không sửa instants. Plan giữ timezone tại lúc tạo, không tự reschedule khi đi du lịch. DOB date-only. Sleep group wake-date; workout group start-date; active duration từ intervals, không elapsed pause/rest. Không tự thêm late-entry policy; cross-midnight expectations phải vào tests trước code.

Weight latest theo `(measuredAt,id)` deterministic; daily trend last measurement, missing day gap. Weekly delta so latest với nearest record at-or-before 7 ngày, không giả interpolate. Body fat delta dùng percentage points. D08 manual sleep overlap đã chọn reject theo ủy quyền: dùng half-open `[start,end)`, overlap khi `startA < endB && startB < endA`; edit loại chính record khỏi so sánh. Hai interval chỉ chạm boundary không overlap. Từ chối create/edit overlap với sleep record khác cùng user, giữ input để chỉnh; không tự union/merge/xóa actual. Không tự đặt duration/health bounds. Provider import/dedupe chưa được enable từ lựa chọn này. Overlap workout duration không cộng chồng; count sessions/adherence theo D05/D19.

## 3. Targets, BMI và Goals — D18/D19

- Current weight chỉ từ Tracking, không Profile. **D18 đã chọn A ngày 2026-12-26:** release đầu cho người trưởng thành, targets do người dùng nhập; BMI numeric có giải thích khi height/weight hợp lệ, không nhãn diagnostic và không auto prescribe calorie deficit. **Ngưỡng đã được người dùng chọn: 18+ theo DOB.** **Nhánh eligibility A đã chọn:** thiếu/sai DOB hoặc dưới 18 tuổi thì chưa cho hoàn tất health onboarding; giải thích lý do và cho sửa DOB sai; không tự khóa/xóa auth account hoặc thêm verification/support flow. **Ngày đánh giá tuổi A đã chọn:** ngày hiện tại theo reporting timezone của người dùng; DOB vẫn date-only, không đổi thành UTC timestamp. Reporting timezone thiếu/không hợp lệ: D18 timezone A đã chọn theo ủy quyền, yêu cầu xác nhận IANA timezone hợp lệ trước hoàn tất health onboarding; không fallback UTC hoặc khóa/xóa auth account. Numeric input bounds còn cần chốt; final copy có thể hoàn thiện theo semantics đã duyệt, không tạo gate phê duyệt riêng nếu không đổi policy. Không suy eligibility từ auth onboarding.
- **D19 đã chọn A ngày 2026-12-26:** Goals Core là owner của effective-dated target versions; Planner chỉ snapshot target version và recommendation đã review. Không dùng AI recommendation thay daily configured target ngầm. Goal type rollout còn cần chi tiết theo phase. **Reset to Default đã chọn A:** disabled cho tới khi có approved defaults; không bịa health default hoặc tự đổi thành restore previous version.
- Weight loss progress `100*(baseline-current)/(baseline-target)`; weight gain tương đương theo hướng tăng. UI bar clamp 0..100; text/source không mất actual value. Baseline==target → invalid/needs review, missing current → unknown, không 0%.
- Web export còn weekly workouts, training minutes, activity consistency, calories/macros, sleep, water, habit frequency. **Không tự thu hẹp thành weight-only.** Công thức/denominator cho từng goal và “Reset to Default” cần D19/D20. Chưa có default hợp lệ thì disable reset và giải thích; không bịa chuẩn sức khỏe.
- Thay target tạo version mới, baseline cũ giữ nguyên. Future effective date không ảnh hưởng historical progress. Measurement correction backdated phải có provenance và trigger rebuild read output.

## 4. Planner — D05/D06/D07

**D06 đã được người dùng chốt ngày 2026-12-26:** actual được ghi sau khi action bị skipped vẫn là dữ liệu thực tế hợp lệ và phải lưu; không tự động reopen, chỉ reopen explicit của người dùng. Completion chỉ đánh giá lại sau reopen và reconciliation hợp lệ. Denominator gồm mọi action không cancelled, kể cả skipped. Past plans không chỉnh trực tiếp; correction đi qua domain owner và reconciliation có audit trail. Không tự chuyển active plan thành completed chỉ vì hết ngày. Mọi record phân biệt `occurredAt` (thời điểm thực tế) và `recordedAt` (thời điểm ghi nhận). Reopen có audit và idempotency, không duplicate completion. Timezone/cross-midnight theo D08 đã chốt; không tự bổ sung late-entry policy ngoài các quy tắc này.

Đề xuất tối đa một active version mỗi user/local date/plan timezone; enforce concurrent accepts. Generate/regenerate → pending review; accept atomically supersedes prior active; reject không thay active. Profile/goal edit chỉ `reviewRequired`, không regenerate tự động.

Action statuses như shared contract. **D06:** denominator = tất cả non-cancelled actions; skipped nằm denominator, không numerator. `completed+pending+inProgress+skipped = total`, cancelled được báo riêng; total 0 → null progress. Reopen là explicit và completion chỉ đánh giá lại sau reconciliation; past plan không sửa trực tiếp; không tự đổi active → completed vào nửa đêm. Required/optional action và close-day presentation còn cần chi tiết.

| Event | Bất biến | Policy đề xuất cần duyệt |
|---|---|---|
| Meal confirmed kèm actionId | same user/type/version, actual được lưu độc lập | completed khi ít nhất 1 confirmed meal linked; D05 max một primary result/action/resultType |
| Workout finished | Session end fact khác planned requirements achieved; không chỉ UI finish | zero-rep/partial-set không tự complete Planner; giữ checkpoint/audit/reconciliation; exact thresholds còn OPEN |
| Water/sleep linked | valid actual persisted = logging complete, không đồng nghĩa target achieved | explicit log intent cần valid actual; explicit target intent cần đạt approved planned target; unclear intent OPEN; một primary result/action/resultType, không double-count |
| Result không actionId | không tự match tên/giờ | unlinked, explicit user linking nếu scope duyệt |
| Skipped rồi log | actual vẫn được tính intake | không âm thầm reopen; prompt explicit reopen D06 |
| Linked actual edit/delete (**D07 chosen**) | không để completed badge/progress sai | recompute status/progress với provenance + audit; không cascade delete actual khi plan đổi; skipped không auto-reopen; uncertainty → pending reconciliation/unavailable |
| Regenerate | historical IDs/results giữ nguyên | không migrate old links sang action mới tự động |
| Concurrent link/finish | retry-safe, ownership checked | enforce D05 max một primary result/action/resultType atomically; extra records không double-count |

**D05 đã chọn A ngày 2026-12-26:** mỗi action có tối đa một primary result link theo `resultType`; extra owner records vẫn tồn tại nhưng không cộng completion lần nữa. **D07 đã được người dùng chốt ngày 2026-12-26:** edit/delete actual phải recompute action status/progress và giữ provenance + audit; plan change không cascade delete actual; skipped không auto-reopen; uncertainty là pending reconciliation/unavailable. `needs_review` trong spec cũ là UI/reconciliation flag, **không action enum mới**. Nếu server uncertainty: pending reconciliation/unavailable, không báo completed giả.

## R01–R10 approved directions và parameters còn mở

Theo xác nhận người dùng: bounds cần nguồn/người duyệt, không tự đặt số; [bảng review](10-review-parameters.md) giữ ô OPEN. Paused workout phải resume hoặc explicit end/cancel trước tạo session mới. Explicit Finish ghi actual end fact tách achievement, không tự hoàn thành Planner.

Một primary actual chỉ complete một action phù hợp (R05), không cấm Dashboard/Reports đọc cùng fact. R06 chỉ explicit close, giữ counts/progress, closed không đồng nghĩa completed; chưa chọn required/optional hoặc persisted close representation.

R07 cho hướng past-actual entry/correction qua owner/audit nhưng chưa duyệt unlimited/window/cutoff. R08 user chọn offset khi giờ ambiguous và sửa giờ nonexistent, không normalize ngầm. R09 goal cutover là start-of-local-date trong snapshot timezone; **B2 đã chốt leap-day product calculation dùng 28/02 trong năm không nhuận**, không suy ra legal age-verification rule mới.

R10 chỉ review metric definitions trước percentages; khi formula chưa duyệt, percentages unavailable, explicit history/layout vẫn giữ. Approved hướng không biến target/intent/threshold chưa duyệt thành hợp lệ; verification vẫn chưa chạy.

## 5. Workout

**D04 đã chọn A ngày 2026-12-26:** lifecycle `created → active ↔ paused → completed/cancelled`; background/permission loss freeze inference và active timer; checkpoint recoverable. `Save & Exit` là persisted `paused` + reason; một user chỉ có một active session. Serialize pause/next/finish; session and set version checks. Manual +/- không âm, auditable source. Full-cycle confidence-gated candidate → confirmed rep; jitter/standing/partial cycle không rep. Unsupported exercise/camera angle → manual/unable-to-assess, không fake form score.

D05 bổ sung đã duyệt: zero-rep/partial-set không tự complete Planner action; session kết thúc thực tế khác đạt planned workout requirements. Giữ checkpoint, audit và reconciliation; không fake completed. Exact session finish/completion thresholds và duration overlap còn OPEN; không tự thêm status hoặc hardcoded ngưỡng. Concurrent active sessions follow D04 one-active-session rule. API không thể chứng thực video không upload: validation chỉ bảo đảm consistency/schema, không tuyên bố reps camera được server quan sát.

## 6. Nutrition

Actual chỉ confirmed items. Nullable từng nutrient; nếu partial thì trả known subtotal cùng completeness và missing count, không trình bày là full total. No logs → no_data, valid known 0 khác missing. Remaining = target - consumed khi totals đủ; over giữ số âm/text, bar clamp. Calories nguồn không ép bằng 4P+4C+9F.

**D11 đã chọn A mở rộng ngày 2026-12-26 — Manual-first + AI-assisted Entry:** người dùng luôn nhập món thủ công được, độc lập catalog/AI/planner. AI được hỗ trợ nhận diện tên món, phân tích thành phần, ước tính khẩu phần và đề xuất calories/macros khi có căn cứ; output chỉ draft, phải user review và confirm trước lưu. Unknown nutrient giữ `null`, không tạo giá trị giả. Phân biệt provenance **user-entered values / AI-estimated values / verified catalog values**; user confirm không biến AI estimate thành catalog-verified. Catalog không bắt buộc release đầu; trước tích hợp phải duyệt data source, license, reliability và update policy. AI tuân D09: consent, minimization, retention, region và cost/timeout/quota limits; không tự chọn provider/model hoặc triển khai API khi chưa được phê duyệt. D11 không tự thay đổi release gate D17. Portion recalc chỉ dùng credible per-unit source; không nhân linear tùy ý với AI estimate không reference. Photo/voice draft → edit/review → confirm → server ACK. Allergies từ ảnh không là safety guarantee. Sửa/xóa recompute summaries và linked action theo D07.

## Validation và water/sleep intent — nhóm (1)–(3) đã duyệt

- [Validation matrix](09-validation-matrix.md) phân biệt technical validation, business bounds, health safety limits; không tự đặt medical thresholds. Giới hạn chưa duyệt vẫn BLOCKED, không lấy sample Stitch/AI làm chuẩn.
- Water/sleep **logging completion** chỉ cần actual hợp lệ persisted. **Target achievement** cần actual đạt target đã duyệt. **Planner completion** theo explicit action intent: log action cần actual hợp lệ; target action cần đạt approved planned target.
- Không suy intent từ tiêu đề, giờ nhắc hoặc sự tồn tại của log. Unclear intent/threshold giữ OPEN, không fabricate completion. Giữ valid actual độc lập với uncertainty của Planner; không báo save thất bại khi actual đã persisted.
- Không double-count hoặc tạo multiple primary result links trái D05. D06 skipped không auto-reopen; D07 correction phải audited reconcile.

## 7. Offline, failures và privacy

- Client loading/error/stale khác API data state. Một source lỗi không làm mất section khác. Cache theo user/date/timezone/range/source version; reset account switch + ignore late responses.
- Timeout mutation giữ key/intent, reconcile server trước retry. 409 giữ local form và cho refetch/review, không silent last-write-wins.
- **D15 chosen A ngày 2026-12-26:** read cache + local drafts scoped user; không automatic mutation queue. Chỉ persist health cache/drafts sau approved storage/encryption; timeout reconcile trước retry, conflict cần review. OS secure storage credentials không tự chứng minh encrypted health cache; không tự chọn storage hoặc bật persistence từ policy approval.
- Logout hiện chỉ verified network success; offline local logout/revocation pending là gap cần plan riêng, không khẳng định đã có.
- Privacy export/delete và session revocation khác logout. Không nhập password mới cho OTP-only. Recent OTP reauth đề xuất, challenge bound user/session/operation + expiry; chưa có route hiện tại.
- **D09 đã chọn ngày 2026-12-26:** manual fallback luôn hoạt động; external AI processing cần consent, minimization, retention và region policy; provider/model phải được kiểm tra bằng current official docs khi implement; quota/cost/input-output/timeout/retry phải bounded; output là validated draft, không tự mutate owner data. Retention/cleanup/legal policy, paid entitlement và notification delivery vẫn theo D12–D14.

## Quyết định tự chọn theo ủy quyền — 2026-12-26

- **D20 A — ownership:** Health Tracking sở hữu explicit check-ins; Planner chỉ reminders, không tự tạo actual. Không log là unknown, không failed. Habit schedule, denominator/consistency formula chưa duyệt → không hiển thị tỷ lệ hoặc tự gán 0%; không suy công thức từ Planner denominator D06.
- **D22 — Web write scope:** goal/profile edits và measurement/meal editors theo Stitch dùng cùng owner mutations; không Web camera Coach, không account/email/security mutation mới ngoài scope đã review.
- **D21 — conservative scope:** giữ OTP/current-session logout; connected providers, session list/revoke-other unavailable tới khi backend/policy/security được duyệt. Không giả device/session rows hoặc coi logout tương đương delete/revoke-all.
- **D24 A — semantics:** giải thích OTP-only thay Change password; recent OTP reauth cho lifecycle theo D14. Không thêm password; attempts/expiry, binding mechanics và final UX copy còn mở. Controls không có backend vẫn unavailable.
- **D23 — boundaries:** cùng một contract/calculation layer cho hai client; một runtime-schema library và ba package contracts/domain-core/api-client được chọn ở mức cấu trúc, không buộc chia sẻ UI hoặc thay auth-core. D23 chọn hướng Zod 4 sau local lockfile/current-doc review; exact version và compatibility chưa PASS.

## Candidate review boundary — không phải policy mới

Candidate intent/action mappings và formulas tại [review parameters](10-review-parameters.md) chỉ để review, không áp dụng như approved business rules. Giữ riêng actual session ended, actual logging persisted, target achievement và Planner completion; không minimum reps/sets/duration tự đặt. Missing data không failed; không hiển thị candidate percentages khi thiếu approved formula/coverage policy. Không đổi approved weight-goal hoặc Planner-progress semantics.

Reporting timezone tại lúc lưu goal version và leap-day convention đã được chốt trong Approval batch 2026-12-26: server lưu timezone snapshot; ngày kỷ niệm 29/02 dùng 28/02 trong năm không nhuận cho product date calculations. Đây không phải legal age-verification rule mới. Không tự đặt late-entry cutoff hoặc rewrite immutable UTC event history. Numeric medical limits vẫn cần source/applicability/reviewer, technical validity không chứng minh medical safety.

## 8. Approval batch MVP — 2026-12-26

Các quyết định dưới đây được người dùng phê duyệt cho phạm vi MVP:

- **A1 — Validation:** chỉ áp dụng intrinsic type/domain constraints; không tự đặt medical thresholds hoặc target bounds.
- **B1 — Reporting timezone:** server quản lý IANA reporting timezone; goal/effective-date records giữ timezone snapshot. Không fallback UTC khi health onboarding cần timezone hợp lệ.
- **B2 — Leap day:** phép tính ngày sản phẩm dùng 28/02 cho ngày kỷ niệm 29/02 trong năm không nhuận. Đây không phải legal age-verification rule mới.
- **C1 — Historical entries:** cho phép past entry không có cutoff tùy ý; giữ riêng `occurredAt`, `createdAt`, ownership, versioning và correction integrity.
- **D1/D2 — Goals:** Goals Core sở hữu targets và effective-date timezone snapshots; không tự thêm medical bounds hoặc target formulas.
- **E1/E2 — Completion:** Workout chỉ completed sau explicit Finish; partial khác completed. Planner chỉ reconciliation qua explicit owner links và records.
- **F1 — Persistence:** được triển khai server-side D1 owner persistence trong môi trường local/test. Không tạo persistent client health cache. Production health-data storage chỉ được activate sau approval riêng về privacy, retention, deletion và security.
- **G1 — AI/media:** external AI provider calls và production pose/media processing bị defer khỏi MVP; raw camera frame/video không upload hoặc persist.

Các quyết định này mở implementation kỹ thuật nhưng không biến technical validation thành health-safety approval, không bật production activation và không thay đổi các privacy/security gates còn lại.

## 9. Acceptance xuyên nền tảng

Profile/goal/measurement → Home/Web Wellness đồng nhất; confirmed meal CRUD → Nutrition/Dashboard equality; completed workout → Fitness + explicit plan link; regenerate giữ historical actuals; timezone/DST/target version; 409 conflict; uncertain retry không duplicate; logout/account switch không cache leak; AI lỗi → manual usable. Mỗi feature có acceptance UI theo [Stitch mapping](06-stitch-ui-mapping.md) và tasks trong master plan.
