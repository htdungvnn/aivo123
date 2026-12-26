# AIVO — Báo cáo audit repository và tài liệu

**2026-12-25 · Source `d62e4fe1c4ea8ee0b6721329d7bbdb8dcfc316d8`.** Audit local source + Stitch authenticated HTML; không truy vấn Cloudflare production/GitHub Actions, không sửa app/schema, không deploy. Tài liệu đang được người dùng di chuyển; audit giữ nguyên deleted/untracked files ngoài phạm vi.

## 1. Phạm vi đã đọc

- `CLAUDE.md`, root README, Web README, asset README, manifests/config/tsconfig/workspace, UI/auth implementations và shared packages.
- API app/auth/docs/config, `0001_auth.sql`, ba test files; Web entry/auth/landing/worker và browser/style/worker tests; Mobile entry/tabs/auth/client/theme và starter screens.
- Toàn bộ 6 Markdown Mobile, 9 Markdown Web, 5 shared docs, docs index/agent prompt; auth design, 2 implementation plans cũ.
- `docs/auth.md`, `docs/api.md`, `docs/deployment.md` đang deleted trong working tree: đọc **Git HEAD**, không khôi phục/xóa user changes. Nội dung vận hành useful được chuyển vào `07-operations.md`; auth design cũ superseded password journeys.
- `.github/workflows/ci.yml`, deployment validator/smoke/tests. Export CLI 13 screens thành công; đọc heading/control/filter/navigation và đối chiếu feature specs. Xem mapping riêng.

## 2. Feature inventory — không nhầm design với implementation

| Feature | Trạng thái | Evidence | Còn thiếu |
|---|---|---|---|
| Hono API Worker, D1/EMAIL config | implemented local source | `apps/api/src/app.ts`, `cloudflare.config.ts` | production bindings/health chưa audit |
| Passwordless OTP | implemented/tested local | config + auth tests | live mail/device/operating security review |
| Web auth + public landing/Tailwind | implemented/tested local | `WebEntry.tsx`, AuthGate, landing, browser test | authenticated dashboard còn starter |
| Native OTP/session adapter | partial verification | native AuthGate/client, SecureStore config | device restart/logout/keyboard/expiry test; không native runtime tests |
| Onboarding | partial | `/api/onboarding/complete`, onboarding table | chỉ welcome checkpoint, chưa health inputs/goals |
| Swagger/OpenAPI | implemented/tested local | docs routes/openapi/tests | domain routes chưa có, cần update từng slice |
| Shared validation | partial | `packages/auth-core/src/index.ts` | runtime health DTO schemas, formulas, domain client |
| Mobile Home/Daily Plan/Coach/Meal/Settings | missing product UI | `index.tsx` starter; tabs index/explore | faithful native screens + owner APIs; không chỉ binding |
| Web 8 authenticated screens | missing product UI | `App.tsx` counter/docs starter | shell/nav/charts/forms + all domain reads/writes |
| Health Profile/Preferences/Goals | missing | không source/migration/route | canonical targets, history, health onboarding |
| Tracking/Water/Sleep/Activity | missing | `/api/health` là service health | domain tables/CRUD/timezone/overlap |
| Workout/Nutrition Core | missing | không sessions/meals schema | manual baseline, totals, history, correction |
| Planner | missing | landing chỉ illustrative sample | versions/actions/review/reconciliation |
| AI/MediaPipe/food catalog | missing + integration-blocked | không dependencies/bindings | provider/native feasibility, consent/quality |
| Notifications/Billing | missing + policy-blocked | disabled claims/spec only | provider/event/rate/entitlement flows |
| Reports/privacy/account lifecycle | missing + policy-blocked | provider allowlist giới hạn | reauth/export/delete/session management/legal |
| R2/media | not found in local config | only DB + EMAIL bindings | kiểm tra resource trước đề xuất binding |
| CI/CD | workflow exists | `ci.yml` quality/native/deploy jobs | không claim run/deploy thành công chưa inspect |

## 3. Database hiện có

`apps/api/migrations/0001_auth.sql`: `user`, `session`, `account`, `verification`, `rateLimit`, `onboarding`, `otp_send_limits`. Account/session user FK cascade, email/token/provider identity unique; expiry/createdAt dạng INTEGER milliseconds. **Không** bảng profile/health/goals/workouts/meals/plans. Không tự modify Better Auth tables hoặc store health JSON vào user vì tiện.

Session table có token field chuẩn provider; OTP hashed được test. Không claim provider token-at-rest đã hash; không thiết kế lại crypto. D1 remote state chưa kiểm chứng. Migration mới chỉ proposal additive sau approval.

## 4. Kiến trúc/rủi ro thực tế

