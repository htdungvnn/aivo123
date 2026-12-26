# AI, offline và platform services — integration gates

**Trạng thái sau audit:** chưa có AI provider, camera/MediaPipe, catalog, R2, notification, billing hoặc export/delete service trong source. Mọi mục là thiết kế chờ duyệt, không evidence implementation. Giữ manual flows độc lập.

## AI boundary — D09/D11/D18

**D09 đã được người dùng chốt ngày 2026-12-26:** manual fallback là baseline độc lập; không gửi health data/media ra external provider nếu chưa có consent, minimization, retention và region policy. Provider/model không được chốt bằng tên trong planning; chọn và kiểm tra bằng tài liệu chính thức hiện hành khi triển khai. Mọi AI request/response phải bounded theo input/output size, tokens, cost, timeout, retry và quota. AI chỉ trả validated draft, không tự ghi owner data.

- Cùng Hono Worker, server-side adapter; không SDK secrets trong Web/Expo public config. Chưa chọn model/provider, không coi tên model trong ví dụ là approved.
- Version prompt/schema, snapshot source versions, authenticated quota/rate limit, bounded size/tokens/cost, timeout/cancel, bounded retry theo operation. Invalid structured output bị từ chối, không sửa owner data.
- Snapshot có health/media nhạy cảm: phải chốt consent, minimization, provider retention và region trước remote processing. Log request ID/status/latency, không raw images/health/OTP.
- Planner: constraints/equipment/catalog/allergies validated; draft review→accept có optimistic concurrency. Changed source revision→reviewRequired, không silent activation.
- Meal photo: validate bytes/MIME/dimensions, decode/normalize + strip EXIF, configurable limits được duyệt; ephemeral input là đề xuất **không thay consent**, không auto-enable upload. AI draft giữ uncertainty/source, user edit rồi explicit confirm mới Nutrition write.
- **D11 chosen A mở rộng:** Manual-first + AI-assisted Entry. Manual luôn độc lập AI; AI có thể hỗ trợ tên món, thành phần, khẩu phần và calories/macros có căn cứ, nhưng chỉ editable draft, user review/confirm trước save. Unknown nutrient giữ null; phân biệt user-entered / AI-estimated / verified catalog values. Catalog không bắt buộc release đầu; future source/license/reliability/update policy cần duyệt. Không tự chọn provider/model hoặc triển khai API trước approval; D09 consent/minimization/retention/region/cost/timeout/quota áp dụng. Không bịa số fill demo; không tự bật AI trong D17 release. Voice STT là feature riêng có mic consent; chưa có thì disable.
- Insight chỉ diễn giải deterministic facts có IDs/timeframe/completeness; suggestion mở owner review, không auto mutate và không medical claims.

## Native pose — D10

**D10 chosen ngày 2026-12-26; feasibility gate = BLOCKED / NOT TESTED, không phải PASS.** Phê duyệt policy không cấp quyền coding hoặc chứng minh tính khả thi.

- Bắt buộc Native MediaPipe feasibility gate trước lựa chọn package hoặc triển khai native bridge. Sau coding approval, kiểm tra current docs/SDK compatibility và actual device support; chỉ dependency/bridge implementation đi tiếp khi có kết quả thực tế và go/no-go được review.
- Scope feasibility ban đầu phải xác định **một exercise, một device/OS target, một camera angle**; các giá trị cụ thể chưa được chọn.
- Confidence thresholds, hysteresis rules, test protocol, rep-counting accuracy targets, performance targets và thermal/battery acceptance criteria phải được xác định và phê duyệt trước đánh giá. Không tự đặt số hoặc targets.
- **Rep counting và form assessment là hai tính năng riêng:** acceptance criteria, validation và kết quả PASS/FAIL độc lập. Rep-counting PASS không chứng minh form assessment hoặc form safety.
- Ưu tiên camera/pose hoàn toàn on-device, giữ ràng buộc pose on-device. **Không upload raw camera frames/video; không persist full landmark streams.** Không server pose processing, không WebView; không gửi full landmark streams lên server trong scope này. Chỉ dùng fixtures được phép và redacted metrics cho debugging, không tạo ngoại lệ stream persistence.
- Low confidence: không tự cộng reps, không đưa form assessment chắc chắn; hướng dẫn chỉnh camera và cho manual fallback. Manual fallback luôn hoạt động.
- Test matrix bắt buộc: normal/low lighting, front/back camera, partial occlusion, camera angle variation, out-of-frame movement, thermal throttling. Đánh giá battery/thermal theo criteria được duyệt.
- Không công bố accuracy, form safety hoặc calorie accuracy khi chưa có đo kiểm. Không tự đánh dấu feasibility PASS nếu chưa có test thực tế; ghi rõ device/OS, exercise/angle, conditions, targets đã duyệt, results và giới hạn chưa kiểm chứng.
- Tách camera readiness/tracking state khỏi persisted Workout state. Background, lock, navigation, permission revoke freeze inference/timer, release resources; confirmed reps có checkpoints.

