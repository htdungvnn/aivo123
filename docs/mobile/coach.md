# AIVO Mobile — AI Coach Camera Workout: UI-to-Logic Specification

**Version:** 1.0 | **Input:** HTML Stitch AI Coach do người dùng cung cấp | **Status:** đặc tả triển khai, không khẳng định chức năng native đã chạy.
**Nguyên tắc:** Giữ nguyên visual dark/orange, camera full screen, pose overlay, HUD và bottom controls. **Không copy HTML DOM hoặc `setInterval` demo làm native implementation.** Kiểm tra Expo app, camera stack, MediaPipe bridge, auth/API/D1 và Workout Core hiện có trước khi code.

## 1. Scope và ownership

- **AI Coach** sở hữu: camera lifecycle, on-device pose inference, exercise-specific rep/form state, feedback/audio, live session UI.
- **Workout Core** sở hữu: exercise catalog, workout session, set records, rep counts đã xác nhận, history, duration và completion. AI Coach **ghi qua Workout Core API/service**, không tạo workout database riêng.
- **Daily Plan** chỉ cung cấp optional `planActionId`, `workoutTemplateId`; AI Coach có thể mở độc lập từ tab, không bắt buộc có plan. Workout hoàn thành -> Workout Core lưu -> backend liên kết action nếu có -> Daily Plan/Home refetch.
- **Privacy:** pose xử lý on-device; không upload raw camera frames/video. Không gửi full-landmark streams lên server trong scope hiện tại. Không có ngoại lệ upload raw camera theo consent; meal photo là flow khác, có gate riêng.
- **Safety:** form feedback chỉ là gợi ý kỹ thuật cho bài tập/góc quay đã được kiểm thử, không chứng minh tư thế an toàn hay phòng ngừa chấn thương.

## 2. Map chính xác UI HTML -> logic

Get the 1 selected screen from my Stitch project using `npx @google/stitch`. See https://stitch.google.com/docs/cli/overview/ if you need to install or sign in.

Project:
Title: htdung-aivo
ID: 15267765262943648802

Screens:

1. AIVO — 03. AI Coach: Camera Workout Assistant
   ID: e587e0b54a1e4aaf83f623fbad08541b

| Element HTML        | Demo hiện tại                  | Logic production                                                                                            | Khi lỗi/không sẵn sàng                                |
| ------------------- | ------------------------------ | ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| `camera-layer`      | Ảnh gym tĩnh                   | Native camera preview với permission + selected device, frame processor                                     | Camera denied/off -> manual mode                      |
| `pose-skeleton`     | SVG tọa độ cố định             | Render landmark connections từ MediaPipe frame mới nhất, transform theo crop/mirror/orientation             | Confidence thấp -> ẩn skeleton hoặc báo tracking lost |
| Knee `92°`          | Text cố định                   | Joint angle tính từ landmarks đủ confidence và camera angle phù hợp                                         | Không hiện angle khi invalid                          |
| `exercise-name`     | Barbell Squat                  | `exerciseCatalog[exerciseId].name` hoặc selected workout item                                               | Chọn exercise trước khi bắt đầu                       |
| `exercise-set`      | Set 2 of 3 · AI Tracking       | Current set index / planned sets + mode `AI Tracking` hoặc `Manual`                                         | Không có plan -> manual defaults do user chọn         |
| `session-timer`     | Bắt đầu từ 252s, tăng mỗi giây | Active duration từ session timestamps/paused intervals, dựa monotonic clock khi foreground                  | Pause/background không tăng active time               |
| `rep-count`         | 8 / 12                         | Confirmed reps của current set / target, auto hoặc manual; UI phản ánh state thật                           | Low confidence -> pause auto count                    |
| `form-feedback`     | Good depth — keep chest up     | Prioritized rule feedback có cooldown, confidence, short message                                            | `Unable to assess form`                               |
| `manual-mode-layer` | Nút Log Rep +1                 | Manual rep editing + undo/correction, lưu vào current set                                                   | Vẫn dùng được khi không có camera                     |
| `btn-pause`         | Toggle label                   | Pause/resume session + frame processing + timer; persist state                                              | Retry/restore nếu save fail                           |
| `btn-stop`          | Chưa có handler                | Confirm Finish / Save Draft / Discard theo policy; stop camera & release resources                          | Không mất session vì tap nhầm                         |
| `btn-switch-cam`    | Chưa có handler                | Switch front/back camera, reset tracking calibration; handle unsupported camera                             | Giữ camera cũ + toast                                 |
| `btn-cam-toggle`    | Ẩn/hiện ảnh                    | Stop/start camera stream + inference, manual mode fallback                                                  | Permission denied -> settings guidance                |
| `btn-voice`         | Toggle icon                    | Mute/unmute TTS/voice cues; queue/cooldown; no effect on visual feedback                                    | TTS unavailable -> visual feedback                    |
| `btn-next`          | Cycle 3 hardcoded exercises    | Finish/skip current set/exercise with confirmation; move through actual workout plan, **không wrap về đầu** | Last exercise -> Workout Summary                      |
| BottomNavBar        | `href="#"`                     | Existing Expo navigation; leaving active workout prompts Pause/Keep/End                                     | Background resources paused                           |

