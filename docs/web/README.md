# AIVO Web — 8 Stitch screens: Design & Logic Pack

**Trạng thái 2026-12-26:** tám đặc tả domain Web, chưa có trong authenticated source. Lỗi Stitch credentials bên dưới là lịch sử tạo pack, không phải kết luận hiện tại. [Stitch mapping](../shared/06-stitch-ui-mapping.md) ghi nhận lần đọc 13 HTML trước; phiên này chưa tải lại hoặc kiểm chứng credentials/fidelity. Toàn bộ prompt, addenda và thứ tự thực hiện trong pack chịu [governance](../shared/08-documentation-governance.md); không cấp quyền coding. Chỉ [master plan](../plans/AIVO-MASTER-IMPLEMENTATION-PLAN.md) là kế hoạch thực hiện, hiện DRAFT/chờ duyệt. Giữ nội dung gốc để truy nguyên, không copy speculative endpoints/DTOs thành backend song song.

## Project and screen manifest

| File | Stitch screen | Screen ID |
|---|---|---|
| [01-dashboard.md](01-dashboard.md) | AIVO Web — Dashboard (Dark Orange) | `2a44947f123741f9af4920ced2b94930` |
| [02-fitness-analytics.md](02-fitness-analytics.md) | AIVO Web — Fitness Analytics (Dark Orange) | `48d6412efa724789ba8cef53f6a283f2` |
| [03-wellness-analytics.md](03-wellness-analytics.md) | AIVO Web — Wellness Analytics (Dark Orange) | `51d18bb63ac04271a30968d41c86168f` |
| [04-nutrition-analytics.md](04-nutrition-analytics.md) | AIVO Web — Nutrition Analytics (Dark Orange) | `6a5c96b8c5364275af2106305d9f0cba` |
| [05-goals-progress.md](05-goals-progress.md) | AIVO Web — Goals & Progress (Dark Orange) | `83385ce063af4a2fb4943a7c9886a742` |
| [06-profile-settings.md](06-profile-settings.md) | AIVO Web — Profile & Settings (Dark Orange) | `a96927c86c774022af4f304681fe9e56` |
| [07-data-privacy.md](07-data-privacy.md) | AIVO Web — Data & Privacy (Dark Orange) | `d117e9b912d04204a376c7f360ebd1d5` |
| [08-reports-insights.md](08-reports-insights.md) | AIVO Web — Reports & Insights (Dark Orange) | `0a8c509c1e7b49f0afe7be2830df887a` |

Project ID: `15267765262943648802` (`htdung-aivo`).

## Reference Mobile specifications provided by user

- `home.md`: Health Overview, Goals, Daily Summary, Trends, AI Insights; read-only Dashboard.
- `daily-plan.md`: Plan/PlanVersion/DailyAction ownership, generated drafts and actual-result linkage.
- `coach.md`: Workout Core persistence, manual/MediaPipe workout results, no video upload by default.
- `meal.md`: Nutrition Core confirmed meals, AI photo drafts and user review.
- `setting.md`: Better Auth account, Health Profile, Preferences, subscription and privacy.
- `mobile-screens-design-logic.md`: five-screen data ownership, common contracts, error states, and integration order.

These are **design specifications**, not evidence that APIs/tables have already been implemented.

## Cross-platform architecture contract

| Owner domain | Canonical write source | Web read consumers | Mobile consumers |
|---|---|---|---|
| Better Auth | Identity, sessions | Dashboard, Profile, Privacy | All tabs |
| Health Profile / Goals | Profile inputs, goals/version history | Dashboard, Wellness, Goals, Profile | Home, Settings, Daily Plan |
| Health Tracking | Weight/body, water, sleep, activity | Dashboard, Wellness, Reports | Home drill-down, Planner |
| Workout Core | Exercise catalog, sessions, sets/reps | Fitness, Dashboard, Goals, Reports | AI Coach, Daily Plan, Home |
| Nutrition Core | Confirmed meals, foods, macros | Nutrition, Dashboard, Reports | Meal Plan, Home, Daily Plan |
| Planner | Plan versions, planned actions, status | Goals, Dashboard, Nutrition planned view | Daily Plan, Home |
| Billing / Preferences | Entitlements, user preferences | Profile, Privacy as applicable | Settings |
| Insights | Evidence-grounded read outputs | Dashboard, Reports | Home |

### Required invariants

1. **Single source of truth:** no duplicate Web-specific health/workout/nutrition tables. Web and Mobile call the same Worker APIs or shared domain services.
2. **Actual ≠ planned:** confirmed meals count toward consumed calories; completed WorkoutSession counts toward actual workout; planned actions never become actual simply because a button was clicked.
3. **Source metadata:** every metric has units, period, source, updatedAt and completeness. `null` means missing, not zero.
4. **Timezones:** UTC storage, local-day grouping by IANA timezone; date range boundaries deterministic.
5. **Security:** server-side session/ownership checks; user-specific cache isolation; no health data in public telemetry.
6. **AI:** generated plan or food estimate is a validated draft; requires review. Insight suggestions never mutate goals/plans without user confirmation.
7. **Independence:** implement each Web screen against read contracts. If an owner feature is missing, render honest empty/unavailable state without creating fake data or rewriting another feature.
8. **Consistency:** Dashboard, Analytics, Goals and Reports for the same user/date/timezone must agree on totals; reconcile mutations via owner service and query invalidation/refetch.