| ID | Vấn đề | Hệ quả / xử lý trong plan |
|---|---|---|
| R01 | Specs nói “UI đã build” trái source starter | task build UI faithful từ export, preserve auth/landing; không viết plan chỉ “wire existing screen” |
| R02 | CORS hiện chỉ GET/POST/OPTIONS, headers hạn chế | PATCH/DELETE/domain idempotency cross-origin fail; task HTTP boundary trước CRUD |
| R03 | Catch-all trả auth 503 cho mọi exception | domain bugs bị misclassify; typed errors và safe request IDs |
| R04 | Auth provider allowlist hẹp | không gọi password/session-delete/profile endpoints trong HTML nếu chưa wrapper |
| R05 | Shared chỉ auth; duplicated OTP orchestration hai platform | giữ platform UX riêng; share pure policy/parse/client primitives, không ép cross-platform component rewrite |
| R06 | Domain state/date/target chưa chốt | stale version, double totals, timezone/historical rewrite; approval decisions D04–D08/D19 |
| R07 | linkedResultId polymorphic + Record unknown | no true FK/arbitrary payload; typed targets/link service checks |
| R08 | Mobile thiếu feature test harness | CI native build không test domain UX; add explicit unit/UI/device tests |
| R09 | Web/Mobile React/TS versions khác nhau; API nested workspace | shared pure types compatibility; update root/nested lock only nơi cần, frozen installs; không upgrade stack tùy tiện |
| R10 | Health/media sensitive; no offline encryption/retention policy | không persist queue/upload/billing/lifecycle trước gate |
| R11 | CI main push auto deploy + migrate sau checks | planning approval không push/deploy approval; không commit trong audit |
| R12 | deleted operating docs + stale root links | docs index/operations và links cập nhật, giữ original history |

## 5. Mâu thuẫn đặc tả đã hợp nhất hoặc đưa ra quyết định

- `AGENT-START` tự code vs planning-first: đổi entrypoint sang audit/approval gate.
- Hai reference-priority trái nhau ở generic addenda: một precedence chung tại architecture; source là evidence, approved requirements là authority.
- Auth conceptual password/reset/logout routes vs enabled OTP: canonical route inventory chỉ route thật; password input ở Privacy cần OTP reauth semantic exception, không add password.
- Web README báo missing Stitch credentials: đã retrieve lần này, status cũ historical, không giữ như blocker hiện tại.
- Home/Settings sample weight khác nhau và Nutrition totals lệch sample: actual chỉ same owner reads, không copy demo làm seed.
- Specs lẫn `/health/...` vs `/api/...`, `revision` vs `version`, PUT/PATCH, If-Match vs body: một candidate contract namespace, body expectedVersion đề xuất; existing auth giữ nguyên.
- Planner cancelled thiếu denominator; needs_review không enum; plan completion skip chưa có rule: central rules + D05/D06, không silent enum patch.
- Goals đề xuất weight-heavy nhưng Stitch focus fitness/nutrition/wellness targets/reset: giữ cả requirements, policy/formula chờ D19/D20.
- Wellness actual Sleep 7/14/30, Habit Consistency/Performance/Check-in khác đề xuất weight overview: bổ sung mapping, không redesign sang màn khác.
- Privacy có connected providers/session list và password reauth; Reports export CSV/PDF, Privacy JSON/CSV: từng action có gate khác, không coi backend ready.
- Camera frames “by default/if consent” trong docs cũ trái ràng buộc no raw frames: chuẩn hóa thành không raw camera upload. Meal photos là flow khác, vẫn cần consent/retention.
- Repeated 15 implementation addenda + copy-ready prompts: thay bằng common authority reference; archive execution prompts trong lịch sử không được gọi tự động. Hai plan cũ historical/superseded, master là execution authority duy nhất sau approval.

## 6. Fresh verification trong audit

| Command | Kết quả 2026-12-25 |
|---|---|
| `pnpm --filter web test` | 4/4 pass; real local Chromium + mocked auth API |
| `pnpm --filter @aivo/auth-core test` | 6/6 pass |
| `pnpm --filter api test` | 17/17 pass; local D1 + test mailbox |
| `node --test scripts/ci/deployment.test.mjs` | 3/3 pass |
| `pnpm --filter web exec tsc -b --pretty false` | exit 0 |
| `pnpm --filter mobile exec tsc --noEmit` | exit 0 |
| `pnpm --filter web lint` | exit 0 |
| `pnpm --filter mobile lint` | exit 0 |

Tổng 30 tests; không có tests domain vì chưa implement. API startup cảnh báo thiếu real `BETTER_AUTH_SECRET`, tests inject isolated secret; không dùng live mail. pnpm tự đồng bộ installed dependencies theo lock khi chạy; không có intentional dependency/source change. Không chạy `api check` vì có bước generate Worker types vào source; API typecheck/build không được báo đã chạy mới trong audit. Build Web/Cloudflare đã pass ở lượt implementation trước nhưng không suy ra production. Native device/build/AI/OS/provider/live deploy không chạy lần này.

## 7. Kết luận và scope bảo toàn

Giữ foundation, xây domain owners trước aggregators; AI không là dependency cho manual workflow. Chỉ tài liệu được cập nhật; schema/API/UI code không sửa trong audit. Mọi task mới và proposed package/migration vẫn chưa approved. Decision ledger ghi blockers theo task; không hỏi coding approval cuối khi critical policy còn open.