## 3. Screen flow (end-to-end)

### 3.1 Preparation (bổ sung flow trước live camera, không redesign live HUD)

1. Entry từ AI Coach tab: chọn exercise hoặc workout template. Entry từ Daily Plan: nhận IDs và load server-side plan action.
2. Validate exercise supported modes: `autoRepSupported`, `formRulesSupported`, recommended camera position, equipment, target sets/reps/rest.
3. Check camera permission and device capability; request permission **khi user chọn dùng camera**. Model initialization with loading state.
4. Display setup instructions: full body visible, stable phone, adequate light, camera orientation; user confirms ready.
5. `POST /workouts/sessions` idempotently (or resume active session) -> receive `sessionId`; initialize current exercise/set and timer; start preview/inference.
6. If camera/model unavailable, start **Manual Workout** with same Workout Core session schema.

### 3.2 Active workout

```text
Camera frame (native)
  -> orientation / mirror / crop transform
  -> MediaPipe Pose landmarks + confidence
  -> landmark quality gate + temporal smoothing
  -> exercise phase state machine
  -> candidate rep -> confirmed rep
  -> exercise-specific form cues
  -> UI HUD + optional voice
  -> buffered checkpoint to Workout Core
```

- Process only latest frame; drop stale frames rather than queueing unbounded work.
- UI update and inference must not block main thread. Throttle pose overlay/voice rendering independently from frame inference.
- Separate **candidate rep** from **confirmed rep**; only confirmed reps contribute to persisted totals.
- Persist checkpoints at meaningful boundaries (rep/set or debounced batches), not every camera frame. Keep local recovery state until server acknowledges.

### 3.3 End workout

- `Stop` -> modal: `Finish & Save`, `Save & Exit` (paused/incomplete), `Discard` (destructive confirmation), `Cancel`.
- Finish validates sets/results, writes idempotent completion to Workout Core, returns `WorkoutSummary`.
- Summary: exercise list, sets, confirmed reps, manual adjustments, active duration, feedback notes (only supported observations), completed/skipped, source `camera/manual/mixed`.
- Navigate to summary; if launched from Daily Plan, backend links `planActionId` and marks completed only under completion rule. Home/Plan/Workout history queries invalidate/refetch.
- Do not claim calories burned unless a documented estimation method and required inputs exist; label as estimate.

## 4. State machines

### 4.1 Session lifecycle

```text
idle -> preparing -> ready -> active <-> paused
                                |       |
                                v       v
                             finishing  saved_incomplete
                                |
                           completed / save_error
idle/preparing -> permission_denied / model_error -> manual_ready
active/paused -> interrupted -> recoverable_paused
```

**Rules:**

- Active timer counts only intervals with session `active`; pause and background interruptions excluded.
- App background, screen lock, phone call, camera permission revoked -> pause inference and checkpoint; do not silently continue counting.
- On relaunch, restore session from Workout Core/local checkpoint and reconcile by session revision, no double counting.
- Concurrent `Pause`, `Next`, `Finish` operations serialized; disable buttons while mutation in flight.

### 4.2 Exercise / set lifecycle

```text
not_started -> active_set -> rest -> active_set -> exercise_completed
                           \-> set_skipped
active_set -> manual_mode <-> ai_mode
```

