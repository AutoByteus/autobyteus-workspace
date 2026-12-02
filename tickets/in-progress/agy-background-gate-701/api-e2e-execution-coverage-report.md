# API/E2E Execution Coverage Report — agy-background-gate-701

## Round

- Coverage investigation: `tickets/in-progress/agy-background-gate-701/api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `tickets/in-progress/agy-background-gate-701/api-e2e-revision-record.md`, `API-REV-001`
- Test progress log: `tickets/in-progress/agy-background-gate-701/api-e2e-test-progress.md`
- Round and trigger: round 1; implementation handoff IR-002 (direct route, Small/Low)
- Prior round reviewed: None
- Base merged since the prior round: `No`
- Deviations from the investigation's plan: None.
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/agy-background-gate-701/tickets/in-progress/agy-background-gate-701/evidence/` (`API-*` files and receipt folders; `API-summary.log`; IMP-* from implementation)

## Routing Classification

- Task size: `Small`
- Architectural risk: `Low`
- Input route: `Direct Low-Risk`
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not Required — direct low-risk route`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime | Settings |
| --- | --- | --- | --- | --- |
| ENV-1 | `266683dce2` (code `1c4038b0e0`; only `tickets/` changed since) | macOS Darwin 25.5.0, node 22.21.1 | in-process Studio server; Claude CLI (`haiku`, api-key mode, test vault, throwaway `CLAUDE_CONFIG_DIR`); agy 1.5.22 (`gemini-4-neon-medium`, host login, real HOME) | `env -i PATH HOME USER LOGNAME TMPDIR AUTOBYTEUS_TEST_VAULT=$HOME/.autobyteus-test/vault` + gate variables + `DELEGATED_BACKGROUND_E2E_EVIDENCE_DIR`; the runner refuses to start above a 1-minute load of 40 (DEC-005), and `uptime` before and after is in each log header |

## Cases

| Case ID | Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | AC-001, AC-004, AC-005 | live Claude copy: run tree, own stream, `/ws/run-status`, idle shutdown | `RUN_CLAUDE_E2E=1 pnpm -C autobyteus-server-ts exec vitest run tests/e2e/runtime/claude-delegated-background-task.e2e.test.ts --no-watch` | ENV-1, load 36.59 → 48.23 | Pass | `evidence/API-01-claude-gate.log`, `evidence/API-01-claude-gate-receipt/*.json` | `Tests  1 passed (1)`; receipt `"copyRuntimeKind": "claude_agent_sdk"`, `"outcome": "report"`, `"idleToOutcomeMs": 90600`, `"quietToOfflineMs": 61476`, `"markerContent": "done\n"` | an independent second green after IMP-08 (90399 / 60608) |
| API-02 | AC-001, AC-002, AC-003 | live AGY copy | `RUN_AGY_BACKGROUND_E2E=1 RUN_CLAUDE_E2E=1 pnpm -C autobyteus-server-ts exec vitest run tests/e2e/runtime/agy-delegated-background-task.e2e.test.ts --no-watch` | ENV-1, started 22:08:21 at load 36.88 (refused at 52–63 from 21:41 to 21:58) → 37.37 | **Fail** (gate defect) | `evidence/API-02-agy-gate.log`, `evidence/API-02-agy-gate-receipt/*.json`, `evidence/API-02-agy-daemon-timing.log` | `AssertionError: expected 164124 to be greater than or equal to 165000` at `agy-delegated-background-task.e2e.test.ts:168`; receipt `"idleToTaskEndMs": 164124`, `"taskEndToOfflineMs": 60128`, `"replyText": "ALIVE"`, `pidsBefore = pidsAfterFollowUp = ["83838"]`, `"taskEndStatus": "completed"` | See Failure F-01 |
| API-R1 | AC-006, AC-007, AC-008; typecheck | reused | IMP-01, IMP-02 (+ 688's `FU-agy-delegated-background-self-target.log`), IMP-09, IMP-10, IMP-12 | — | Reused | (handoff) | (handoff) | Still holds: only `tickets/` changed since `1c4038b0e0` (`git diff --name-only 1c4038b0e0 HEAD`), and the gates and helper are unchanged since the mutation runs. The mutation diffs are in evidence, and `git diff -- autobyteus-server-ts/src` was empty after them |
| API-03 | REQ-003, REQ-007, QR-002 | review | `expect(` and constants diffed against `81e5c8139f`; helper AC-001 checks; credential scan of `evidence/` | — | Pass | (investigation, "Review Findings") | the same 15 AGY and 8 Claude assertions and the same windows; helper `:134-146`; scan empty | the headers' "load of 20 or less" differs from DEC-005's 40 (see Notes below) |

## Failure F-01 (API-02): the AGY gate's "daemon ran its full time" check measures from the wrong moment

- **What failed:** `expect(evidence.idleToTaskEndMs).toBeGreaterThanOrEqual(DAEMON_SECONDS * 1_000 - 15_000)` (`:168`): 164 124 < 165 000.
- **What actually happened** (`evidence/API-02-agy-daemon-timing.log`, from this run's own AGY conversation, read only):
  - AGY launched `sleep 180; echo DAEMON_EXITED …` as a background task between 22:08:53 and 22:09:01.
  - AGY's exit message came at 22:12:01, so the daemon ran its full 180 s. The task ended `completed`, "Command exited with code 0".
  - Before ending its turn, the model took a further tool step (step 5, 22:09:09–22:09:14), so the copy went idle only about 16 s after the daemon started.
  - The gate measures "full time" from the copy's idle (`idle.receivedAt`), not from the daemon's start, so it saw 164.1 s.
- **Not the product, not the load:**
  - Every earlier assertion passed: task running after the 75 s quiet period, the same pid, no `offline` or stop while running, `ALIVE` from the same pid, the follow-up's grace period elapsed (85.8 s).
  - The one after it would have passed too: `taskEndToOfflineMs` 60 128, inside 58–75 s.
  - The 16 s gap is the model's own step, and the run started at load 36.88.
  - **The rule held in this run.**
- **Why the gate is not reliable as written:**
  - The check passes only when AGY ends its turn within 15 s of starting the daemon.
  - IMP-06 passed it with 1.1 s to spare (166 149) and IMP-11 with 7.1 s (172 134). Mine missed by 0.9 s. It depends on how many steps the model takes, not on the rule.
  - The assertion and its anchor come from the base gate (`81e5c8139f:…:225`, unchanged), but that gate never ran (AC-006).
  - A gate that can fail with the rule intact does not meet REQ-003/REQ-004's purpose: it must fail only when the rule breaks.
- **Suggested fix (for the owner to decide):**
  - Measure the full-time check from the task's own start: the `BACKGROUND_TASK_UPDATED` payload's `started_at`, which the domain requires (`agent-background-task.ts:61,94-95`); the helper's view rows already read `startedAt`.
  - That keeps the check's purpose (AGY reports its own exit, not an early stop) and makes it stricter: `taskEnd − started_at ≥ 180 s − tolerance`.
  - The headers' "1-minute load of 20 or less" could be aligned with DEC-005's 40 in the same change.
- **Preliminary classification:** `Local Fix` (test code in this ticket's gate). Recommended owner: implementation engineer, after failure-origin review.
- **Not rerun:** DEC-005 forbids rerunning until green, and the cause is found.

## Acceptance-Criteria Proof

| Criterion | Critical | Proven By | Result |
| --- | --- | --- | --- |
| AC-001 (a real catalog copy on the gate's runtime) | Yes | API-01, API-02 (the helper passed on both runtimes), API-03 | Proven |
| AC-002 (AGY: not shut down while the daemon runs; same pid; ALIVE) | Yes | API-02 (those assertions passed before the failing one), IMP-06 | Proven for the rule. The gate as a whole is not green (F-01) |
| AC-003 (AGY: the daemon's own exit; offline 58–75 s after the task end) | Yes | API-02: `completed`, "exited with code 0", 60 128 ms; IMP-06 | The rule held. **The gate fails its full-time check (F-01)** |
| AC-004, AC-005 (Claude) | Yes | API-01, IMP-08 | Proven (2 independent greens) |
| AC-006 (red on base) | Yes | API-R1 (IMP-02, 688's log) | Reused |
| AC-007, AC-008 (red under M1 and the revised M2) | Yes | API-R1 (IMP-09, IMP-10, IMP-12) | Reused |
| AC-009 (green runs of both gates; verdict; headers) | Yes | — | **Not met:** the AGY gate is not reliably green (F-01) |

- **Verdict on the rule (REQ-006):** it works on live AGY and live Claude. My runs agree with IMP-06 and IMP-08. The failure is the gate's, not the rule's.

## Validation Confidence Scorecard (Mandatory)

| Category | Final | Note |
| --- | --- | --- |
| requirement and AC proof | 75% | AC-009 is not met; the AGY gate is not reliably green |
| changed-boundary directness | 95% | both gates ran live end to end |
| integration realism | 95% | real CLIs, real server, real idle shutdown |
| environment fidelity | 93% | load bound kept; vault, api-key mode, host AGY login |
| failure and recovery evidence | 90% | mutation reds reused; this run's failure diagnosed from AGY's own record |
| user surface | N/A | no UI |
| durable regression quality | 70% | one assertion of the AGY gate depends on the model's step count (F-01) |

- Overall: 86.3% (simple average of the six applicable scores). Categories below 90%: yes. Target met: no.

## Broader Validation Decision (Mandatory)

- `Not Required`: the gates are the realistic validation. F-01 is a gate assertion, not a gap in the validation surface.

## Durable Coverage Changed In The Codebase

- None by API/E2E.

## Temporary Methods And Cleanup

| Item | Result |
| --- | --- |
| the gates' temp data roots and definitions | removed by each gate's `afterAll` and its helper's `close` |
| AGY conversation | the run added one conversation to the user's agy history (REQ-005 accepts this); it was read, not changed |
| runner script | `/tmp/api701-run.sh`, removed after the round |

## Latest Authoritative Result

- Result: **`Fail`**
- Failing case and criterion: API-02 / AC-003, AC-009 (F-01)
- Evidence decisions requested: None
- Preliminary classification and recommended owner: `Local Fix` (the gate's anchor), via `/code_reviewer` failure-origin review
- Next recipient from `get_handoff_rules`: `/code_reviewer`
- Notes: release only on the founder's word.
