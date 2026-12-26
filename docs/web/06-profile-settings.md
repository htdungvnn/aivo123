# AIVO Web — Profile & Settings: UI + Business Logic Specification

**Stitch project:** `htdung-aivo` (`15267765262943648802`)
**Selected screen:** `AIVO Web — Profile & Settings (Dark Orange)`
**Screen ID:** `a96927c86c774022af4f304681fe9e56`
**Trạng thái 2026-12-26:** source chưa có domain screen. Lỗi `MISSING_CANVAS_CREDENTIALS` là lịch sử; [mapping](../shared/06-stitch-ui-mapping.md) ghi nhận lần đọc HTML trước, phiên này chưa retrieve lại. Toàn bộ DTO/prompt/addenda dưới đây chịu [governance](../shared/08-documentation-governance.md); không cấp quyền code. Chỉ [master plan](../plans/AIVO-MASTER-IMPLEMENTATION-PLAN.md) là kế hoạch thực hiện. D24 A semantics đã chọn theo ủy quyền: không Change password; giải thích đăng nhập OTP-only, final copy vẫn cần review. D22 cho profile/goal edits qua owner APIs; weight tạo Tracking measurement, không sửa bản copy Profile; email/security mutation không ngầm được cấp. D21 giữ session/provider controls unavailable tới security/integration approval. Billing D12 deferred/unavailable, không tự nhận Free.

## Design and implementation rules

- Preserve the approved **Dark Orange** Stitch visual language, responsive desktop/tablet/mobile behavior, existing React + Vite architecture, Better Auth flow and routing. Use the existing Tailwind setup where appropriate; do not rewrite unrelated styling or mobile UI.
- The web app is a **consumer of the same Cloudflare Worker API/D1 domain services as Expo mobile**, not a separate data backend. Shared contracts and calculations must agree across web and mobile.
- Treat this page as a **complete vertical slice**: each visible metric, chart, table, filter, CTA and modal needs source, transform, interaction, loading/empty/error/offline states, and tests. Features without data show `no_data`/`unavailable`, never fabricated production figures.
- Authenticate every request; derive user identity from Better Auth session on the server; enforce ownership. Canonical storage: kg, cm, ml, grams, kcal; UTC timestamps with IANA timezone for local-day grouping. `null` != `0`.
- Never infer diagnosis, injury prevention, exact body fat, precise calories from photos, or physiological conclusions from insufficient measurements. Clearly label estimates, data source and measurement timestamp.
- Routes and endpoints below are **candidate contracts**; inspect existing repo before adding any. Do not create duplicate tables or overwrite current domain logic.

## Stitch fidelity checklist

1. Run `npx @google/stitch get screen a96927c86c774022af4f304681fe9e56 --project 15267765262943648802 --json` after Stitch authentication; export HTML/assets with supported CLI options.
2. Inventory actual screen: header/sidebar, cards, tabs, filters, charts, tables, buttons, dialogs, empty/error states, responsive breakpoints.
3. Map actual UI elements to the proposed section logic below. If a proposed section is not in Stitch, keep it as an optional nested detail rather than redesigning the approved screen.
4. Replace all demo numbers/images/chart series with authenticated real data or honest empty states; no static data in production render.
5. Record any mismatches and verify responsive layout visually after implementation.

## Screen goal
Manage **identity, health profile inputs and preferences** on Web using the same Better Auth and domain owners as Mobile Settings.

## Proposed sections and detailed logic

| UI block | Display | Data owner / behavior | Interaction |
|---|---|---|---|
| Account card | Name, avatar, verified email, phone, public account ID | Better Auth account profile; never display auth token | Edit permitted fields/copy ID |
| Login/security | Email OTP session, sign-out, active session info if supported | Better Auth; changing login email needs verified flow, not generic PATCH | Sign out / verified change |
| Health profile | Height, DOB, fitness level, training days, limitations, allergies | Health Profile Core; structured inputs, validation and audit | Edit fields |
| Latest weight | Current measurement and timestamp | Health Tracking Core latest record, not duplicated in profile | Add/view measurement |
| Goals shortcut | Active goal and status | Goals Core | Open Goals |
| App preferences | Locale, dark/light/system, kg/cm vs lb/ft, voice | Preferences Core, server persistence + local display | Toggle/select |
| Camera/notifications | Preference and OS/browser permission status | Browser permission capability; do not claim OS permission granted from preference | Manage permission |
| Subscription | Verified plan, entitlements, renewal and price if available | Billing service server-verified; no fabricated Pro status | Manage/restore if supported |
| Logout | Current session | Better Auth revoke/signout; clear user-scoped cache | Confirm logout |