- A set can contain auto and manual reps; each adjustment recorded with source and timestamp.
- `Next` on unfinished set opens confirm: `Finish Set`, `Skip Remaining`, `Cancel`. Do not silently reset reps.
- Last set of last exercise opens Workout Summary, not cycle back to first exercise.
- Rest timer uses `restSeconds` from plan; may be skipped/extended, tracked separately from active exercise time.

### 4.3 Rep counting example: Squat

```text
UNKNOWN -> STANDING -> DESCENDING -> BOTTOM -> ASCENDING -> STANDING
                                              -> candidate rep -> confirm +1
```

**Algorithm requirements:**

- Use hip/knee/ankle landmarks (both sides when visible) and body orientation; compute joint angles only if relevant landmarks pass confidence gate.
- Exercise-specific calibrated thresholds, hysteresis, minimum movement amplitude and time-in-state; no one-size-fits-all angle constant.
- Require complete phase transition, not one frame crossing threshold. Reject repeated standing frames and jitter.
- Lost tracking: freeze phase; after timeout reset to `UNKNOWN` without granting rep. Recover only after stable landmarks.
- Rep quality/form cue is separate from rep count. A rep may be counted but receive a technique cue; criteria for invalid rep must be explicit and tested.
- Start with **user-selected exercise** and a small verified catalog. Do not promise automatic recognition of all exercises.

**Form feedback:**

- Prioritize one actionable cue at a time, cooldown between repeated messages, suppress conflicting cues, avoid audio spam.
- Example cue `Keep chest up` only when supported by camera angle and validated pose rule; avoid diagnosis or absolute safety claim.
- For 2D pose, depth/rotation may be ambiguous; show `Cannot assess from this angle` when necessary.

## 5. Camera / MediaPipe native integration

- **Architecture recommendation:** Expo development build + native camera frame processor + compatible MediaPipe native binding/bridge. Do not assume web MediaPipe JS works inside Expo native without checking current packages/SDK/platform compatibility.
- Camera permission: not_determined, granted, denied, restricted; user controls access; provide manual fallback.
- Front camera mirroring and preview `object-cover` require correct landmark-to-screen transform: normalize coordinates, apply orientation, mirror X if needed, crop/letterbox offset, device pixel ratio.
- Switching camera: pause detector, release old stream, initialize new stream, reset pose calibration/phase, preserve confirmed reps.
- Camera Off: release preview/inference, hide skeleton/angle, show manual UI. Camera On: request/reopen stream, warm up detector, require stable pose before resuming auto reps.
- Performance targets for MVP **to validate on actual devices**, not guaranteed: responsive HUD, no frame backlog, controlled CPU/battery/thermal usage; measure inference latency, dropped frames, memory, battery drain and app background recovery.
- D10: no raw camera frames/video uploads or full landmark streams sent to Cloudflare Worker; no persistence of full landmark streams.

## 6. Workout Core data contract (proposed)

```ts
type WorkoutSessionStatus =
  "created" | "active" | "paused" | "completed" | "cancelled";
type TrackingMode = "camera" | "manual" | "mixed";

interface WorkoutSession {
  id: string;
  planActionId?: string;
  templateId?: string;
  status: WorkoutSessionStatus;
  startedAt: string; // UTC
  completedAt?: string;
  activeDurationSeconds: number;
  currentExerciseIndex: number;
  currentSetIndex: number;
  revision: number;
}
interface WorkoutSetResult {
  id: string;
  sessionId: string;
  exerciseId: string;
  setIndex: number;
  targetReps?: number;
  confirmedReps: number;
  mode: TrackingMode;
  status: "active" | "completed" | "skipped";
  manualAdjustmentCount?: number;
  startedAt?: string;
  completedAt?: string;
}
interface FormCue {
  code: string;
  exerciseId: string;
  message: string;
  observedAt: string;
  confidence?: number;
  assessmentAvailable: boolean;
}
```

**D10: không persist full landmark streams; không có ngoại lệ debug/opt-in trong scope đã duyệt.** For reliable reconciliation, persist set-level records and idempotent mutation IDs, not just a mutable total counter. Debug chỉ dùng fixtures được phép và redacted metrics, không raw camera uploads.

