# Handoff — codex-client-cleanup-lock, SR-001: Architecture Design Complete

- Package: `codex-client-cleanup-lock`; Project Task `autobyteus-43` (Project `project_f34a9537-07d7-449a-b78f-16368f1aa619`), requested by `/project_task_manager` (run `project_task_manager_2f41a1df4e464bf2aa8970327d9d7ad0`) for the user.
- Result: `Architecture Design Complete`, SR-001. `task_size=Medium`, `architectural_risk=High`.
- Route: `architectural_risk=High` → `/architecture_reviewer`.
- Workspace: worktree `/home/autobyteus/workspace/.codex/worktrees/codex-client-cleanup-lock`, branch `codex/codex-client-cleanup-lock`, base `origin/personal` at `b835c56f5c590f5e30e07f20019af99837924a8b`; finalization target `origin/personal`.
- Ticket folder: `/home/autobyteus/workspace/.codex/worktrees/codex-client-cleanup-lock/tickets/in-progress/codex-client-cleanup-lock/`

## Original request (Task autobyteus-43, summarized; full text via get_project_task)

- **Problem:** the user can't resume the Computer Use Operator in the Event Networking Team (node docker-8001, which is this host). Every message fails with "Codex client generation for '/home/autobyteus/workspace/event-networking' has unresolved cleanup."; the same happened on 2026-11-20 for the hack-day folder.
- **Direction:** find why cleanup failed (logs); fix the manager so a failed or stuck cleanup can't lock the workspace for good; make any remaining block actionable; check the other runtimes.
- **Done when:** merged on personal and verified that a forced cleanup failure (`client.close` throws, or a startup hangs) no longer blocks the next run in the same workspace; regression tests for both cases; tell the user how running nodes recover until a release ships. No release unless he asks.
- **Comment, the user:** explain why close fails or hangs, why a failed close marks the folder unusable, and whether this can be more resilient.

## Approval basis

`requirements-doc.md` SR-001, approved by the Solution Designer within the Task's direction; user informed 2026-12-01. Design approval by the user: not required.

## Findings (evidence: `investigation-notes.md`, `evidence/`)

- **No logs of the cause.** The server logs none of the manager's or client's failure paths. Which path locked event-networking cannot be told (UNK-001). The incident evidence and timeline are in `evidence/incident-timeline.md`; a third folder, ryan-job-applications, was also hit (11-30 and 12-01).
- **Reproduced on the deployed manager (OBS-006):**
  - M1: a close in flight refuses new starts (transient).
  - M2: an unexpected process exit plus a holder that never releases refuses the folder for good.
  - M3: a close that cannot confirm exit refuses it for good.
  - M3b: a startup still pending after close refuses it for good.
- **Measured on real Codex 0.171.0 (OBS-004/005):** close confirms in 38 ms idle and 322 ms during an active turn with a background process. The grandchild-holds-the-pipes lead did not reproduce on this host.
- **Read, OBS-008:** after a process exit with an unknown input outcome, a run's cleanup keeps its lease, and that run can't be restarted ("still owns preparation/cleanup").
- **Other runtimes (OBS-009):** per-run processes; Claude retries a failed cleanup on the run's next start.

## Design (`design-spec.md`)

- **Manager:**
  - The folder slot holds only a starting or live generation. A generation retires at close or exit; a `retiring` set keeps it until its process is gone.
  - A new generation waits for its predecessor's exit proof: the predecessor's close, plus one forced retry.
  - If that still fails, the start is refused with an actionable message, and the refusal is re-evaluated on every attempt.
  - Shutdown covers the retiring generations.
  - Lifecycle events are logged.
- **Client:** close resolves on the process's `exit`, not the stdio `close` event, and is repeatable. New getters `processId` and `hasExited`.
- **Release scope:** accepts `client.hasExited` as proof that no input or turn is still running.
- **`startThread`:** retries a failed leftover cleanup before refusing.
- **Tests:** one old unit test that asserts the refusal is rewritten; regression tests cover AC-001..AC-006; a new thread-manager test file covers REQ-005.

## Open risks

- RSK-001: concurrency interleavings.
- UNK-001: the exact incident path.
- Follow-ups FU-001, FU-002 (file sizes), not sent yet.

## Expected output

Architecture review of SR-001, then the configured route.

## Routing record

- 2026-12-01: `get_handoff_rules` → "Architecture Design Complete with … architectural_risk=High" → `/architecture_reviewer`.