## Stitch retrieval handoff (run in your authenticated local environment)

```bash
cd ~/Documents/aivo
npx @google/stitch login
npx @google/stitch get project 15267765262943648802 --json
npx @google/stitch get screen 2a44947f123741f9af4920ced2b94930 --project 15267765262943648802 --json
```

For the remaining seven screens use the IDs in the manifest. Review CLI help for screen HTML export options and use the project assets locally. Do not paste API keys into chat or commit credentials.

## Implementation sequence

1. Inspect repo (`CLAUDE.md`, `apps/web`, auth, API/D1, shared contracts) and retrieve/inspect all eight Stitch HTML screens.
2. Create a **UI-to-contract audit** for each screen, mapping every actual card/filter/CTA to an owner read/query/mutation. Update the proposed Markdown sections where Stitch differs.
3. Implement shared Web query/auth/date/units/empty/error/chart primitives without changing domain ownership.
4. Complete **Profile & Settings** (identity/preferences) and **Wellness** (Health Tracking) as independent vertical slices; use existing owner services.
5. Complete **Fitness** and **Nutrition Analytics** using actual Workout/Nutrition read models; add missing owner read endpoints only when necessary.
6. Complete **Goals & Progress**, then **Dashboard** as cross-domain read aggregators.
7. Complete **Reports & Insights**, then **Data & Privacy** workflows. Privacy UI may be scaffolded early, but Export/Delete must remain disabled until backend exists.
8. Verify cross-screen equality, auth/ownership, no-data/partial failures, responsive visuals, TypeScript/lint/tests/build; do not claim live deployment without verification.

## Agent master prompt

```text
Implement the 8 selected AIVO Web Stitch screens in the existing React + Vite app.
First inspect CLAUDE.md, current web code, Better Auth, Worker API/D1,
shared packages, and all six uploaded mobile Markdown specifications.
Retrieve each exact Stitch screen with the IDs in README.md; inspect its
HTML/assets before editing. Preserve the approved Dark Orange design.

For each screen, use its Markdown file as a functional starting contract,
then reconcile all actual UI sections and actions against Stitch HTML.
Every visible metric/filter/chart/button must use real authenticated data,
correct domain ownership, loading/empty/error states and working behavior.
Web and Mobile must share canonical business logic and data. Do not create
parallel web-only data tables, mock production metrics, or duplicate writes.
Implement one vertical slice at a time, with tests and responsive review.
Use existing Tailwind setup and preserve auth/routing/unrelated code.
Do not commit, push, deploy or delete existing data without approval.
Report exact changes, tests, blockers and any unavailable Stitch assets.
```


---
## Implementation addendum v1.1: mandatory agent execution contract

**Authority and status.** This file is a proposed functional specification, not proof of deployed features. Before coding, inspect `CLAUDE.md`, repository tree, package manifests, existing routes, D1 migrations, auth, tests and current UI. Existing verified code and product decisions take precedence over speculative file paths/endpoints here. Record conflicts in `shared/03-decisions-and-gaps.md`; do not silently invent policy. Keep the approved Stitch visual design and existing navigation.

**Cross-platform invariant.** Expo Mobile and React/Vite Web use the same authenticated Cloudflare Worker domain API and D1 source of truth where verified by repo audit. Reuse existing typed contracts/API client if present. Never build a parallel Web database or separate business calculations for canonical aggregates. Server derives user identity from Better Auth; authorize every record, nested link and export. Use UTC instants, IANA timezone for local date buckets, canonical kg/cm/ml/g/kcal, nullable unknowns, version checks and idempotency for retryable mutations.

**Required agent output before edits.** Create an inventory mapping each visible control to existing component, route, owner service, API, schema and test; classify `implemented | partial | missing | blocked`. Compare Stitch export if authenticated and available. If unavailable, preserve existing UI and report that visual fidelity is unverified. Never treat HTML mock interactions as production behavior.

**Completion gate.** Implement a complete vertical slice with persisted state, validated input, auth/ownership, idempotency/conflicts, loading/empty/offline/error/retry UI, cache invalidation, unit/integration tests, typecheck/lint and relevant build. No fake success or demo health metrics. Report exact commands/results and unverified native/provider functionality. Do not commit, push, deploy, destructively migrate or delete user data without explicit approval.

**Reference priority:** `shared/00-architecture.md` → `shared/01-contracts.md` → `shared/02-business-rules.md` → this feature spec → existing verified implementation. When they disagree, stop only the affected destructive/irreversible choice, record the discrepancy and continue safe independent work.

### Feature-specific closure: Web pack handoff
- Treat eight screen specs as provisional until authenticated Stitch exports are checked. `MISSING_CANVAS_CREDENTIALS` is a documented blocker, not permission to invent UI.
- Implement against shared owner APIs. Prioritize Profile/Wellness/Fitness/Nutrition/Goals before Dashboard/Reports; Privacy destructive actions remain gated until backend workflows exist.
- Track each screen's actual Stitch element→component→query/mutation→owner→test mapping in agent audit output.