### Suggested APIs (reuse existing routes if present)

| Method | Endpoint                             | Purpose                                                   |
| ------ | ------------------------------------ | --------------------------------------------------------- |
| GET    | `/exercises?trackingMode=camera`     | Supported exercise catalog, instructions and capabilities |
| POST   | `/workouts/sessions`                 | Create/resume session with idempotency key                |
| GET    | `/workouts/sessions/:id`             | Restore session state                                     |
| PATCH  | `/workouts/sessions/:id`             | Pause/resume/progress checkpoint with revision            |
| PUT    | `/workouts/sessions/:id/sets/:setId` | Upsert set result idempotently                            |
| POST   | `/workouts/sessions/:id/complete`    | Validate and finalize session                             |
| POST   | `/workouts/sessions/:id/cancel`      | Cancel/discard according to policy                        |
| GET    | `/workouts/sessions/:id/summary`     | Workout summary                                           |

- Server derives `userId` from Better Auth; verifies session ownership, planAction ownership, exercise IDs, allowed transitions and non-negative reps/duration.
- Use idempotency key on create/complete; revision/optimistic concurrency on updates. Network retry must not duplicate sets/reps.
- If offline, store local checkpoint securely, show unsynced state, reconcile carefully; do not claim saved until acknowledged.

## 7. UI states / interactions

| State             | Visual behavior                                     | Controls                             |
| ----------------- | --------------------------------------------------- | ------------------------------------ |
| Preparing model   | Camera guide + loading, no fake skeleton            | Manual fallback / retry              |
| Permission denied | Explanation + Open Settings                         | Manual workout available             |
| Tracking active   | Real camera + skeleton + rep HUD                    | Pause, Stop, Flip, Cam, Voice, Next  |
| Tracking lost     | Skeleton hidden/low-confidence, `Reposition camera` | No auto count; manual available      |
| Paused            | Timer and rep detection frozen                      | Resume, Stop, optional camera toggle |
| Camera off        | `Manual Mode`, Log Rep +1 and correction/undo       | Resume camera, Pause, Stop           |
| Voice off         | Icon muted; visual cues remain                      | Toggle voice                         |
| Resting           | Rest countdown, set summary                         | Skip rest / Next set                 |
| Save pending      | Progress indicator, disable duplicate finish        | Retry if failure                     |
| Save failed       | Preserve local session, error + retry               | Do not discard automatically         |
| Completed         | Summary screen, saved confirmation                  | View history / return plan           |

**Important missing UI behaviors to implement without redesign:** `Stop` confirmation, `Next` confirmation, manual rep undo/decrement, rest/next set, tracking quality indicator, save error and session restore. These can be small sheets/overlays using existing design system.

## 8. Bugs / demo-only behavior identified in supplied HTML

1. Camera is a **static image**, not live camera.
2. Pose skeleton and `92°` knee angle are **hardcoded**, unrelated to video.
3. Timer is initialized at **252 seconds** but HUD initially displays `10:01`; mismatch, no backend persistence, background handling or cleanup of interval.
4. Rep counter starts at **8/12** and only manual +1, no actual pose inference, no undo.
5. `Pause` only changes label and timer boolean; does not pause camera inference or persist session.
6. `Stop` and `Flip` buttons have **no handlers**.
7. `Next` loops through hardcoded 3 exercises and silently resets reps, potentially losing results.
8. Camera toggle hides image and shows manual layer, but does not stop native capture/model resources.
9. Voice toggle only changes icon, no audio engine.
10. `Good depth` and other form feedback are demo text, not measured observations.
11. Bottom navigation uses `href="#"`; must map to actual Expo routes.
12. Full-screen layout must account for safe areas and controls not overlapping bottom nav on small phones.

## 9. Testing and acceptance criteria

### Unit / algorithm

- [ ] Joint-angle math and coordinate transforms (front/back, mirror, orientation, crop).
- [ ] Squat phase transitions: one full cycle -> exactly one rep; jitter/partial cycle -> zero; standing still -> zero.
- [ ] Lost landmarks/occlusion -> auto count paused; no phantom reps after recovery.
- [ ] Manual +/- and mixed-mode totals consistent; no negative reps; explicit handling over target.
- [ ] Feedback cooldown/prioritization, invalid confidence -> `Unable to assess`.
- [ ] Timer pause/resume/background restores accurate active duration.

