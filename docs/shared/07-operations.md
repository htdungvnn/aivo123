# Vận hành foundation hiện có — Auth, API docs, CI/CD

**Audit 2026-12-25.** Hợp nhất phần hữu ích từ Git HEAD của `docs/auth.md`, `docs/api.md`, `docs/deployment.md` trong khi user di chuyển tài liệu. Bản gốc vẫn ở Git history; không khôi phục file đang deleted. Không coi setup guide là permission deploy. Source config/test là bằng chứng; current provider limits phải tra tài liệu chính thức khi cấu hình thật.

## Auth đã enabled

Better Auth + D1 + Cloudflare EMAIL. Passwordless email OTP: 6 digits, expires 300 seconds, 3 verification attempts; per-email 60-second resend claim trước OTP rotate; database-backed request rate limits. API không trả OTP, test mailbox chỉ test. Password/social/change-email/linking chưa enabled. Standard provider session representation không tự claim hashed-at-rest.

Routes thực tại [contracts](01-contracts.md). `/api/auth/me` safe Identity; get-session/sign-in provider responses có thể chứa session token, không đưa vào telemetry/screenshots. Web HttpOnly/SameSite=Lax/Secure production cookie, first-party Web Worker proxy. Native Expo adapter + SecureStore + `mobile://` origin; preserve scheme. Welcome checkpoint khác full health onboarding.

## Configuration (tên, không giá trị thật)

API build: `AIVO_D1_DATABASE_ID`, `AIVO_API_WORKER_NAME`, `BETTER_AUTH_URL`, `AUTH_TRUSTED_ORIGINS`, `AUTH_EMAIL_FROM`; Worker secret `BETTER_AUTH_SECRET` tối thiểu 32 characters; DB và EMAIL bindings phải thật. `.dev.vars.example` là reference, không commit `.dev.vars`/credentials. Production HTTPS + explicit trusted web origins và native scheme, không wildcard CORS.

Native `EXPO_PUBLIC_API_URL` là public origin phone-reachable, không provider secrets. Web `VITE_API_URL` optional; mặc định first-party origin. API local 8787; Web Vite proxy `/api`. Local D1 placeholder ID trong config là simulator-only, không real database. `pnpm --dir apps/api db:migrate:local` chỉ local; không chạy remote migration trong planning.

Email sender/domain, paid-plan/destination permissions và real delivery cần kiểm tra nhà cung cấp tại thời điểm triển khai. Không gửi thử OTP thật hoặc thay DNS/billing ngoài approval. Native SecureStore config có thể cần rebuild; không install device trong audit.

## API docs

Public `/api/docs`, `/api/openapi.json`; local JS/CSS Swagger assets dưới `/api/docs/assets/swagger-ui-dist/`, no CDN. Docs load không cần auth/email config. `Try it out → Execute` gọi endpoint thật; OTP có thể gửi email nếu configured, không thử trong audit. Protected operations vẫn cần session cùng browser; Cookie HttpOnly không set thủ công qua Swagger Authorize.

`apps/api/src/docs/openapi.ts` liệt kê enabled operations, không candidate domain routes. `routes.ts` tắt external validation/query overrides/auth persistence; licenses asset có route. Cập nhật docs/tests trong từng approved API slice.

## CI/CD hiện có

`.github/workflows/ci.yml`: pull request main, push main/feat/**, manual dispatch. Quality root+nested API frozen installs, shared/API/Web checks và browser, native typecheck/lint + exports; iOS simulator unsigned build và Android debug build. Native jobs không publish, không cài máy thật.

**Main push sau quality/native pass sẽ deploy API + Web và apply D1 migrations.** Approval coding không cấp quyền push main. Chỉ thao tác sau explicit authorization riêng, đặc biệt tài liệu/schema change cũng có thể kích hoạt workflow nếu push.

GitHub production configuration:

- Secret `CLOUDFLARE_API_TOKEN`, Worker secret `BETTER_AUTH_SECRET` provision riêng.
- Variables `CLOUDFLARE_ACCOUNT_ID`, `AIVO_D1_DATABASE_ID`, `AIVO_API_WORKER_NAME`, `AIVO_WEB_WORKER_NAME`, `BETTER_AUTH_URL`, `AUTH_TRUSTED_ORIGINS`, `AUTH_EMAIL_FROM`.
- `EXPO_PUBLIC_API_URL` cho native build nếu muốn real API origin. Missing → honest disabled sending UI.
- Validator reject missing config/local placeholder/insecure URL/Worker-name collision trước remote mutation. API/Web deploy tuần tự, không atomic two-worker transaction.
- Smoke hiện chỉ root React shell và unauthorized `/api/auth/me`; label “login” trong script cũ không chứng minh `/login` hoặc landing interactions. Master T33 yêu cầu mở rộng sau coding approval.

## Lệnh kiểm tra local

```sh
pnpm --filter web test
pnpm --filter web exec tsc -b --pretty false
pnpm --filter web lint
pnpm --filter web build
pnpm --filter web build:cloudflare
pnpm --filter @aivo/auth-core test
pnpm --filter api test
pnpm --dir apps/api typecheck
pnpm --dir apps/api check
pnpm --dir apps/api build
pnpm --filter mobile exec tsc --noEmit
pnpm --filter mobile lint
node --test scripts/ci/deployment.test.mjs
```

API `typecheck/check` có bước generate Worker types; chỉ chạy nếu được phép generated source changes. Browser tests cần installed Chromium hoặc `AIVO_TEST_CHROME`; capture vào existing `AIVO_LANDING_SCREENSHOTS` directory nếu muốn. Test API isolated D1/mailbox; browser mock API không thay live integration. Mobile chưa có automated UI test script; không bịa `mobile test` đã tồn tại.

Root `pnpm check-types` không bảo đảm bao phủ tất cả apps: gọi app-specific scripts. Mobile scripts thực: `dev` chạy iOS device, `ios`, `android`, `start`, `lint`; **không có** `ios:device`, `ios:simulator` trong manifest hiện tại. Không chạy `dev` chỉ để audit vì có thể build/install phone.

## Bằng chứng và giới hạn

Fresh commands/results trong [audit](05-repository-audit.md). Chưa inspect remote CI/deploy/D1/R2, chưa real device/live email. Không suy trạng thái production từ workflow tồn tại hoặc local green tests. Không bổ sung policy retention/deletion/disabled-account/social theo guide khái niệm cũ.
