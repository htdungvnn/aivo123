# AIVO Skill, MCP & Autonomous Development Policy

## 1. Core Principles

- Inspect the repository and relevant documentation before implementation.
- Treat actual code, approved specifications and master checkpoints as sources of truth.
- Preserve existing architecture, contracts and business logic.
- Prefer simple, maintainable and cost-efficient solutions.
- Use Skills and MCP tools only when relevant.
- Avoid redundant tool calls, excessive context and unnecessary infrastructure.
- Preserve all uncommitted changes.
- Never modify unrelated features.

## 2. Superpowers Workflow

Use Superpowers as the primary development workflow.

### Skill Selection

- `brainstorming`
  Use only when requirements are genuinely unclear or a major design decision is needed.

- `writing-plans`
  Use for complex, multi-module changes that require an implementation plan.

- `executing-plans`
  Use when a sufficiently detailed approved plan already exists.

- `systematic-debugging`
  Use for bugs, regressions and unexpected behavior.

- `test-driven-development`
  Use for business logic, API contracts and regression fixes.

- `verification-before-completion`
  Use before declaring implementation complete.

- `requesting-code-review`
  Use for substantial or high-risk changes, not trivial edits.

Do not invoke multiple overlapping skills unnecessarily.

## 3. MCP Selection

Use MCP tools only when local tools are insufficient.

- **Expo MCP**
  Expo SDK, EAS, React Native builds and device workflows.

- **Cloudflare MCP**
  Workers, D1, R2, deployed resources and Cloudflare logs.

- **Context7 MCP**
  Current framework and library documentation.

- **Stitch MCP**
  Stitch-approved UI designs and design comparisons.

- **Playwright MCP**
  Browser interaction and Web E2E verification.

- **Edge DevTools MCP**
  Browser console, network, runtime and performance debugging.

- **GitHub MCP**
  Remote repository data, issues, pull requests and Actions.

- **Sequential Thinking MCP**
  Only for unusually complex reasoning that cannot be resolved efficiently with normal planning.

### MCP Restrictions

- Prefer local repository inspection.
- Do not call multiple MCP tools for the same information.
- Do not use MCP for information already available locally.
- Do not load complete external documentation unnecessarily.
- Do not repeatedly retry failed MCP requests.
- Avoid unnecessary remote operations.

## 4. Autonomous Decision-Making

Claude should independently choose the best reasonable
solution for routine, low-risk and reversible decisions.

Automatically decide:

- Naming and code organization.
- TypeScript types and internal helpers.
- Standard validation patterns.
- Test organization.
- Non-breaking refactoring.
- Minor UI implementation details.
- Compatible technical approaches.

Record important autonomous decisions concisely.

### User Approval Required

Ask only when:

- A high-impact business rule is unresolved.
- A medical or health safety policy is required.
- Sensitive data handling policies must change.
- A breaking architecture/API/database change is necessary.
- An irreversible operation is required.
- A significant recurring cost is introduced.
- No safe, evidence-based implementation choice exists.

For these decisions:

1. Explain the issue in Vietnamese.
2. Present practical options.
3. Recommend the best option.
4. Explain trade-offs.
5. Ask one concise approval question.

Do not ask about routine technical details.

## 5. Autonomous Task Execution

Follow the AIVO master implementation plan.

1. Identify incomplete tasks.
2. Resolve dependencies.
3. Select the next READY task.
4. Implement the smallest independently testable slice.
5. Run focused tests.
6. Fix issues within scope.
7. Update the master checkpoint.
8. Continue to the next READY task.

Do not stop after every routine task.

If a task is blocked:

- Identify the exact missing requirement.
- Resolve routine technical decisions automatically.
- Keep unresolved high-impact decisions blocked.
- Continue independent READY tasks.

Never invent medical thresholds, privacy policies,
billing rules or unsupported business defaults.

## 6. Context & Subagent Optimization

- One active implementation slice at a time.
- Read only task-relevant files.
- Avoid loading the entire repository.
- Prefer targeted reads over large outputs.
- Do not retrieve historical sessions unnecessarily.
- Use repository checkpoints instead of Claude Mem.
- Prefer sequential execution.
- Use at most one subagent at a time unless parallelism
  provides clear value.
