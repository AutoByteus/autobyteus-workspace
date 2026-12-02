# Architecture Design Complete — agy-background-gate-701 (Project Task autobyteus-701)

- From: Solution Designer, 2026-12-02 · To: `/implementation_engineer` (direct route: task_size `Small`, architectural_risk `Low`)
- Requested by: `/project_task_manager` (Task autobyteus-701, urgent follow-up FU-004 of autobyteus-688)
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/agy-background-gate-701` · Branch: `codex/agy-background-gate-701` · Base: `origin/personal` @ `81e5c8139f` · Finalization target: `origin/personal`
- Ticket folder: `tickets/in-progress/agy-background-gate-701/`
- Package: `requirements-doc.md` (Approved, SR-001), `investigation-notes.md`, `design-spec.md` (Ready), `solution-revision-record.md` (SR-001), `follow-ups.md` (FU-001, urgent, already sent to the PM)

## The request (Task, in short)

The live gate `agy-delegated-background-task.e2e.test.ts` can never pass: its coordinator delegates to `/worker`, a member of its own Team, which the collaboration contract refuses (`COLLABORATION_SELF_TARGET_REJECTED`), and it waits for `TASK_EXECUTION_STARTED`, which is gone since autobyteus-461. So the rule "a delegated copy's background tasks keep it alive, and it is shut down one grace period after they end" has no working live gate. Rework it so a real delegated copy exists, assert idle-shutdown-background-tasks AC-002/AC-004, prove red-to-green on live AGY and live Claude with the test vault, show it fails under a mutation of the rule, and say plainly whether the rule works today. Test code only; if the rule is broken, stop and report.

## What to build (design spec has the detail)

- **Scope (DEC-001):** both gates: `agy-delegated-background-task.e2e.test.ts` (AC-002, AC-004 of the original rule) and its identical-defect twin `claude-delegated-background-task.e2e.test.ts` (AC-001, AC-005).
- **New helper** `autobyteus-server-ts/tests/e2e/helpers/delegated-copy-live-gate.ts`: a standalone Claude **delegator** run (not a Team), a catalog **worker** definition with `defaultLaunchConfig` on the gate's runtime, the delegator told to call `delegate_task` once with `recipient_address: "/" + segment(worker name)`; the copy found in `delegatedRunsTree(graphql, "agent", delegatorRunId)` (exactly one; delegator = the delegator; launch runtime = expected); the copy's own `/ws/agent/<copy>` frames and its `/ws/run-status` statuses (pattern of `task-copy-idle-lifetime.e2e.test.ts:348-349`); sending to the copy on its own stream; the delegator's frames; a labelled bounded `until`.
- **Gates** keep their runtime steps and the original assertions unchanged in strength (requirements AC-002..AC-005). The Claude report is read from the delegator's own stream (TESTING.md Rule 12), not `TEAM_COMMUNICATION_MESSAGE`.
- **Credentials:** test vault (`initializeLiveServerVault`, `requireLiveCapability(ctx, "provider.anthropic.api-key")`), throwaway `CLAUDE_CONFIG_DIR`, `CLAUDE_AGENT_SDK_AUTH_MODE=api-key`; AGY on the host login with the real `HOME` (no token file to copy; say so in the header and report). Start under `env -i` with an allowlist (header command in the design spec).
- **Remove:** Team setup, `TASK_EXECUTION_STARTED` waits, Team-stream child reads, `TEAM_COMMUNICATION_MESSAGE` detection, and imports that become unused.

## Proof required (AC-006..AC-009)

1. Red on base: AGY already recorded (Task context file); run the Claude gate once on the base and record it.
2. Green: each gate on the change.
3. Red under temporary, never-committed mutations, one at a time, reverted after (`git diff -- autobyteus-server-ts/src` empty), diffs kept in `evidence/`: **M1** drop the running-background-task clause in `agent-run-termination.ts:80-83` → AGY gate and Claude gate fail; **M2** drop the `BACKGROUND_TASK_UPDATED` re-arm in `delegated-run-idle-shutdown.ts:50-53` → AGY gate fails at the shutdown after the daemon exit.
4. Verdict per runtime: does the rule work today. **If a gate is red on unmutated code for a product cause: stop and report it to me as an urgent product defect with the evidence; no product fix (DEC-003).** If ASM-001/ASM-002 turn out false (the copy is not on the gate's runtime, or its tools need approval), report a Design Impact to me before working around it.

## Constraints

- TESTING.md: one live run at a time; start each when the 1-minute load is ≤ 40 (Task; DEC-005, SR-002), none beside another heavy run of yours; record `uptime` before and after; no loop that waits for the load; every server under `env -i`; nothing of the user's `~/.claude`, app, data, nodes or Docker touched; no credential in any log or evidence.
- DESIGN.md and TESTING.md apply. No release.
- **autobyteus-688 overlap:** 688's unmerged branch `codex/conversation-order-688-api-e2e` edits the AGY gate too (reads only; still delegates to `/worker`). Base this work on `origin/personal`. Whichever lands second resolves a test-only conflict by taking this ticket's version; I have told the PM.

## Status

Requirements approved by the Solution Designer within the direction (user informed). Design Ready. Classification Small / Low.

## Route

- 2026-12-02: `Architecture Design Complete` → `/implementation_engineer`.

## Founder's rules for this ticket (relayed by the PM, 2026-12-02)

- No interim reports: report when your stage's result is ready.
- Stop every background task or process you started before you route.
- One committed tree per validation round, in the validating stage's own checkout.
- TESTING.md as merged on `origin/personal` (load rule, no wait loops); unchanged since this ticket's base `81e5c8139f`.
- Timing: beta.8 is not before Thu/Fri; if 701 is not merged by Thursday noon the Solution Designer tells the PM whether it can wait for the next beta.
- FU-001 is filed as autobyteus-702 (depends on 701); the helper `delegated-copy-live-gate.ts` will be reused there, so keep its interface general to "a delegated copy of a catalog agent on a given runtime".

## Revision SR-003 (2026-12-02): Design Impact IR-001 on AC-008 (M2)

- Finding (implementation, IR-001, IMP-11): the AGY gate stayed green under SR-001's M2. Confirmed by reading: `LifecycleStatusEventTransformer` emits a canonical `AGENT_STATUS` before every backend event (`lifecycle-status-event-transformer.ts:53`) and `TaskExecutionIdleShutdownSchedule.arm` replaces the pending timer, so a task's end re-arms through the status branch (`delegated-run-idle-shutdown.ts:48-51`) before the `BACKGROUND_TASK_UPDATED` branch (52-55) runs. SR-001's M2 never removed the re-arm. Not a gate defect, not a product defect.
- Decision: option (a). M2 is redefined to remove the re-arm on both paths: drop the `BACKGROUND_TASK_UPDATED` branch, and arm on a status only when it changes into a quiet status (previous `running`/`initializing` or none); a quiet status after a quiet status arms nothing. Expected: AGY gate red at AC-003. AC-008's wording ("a background task's end no longer re-arms the grace timer") is unchanged; only the mutation that realises it changes, so no renewed approval is needed.
- Options not taken: (b) restating AC-008 would leave the re-arm half without proof that the gate sees it; (c) is recorded as FU-003 (the redundant branch, a product cleanup outside this test-only ticket), not as a replacement for the proof.
- Next round: apply the revised M2 temporarily, run the AGY gate once (load rule DEC-005), keep the diff and log in `evidence/`, revert (`git diff -- autobyteus-server-ts/src` empty), record it in the handoff's Checks Run and Verdict, commit the documents, then route as usual. Nothing else changes.
