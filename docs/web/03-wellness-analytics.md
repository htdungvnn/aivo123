# AIVO Web — Wellness Analytics: UI + Business Logic Specification

**Stitch project:** `htdung-aivo` (`15267765262943648802`)
**Selected screen:** `AIVO Web — Wellness Analytics (Dark Orange)`
**Screen ID:** `51d18bb63ac04271a30968d41c86168f`
**Trạng thái 2026-12-26:** source chưa có domain screen. Lỗi `MISSING_CANVAS_CREDENTIALS` là lịch sử; [mapping](../shared/06-stitch-ui-mapping.md) ghi nhận lần đọc HTML trước, phiên này chưa retrieve lại. Toàn bộ DTO/prompt/addenda dưới đây chịu [governance](../shared/08-documentation-governance.md); không cấp quyền code. Chỉ [master plan](../plans/AIVO-MASTER-IMPLEMENTATION-PLAN.md) là kế hoạch thực hiện; business policy còn OPEN không được tự chọn. Giữ Sleep 7D/14D/30D, Hydration, Habit Consistency/Performance và Check-in History theo mapping; weight/body/heart chỉ là drill-down được duyệt, không thay layout.

## Design and implementation rules

- Preserve the approved **Dark Orange** Stitch visual language, responsive desktop/tablet/mobile behavior, existing React + Vite architecture, Better Auth flow and routing. Use the existing Tailwind setup where appropriate; do not rewrite unrelated styling or mobile UI.
- The web app is a **consumer of the same Cloudflare Worker API/D1 domain services as Expo mobile**, not a separate data backend. Shared contracts and calculations must agree across web and mobile.
- Treat this page as a **complete vertical slice**: each visible metric, chart, table, filter, CTA and modal needs source, transform, interaction, loading/empty/error/offline states, and tests. Features without data show `no_data`/`unavailable`, never fabricated production figures.
- Authenticate every request; derive user identity from Better Auth session on the server; enforce ownership. Canonical storage: kg, cm, ml, grams, kcal; UTC timestamps with IANA timezone for local-day grouping. `null` != `0`.
- Never infer diagnosis, injury prevention, exact body fat, precise calories from photos, or physiological conclusions from insufficient measurements. Clearly label estimates, data source and measurement timestamp.
- Routes and endpoints below are **candidate contracts**; inspect existing repo before adding any. Do not create duplicate tables or overwrite current domain logic.

## Stitch fidelity checklist

1. Run `npx @google/stitch get screen 51d18bb63ac04271a30968d41c86168f --project 15267765262943648802 --json` after Stitch authentication; export HTML/assets with supported CLI options.
2. Inventory actual screen: header/sidebar, cards, tabs, filters, charts, tables, buttons, dialogs, empty/error states, responsive breakpoints.
3. Map actual UI elements to the proposed section logic below. If a proposed section is not in Stitch, keep it as an optional nested detail rather than redesigning the approved screen.
4. Replace all demo numbers/images/chart series with authenticated real data or honest empty states; no static data in production render.
5. Record any mismatches and verify responsive layout visually after implementation.

## Screen goal
Detailed **health tracking and wellness trends**. Source of truth is Health Tracking Core, not Dashboard or Profile UI.

## Proposed sections and detailed logic

| UI block | Display | Data source / calculation | Interaction |
|---|---|---|---|
| Latest metrics | Weight, BMI, body fat if measured, steps, water, sleep, optional HR/HRV | Latest measurement by `measuredAt`; BMI from valid height/weight; source/last updated | Open metric detail |
| Weight trend | 7/30/90D measurement series, goal overlay | Daily last measurement; missing days are gaps; goal overlay from Goals | Change range, view entries |
| Body composition | Waist/hip/chest/arm/thigh, body fat | Recorded measurements only; no inferred body fat | Choose metric/unit |
| Hydration | Consumed ml vs user-configured target | Sum WaterLogs by local day; distinguish missing logs vs zero | Day/week filter |
| Sleep | Duration, bedtime/wake trend, consistency | Validated SleepLogs; overnight grouping by wake date; no fabricated sleep score | View sleep sessions |
| Activity | Steps, active minutes, source | Health Tracking ActivityLogs; deduplicate device sync; do not count reps as steps | Source filter |
| Heart metrics (optional) | Resting HR/HRV if connected | Only verified device/manual readings with timestamp; never infer from image | Device/source details |
| Measurement history | Actual entries, date, source, units | Paginated owner records, chronological; editable only through owner API | Add/edit/delete measurement |

## Candidate contracts
`GET /health/summary`, `GET /health/trends?metric=...`, `GET /health/measurements`, `GET /health/water`, `GET /health/sleep`, `GET /health/activity` and existing CRUD endpoints.

## Special rules
- BMI is not a comprehensive health diagnosis; adult labels must not be applied to minors. If DOB/height missing, display N/A.
- Body fat monthly change should use **percentage points**, not ambiguous percent change.
- Sleep crossing midnight and timezone changes require deterministic bucketing; overlapping intervals cannot be double counted.
- Weight input in Web must create a new measurement, not overwrite profile's latest-weight copy; Home and Settings read same owner record.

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

### Feature-specific closure: Web Wellness
- D20 A (ủy quyền): Health Tracking owns explicit check-ins; Planner reminders không tạo actual; no log = unknown. Denominator/consistency formula/habit schedule chưa approved → giữ tỷ lệ unavailable, không 0% hoặc failed giả. D22 cho measurement owner editors theo Stitch, không đổi layout hoặc duplicate writes.
- Use Health Tracking owner for measurements, sleep, water, activity. `measuredAt` determines latest; historical entries preserve provenance. Do not overwrite profile weight.
- Sleep buckets by documented wake-date rule; manual overlap chosen reject under delegated authority, preserving draft/existing actuals without auto union/merge/delete. Device-sync scope/deduplication remains gated. Unknown HRV/body fat must not be generated from other metrics.
- Cross-check Web latest weight/BMI/water/sleep against Mobile Home/Health Tracking; test timezone, date-only DOB and unit conversion.