## Candidate contracts
`GET/PATCH /account/profile`, `GET/PATCH /health/profile`, `GET/PATCH /preferences`, `GET /subscriptions/current`, existing Better Auth session/signout routes.

## Special rules
- Email used for OTP login must not be silently changed; require reauthentication and verification or keep read-only.
- Unit changes are display-only: canonical storage kg/cm; avoid roundtrip precision loss.
- Health changes affecting AI plans mark plan `needs_review`, never silently overwrite active plan.
- Billing unavailable -> honest Free/Unavailable state; no fake `$19.99` or renewal date.
- Browser camera permission status is not the same as mobile camera preference; web UI should reflect browser capabilities.

## Common data behavior

- **Query keys:** include authenticated user, filter/date range, timezone and relevant dimensions. On user change/logout, clear user-scoped caches and sensitive state.
- **Aggregation:** calculate on server from owner-domain records or reuse an existing summary service. For partial source failure, render independent cards with `unavailable` and retry rather than failing the whole page.
- **Filters:** URL search params when appropriate, validate range and sort; update query and chart/table together; preserve navigation/back behavior.
- **Charts:** actual time buckets; missing measurements are gaps/unknown, not invented zeroes. Show units, source, time range and last updated. Accessible text/table alternatives.
- **Mutations:** only through the owning service with validation, idempotency for create/retry and optimistic concurrency for edits; refetch related read models after confirmed success.
- **Status model:** `loading`, `available`, `no_data`, `unavailable`, `stale`, `error`. Never show `Live sync` unless genuinely live.
- **Tests:** auth/ownership, UTC/local-day boundaries, missing/partial data, duplicates, filter consistency, error/timeout, keyboard accessibility, responsive layout, cross-platform same-user totals.

## Definition of Done

- [ ] Screen HTML reviewed against selected Stitch export; layout and components preserved.
- [ ] Every visible section has real API source and correct calculation; no production sample metrics.
- [ ] Every visible button/filter has meaningful behavior or explicit disabled reason.
- [ ] Loading/empty/error/offline/stale states and source timestamps are implemented.
- [ ] Shared domain contracts reused from mobile specs; no duplicated data ownership.
- [ ] Tests, TypeScript, lint and production build pass; report any unverified visual or live behavior.
- [ ] No unrelated changes, commits, pushes or deployments without explicit approval.


---
## Implementation addendum v1.1: mandatory agent execution contract

**Authority and status.** This file is a proposed functional specification, not proof of deployed features. Before coding, inspect `CLAUDE.md`, repository tree, package manifests, existing routes, D1 migrations, auth, tests and current UI. Existing verified code and product decisions take precedence over speculative file paths/endpoints here. Record conflicts in `shared/03-decisions-and-gaps.md`; do not silently invent policy. Keep the approved Stitch visual design and existing navigation.

**Cross-platform invariant.** Expo Mobile and React/Vite Web use the same authenticated Cloudflare Worker domain API and D1 source of truth where verified by repo audit. Reuse existing typed contracts/API client if present. Never build a parallel Web database or separate business calculations for canonical aggregates. Server derives user identity from Better Auth; authorize every record, nested link and export. Use UTC instants, IANA timezone for local date buckets, canonical kg/cm/ml/g/kcal, nullable unknowns, version checks and idempotency for retryable mutations.

**Required agent output before edits.** Create an inventory mapping each visible control to existing component, route, owner service, API, schema and test; classify `implemented | partial | missing | blocked`. Compare Stitch export if authenticated and available. If unavailable, preserve existing UI and report that visual fidelity is unverified. Never treat HTML mock interactions as production behavior.

**Completion gate.** Implement a complete vertical slice with persisted state, validated input, auth/ownership, idempotency/conflicts, loading/empty/offline/error/retry UI, cache invalidation, unit/integration tests, typecheck/lint and relevant build. No fake success or demo health metrics. Report exact commands/results and unverified native/provider functionality. Do not commit, push, deploy, destructively migrate or delete user data without explicit approval.

**Reference priority:** `shared/00-architecture.md` → `shared/01-contracts.md` → `shared/02-business-rules.md` → this feature spec → existing verified implementation. When they disagree, stop only the affected destructive/irreversible choice, record the discrepancy and continue safe independent work.

### Feature-specific closure: Web Profile
- Use same account/profile/preferences API as Mobile Settings; browser permission state is not equivalent to mobile OS permission or stored preference.
- Verify email-change/reauth flows; unit preferences change display only, not canonical storage. Current weight comes from Health Tracking, not profile duplicate.
- Test same-user changes across browser and mobile, version conflicts, logout cache isolation and no fake subscription entitlements.