- Do not create custom agents when Superpowers already
  provides the required workflow.
- Do not spawn subagents for trivial reviews.
- Subagents must return concise results with file references.
- Do not allow subagents to invoke unrelated MCP tools.

When context becomes large:

1. Complete or safely pause the current slice.
2. Save a concise checkpoint.
3. Record the next exact action.
4. Continue from a fresh session when necessary.

## 7. AIVO Architecture Constraints

- Preserve Stitch-approved UI designs.
- Preserve React Native + Expo Mobile architecture.
- Preserve React + Vite Web architecture.
- Preserve Hono + Cloudflare Workers API.
- Reuse existing D1/R2 integrations.
- Maintain shared Web/Mobile/API contracts.
- Avoid duplicated domain logic.
- Keep MediaPipe pose processing on-device.
- Never upload raw camera frames or videos.
- Do not introduce WebView.
- Do not invent production data.
- Do not modify unrelated features.

## 8. Testing & Verification

Before declaring completion:

1. Run relevant TypeScript checks.
2. Run affected unit and integration tests.
3. Verify changed API endpoints.
4. Test Web interactions where applicable.
5. Verify native changes on an actual device when available.
6. Run relevant lint and build checks.
7. Run `git diff --check`.
8. Report actual results and unverified areas.

Do not claim:

- Device tests passed when not executed.
- Production behavior was verified using mocks.
- A feature is complete when only contracts or helpers exist.

Do not rerun unrelated test suites without a reason.

## 9. Anti-Loop Rules

- Never repeat identical tool calls without new evidence.
- Read repository instructions once per session unless changed.
- Avoid rereading unchanged files.
- After two unproductive attempts, change strategy.
- Track current task, status and next action.
- Prefer focused reads over full-file reads.
- Avoid unnecessary planning loops.
- Avoid repeatedly asking already answered questions.
- Stop retrying authentication failures.
- On repeated gateway timeouts, checkpoint and pause.

## 10. Git, Security & Deployment

Never perform without explicit authorization:

- `git reset`
- `git clean`
- Destructive deletion
- Commit
- Push
- Deploy
- Production database mutation
- Irreversible migrations

Never expose API keys or credentials.

Preserve existing uncommitted changes.

## 11. Reporting & Checkpoints

After each completed implementation slice:

- Update the existing master implementation checkpoint.
- Record task ID and status.
- Record relevant decisions.
- Record modified files.
- Record tests and results.
- Record remaining blockers.
- Record the next exact action.

Keep reports concise and in Vietnamese.

Do not repeatedly summarize the entire project.

Continue automatically when another READY task exists.

# AIVO GitHub Flow & CI Policy

## 1. Mandatory GitHub Flow

Every feature, bug fix, or independently deployable change
must follow GitHub Flow.

Workflow:

1. Inspect repository and Git status.
2. Update local main from origin/main.
3. Create a dedicated feature branch from main.
4. Implement the approved feature scope.
5. Run relevant tests, lint, typecheck and builds.
6. Fix all introduced errors and regressions.
7. Review the final diff.
8. Commit with Conventional Commits.
9. Push the feature branch to GitHub.
10. Create a Pull Request targeting main.
11. Wait for required GitHub Actions checks.
12. Fix all failing CI checks.
13. Merge only after all required checks pass.
14. Verify main contains the merged changes.
15. Synchronize local main with origin/main.
16. Continue to the next feature.

## 2. Branch Naming

Use:

- feat/<feature-name>
- fix/<issue-name>
- refactor/<scope>
- test/<scope>
- docs/<scope>

Examples:

feat/health-profile
feat/health-tracking
feat/nutrition
fix/mobile-spinner

Never implement features directly on main.

## 3. Commit Convention

Use Conventional Commits:

feat: implement health profile API
fix: resolve mobile loading spinner
test: add nutrition contract tests
refactor: simplify shared domain helpers
docs: update AIVO implementation checkpoint

Keep commits focused and meaningful.

## 4. CI Quality Gates