## Offline/cache — D15

- **D15 chosen A ngày 2026-12-26:** read cache có freshness metadata + local drafts scoped user; không automatic mutation queue. Chỉ persist health data sau khi storage/encryption được duyệt, bao gồm dữ liệu nhạy cảm trong drafts; browser threat model cần review trước persistence. Timeout phải reconcile trước retry; conflict cần user review, không silent overwrite. Chưa chọn storage/encryption cụ thể; không coi policy approval là persistence đã được phép. Theo ủy quyền cập nhật: trước gate này, sensitive cache/drafts ở memory-only, không tự dùng persistent storage hoặc hứa recover qua restart; không automatic mutation queue.
- Credential vẫn Better Auth/Expo SecureStore. Không AsyncStorage secrets; SecureStore availability không đồng nghĩa health cache đã encrypted.
- Request keys gồm user/date/timezone/filter/source version. Logout/account switch purge local sensitive state + abort/ignore inflight old-user responses; multi-tab invalidation phải được test.
- Nếu duyệt queue sau: stable intent/idempotency keys survive restart; uncertain timeout reconcile; 409 manual review; queue không tự áp dụng deletion, export, plan acceptance khi offline.

## Notifications — D13

**D13 chosen A ngày 2026-12-26:** local reminders trước; chưa triển khai push infrastructure. App opt-in tách biệt OS permission; một toggle không chứng minh đã có authorization hoặc delivery. Schedule, quiet hours và timezone/travel behavior phải được chốt trước khi bật; không tự suy từ D08 plan timezone thành reminder policy. Dedupe key, cancellation/reschedule khi plan version đổi và deep link đúng owner cần khóa trước implementation. Không fake badge/unread/live delivery. Không tự tạo queue/provider hay xin quyền khi mở landing/settings. Chưa có coding approval; không tự mở rộng D17 release scope.

## Billing — D12

**D12 chosen A ngày 2026-12-26:** hoãn billing khỏi release đầu. Giữ thiết kế subscription; Upgrade/Manage/Restore unavailable kèm lý do. Không giả Free/Pro, giá hoặc entitlement. Settings/Profile vẫn hoạt động độc lập; implementation/provider/products cần approval riêng ở phase sau. Các yêu cầu bên dưới chỉ áp dụng khi billing được mở scope.

Server-verified entitlements, provider products/currency/storefront, renew/cancel/grace/restore events, server callbacks idempotent và verified theo provider chuẩn. Không custom crypto. Không hardcode Pro/$19.99/unlimited, không active paid UI trước integration. Chỉ chọn billing/provider sau product/platform policy review bằng current docs tại lúc implement.

## Privacy/lifecycle — D14/D21

**D14 chosen A ngày 2026-12-26:** explicit confirmation + recent OTP reauth; export theo category, không chứa auth secrets; download có authorization và expiry; delete qua audited job. Đây là phê duyệt nguyên tắc, không phải triển khai/PASS. Export/delete chưa được bật tới khi retention, cancel window và cleanup policy được duyệt; không tự đặt thời hạn. D21 conservative scope và D24 A semantics đã chọn theo ủy quyền: session/provider controls mới unavailable; giải thích OTP-only, recent OTP cho lifecycle theo D14. Challenge details/final copy và future session/linking security review vẫn cần chốt riêng. Không thêm password.

- Không add password cho HTML reauthentication. Đề xuất recent email OTP challenge bound user/session/operation; giới hạn thời gian/attempts do policy duyệt; không cho generic signin tự được coi là deletion approval.
- Session list/revoke-other/connected accounts chưa nằm auth allowlist. Chỉ expose scoped provider wrappers đã verify support và ownership; connected-provider cards unavailable trước linking policy.
- Export: category scope, snapshot/source versions, bounded job/archive, JSON/CSV và PDF reports tùy feature; không export tokens/verification/provider secrets; same-user job polling, expiring authorized download, delete artifacts theo retention approved. CSV formula injection mitigation; không public share mặc định.
- Delete: explicit user confirmation + reauth, job state, revoke sessions, FK-aware domain cleanup, archive/media cleanup, billing/retention exceptions được công bố đúng thực tế. Không equate logout hoặc cascade xóa user row với completed lifecycle.
- R2/async execution chưa có: verify existing resource first, add minimal binding/job runner chỉ sau approval, không chọn Durable Objects/Queues tùy tiện khi D1 bounded job/outbox đủ.
