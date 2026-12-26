# Kiến trúc AIVO — baseline sau audit

**Ngày:** 2026-12-25. **Mốc source:** `d62e4fe`. **Trạng thái:** mô tả source local đã kiểm tra; kiến trúc domain bên dưới là đề xuất chờ duyệt. Không khẳng định trạng thái Cloudflare production.

## Thứ tự thẩm quyền

1. Chỉ dẫn người dùng hiện tại, `CLAUDE.md`, quyết định được người dùng xác nhận.
2. Shared contracts/rules đã được duyệt; master plan là kế hoạch thực hiện duy nhất.
3. Đặc tả màn hình và export Stitch là yêu cầu UI, không phải bằng chứng có backend.
4. Source hiện tại là bằng chứng **đã triển khai gì**, không tự biến mọi hành vi hiện tại thành chính sách sản phẩm đúng.

Khi mâu thuẫn: ghi evidence vào [decision ledger](03-decisions-and-gaps.md); không tự đổi UI, policy hay code. Trong giai đoạn này chỉ sửa tài liệu. Không coding cho tới khi duyệt plan rõ ràng. Các prompt “implement now” trong lịch sử không cấp quyền thực thi.

## Topology đã xác minh

```text
React/Vite/Tailwind Web ─ cookie ─ Web Worker /api proxy ─┐
Expo/RN Mobile ─ SecureStore + native cookie adapter ────┤
                                                       v
                                          Hono API Worker
                                          Better Auth + D1 + EMAIL
```

- Web: `/` landing công khai; `/login`, `/app` lazy-load auth; authenticated view còn là starter. `apps/web/src/WebEntry.tsx`, `src/worker.ts`.
- Mobile: Expo Router, hai tab Home/Explore starter; OTP gate trước tabs. Không có năm màn hình domain. `apps/mobile/src/app/_layout.tsx`, `src/components/app-tabs.tsx`.
- Backend: `apps/api/src/app.ts`; auth, onboarding checkpoint, health service và public Swagger. Một migration `0001_auth.sql`.
- D1/EMAIL có binding trong `apps/api/cloudflare.config.ts`. Không tìm thấy R2, AI, queue, cron hoặc workflow binding trong cấu hình đã đọc. Nếu bổ sung, phải kiểm tra tài nguyên thực và phê duyệt riêng; không tạo backend thứ hai.
- Shared có `@aivo/auth-core` với identity parsing/email/OTP/origin validation. `packages/ui` là DOM React components, **không phải UI kit native**. Chưa có shared schema/formula/API client cho health domains.
- Quyền admin D1/production, migration thực đã apply, CI run và live mail chưa kiểm chứng ở audit này.

## Quyền sở hữu domain đề xuất

| Owner trong cùng API Worker | Dữ liệu ghi duy nhất | Consumer |
|---|---|---|
| Better Auth | user, session, account, verification, auth rate limits | hai client |
| Health Profile | height, DOB date-only, fitness/equipment/diet/allergies/limitations | Settings, onboarding, planner |
| Preferences | locale, theme, units, timezone và app opt-in; không giả OS grants | Web/Mobile |
| Health Tracking | measurements, water, sleep, activity; D20 explicit check-ins (chosen ownership), không log = unknown; consistency formula còn mở | Home, Wellness, reports |
| Goals | goal identity/version, effective-dated targets, baseline | mọi target/progress consumer |
| Workout Core | catalog, sessions, sets, corrections, active intervals | AI Coach, Fitness, planner |
| Nutrition Core | confirmed meal logs/items/source values | Meal, Nutrition, summaries |
| Planner | plan/version/action/planned recommendation và typed result links | Daily Plan, Goals, Home |
| Insights/Reports | derived snapshot/jobs, không bản sao mutable facts | Dashboard, Reports |
| Account lifecycle | export/delete/reauth jobs có policy | Privacy, Settings |
| Notifications/Billing | verified delivery/entitlement state sau provider approval | preferences, paid gates |

**Target ownership (D19 — chosen A, 2026-12-26):** Goals Core sở hữu target dài hạn và effective-dated versions; Planner chỉ snapshot target version và recommendation đã review. Không để Nutrition/Planner/Profile mỗi nơi một mutable calorie target. Goal type rollout cần chi tiết theo phase. `Reset to Default` đã chọn disabled cho tới khi có approved defaults; không tự restore previous version.

## Boundaries giữ nguyên

- Một API Worker domain, một D1 source of truth. Các service module nội bộ chia theo domain; không microservice hóa.
- D23 chosen structure (ủy quyền 2026-12-26): `packages/contracts` cho runtime schemas/DTOs; `packages/domain-core` cho pure calculations; `packages/api-client` cho request parsing/retry intent, dùng injectable platform transport; một runtime-schema library dùng chung, hướng Zod 4 đã chọn theo ủy quyền sau kiểm tra lockfiles/current docs. Exact version và compatibility evidence vẫn chưa chốt; package chưa tồn tại, chỉ tạo sau coding approval. Không migrate `auth-core` chỉ để đồng nhất tên.
- Native camera/permissions/inference, browser charts và UI components không share tùy tiện. MediaPipe on-device; **không upload raw camera frames**. Chưa có lý do cho server landmark upload.
- Home/Dashboard/analytics là read composition. Không viết các bảng facts riêng của dashboard. Mỗi section chịu lỗi độc lập.
- Auth checkpoint hiện tại không tương đương health onboarding. Thêm health onboarding version riêng, không reset `onboarding.completed` hay khóa lại mọi account cũ ngoài ý muốn.

## Cross-platform scope đã chọn theo ủy quyền

- D22: Web goal/profile edits và measurement/meal editors theo Stitch gọi cùng owner APIs như Mobile; không tạo Web camera Coach hay Web-only facts. Editor chưa có approved mapping không tự thêm layout.
- D21: giữ current-session logout hiện hữu; connected providers và session list/revoke-other chưa có backend tiếp tục unavailable, không ngầm mở rộng A03. Security/policy review bắt buộc trước enablement.
- D24: OTP-only explanation thay Change password; recent OTP reauth cho lifecycle theo D14. Chỉ semantics được chọn; challenge security values, final copy và implementation còn gate riêng.

## Dependency và release gates

Audit/quyết định → shared contracts + HTTP boundary → Profile/Preferences/Goals → Health, Manual Nutrition, Manual Workout → Manual Planner + reconciliation → read summaries + 5 Mobile/8 Web views → AI/native/platform integrations có gate riêng.

Health/Nutrition/Workout có thể song song sau khi contract chung và target/timezone policy chốt. Dashboard shell có thể sớm dùng unavailable; không gọi là hoàn thiện khi owner chưa có. MVP nhỏ hay full-scope là quyết định D17, không tự bỏ yêu cầu UI.

Xem [audit](05-repository-audit.md), [Stitch mapping](06-stitch-ui-mapping.md), [master plan](../plans/AIVO-MASTER-IMPLEMENTATION-PLAN.md).