### API / persistence

- [ ] Session create/resume idempotent; ownership enforced.
- [ ] Set checkpoints survive app restart; retries do not double count.
- [ ] Stop -> confirm -> save/cancel behavior correct; failed save recoverable.
- [ ] Completed workout appears in Workout History; if linked to Daily Plan, action reconciles only after successful save.

### Real device

- [ ] Camera permission denied/granted/revoked, front/back switch, screen rotation, app background/foreground.
- [ ] Live pose overlay aligns with actual body at supported device resolutions.
- [ ] Rep counting and form cues tested across different body sizes, lighting, occlusion and supported camera angles.
- [ ] Performance and thermal behavior measured on paired iPhone and Android device; no claims of verified behavior without testing.
- [ ] Accessibility, safe areas, voice mute, manual fallback, and navigation interruption verified.

## 10. Implementation order for Claude Code

1. Inspect repo, existing Expo UI/navigation, camera dependencies, native build config, Better Auth, Workout Core and exercise catalog.
2. Wire **manual workout** end-to-end first: create session, sets, reps, pause/resume, stop/save, summary, history.
3. Add camera permission, preview, front/back switch, camera on/off with manual fallback.
4. Integrate on-device MediaPipe bridge; real landmarks + overlay transforms.
5. Implement exercise-specific rep state machine for one verified exercise (e.g., squat), tests and tracking loss handling.
6. Add form feedback rules, visual/voice cues and cooldown.
7. Add multi-set/exercise transitions, rest timer, workout template navigation.
8. Link optional Daily Plan action; cache invalidation for Daily Plan/Home.
9. Run unit/integration/typecheck/lint/native builds and real-device verification. Report unverified items separately.

## 11. Copy-ready Claude Code prompt

```text
Implement real business logic for the EXISTING AIVO AI Coach mobile screen.
Use AIVO-AI-Coach-Camera-Feature-Logic.md and the provided Stitch HTML.

First inspect repository instructions, Expo UI, navigation, camera/native
stack, Better Auth, Cloudflare Worker/D1 and existing Workout Core.
Preserve UI branding, architecture and unrelated business logic.

Complete the feature end-to-end:
1. Manual workout session persistence, reps/sets, timer, stop/save/history.
2. Real native camera permission/preview/flip/on-off with manual fallback.
3. On-device MediaPipe landmarks and correctly aligned pose overlay.
4. Exercise-specific state machine for verified rep counting.
5. Form cues with confidence gating, cooldown and optional voice.
6. Pause/resume/background recovery, next set/exercise, workout summary.
7. Optional Daily Plan linkage through IDs; never write Planner/Home tables.
8. Loading, error, offline, permission and save-retry states.

Remove all demo-only camera image, static skeleton/angle, fake rep/timer,
hardcoded exercises and button-only label toggles from production behavior.
Do not claim pose accuracy or form safety without real-device evidence.
No video upload by default. Use Workout Core as the only persisted source
of workout results. Implement idempotency, ownership and tests.

Run relevant unit/integration tests, typecheck, lint, iOS/Android builds.
Test on real devices where available; report what was not verified.
Do not commit, push or deploy without approval.
```

---

**Tóm tắt thay đổi:** Không redesign màn hình; chuyển UI demo thành **camera + pose + rep/form state machine + Workout Core persistence** thật, có manual fallback và khả năng khôi phục session. Các màn hình khác chỉ tiêu thụ workout summary, không phụ thuộc code nội bộ AI Coach.


---
## Implementation addendum v1.1: mandatory agent execution contract

**Authority and status.** This file is a proposed functional specification, not proof of deployed features. Before coding, inspect `CLAUDE.md`, repository tree, package manifests, existing routes, D1 migrations, auth, tests and current UI. Existing verified code and product decisions take precedence over speculative file paths/endpoints here. Record conflicts in `shared/03-decisions-and-gaps.md`; do not silently invent policy. Keep the approved Stitch visual design and existing navigation.

