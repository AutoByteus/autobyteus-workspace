# API/E2E Test Review Report — autobyteus-661 slice T-5

## Round Meta

- Review: post-API/E2E test review, CRR-032
- API/E2E result: `Pass` (API-REV-011, commit 2e177f23b8), on workspace 5b4d6fda4a, extensions 56b006b, program 4d9d0f7
- Durable test-code changes this round: none (API/E2E's statement). The probes in `probes/api-e2e-t5/` are ticket evidence, not durable repository tests.

## Test-Code Review

- `Not Applicable`: no durable test code changed. The probes' guard (closed proxy, testcontrol-only links, Tailscale-host attempts fail the probe) addresses the CRR-030 disclosure and is recorded in the execution report.

## Observations Triage (this ticket's code: not deferred as follow-ups)

| ID | Observation | Disposition | Reason |
| --- | --- | --- | --- |
| O-T5-1 | A status action restarts the program outside the crash backoff | Accept | Already reviewed as C-03 (CRR-020): an action relaunching a crashed program is intended. Action-driven starts are bounded by the poll cadence (≥ 2 s); the backoff governs automatic restarts. |
| O-T5-2 | After a stop during start, the Off extension reports "Starting the network program…" | **Local Fix → CR-T5-005** | `private-network/server/index.mjs` `status()`: `if (!program \|\| program.closed) return { ready: false, message: TEXT.starting }` gives the starting text whenever no program runs, including after `stop`. Wrong visible text. |
| O-T5-3 | An open page doesn't add a machine that joins while it is open | **Local Fix → CR-T5-006** | `ui/index.html` polls (`startPoll`, 2 s) only while waiting. While joined, nothing refreshes, so My machines (and their online state) goes stale until the page is reopened. A small fix. |
| O-T5-4 | T-6 rows: "Teammate · you's node" | **T-6 finding**, in the current T-6 round | The "you" label is put into "{{account}}'s node" (and a node of the owner's own account labelled Teammate needs a check). It belongs to T-6's code under test on e11b9b3545: API/E2E records it as a T-6 finding in that round's result, so the T-6 code is not changed mid-round. |

### CR-T5-005 (Local Fix, implementation; extensions repository)

- `status()` tells "starting" apart from "not running": the starting text only while a start is in progress. After `stop` (or a stop that won during start), use a stopped or not-running text, or nothing if the Manager doesn't show status for an Off extension. Pick the approved wording if one exists (the card's Off state); don't invent new copy.
- Test: the scripted-program test "stop during start" also asserts the status message afterwards.

### CR-T5-006 (Local Fix, implementation; extensions repository)

- While the page is open and joined, refresh status and machines on a modest interval (e.g. 15 s, and on the page becoming visible). Keep the 2 s poll for waiting.
- Test: a page test that a machine joining while the page is open appears without reopening.

## Result

- Decision: `Fail`: Local Fix (implementation), CR-T5-005 and CR-T5-006. O-T5-4 goes into the T-6 round. O-T5-1 is accepted.
- Recommended Recipient: `/implementation_engineer`. After the fix: a targeted review, then API/E2E reruns stop-during-start (the text) and the open page (a machine joins), on the new extensions commit.

## Targeted Review of the CR-T5-005/006 Fix (CRR-033): autobyteus-extensions 5c6380a (IR-009b)

- Scope: 5c6380a only (`private-network/server/index.mjs`, `ui/index.html`, `tests/private-network.test.mjs`).
- Reran `npm test` (corrected after the fact):
  - one run gave 19 of 20 passing (fail 0; I didn't capture which test didn't pass);
  - a later run passed 20/20, and API/E2E's run at 5c6380a passed 20/20 (API-REV-013).
  - Three more runs: 19/20, 20/20, 20/20. The one failure is `not ok 16 - start warms the worker…`, a **voice-input** test, not Private Network code. Its first run may have overlapped my stopping a hung loop, so the cause is unclear.
  - All private-network tests passed in every run. The voice-input test may be timing-sensitive; it is outside T-5's change, so it is not a T-5 finding.

| Check | Result | Evidence |
| --- | --- | --- |
| CR-T5-005: Off says off | Pass, resolved | `wanted` (set by `start`, cleared by `stop`). `status()`: missing → **not wanted → the approved Off wording** (`nodes.privateNetwork.setup.off`, no new copy) → startFailure → starting → the network's status. Off wins over a stale start failure. Tests cover before start, during start, and after a stop that won. |
| CR-T5-006: the open page follows the network | Pass, resolved | one poll by state (2 s waiting, 15 s joined, none otherwise); skipped while `busy` or hidden; `visibilitychange` refreshes at once. A `node:vm` page test with driven timers. |
| Fail on the old code | Pass | implementation reports three tests fail on 56b006b |

### Result

- Decision: `Pass`. CR-T5-005 and CR-T5-006 are resolved.
- Recommended Recipient: `/api_e2e_engineer` (rerun stop-during-start, the Off text, and the open page with a machine joining, on extensions 5c6380a); `/implementation_engineer` gets an informational notice.

## Post-API/E2E Test Review, Final Round (CRR-035): API-REV-013 (6ecdba4be9)

- API/E2E `Pass` on autobyteus-extensions 5c6380a:
  - CR-T5-005: the Off text, also after a stop during start, and no program left running;
  - CR-T5-006: a machine joining while the page is open appears 7.4 s later;
  - the probe guard holds.
- Durable test code changed: none. The probes are ticket evidence. Test-code review: `Not Applicable`.
- T-5 is complete:
  - code review CRR-020, -023, -025, -026, -033;
  - failure-origin reviews CRR-028 (program) and CRR-030;
  - API/E2E API-REV-009, -011, -013.
- No open T-5 findings. O-T5-4 is in T-6 as CR-T6-006.

### Result

- Decision: `Pass` (Not Applicable for test code; no findings).
- Recommended Recipient: `/delivery_engineer` (T-5 complete; the integrated "whole ready" message stays with the Solution Designer, after T-6).
