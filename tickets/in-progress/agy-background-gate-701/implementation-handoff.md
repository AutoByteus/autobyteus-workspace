# Implementation Handoff — agy-background-gate-701 (autobyteus-701)

Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/agy-background-gate-701`, branch `codex/agy-background-gate-701`, base `origin/personal` @ `81e5c8139f`. Code commit `833f8040bb` (IR-003: the AGY gate's full-time check and both headers; IR-001's code was `1c4038b0e0`); documents and evidence in the latest commit on the branch (the handoff message names it).

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: direct route (Small/Low), no architecture review. IR-001 ended in a `Design Impact` (AC-008); the Solution Designer decided it in SR-003, and IR-002 completed that round. IR-003 is the Local Fix from the code reviewer's failure-origin review (CRR-001 F-01/CR-001, CR-002); `get_handoff_rules` → `/api_e2e_engineer` (Small/Low, direct)
- Requirements doc: `tickets/in-progress/agy-background-gate-701/requirements-doc.md`
- Investigation notes: `tickets/in-progress/agy-background-gate-701/investigation-notes.md`
- Solution revision record: `tickets/in-progress/agy-background-gate-701/solution-revision-record.md` (SR-001, SR-002 / DEC-005, SR-003)
- Design spec (required on every route): `tickets/in-progress/agy-background-gate-701/design-spec.md` (SR-003)
- Supplemental task artifacts: Task context `FU-agy-delegated-background-self-target.log` (688's AGY base red, AC-006); `follow-ups.md` (FU-001..FU-003)
- Design review report: `N/A — not applicable`
- Architecture review revision record: `N/A — not applicable`
- Triggering rework report, revision record, or evidence, when applicable: IR-003: `code-review-report.md` / `code-review-revision-record.md` (CRR-001), `api-e2e-execution-coverage-report.md` (API-REV-001, API-02), `evidence/API-02-agy-daemon-timing.log`. IR-002: `handoff-architecture-design-complete.md` "Revision SR-003"

## Current Implementation Summary

Both live gates now make a real delegated copy the way the product supports since autobyteus-461. A standalone Claude agent (the delegator) calls `delegate_task` once, to a catalog worker definition whose default launch is the gate's runtime. The copy is found in the delegator's run tree (`taskExecutions`, one row, delegator = the root, `launch.runtimeKind` = the gate's runtime). Its frames come from its own `/ws/agent/<copy>` stream, its statuses from `/ws/run-status`, and a task that started before its stream opened from `agentBackgroundTaskView`. The new helper `tests/e2e/helpers/delegated-copy-live-gate.ts` owns this: `startDelegatedCopy({url, graphql, workspaceRootPath, delegator, worker, delegation})` → `{ delegatorRunId, copyRunId, copyRuntimeKind, copyFrames, delegatorFrames, copyStatuses, copyTasks, readTaskView, sendToCopy, copyTextFrom, until, close }`. Its interface is "a delegated copy of a catalog agent on a given runtime" with nothing runtime-specific, so autobyteus-702 can reuse it for Codex, Claude and LM Studio copies. A timed-out `until` names the last frames of both runs and the copy's statuses and task updates with their times.

The gates keep their original assertions (AGY: AC-002/AC-004 of idle-shutdown-background-tasks, here AC-002/AC-003; Claude: AC-001/AC-005, here AC-004/AC-005). Two reads differ from the old gates because the sources differ:
- **Statuses** come from `/ws/run-status`, which answers a copy `offline` until its run is observed. The subscription can come first (IMP-05: `offline` at 17:13:17, `initializing` at 17:13:21), so both gates count statuses only from the task's start.
- **The Claude copy's report** is its `INTER_AGENT_MESSAGE` (sender = the copy, content = the token) on the delegator's own stream. The delegator's conversation cannot show it: it already holds the token in its `delegate_task` arguments (IMP-07).

Credentials: both Claude runs in `api-key` mode on the test vault's `provider.anthropic.api-key` (`initializeLiveServerVault`, `requireLiveCapability`), with a throwaway `CLAUDE_CONFIG_DIR`. AGY runs on the host login with the real `HOME`. The AGY gate's default model is now `gemini-4-neon-medium`: agy 1.5.22 no longer offers `gemini-3.8-flash-*` (IMP-03; FU-002).

- Implementation cycle: `Rework` (IR-003: Local Fix to the AGY gate's full-time check and both headers)
- Implementation revision record: `tickets/in-progress/agy-background-gate-701/implementation-revision-record.md`
- Current implementation revision ID: `IR-003`
- Related solution revision IDs: `SR-001`, `SR-002`, `SR-003`
- Related architecture-review revision IDs: `N/A`
- Related code-review revision IDs: `CRR-001`
- Related API/E2E revision IDs: `API-REV-001`
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: `F-01` / `CR-001`, `CR-002`

### IR-003 Local Fix (CRR-001)

- **CR-001 (F-01):** AC-003's "the daemon ran its full time" check (`≥ DAEMON_SECONDS*1000 − 15000`) now measures from the daemon's launch, not from the copy's idle.
  - **The launch** is the `TOOL_EXECUTION_STARTED` of the `run_command` step on the copy's own stream. Its invocation ID is `agy-tool-<turn>-<step>` (`agy-stream-event-converter.ts:222-234`, emitted when the step is first seen). It is matched to the task `<conversation>/task-<step>` (`agy-background-task-monitor.ts:59`). If that frame is missing, the gate stops with "the daemon's run_command start (step N) is not on the copy's stream".
  - **The receipt** now has `launchToTaskEndMs`, and keeps `idleToTaskEndMs`. No other assertion changed.
  - **Deviation from the reviewer's suggested anchor:** the task's `started_at` is not used, because for AGY it is not the daemon's start. The converter reports the steps still open only when the turn ends (`agy-stream-event-converter.ts:312-318`), and the monitor stamps `startedAt = now()` then (`agy-background-task-monitor.ts:67`). So `started_at` equals the copy's idle: IMP-05's task frame arrived at 17:14:01.714 and its idle at 17:14:01.715. Anchored there, API-02 would still read about 164 s. `LiveTask` is therefore unchanged; a `startedAt` field nothing reads would be dead code.
- **CR-002:** both gate headers now say "started at a 1-minute load of 40 or less, autobyteus-701 DEC-005".

## Verdict On The Rule (REQ-006, UC-003)

**The rule works today on live AGY and on live Claude**, for delegated copies on the merged base (`81e5c8139f`, product unchanged):

- **AGY** (IMP-06, `gemini-4-neon-medium`):
  - The copy stayed live through the 75 s quiet period while its `sleep 180` daemon ran: task `running`, no `offline`, the same AGY pid 94072.
  - It answered a later message `ALIVE` from that pid, and its follow-up grace period elapsed while the daemon ran (85.8 s).
  - The task ended `completed` ("Command exited with code 0", 166 s after idle), and the copy went `offline` 60.1 s later.
- **Claude** (IMP-08, `haiku`):
  - The copy's `run_in_background` `sleep 90` task stayed `running` past the grace period with no `offline`, then ended `completed` at 89.3 s, and the marker was written.
  - The copy reported to its delegator (90.4 s), and went `offline` 60.6 s after it was quiet again.
- **"Not while running" half:** both gates see it. Under M1 the AGY copy was shut down 60.2 s after idle with its task `stopped` (IMP-09), and the Claude copy's task was `stopped` at 60.0 s (IMP-10).
- **"Re-arm after the end" half:** the AGY gate sees it too.
  - Under M2 as revised by SR-003 (`IMP-12-M2-revised.diff`), the copy's task completed at 20:32:48.702Z and no `offline` followed within 120 s. The gate failed at AC-003, "the copy shut down after its task ended" (IMP-12).
  - The first M2 (IMP-11, below) could not show this. It is kept as the record of why M2 changed.

### IR-001 Design Impact (decided in SR-003, option a): the first M2 could not make a gate red

- **The approved M2** (`IMP-M2.diff`) removes the `BACKGROUND_TASK_UPDATED` branch from `DelegatedRunIdleShutdown.watch` (`delegated-run-idle-shutdown.ts:52-55`).
- **Result:** under M2 the AGY gate **passed**, with `taskEndToOfflineMs` 60148 (IMP-11).
- **Cause:** that branch is not the only re-arm.
  - `LifecycleStatusEventTransformer.process` puts a canonical `AGENT_STATUS` before every non-status backend event (`lifecycle-status-event-transformer.ts:52-53`, the line at 53: `output.push(this.buildStatusEvent(...), event)`). Its status is built after the run's running-task count is refreshed (`dispatch-processed-agent-run-events.ts:32`).
  - So a task's end arrives as `AGENT_STATUS idle, background_tasks_running 0` followed by `BACKGROUND_TASK_UPDATED`. IMP-04's copy frames show exactly this pair, and IMP-11's statuses show `idle@172134` next to `completed@172134`.
  - `watch` re-arms on that idle status (`delegated-run-idle-shutdown.ts:48-51`).
  - The removed branch is therefore redundant in this pipeline. No live gate can turn red under M2, so this is not a gate defect.
- **Options for the Solution Designer:**
  - (a) Change M2 into a mutation that removes the task end's re-arm on both paths. For example, remove the `BACKGROUND_TASK_UPDATED` branch **and** have the status branch arm only on a change to a quiet status, not on an `idle` that repeats `idle`. The refused shutdown at the follow-up's grace period does not re-arm, so the AGY copy would then stay up after the daemon exits, and the gate would time out on `offline`.
  - (b) Accept the AGY gate's green under M2 as showing that the re-arm has two paths, and restate AC-008.
  - (c) Treat the redundant `BACKGROUND_TASK_UPDATED` branch as a design question about the product (a follow-up), outside this test-only ticket.
- **What I did and didn't do (IR-001):** I did not run a mutation outside the approved design.
- **SR-003 decision: option (a).** The redundant branch is FU-003, a product cleanup that is not fixed here. IR-002 ran the revised M2 (IMP-12).

## Routing Classification (Mandatory)

- Task size (`Small`/`Medium`/`Large`): `Small`
- Architecture risk (`Low`/`High`): `Low`
- Design classification section / evidence reference: `design-spec.md` "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale for confirmation or change: the diff is test code only (`git diff --stat 81e5c8139f 1c4038b0e0`: three test files and `typecheck-baseline.json`); no product source changed (`git diff 81e5c8139f 1c4038b0e0 -- autobyteus-server-ts/src` is empty); the mutations were temporary and reverted.
- Selected route (`Direct API/E2E`/`Code Review`/`Solution Designer`): `Direct API/E2E` (IR-001's Design Impact went to the Solution Designer and was decided in SR-003)
- Lightweight implementation self-review completed for the direct route: `Yes`: the helper owns only the copy's creation and reads, and each gate keeps its runtime-specific steps; no Team, `TASK_EXECUTION_STARTED`, `/coordinator` or Team-stream read remains (`grep` of both gates); every wait is a bounded, labelled condition wait; the assertions match the base gates' (diffed against `origin/personal`); the cleanup closes the sockets, terminates both runs and deletes both definitions; no credential reaches a log, receipt or evidence file (grep of `evidence/`).
- New design impact or escalation trigger: `None` open. IR-001's Design Impact (AC-008: the first M2 did not break the re-arm half) was decided in SR-003, and the revised M2 makes the AGY gate red (IMP-12). ASM-001 held: the copy ran on `antigravity_cli` (IMP-06) and `claude_agent_sdk` (IMP-08). ASM-002 held: the copy's tools ran without approval. No red on unmutated code had a product cause (IMP-03 environment; IMP-04, IMP-05, IMP-07 test defects fixed in `1c4038b0e0`).

## Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| BEH-001 | The gates delegate to a catalog agent outside the delegator (preserved refusal of own-Team targets) | `delegated-copy-live-gate.ts` `startDelegatedCopy` (worker at `/` + `segment(name)`) | AC-001 asserted each run: one tree row, delegator = root, runtime = the gate's (IMP-06, IMP-08) |
| BEH-002 | Idle shutdown waits while a background task runs; it is re-armed when the task ends | Product unchanged (`agent-run-termination.ts:80-83`, `delegated-run-idle-shutdown.ts:50-53`); proven by both gates | Green on the change (IMP-06, IMP-08); red under M1 (IMP-09, IMP-10); red under the revised M2 (IMP-12); the first M2 left the gate green (IMP-11, why M2 changed) |
| BEH-003 | Copy read from the run tree, its own stream and `/ws/run-status` | `delegated-copy-live-gate.ts` (`copyStatuses`, `copyTasks`, `readTaskView`) | No `TASK_EXECUTION_STARTED`; pre-start `offline` excluded |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- `autobyteus-server-ts/tests/e2e/helpers/delegated-copy-live-gate.ts` (new, 220 lines)
- `autobyteus-server-ts/tests/e2e/runtime/agy-delegated-background-task.e2e.test.ts` (rewritten)
- `autobyteus-server-ts/tests/e2e/runtime/claude-delegated-background-task.e2e.test.ts` (rewritten)
- `autobyteus-server-ts/typecheck-baseline.json` (969 → 967: the old Claude gate's `findLastIndex` errors are gone)

## Important Assumptions

- A `/ws/run-status` `offline` before a run is observed is the service's documented answer ("offline until its root runs", `run-status-service.ts:197`), not a shutdown. The gates ignore statuses before the task started.
- The AGY copy's PID is found by `pgrep -x agy` plus its cwd holding the copy's run ID. Other agents' AGY runs on the machine (688's API/E2E was running) do not match.

## Known Risks

- Under M1 the AGY gate fails at its "AGY process gone" wait, not at an AC-002 assertion. The follow-up message restores the shut-down copy with a new AGY process, and the assertions come after that wait, as in the base gate. The error's timeline shows the AC-002 violation (`offline` and `stopped` while the daemon ran). Moving the AC-002 checks to right after the quiet period would name it directly; I left the base gate's order.
- The AGY full-time anchor (IR-003) needs the daemon's `run_command` start on the copy's stream. The helper opens that stream when the copy appears in the run tree, before its first turn has a tool step: in IMP-05 the subscription preceded the copy's `initializing` by 4 s, and AGY takes seconds to start. If the frame is ever missing, the gate stops with a message naming the step instead of measuring from a later anchor.
- Each AGY run adds a conversation to the user's `agy` history (accepted in the requirements, REQ-005).
- Model names are external. When agy retires `gemini-4-neon-medium`, the copy falls back and the helper stops with "the copy runs on …, not antigravity_cli" (seen in IMP-03); `AGY_E2E_MODEL` overrides.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Bug Fix` (test defect)
- Reviewed root-cause classification: `Legacy Or Compatibility Pressure` in test code
- Reviewed refactor decision (`Refactor Needed Now`/`No Refactor Needed`/`Deferred`): `Refactor Needed Now` (the shared helper)
- Implementation matched the reviewed assessment (`Yes`/`No`): `Yes`
- If challenged, routed as `Design Impact` (`Yes`/`No`/`N/A`): `N/A`
- Evidence / notes: the helper combines GraphQL setup, the run tree, two sockets, the task view and the wait (not an empty wrapper); each gate keeps its runtime-specific steps.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`; the Team setup, `TASK_EXECUTION_STARTED` waits, Team-stream reads, `TEAM_COMMUNICATION_MESSAGE` detection and `/coordinator` addressing are gone from both gates
- Dead code in the touched files and modules removed (Core Principle 7): `Yes`
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight (no one-for-all base or overlapping parallel shapes introduced): `Yes`
- Canonical shared design guidance was reapplied during implementation, and file-level design weaknesses were routed upstream when needed: `Yes`
- Deviations from a design principle decided during implementation, each with the principle and why the reason holds for this case: `None`
- Changed source implementation files stayed within proactive size-pressure guardrails: `Yes` (test files: helper 220, AGY gate 180, Claude gate 162 lines)
- Notes: —

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected`
- Design-spec decision reference: `design-spec.md` "Persisted Data / State Transition Decision"
- Implementation follows the approved decision without an unapproved migration or version-specific runtime fallback: `Yes`
- Direct-use evidence or discard/rebuild result, when applicable: N/A
- Migration implementation and focused checks, only when `Migration Required`: N/A
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- **Runs:** every live run was one at a time, on macOS (Darwin 25.5.0), node 22.21.1, agy 1.5.22, under `env -i` with the allowlist `PATH HOME USER LOGNAME TMPDIR AUTOBYTEUS_TEST_VAULT=$HOME/.autobyteus-test/vault` plus the gate variables and `DELEGATED_BACKGROUND_E2E_EVIDENCE_DIR`.
- **Start load (DEC-005):** each run was started at a 1-minute load of 40 or less, with one exception: IMP-03 started at 51.41 (the reading one minute earlier was 39.47). From then on the runner read the load itself and refused to start above 40. `uptime` before and after is in each evidence header.
- **Other machines' load:** other agents' heavy runs (688's API/E2E suites with real `agy`) ran on the same machine during these runs.
- **Untouched:** nothing of the user's `~/.claude`, app, data, nodes or Docker was used. `~/.grok/auth.json` was not read.
- **One read of AGY's files:** `~/.gemini/antigravity-cli/brain/df2c2be8-…/.system_generated/messages`, the folder of IMP-04's own AGY conversation. It was read (not changed) to time the daemon's exit: written 16:50:02Z, 179 s after its log was created.

## Checks Run

Each live run: one at a time, under `env -i` with the allowlist (Environment notes); the command header, tree and `uptime` before/after are in each evidence file. AGY = `RUN_AGY_BACKGROUND_E2E=1 RUN_CLAUDE_E2E=1 pnpm -C autobyteus-server-ts exec vitest run tests/e2e/runtime/agy-delegated-background-task.e2e.test.ts --no-watch`; Claude = `RUN_CLAUDE_E2E=1 pnpm -C autobyteus-server-ts exec vitest run tests/e2e/runtime/claude-delegated-background-task.e2e.test.ts --no-watch`. Environment for all: macOS Darwin 25.5.0, node 22.21.1, agy 1.5.22.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result (`Pass`/`Fail`) | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `pnpm -C autobyteus-server-ts typecheck` | `1c4038b0e0` | load 21.98 → 20.62 | the three test files; whole server | — | Pass | `evidence/IMP-01-typecheck.log` | `[typecheck] PASS`; `test-file errors: 967 in 297 files (baseline 967 in 297 files)` |
| IMP-02 | Base Claude gate with only the vault credentials added (temporary copy, never committed) | `81e5c8139f` + `IMP-02-claude-base-red-credentials.diff` | load 23.91 → 88.36 | base Claude gate; product as on base | AC-006 | Fail (expected red) | `evidence/IMP-02-claude-base-red.log`, `evidence/IMP-02-claude-base-red-credentials.diff` | `Timed out waiting for TASK_EXECUTION_STARTED`; the delegator's `TOOL_EXECUTION_FAILED` on `delegate_task` |
| IMP-03 | AGY (default model then `gemini-3.8-flash-high`) | tree before `1c4038b0e0` | load **51.41** → 41.97 (over the limit at start; see Environment) | helper, AGY gate | AC-001 | Fail (environment) | `evidence/IMP-03-agy-run1-model-fallback.log` | `the copy runs on claude_agent_sdk, not antigravity_cli`; `'gemini-3.8-flash-high' is no longer offered by Antigravity CLI.` |
| IMP-04 | AGY (`gemini-4-neon-medium`) | tree before `1c4038b0e0` | load 15.71 → 59.44 | helper, AGY gate | AC-002, AC-003 | Fail (test defect) | `evidence/IMP-04-agy-run2-red.log` | `Timed out after 15000 ms waiting for the copy's AGY process gone` |
| IMP-05 | AGY, helper with the timeline in its failure | tree before `1c4038b0e0` | load 21.73 → 21.94 | helper, AGY gate | AC-002, AC-003 | Fail (test defect, diagnosed) | `evidence/IMP-05-agy-run3-red-pre-start-offline.log` | `the copy's timeline: [{"at":"2026-12-02T17:13:17.336Z","status":"offline"},{"at":"2026-12-02T17:13:21.259Z","status":"initializing"}` |
| IMP-06 | AGY | `1c4038b0e0` (helper and AGY gate as committed) | load 23.48 → 32.03 | helper, AGY gate; product rule both halves | AC-001, AC-002, AC-003 | Pass | `evidence/IMP-06-agy-green.log`, `evidence/IMP-06-agy-green-receipt.json` | `Tests  1 passed (1)`; receipt `"copyRuntimeKind": "antigravity_cli"`, `"replyText": "ALIVE"`, `"taskEndToOfflineMs": 60138` |
| IMP-07 | Claude, report read from the delegator's conversation | tree before `1c4038b0e0` | load 30.91 → 54.82 | helper, Claude gate | AC-004 | Fail (test defect) | `evidence/IMP-07-claude-run1-red-report-token.log` | `expected 199 to be greater than or equal to 60000` |
| IMP-08 | Claude | `1c4038b0e0` | load 37.05 → 44.75 | helper, Claude gate; product rule both halves | AC-001, AC-004, AC-005 | Pass | `evidence/IMP-08-claude-green.log`, `evidence/IMP-08-claude-green-receipt.json` | `Tests  1 passed (1)`; receipt `"outcome": "report"`, `"idleToOutcomeMs": 90399`, `"quietToOfflineMs": 60608`, `"markerContent": "done\n"` |
| IMP-09 | AGY under M1 | `1c4038b0e0` + `IMP-M1.diff` (reverted) | load 39.37 → 80.32 | AGY gate vs. mutated `agent-run-termination.ts` | AC-007 | Fail (expected red) | `evidence/IMP-09-agy-m1-red.log`, `evidence/IMP-M1.diff` | timeline `{"at":"2026-12-02T17:40:06.061Z","status":"offline"}` and `"taskStatus":"stopped"` at the same time |
| IMP-10 | Claude under M1 | `1c4038b0e0` + `IMP-M1.diff` (reverted) | load 36.36 → 59.76 | Claude gate vs. mutated `agent-run-termination.ts` | AC-007 | Fail (expected red) | `evidence/IMP-10-claude-m1-red.log` | `copy was shut down or its task stopped`; `"outcome":"stopped","idleToOutcomeMs":60004` |
| IMP-11 | AGY under M2 | `1c4038b0e0` + `IMP-M2.diff` (reverted) | load 21.46 → 32.26 | AGY gate vs. mutated `delegated-run-idle-shutdown.ts` (first M2) | AC-008 | **Pass (red expected: Design Impact, decided in SR-003)** | `evidence/IMP-11-agy-m2-green.log`, `evidence/IMP-11-agy-m2-green-receipt.json`, `evidence/IMP-M2.diff` | `Tests  1 passed (1)`; receipt `"taskEndToOfflineMs": 60148`, statuses `"idle@172134"` with task `"completed@172134"` |
| IMP-12 | AGY under M2 as revised by SR-003 (IR-002) | `1c4038b0e0` + `IMP-12-M2-revised.diff` (reverted) | load 25.72 → 44.41 | AGY gate vs. mutated `delegated-run-idle-shutdown.ts` (no `BACKGROUND_TASK_UPDATED` branch; arms only on a change into a quiet status) | AC-008 | Fail (expected red) | `evidence/IMP-12-agy-m2-revised-red.log`, `evidence/IMP-12-M2-revised.diff` | `Timed out after 120000 ms waiting for the copy shut down after its task ended`; timeline ends `{"at":"2026-12-02T20:32:48.702Z","status":"idle"}`, `"taskStatus":"completed"`, with no `offline` after |
| IMP-13 | `pnpm -C autobyteus-server-ts typecheck` (IR-003) | `833f8040bb` | load 36.16 → 41.95 | both gates as changed by IR-003; whole server | — | Pass | `evidence/IMP-13-typecheck.log` | `[typecheck] PASS`; `test-file errors: 967 in 297 files (baseline 967 in 297 files)` |

After the mutations: `git diff -- autobyteus-server-ts/src` is empty (0 lines; checked again after IMP-12).

**Reuse after IR-003** (`git diff --name-only 1c4038b0e0 833f8040bb`: the two gate files; the helper is unchanged):
- The Claude gate changed only in a header comment, so IMP-08 and IMP-10 still hold.
- In the AGY gate only the AC-003 full-time check and its receipt field changed; every other step and assertion is as in IMP-06, IMP-09 and IMP-12.
  - IMP-09 failed at the process-gone wait and IMP-12 at the offline wait, both before this check, so they still hold.
  - IMP-06 passed the old, later anchor. The launch comes before the idle, so it would pass the new check with more margin, but it is not rerun here.
- The AGY gate's one rerun under DEC-005 belongs to API/E2E, as the code reviewer routed it.

- Base merged this round: `No`
- Not run, and why:
  - The AGY base red (AC-006) was not rerun; it is 688's recorded log (Task context `FU-agy-delegated-background-self-target.log`: `COLLABORATION_SELF_TARGET_REJECTED`).
  - IR-003: no live AGY run. CRR-001 assigns the one rerun to API/E2E (under DEC-005, no rerunning until green).

## Frontend Rendered-Result Check (When Applicable)

`Not Applicable`: test code only, no rendered frontend.

## Downstream Coverage Hints / Suggested Scenarios

- The gates are the executable coverage of the rule. A green rerun of each on the API/E2E checkout, under the load rule, is the validation; the mutations need not be repeated unless the gates change.
- Watch for the AGY model default: `agy models` must list `gemini-4-neon-medium`, or set `AGY_E2E_MODEL`.

## API / E2E / Executable Coverage Investigation And Execution Still Required

- API/E2E validation of the two live gates on its own checkout of the committed tree (one live run at a time, started at a load of 40 or less).