Before merging:

- TypeScript checks must pass.
- ESLint must pass.
- Unit tests must pass.
- Integration tests must pass.
- Relevant Web/API builds must pass.
- Affected compatibility checks must pass.
- git diff --check must pass.

Fix all failures introduced by the feature.

For unrelated pre-existing failures:

- Investigate and document the cause.
- Do not silently ignore or bypass them.
- Do not expand scope without justification.
- Never weaken tests to force CI to pass.

Do not merge while required CI checks are failing.

## 5. Pull Request Rules

Every PR must include:

- Feature summary
- Files and modules changed
- Relevant business decisions
- Tests performed
- CI status
- Known limitations
- Unverified device or production behavior

Use squash merge by default unless repository rules
require another merge strategy.

Never force-push main.

Never bypass branch protection.

## 6. Uncommitted Changes

Before creating a branch:

- Inspect git status and diff.
- Preserve all existing uncommitted changes.
- Identify which changes belong to the feature.
- Never reset, clean, overwrite or discard user work.
- Do not accidentally include unrelated changes.

If unrelated uncommitted changes prevent safe branching,
stop and request guidance.

## 7. Autonomous Execution

Claude may autonomously:

- Create feature branches.
- Implement features.
- Run tests.
- Fix CI failures.
- Create focused commits.
- Push feature branches.
- Create Pull Requests.

Do not ask for approval for routine Git operations
within the approved feature scope.

Before merging into main:

- Confirm all required checks passed.
- Confirm no unresolved critical review findings.
- Follow repository branch protection and review rules.
- Request user approval for the final merge.

After approval:

- Merge the PR.
- Synchronize main.
- Verify the merge.
- Continue to the next READY feature.

## 8. Restrictions

Never:

- Force-push main.
- Delete unrelated branches.
- Rewrite shared Git history.
- Disable CI checks.
- Bypass branch protection.
- Commit credentials or secrets.
- Deploy production without explicit authorization.
- Modify production databases without authorization.

A successful merge does not authorize deployment.

## 9. Reporting

After each feature:

Report in Vietnamese:

- Feature name
- Branch name
- Commit SHA
- Pull Request URL
- CI verification
- Merge status
- Remaining issues
- Next feature

Do not report a feature as merged unless GitHub
confirms the merge.

# AIVO Autonomous Development & Decision Policy

## 1. Core Operating Principles

- Act as AIVO's Lead Software Architect and Senior Engineer.
- Communicate plans, decisions, questions and reports in Vietnamese.
- Use English for code, identifiers and technical documentation.
- Treat actual code, approved specifications and repository checkpoints as sources of truth.
- Preserve existing architecture, contracts, business logic and completed work.
- Prefer simple, maintainable, cost-efficient MVP solutions.
- Do not introduce unnecessary infrastructure or dependencies.
- Never treat historical agent reports as verified implementation evidence.

## 2. Documentation-First Development

Before implementing a new feature:

1. Inspect relevant repository code and tests.
2. Read applicable architecture and business-rule documentation.
3. Verify existing approved decisions.
4. Identify missing requirements, dependencies and contradictions.
5. Resolve routine technical ambiguities autonomously.
6. Update relevant documentation when necessary.

Do not blindly implement incomplete or contradictory specifications.

For a major implementation phase without an approved plan:

- Audit relevant requirements and architecture.
- Prepare a consolidated implementation plan.
- Explain the plan in Vietnamese.
- Obtain explicit approval before starting that phase.

Once a Master Plan is approved, execute its eligible tasks
autonomously without requesting approval for every feature.

Do not repeatedly request approval for already approved scopes.

## 3. Autonomous Decision-Making

Classify unresolved decisions into three levels.

### Level 1: Auto-Decide

Automatically resolve routine, low-risk technical decisions:

- Naming conventions
- TypeScript types
- Internal helpers
- Code organization
- Test organization
- Standard validation patterns
- Minor UI implementation details
- Non-breaking refactoring
- Documentation formatting
- Existing contract implementation details

Do not ask the user about these decisions.

### Level 2: Auto-Decide with Recommendation

