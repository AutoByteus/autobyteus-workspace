# Code Review Report — agy-background-gate-701

## Review Round Meta

- Review Entry Point: `API/E2E Failure-Origin Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-003; REQ-003, REQ-005, REQ-007; AC-003, AC-009; DEC-005)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (as needed)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md` (it does not set the anchor of the full-time check)
- Supplemental Task Artifacts Reviewed As Context: the original rule's requirements (idle-shutdown-background-tasks SR-003), by reference
- Relevant Solution Revision IDs: SR-001…SR-003
- Design Review Report Reviewed As Context: N/A — direct route (Small / Low)
- Architecture Review Revision Record Reviewed As Context: N/A
- Relevant Architecture Review Revision IDs: N/A
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md` (IR-001, IR-002)
- Relevant Implementation Revision IDs: IR-001 (`1c4038b0e0`), IR-002
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: 1
- Review Scope: `N/A` (failure-origin round)
- Trigger: API/E2E Fail, API-REV-001 (86.3%), F-01
- Prior Review Round Reviewed: N/A (no source review on this direct route)
- Latest Authoritative Round: 1
- Coverage Investigation Reviewed: `api-e2e-coverage-investigation.md`
- Execution Coverage Report Reviewed: `api-e2e-execution-coverage-report.md` ("Failure F-01", "Acceptance-Criteria Proof")
- API/E2E Revision Record Reviewed: `api-e2e-revision-record.md`
- Relevant API/E2E Revision IDs: API-REV-001
- Delivery Revision Record Reviewed: N/A
- Failing Scenario IDs: SCN-002 / AC-003 (feeds AC-009); API-02
- Exact Failing Commands / Execution Mode: `env -i … AUTOBYTEUS_TEST_VAULT=… RUN_AGY_BACKGROUND_E2E=1 RUN_CLAUDE_E2E=1 pnpm -C autobyteus-server-ts exec vitest run tests/e2e/runtime/agy-delegated-background-task.e2e.test.ts --no-watch`, started at a 1-minute load of 36.88 (DEC-005), live AGY on the host login
- Failure Evidence Paths:
  - `evidence/API-02-agy-gate.log` (`AssertionError: expected 164124 to be greater than or equal to 165000`, `:168`)
  - `evidence/API-02-agy-daemon-timing.log` (this run's AGY step times, read only)
  - `evidence/API-02-agy-gate-receipt`
  - comparison: `evidence/IMP-06-agy-green-receipt.json` (`idleToTaskEndMs` 166 149), `evidence/IMP-11-agy-m2-green-receipt.json` (172 134)

## Routing Classification Review

- Task size: `Small`
- Architectural risk: `Low`
- Selected route: `API/E2E Failure-Origin Review`
- Independent source review required by the classification: `Failure-origin exception` (direct route)
- Classification evidence or correction required: none. The ticket is test code only, and the fix stays in the gate.

## Review Scope

- Reviewed: the failing assertion and its anchor (`agy-delegated-background-task.e2e.test.ts`, the "daemon ran its full time" check and the `evidence.idleToTaskEndMs` it reads); the base version of the same file (`81e5c8139f`); the helper's task rows (`tests/e2e/helpers/delegated-copy-live-gate.ts:29, 169-180`); the task payload (`src/agent-execution/domain/agent-background-task.ts`, `started_at` required); and the timing evidence.
- Explicit exclusions: the Claude gate (passed, API-01); no general test-suite review.
- How established:
  - **Read** by me: code, the base diff, and the evidence above.
  - **Measured** by API/E2E: this run's AGY conversation step times.
  - I ran nothing. The evidence settles the origin, and DEC-005 forbids rerunning to green.

## Upstream Behavior And Production-Path Basis Confirmation

- Approved requirements basis understood:
  - AC-003: "Task `completed` with 'exited with code 0' after ≥ 165 s". Its purpose is that the daemon (`sleep 180`) ran its full time and was not stopped early.
  - REQ-003: the original criteria are asserted unchanged in strength.
- Behavior-basis status: `Confirmed`. The failing scenario still represents approved behavior, and the product behaved correctly in it.
- Changed or newly discovered behavior: None.

| Behavior ID | Current Status | Evidence | Notes |
| --- | --- | --- | --- |
| AC-003 (daemon ran its full time; task completed, code 0; offline 58–75 s after its end) | Confirmed: the product met it | The daemon launched 22:08:53–22:09:01 and AGY's exit message came at 22:12:01, so it ran 180–188 s. Task `completed`, "exited with code 0"; `taskEndToOfflineMs` 60 128. | Only the gate's measurement of "full time" failed |
| AC-002 (not shut down while running; same pid; `ALIVE`) | Confirmed: every assertion held | API-02 report | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Behavior / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-002 | AC-002, AC-003 | System | Delegated AGY copy | Start a daemon as a background step, end the turn, be released after the daemon exits | AGY `run_command` background step | Normal | Copy turn → background task `running` → copy idle → grace → daemon exit → task `completed` → grace → offline | Not shut down while running; shut down one grace period after the end | idle-shutdown-background-tasks SCN-002/003; this run | Supported Normal Scenario | Use |
| SCN-002a | AC-003 | System | AGY model | The model takes one more tool step after starting the daemon, before it ends its turn | Same | Normal (a model's choice of steps is not fixed) | Daemon start → extra step (22:09:09–22:09:14) → copy idle about 16 s after the daemon started | The daemon still runs its full time | `API-02-agy-daemon-timing.log` | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CAND-01 | The "daemon ran its full time" check measures from the copy's idle status, not from the daemon's start. | SCN-002a; AC-003; REQ-003 | The model ends its turn more than 15 s after it started the daemon | `idleToTaskEndMs = taskEnd − copyIdle` falls below `180 s − 15 s` even though the daemon ran its full 180 s. The gate fails on correct product behavior. Its margin depends on how many steps the model takes after starting the daemon: IMP-06 passed by 1.1 s, IMP-11 by 7.1 s, API-02 missed by 0.9 s. | `:168` assertion and `evidence.idleToTaskEndMs = ended.receivedAt − idle.receivedAt`; the base has the same anchor (`81e5c8139f`, `:206, :225`); timing log | Promote | This ticket: it blocks AC-003/AC-009, and the ticket rebuilds this gate | F-01 / CR-001, `Local Fix` |
| CAND-02 | Both gate headers say "started at a 1-minute load of 20 or less"; DEC-005 (SR-002) and REQ-005 say 40. | REQ-005, REQ-007 | — | A reader following the header would wait for a load the ticket decided not to wait for. | Both headers (AGY gate line ~31; the Claude gate the same) | Promote | This ticket (REQ-007 header accuracy) | CR-002, `Local Fix`, the same change |
| CAND-03 | Could the failure be product lateness (the AGY exit reported late, or a slow server)? | AC-003 | — | No: AGY's own exit message is at 22:12:01, 180–188 s after launch; the task end and the offline window were on time. | timing log; `taskEndToOfflineMs` 60 128 | Reject | — | The product met AC-003. |

## Classification

- Failure origin: **`Local Fix`**, owned by the **implementation engineer**.
  - This is test code, but it is the deliverable of this test-only ticket: the gate rebuilt in IR-001 (`1c4038b0e0`). It is not an API/E2E-owned test, fixture or execution problem.
  - The assertion was carried over unchanged from the base gate, which never ran far enough to show it.
  - It is not a product defect (REQ-006 does not apply) and not an environment problem: the load was within DEC-005, and AGY's own times show correct behavior.
  - It was not reasonably detectable in a review of the test alone without a live timing, and no source review was selected on this route.
- Required correction:
  - **CR-001:** anchor the full-time check at the daemon's start, not the copy's idle status. The task's `started_at` is carried by every `BACKGROUND_TASK_UPDATED` payload (`agent-background-task.ts`; required, ISO string). The helper's `LiveTask` currently keeps only `receivedAt`, so it needs a `startedAt` (the polled view rows already read it).
    - The check becomes `taskEnd − startedAt ≥ DAEMON_SECONDS·1000 − tolerance`. It keeps the same purpose and does not depend on how many steps the model takes after launching the daemon. It is also stricter: the start precedes the idle status, so the measured span is the daemon's own.
    - Keep the evidence receipt's `idleToTaskEndMs`, or replace it with `startToTaskEndMs`, so the timing stays visible.
    - Do not change any other assertion; REQ-003's strength holds.
  - **CR-002:** align both gate headers' start-load bound with DEC-005 / REQ-005 (≤ 40).
- Effect on the recorded proofs:
  - The red runs AC-006/007/008 fail elsewhere: IMP-09 on the AGY process-gone and offline steps, IMP-12 on the offline wait. They are unaffected.
  - IMP-06 and IMP-11 would pass the new check with more margin.
  - The AGY gate needs one new green run on the corrected code (API/E2E, under DEC-005). The Claude gate is untouched apart from its header line.

## Recommended Recipient

- Implementation engineer (`Local Fix`: CR-001, CR-002). Then API/E2E reruns the AGY gate once, and the changed test code gets the post-API/E2E test review.

## Follow-ups

- Follow-ups this review added: None.

## Residual Risks

- The AGY gate still depends on the live model choosing a background step for the daemon, as before. Not a defect: the rule needs a real background step.

## Latest Authoritative Result

- Review Decision: `Fail` (failure-origin classified)
- Review Entry Point: `API/E2E Failure-Origin Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score Summary: N/A (failure-origin round)
- Failure Origin: `Local Fix` (implementation-owned test code of this ticket). The full-time check of AC-003 is anchored at the copy's idle status instead of the daemon's start, so it fails whenever the model takes more than 15 s after starting the daemon to end its turn. The daemon itself ran its full 180 s.
- Recommended Recipient: implementation engineer
- Notes: the verdict on the rule is unaffected. It works on live AGY and live Claude: every AC-002 and AC-003 product assertion held in API-02.