**Cross-platform invariant.** Expo Mobile and React/Vite Web use the same authenticated Cloudflare Worker domain API and D1 source of truth where verified by repo audit. Reuse existing typed contracts/API client if present. Never build a parallel Web database or separate business calculations for canonical aggregates. Server derives user identity from Better Auth; authorize every record, nested link and export. Use UTC instants, IANA timezone for local date buckets, canonical kg/cm/ml/g/kcal, nullable unknowns, version checks and idempotency for retryable mutations.

**Required agent output before edits.** Create an inventory mapping each visible control to existing component, route, owner service, API, schema and test; classify `implemented | partial | missing | blocked`. Compare Stitch export if authenticated and available. If unavailable, preserve existing UI and report that visual fidelity is unverified. Never treat HTML mock interactions as production behavior.

**Completion gate.** Implement a complete vertical slice with persisted state, validated input, auth/ownership, idempotency/conflicts, loading/empty/offline/error/retry UI, cache invalidation, unit/integration tests, typecheck/lint and relevant build. No fake success or demo health metrics. Report exact commands/results and unverified native/provider functionality. Do not commit, push, deploy, destructively migrate or delete user data without explicit approval.

**Quy ước hợp nhất:** [governance](../shared/08-documentation-governance.md) áp dụng cho toàn bộ file, kể cả DTO và prompt cũ; không cấp quyền code. [Master plan](../plans/AIVO-MASTER-IMPLEMENTATION-PLAN.md) là kế hoạch duy nhất. **D04 đã chọn A:** session lifecycle persisted paused + reason, một active session/user và recoverable checkpoints. D05 đã chọn A cho cardinality/owner-confirmed completion: tối đa một primary result link/action/resultType; extra actual records không tăng completion lần nữa. **D06:** workout actual ghi sau skipped vẫn lưu; không auto-reopen; chỉ explicit reopen + reconciliation hợp lệ mới đánh giá lại completion, có audit/idempotency. D07 đã chốt: actual edit/delete recompute linked status/progress với provenance + audit; không cascade delete actual khi plan đổi; uncertainty là pending/unavailable, không completed giả. Threshold/partial-workout của D05 và health checkpoint storage D15 chưa duyệt. D10 policy đã chốt; native feasibility là **BLOCKED / NOT TESTED**, chưa PASS. Scope ban đầu một exercise/device-OS/angle; confidence/hysteresis/protocol/rep accuracy/performance/thermal-battery criteria phải được duyệt. Rep counting và form assessment có acceptance/validation độc lập. Low confidence không auto-rep hoặc assessment chắc chắn; hướng dẫn chỉnh camera + manual fallback. Matrix test gồm normal/low lighting, front/back camera, partial occlusion, angle variation, out-of-frame movement, thermal throttling. Không tự đặt thresholds, không công bố accuracy/form safety/calorie accuracy hoặc PASS trước test thực tế. Không upload raw camera frames/video trong bất kỳ flow nào; không full-landmark server stream trong scope hiện tại, kể cả các ví dụ cũ ghi “by default”.

### Feature-specific closure: AI Coach / Workout Core
- D05 bổ sung: zero-rep/partial-set không auto-complete Planner; phân biệt actual session ended với planned workout requirements achieved. Giữ checkpoints/audit/reconciliation; exact completion thresholds chưa duyệt OPEN. Không tạo fake completed hoặc tự thêm persisted status để đóng policy gap.
- Ship manual workout persistence before camera AI: create/resume, sets, corrections, pause/finish, history and plan linkage. `candidateRep` is transient; `confirmedReps` persists idempotently with set revision. An undo is an audited adjustment, not a second append of the same event.
- Gate native camera/MediaPipe on Expo SDK and actual iOS/Android bridge compatibility; do not assume web JS inference works in native Expo. Track permission, app background, preview-to-landmark transform, dropped frames and resource release.
- D10 requires approved exercise-specific thresholds, hysteresis, protocol, accuracy/performance and thermal/battery criteria before evaluation. Rep counting and form assessment require independent validation. No unmeasured accuracy/form-safety/calorie claims, raw camera uploads or persisted full landmark streams. Without actual device test evidence, feasibility remains BLOCKED / NOT TESTED and manual fallback stays functional.
- D04 đã quyết định `interrupted`/`saved_incomplete` là pause reason của persisted `paused`, không phải status riêng; khi triển khai vẫn phải align session/set enums across all clients.
