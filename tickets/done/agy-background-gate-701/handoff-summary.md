# Handoff Summary — agy-background-gate-701 (autobyteus-701)

## Summary Meta

- Ticket: `agy-background-gate-701` (Project Task `autobyteus-701`, urgent; follow-up FU-004 of autobyteus-688): the two live gates for "a delegated copy is not idle-shut-down while its runtime reports a running background task, and is shut down one grace period after the task ends" could never pass.
- Date: `2026-12-02`
- Classification: `task_size: Small`, `architectural_risk: Low`.
- Route: direct (implementation IR-001, IR-002, IR-003 → API/E2E API-REV-001 Fail → code reviewer failure-origin CRR-001 → implementation IR-003 Local Fix → API/E2E API-REV-002 Pass 94.5% → delivery DR-001). Architecture review, source review and test-code review: `Not Applicable`. (The code reviewer's failure-origin report mentions a later test-code review; the direct low-risk route has none, and API/E2E's handoff rules sent the Pass to delivery. Delivery follows the classification and does not reclassify.)
- Current Status: `Verified from evidence / finalized on personal; no release` (the commits are in `release-deployment-report.md`).
- Branch: `codex/agy-background-gate-701`, base `origin/personal` @ `81e5c8139f`. Delivery merged `origin/personal` @ `83229dc3d2` (44 commits) as `bf78823d10`, a clean merge with no file changed by both sides. The ticket's commits: `1c4038b0e0` (the gates and the helper), `833f8040bb` (IR-003, the fix), then documents.

## Delivery Summary

- **The defect (test code, not the product):** both gates had a Team coordinator delegate to `/worker`, a member of its own Team, which the collaboration contract refuses (`COLLABORATION_SELF_TARGET_REJECTED`, `catalog-delegation.ts:104-107`), and waited for `TASK_EXECUTION_STARTED`, which no server code emits since autobyteus-461. So the rule's only live proof never ran.
- **The change:**
  - A new helper `tests/e2e/helpers/delegated-copy-live-gate.ts` creates a real delegated copy by delegating to a catalog agent outside the delegator, finds it in the delegator's run tree, and reads its own stream and `/ws/run-status`.
  - The AGY gate (`agy-delegated-background-task.e2e.test.ts`) and the Claude gate (`claude-delegated-background-task.e2e.test.ts`) are rewritten on it and assert the original acceptance criteria unchanged in strength (the same 15 AGY and 8 Claude assertions and the same windows, per API-03).
  - IR-003 fixed the one defect the first live run found in the gate itself (F-01): the AGY "daemon ran its full time" check measured from the copy's idle, which comes 16 s after the daemon starts because the model takes one more step. It now measures from the `run_command` step's start on the copy's own stream.
  - `typecheck-baseline.json` loses the Claude gate's two entries.
  - **No product source changed** (`git diff 81e5c8139f a145951ea9 -- autobyteus-server-ts/src` is empty).
- **Verdict on the rule (REQ-006): it works today on live AGY and live Claude.** Every AGY run kept the copy through the daemon and shut it down 60.1 s after the task ended; the Claude copy completed its task, reported to its delegator and went offline 61.5 s after it was quiet.
- Docs: no long-lived document changed (`docs-sync-report.md`); two discrepancies found are recorded as FU-004 and FU-005.

## Verification Summary

- Verified from evidence by delivery. No user check is needed: every critical criterion is directly proven.
- Key evidence (under `evidence/`):
  - AC-001..AC-003 (AGY): `API-02r2-agy-gate.log` (`Tests 1 passed (1)`, load 16.9) and `API-02b-agy-gate.log` (load 18.9). Receipts: `copyRuntimeKind` `antigravity_cli`; one pid (`98930`, `48727`) before, after the quiet period and after the follow-up; no `offline` before the task's end; `ALIVE`; the follow-up's grace period elapsed while the daemon ran (82 728 and 81 114 ms); `completed` with "exited with code 0"; `launchToTaskEndMs` 186 917 and 184 552; offline 60 108 and 60 144 ms after the task end. The old check would have failed both (160 118 and 162 125 ms).
  - AC-004, AC-005 (Claude): `API-01-claude-gate.log` and receipt: `claude_agent_sdk`, no `offline` before the task `completed` at 89 452 ms, outcome `report`, marker file `done`, offline 61 476 ms after quiet.
  - AC-006: `IMP-02-claude-base-red.log` (Claude, base: timed out waiting for `TASK_EXECUTION_STARTED`); the AGY half is 688's log, which delivery could not open (a Task context file) and verified from the base code instead: the base gate puts `worker` in its own Team (line 118), delegates to `/worker` (157), waits for the event (164), and the base has the refusal and no emitter.
  - AC-007, AC-008: `IMP-09` (AGY, running tasks no longer block: "waiting for the copy's AGY process gone"), `IMP-10` (Claude: "copy was shut down or its task stopped"), `IMP-12` (AGY, a task's end no longer re-arms the timer: "waiting for the copy shut down after its task ended"); the mutation diffs touch only `agent-run-termination.ts` and `delegated-run-idle-shutdown.ts`, were reverted, and no product source is in the ticket's diff.
- Integrated state (`evidence/delivery/`): both typechecks at baseline (server 967 in 297 files, web 85 in 35 files, no production error), `check:contract-dist` passes, and both gate files load and report skipped on the merged state (`dr001-gates-ungated-load.log`). The rerun plan and the reason the live results stand are in `release-deployment-report.md`.
- Final confidence 94.5% (API-REV-002), no category below 90%; just under the 95% target because the three mutation reds are reused from before IR-003 and because of one fail-closed risk. Delivery checked the reuse: the one assertion IR-003 changed (`:176`) comes after every point where the mutation reds fail (`:144` and earlier), and its new value can only be at least the old one.

## Residual Risks For The User

- **The mutation reds were not rerun on the final commit** (reasoning above).
- **A fail-closed risk:** if the copy's `run_command` start ever reaches the gate only inside the stream snapshot, the gate stops with "not on the copy's stream". It cannot pass wrongly, and would show as a red run.
- **The live gates were not rerun after the merge of the base** (44 commits). The incoming change does not touch anything they read (`release-deployment-report.md`).
- **Each AGY run adds conversations to the user's `agy` history** (the installed `agy` keeps no token file to copy into a throwaway home); REQ-005 accepts this. Three were added by API/E2E.
- **The gates start at a 1-minute load of 40 (DEC-005)**, above TESTING.md's 20; the headers' wording is FU-004.

## Follow-ups

`follow-ups.md`: FU-001 (the same defects in `mixed-task-delegation.e2e.test.ts`; urgent), FU-002 (the installed `agy` no longer offers `gemini-3.8-flash-*`; 114 test files still pin it), FU-003 (a redundant re-arm branch in `delegated-run-idle-shutdown.ts`), and from delivery FU-004 (the headers' start-load attribution) and FU-005 (`codex_integration.md` describes a suite that cannot pass). The Solution Designer sends them.

## Release

- No release. Not asked for, and RELEASE.md's default is no release; API/E2E recorded "release only on the founder's word". No `release-notes.md`: the change is test code and has no user-visible effect.
