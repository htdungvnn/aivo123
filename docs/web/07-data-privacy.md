# AIVO Web — Data & Privacy: UI + Business Logic Specification

**Stitch project:** `htdung-aivo` (`15267765262943648802`)
**Selected screen:** `AIVO Web — Data & Privacy (Dark Orange)`
**Screen ID:** `d117e9b912d04204a376c7f360ebd1d5`
**Trạng thái 2026-12-26:** source chưa có domain screen. Lỗi `MISSING_CANVAS_CREDENTIALS` là lịch sử; [mapping](../shared/06-stitch-ui-mapping.md) ghi nhận lần đọc HTML trước, phiên này chưa retrieve lại. Toàn bộ DTO/prompt/addenda dưới đây chịu [governance](../shared/08-documentation-governance.md); không cấp quyền code. Chỉ [master plan](../plans/AIVO-MASTER-IMPLEMENTATION-PLAN.md) là kế hoạch thực hiện. Không upload raw camera frames/video. Privacy export JSON/CSV; sessions/connected-account controls chưa có backend. D21 conservative scope đã chọn: giữ current-session logout; sessions/connected-account controls unavailable, không giả session rows hoặc enable wrapper trước review. D24 A semantics theo D14 dùng recent OTP reauth, không password; attempts/expiry/binding/final copy, retention/cancel window/cleanup và security review vẫn BLOCKED trước activation.

## Design and implementation rules

- Preserve the approved **Dark Orange** Stitch visual language, responsive desktop/tablet/mobile behavior, existing React + Vite architecture, Better Auth flow and routing. Use the existing Tailwind setup where appropriate; do not rewrite unrelated styling or mobile UI.
- The web app is a **consumer of the same Cloudflare Worker API/D1 domain services as Expo mobile**, not a separate data backend. Shared contracts and calculations must agree across web and mobile.
- Treat this page as a **complete vertical slice**: each visible metric, chart, table, filter, CTA and modal needs source, transform, interaction, loading/empty/error/offline states, and tests. Features without data show `no_data`/`unavailable`, never fabricated production figures.
- Authenticate every request; derive user identity from Better Auth session on the server; enforce ownership. Canonical storage: kg, cm, ml, grams, kcal; UTC timestamps with IANA timezone for local-day grouping. `null` != `0`.
- Never infer diagnosis, injury prevention, exact body fat, precise calories from photos, or physiological conclusions from insufficient measurements. Clearly label estimates, data source and measurement timestamp.
- Routes and endpoints below are **candidate contracts**; inspect existing repo before adding any. Do not create duplicate tables or overwrite current domain logic.

## Stitch fidelity checklist

1. Run `npx @google/stitch get screen d117e9b912d04204a376c7f360ebd1d5 --project 15267765262943648802 --json` after Stitch authentication; export HTML/assets with supported CLI options.
2. Inventory actual screen: header/sidebar, cards, tabs, filters, charts, tables, buttons, dialogs, empty/error states, responsive breakpoints.
3. Map actual UI elements to the proposed section logic below. If a proposed section is not in Stitch, keep it as an optional nested detail rather than redesigning the approved screen.
4. Replace all demo numbers/images/chart series with authenticated real data or honest empty states; no static data in production render.
5. Record any mismatches and verify responsive layout visually after implementation.

## Screen goal
Give the user **transparent control of sensitive health data**, permissions, exports, retention and deletion. Treat this as a secure workflow, not a collection of decorative buttons.

## Proposed sections and detailed logic

| UI block | Display | Owner / logic | Interaction |
|---|---|---|---|
| Data inventory | Categories: identity, health, workout, nutrition, plans, insights | Aggregate metadata only from owner domains; counts/last updated if supported | Inspect category |
| Data sources | Manual, device, AI estimate, confirmed logs | Provenance from each domain, source timestamps, completeness | Filter by source |
| Consent and permissions | Browser camera/microphone/notifications and optional integrations | Browser permissions APIs where supported, distinguish app preference from browser grant | Open browser guidance/settings |
| Export my data | Export scope, format, status | Authenticated export job, scoped to user; avoid tokens/secrets; short-lived signed download | Request/download/retry |
| Retention policy | What is stored, for how long, photo/video handling | Display actual implemented policy/config; do not invent promises | Read policy |
| AI processing transparency | What goes to Worker AI and what stays on-device | Meal photo draft via Worker; AI Coach pose on-device by default per mobile spec | View explanation |
| Delete account/data | Scope, impact, subscription notes, confirmation | Reauth + destructive confirmation + server lifecycle job, revoke sessions, audited status | Request deletion |
| Privacy audit/history (if supported) | Export/deletion request history | Server records with minimal sensitive details | View request status |

## Candidate contracts
`GET /privacy/summary`, `POST /account/export`, `GET /account/export/:jobId`, `POST /account/delete`, `GET /privacy/requests`; reuse existing routes and only expose implemented operations.

## Special rules
- **Do not enable Export/Delete if backend is absent.** Show clear unavailable state, never fake success.
- Reauthentication for consequential operations; protect downloads from cross-user access, use expiring links, avoid storing plaintext secrets.
- Define meal-photo retention and deletion before enabling upload. MediaPipe pose stays on-device; raw camera frames/video must never be uploaded.
- Deletion is not equivalent to local logout; include domain data, async job status and appropriate retention exceptions according to actual policy.
- Never log raw health values or image contents in analytics/diagnostics by default.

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

### Feature-specific closure: Web Privacy
- Before enabling export: define data categories, user-scoped authorization, async job lifecycle, expiring download links, retention and failure recovery. Never include auth secrets.
- Before enabling deletion: define reauthentication, confirmation, domain-by-domain deletion/anonymization, backup/retention exceptions, audit, cancellation window if supported and session revocation. Do not claim regulatory compliance without review.
- Photo/audio/landmark data policy must reflect actual implementation. If backend lifecycle is missing, show disabled actions and accurate explanation.