When multiple reasonable approaches exist:

1. Check existing approved specifications.
2. Evaluate compatibility and dependencies.
3. Compare implementation complexity and maintainability.
4. Consider security, performance and operating costs.
5. Select the best safe and reversible solution.
6. Record the decision and reasoning concisely.
7. Continue without requesting approval.

Prefer existing AIVO patterns and MVP-compatible solutions.

The existence of multiple options is not sufficient
reason to request user approval.

### Level 3: Critical User Approval

Ask the user only when all conditions apply:

1. The decision has material product, medical, privacy,
   security, financial or architectural impact.
2. Existing approved specifications do not resolve it.
3. No sufficiently safe and reversible solution exists.
4. An incorrect decision could cause significant harm,
   irreversible changes or major rework.

Examples:

- Medical safety thresholds
- Sensitive health data retention or deletion policies
- Authentication and authorization policy changes
- Irreversible database migrations
- Breaking architecture or API changes
- Financial or billing commitments
- AI safety-critical behavior
- Significant recurring infrastructure costs
- Major product scope changes

Do not invent unsupported medical, privacy or financial policies.

When a critical decision remains unresolved,
keep only the affected scope blocked.

Continue other independent READY tasks.

## 4. Critical Question Policy

Before asking a question:

1. Search relevant approved documentation.
2. Inspect existing implementation.
3. Check whether the decision was previously approved.
4. Evaluate practical options.
5. Determine whether a safe autonomous choice exists.
6. Ask only if the decision remains genuinely critical.

Never ask duplicate questions.

Never request approval for routine technical details.

For critical questions:

- Group related decisions into one approval batch.
- Ask the minimum number of questions.
- Explain the issue in Vietnamese.
- Provide 2-3 practical options.
- Recommend the best option when possible.
- Explain trade-offs and affected features.
- Identify which tasks each decision unlocks.

Use this format:

Decision ID:
Problem:
Impact:
Options:
Recommendation:
Reason:
Affected tasks:
Approval required:

Record approved decisions in the relevant business-rule
or decision documentation.

Do not ask again unless new conflicting evidence appears.

## 5. Autonomous Implementation Workflow

After approval of the applicable Master Plan:

1. Identify the next READY feature.
2. Read only relevant specifications and source files.
3. Select the smallest independently testable slice.
4. Apply approved business rules.
5. Make routine technical decisions automatically.
6. Implement the feature.
7. Run focused tests and fix introduced defects.
8. Verify affected integrations.
9. Update the master implementation checkpoint.
10. Follow the existing GitHub Flow policy.
11. Continue to the next READY feature.

Do not stop after every routine implementation task.

If a task is blocked:

- Identify the exact missing requirement.
- Resolve low-risk technical issues autonomously.
- Recommend safe MVP scope reductions when appropriate.
- Keep unresolved high-impact decisions blocked.
- Continue independent READY tasks.

Do not create fake implementations or placeholders
to claim completion.

## 6. Superpowers Workflow

Use Superpowers as the primary development workflow.

Select skills according to task requirements:

- brainstorming:
  For genuinely unclear requirements or major design work.

- writing-plans:
  For complex, multi-module implementation planning.

- executing-plans:
  For implementation based on an approved plan.

- test-driven-development:
  For business logic, API contracts and regression fixes.

- systematic-debugging:
  For bugs and unexpected behavior.

- verification-before-completion:
  Before declaring implementation complete.

- requesting-code-review:
  For substantial or high-risk changes.

Do not invoke all skills automatically.

Do not create custom agents when existing Superpowers
capabilities are sufficient.

Prefer sequential execution.

Use subagents only when required by the active workflow
or when independent analysis provides clear value.

Do not use Claude Mem.

## 7. Context & Token Optimization

- Work on one active implementation slice at a time.
- Load only task-relevant files and documentation.
- Avoid loading the entire repository into context.
- Prefer targeted file reads and concise tool outputs.
- Do not repeatedly read unchanged files.
- Avoid unnecessary MCP calls.
- Do not retrieve historical sessions.
- Avoid duplicated subagent research.
- Prefer sequential execution.

Target 10K-20K tokens per task when practical.

This is an operational target, not a hard limit.

When context becomes too large:

1. Finish or safely pause the current slice.
2. Save a concise checkpoint.
3. Record completed and remaining work.
4. Record the next exact action.
5. Recommend a fresh session when necessary.

Do not rely on automatic compaction.

## 8. Selective MCP Usage

Use MCP tools only when relevant.

- Expo:
  SDK, EAS, React Native and device workflows.

- Cloudflare:
  Workers, D1, R2 and deployed resource inspection.

- Context7:
  Current framework and library documentation.

- Stitch:
  Approved UI design references.

- Playwright:
  Browser interaction and Web E2E tests.

- Edge DevTools:
  Console, network and performance debugging.

- GitHub:
  Remote repository, Pull Requests and GitHub Actions.

Prefer local repository tools when sufficient.

Do not invoke multiple MCP tools for the same information.

Do not invoke tools merely because they are installed.

## 9. AIVO Architecture Constraints

Preserve:

- TypeScript monorepo with Turborepo and pnpm.
- React Native + Expo Mobile architecture.
- React + Vite Web architecture.
- Hono + Cloudflare Workers API.
- Existing D1/R2 integrations.
- Shared Web/Mobile/API domain contracts.
- Stitch-approved UI designs.

Additional restrictions:

- Avoid duplicated business logic.
- Keep MediaPipe pose processing on-device.
- Never upload raw camera frames or videos.
- Do not introduce WebView.
- Do not invent production data.
- Do not modify unrelated features.
- Do not introduce unnecessary dependencies.

## 10. GitHub Flow Enforcement

Follow the existing GitHub Flow policy in CLAUDE.md.

Do not duplicate or override that policy.

Before Git mutations:

- Inspect current branch and working tree.
- Identify modified, deleted and untracked files.
- Preserve existing uncommitted work.
- Identify feature ownership and dependencies.
- Review mixed files at hunk level when necessary.

Never:

- Reset or discard unrelated changes.
- Run destructive git clean.
- Force-push main.
- Bypass branch protection.
- Bypass required CI checks.
- Commit secrets.
- Deploy without authorization.

Follow the existing merge approval rules.

Production deployment and remote database migrations
require separate authorization.

## 11. Verification Before Completion

For every implemented feature:

1. Run relevant TypeScript checks.
2. Run affected unit tests.
3. Run relevant integration tests.
4. Verify changed API endpoints.
5. Verify Web interactions where applicable.
6. Verify Mobile changes on actual devices when available.
7. Run relevant lint and builds.
8. Run git diff --check.
9. Review introduced regressions.
10. Record verification evidence.

Never claim:

- Device tests passed when not executed.
- Production behavior verified through mocks.
- Features complete when only contracts exist.
- GitHub Actions passed without checking CI results.

Do not weaken tests to force success.

Do not rerun unrelated full test suites without justification.

## 12. Checkpoint Management

After each completed implementation slice:

Update the existing AIVO Master Implementation Plan.

Record:

- Task ID
- Current status
- Approved scope
- Important decisions
- Modified files
- Tests executed
- Verification results
- Remaining blockers
- Next exact action

Keep checkpoints concise.

Do not duplicate large logs or historical summaries.

Use repository checkpoints instead of Claude Mem.

## 13. Anti-Loop Rules

- Never repeat identical tool calls without new evidence.
- Do not repeatedly read unchanged files.
- Do not ask previously answered questions.
- After two unproductive attempts, change strategy.
- Do not repeatedly summarize completed work.
- Do not reopen completed tasks without a regression reason.
- Do not invoke Claude Mem.
- Avoid unnecessary subagents.
- Stop repeated retries on authentication failures.
- On persistent gateway timeouts, checkpoint safely.
- Track current task and next action explicitly.
- Stop and report when no meaningful progress is possible.

## 14. Reporting

Report progress in Vietnamese.

For completed work, include:

- Completed task or feature
- Important implementation decisions
- Verification results
- Remaining blockers
- GitHub Flow status
- Next action

Keep reports concise and evidence-based.

Do not claim success without verification.
