# API/E2E Test Review Report

## Review Meta

- Review Round: 3
- Trigger: `API-REV-006` `Pass`, commit `972f002010`. It changes one durable test file; the results of rounds 1 (`API-REV-004`) and 2 (`API-REV-005`) for the other files are carried
- Requirements Doc Reviewed As Context: `requirements-doc.md` (`AC-001` to `AC-017`, `DEC-013`, `DEC-014`)
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`, `SR-012` to `SR-016`
- Design Spec Reviewed As Context: `design-spec.md`, `AgyAgentRunBackend` and the walk rows on Stop and ending the agent
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md` (`FU-018` to `FU-021`)
- Architecture Review Revision Record Reviewed As Context: `ARCH-REV-009` to `ARCH-REV-011`
- Implementation Revision Record Reviewed As Context: `IR-005` to `IR-010`
- Original Code Review Report: `code-review-report.md`
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-013`
- Coverage Investigation: `api-e2e-coverage-investigation.md`
- Execution Coverage Report: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed As Context: `API-REV-006`
- Delivery Revision Record Reviewed As Context (delivery re-entry only): `N/A`
- API/E2E Result: `Pass`
- Final Validation Confidence: 94%
- Prior unresolved test-review findings rechecked: none open (`TR-001` to `TR-003` were resolved in round 2)
- Project testing guideline(s) applied: `TESTING.md`, `TEST-CATALOG.md`. No conflict; no discrepancy found
- Supported Product Scenario Basis Confirmed: `Yes`

## Changed Durable Test Scope

`S/` is `autobyteus-server-ts/tests/`, `W/` is `autobyteus-web/tests/`.

| Durable Test Path | Change | Related Use Case / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `S/e2e/runtime/autobyteus-runtime/autobyteus-busy-agent-message.e2e.test.ts` | Added | UC-001 to 007, 009, 011, 013 | A message for a busy AutoByteus agent, real processes | Round 2: header line only (`TR-003`) |
| `S/e2e/runtime/claude-runtime/claude-busy-agent-message-loopback.e2e.test.ts` | Added | UC-001, 004 to 007, 009, 011, 013 | The same on the real Claude CLI | |
| `S/e2e/helpers/grok-busy-messages.ts`, called by `grok-build-real-versions.e2e.test.ts` | Added / Updated | UC-001, 004, 006, 008 to 013 | The same on both real Grok lines | |
| `S/support/grok-local-model.ts` | Updated | UC-008 | Several tool calls in one reply | |
| `S/helpers/outside-request-guard.ts` | Updated | - | Two scripted gates keep the guard on | |
| `S/e2e/helpers/grok-provider-turns.ts` | Updated | REQ-007 | Joined messages inside the running turn | |
| `S/e2e/runtime/grok-runtime/grok-build-live-runtime.e2e.test.ts` | Updated | REQ-007, AC-008 | Two joined messages, real model | |
| `S/e2e/runtime/teams/team-busy-member-mid-turn-delivery.e2e.test.ts` | Updated | UC-002, AC-002 | A teammate's message during a command, real models | |
| `S/e2e/runtime/autobyteus-runtime/autobyteus-native-long-turn-live-built-server.e2e.test.ts` | Updated | AC-008 | `LT90-E2E-002`, `004` on the new rule | |
| `W/e2e/composer/send-delivery-probe.mjs` | Updated | UC-009, 010, 016; AC-015, 016 | `SDD-18` to `20` | Round 2: `SDD-20` rewritten (`TR-002`) |
| `S/e2e/runtime/antigravity-runtime/agy-stop-waiting-messages.e2e.test.ts` | Added | UC-009, 010; AC-016 | Stop with waiting messages | **Round 3:** `sendWaiting` waits for each acknowledgment (`IMP-69`). Round 2: no error at Terminate (`TR-001`) |
| `S/fixtures/agy-failure-cli.mjs` | Updated | AC-016 | Signed-out start and slow exit on demand | |
| `agy-runtime-stop-recovery-live.e2e.test.ts`, `run-status-service.test.ts`, `cross-scope-agent-mentions-live-probe.mjs` | Updated | - | Texts of `CR-004` only | |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | One file per runtime; each header lists its cases with their criteria |
| Assertions prove approved requirements instead of incidental implementation details | Pass | They measure when the message reached the model, turns, processes and output. The two gaps of round 1 are closed: `E4-STOP-TERM` checks that no error is sent, and `SDD-20` checks the outcome `DEC-013` approved. Each fails when its behavior is taken away (`R5-E4-STOP.log`, `R5-SDD-CTL.log`) |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | Pass | Uses the live harness, `liveServer`, the collaboration harness and the scripted CLI. The small job script and process lookup are repeated in three runtime files; acceptable |
| Test isolation and determinism are appropriate for the exercised boundary | Pass | Own temp roots, tagged processes, cleanup in `afterEach`; waits on conditions, with fixed waits only to prove that nothing follows. Round 3: the unsteady case is fixed at its cause, not by a retry: it waits for the server's acknowledgment of that message. File 4/4, first case 10/10; with the first send held 200 ms the new helper passes and the old one fails on the reversed order (`R6/E6-stopwait-*.log`) |
| Large files remain coherent and navigable | Pass | |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | Pass | Rewritten cases state the new rule. Gates follow `TESTING.md`. The live recovery suite is red on the base: `FU-018` |
| Added, updated, and removed coverage agrees with the coverage investigation and execution evidence | Pass | All paths listed; new suite 4 of 4, and 0 of 4 on the sources before the fix. Inside the groups picked, except `SDD-20` and the header line, which round 1 asked for; `check:test-catalog` OK (`R5-GUARD.log`) |
| Each test passes the reality check and enters through its scenario's real trigger | Pass | WebSocket, `send_message_to`, the message box. `BAM-09` builds the platform's own notice but posts it through a stand-in for the target lookup; the part under test, a notice reaching a busy run, is real. Round 3: one send after the other is what the product's senders do; two unacknowledged sends at once are not a user's case (`FU-021`) |

The looser live checks are justified, not weakened: Grok 2 hands both messages over in one request, so `AC-022` now proves
their arrival and order in the turn instead of one reply each. The live Codex model is the one `TESTING.md` names.

Round 3, the change itself: the order assertion is unchanged, so the test is not weaker. The Team stream answers a refused send with an
error frame and an accepted one with nothing (`agent-team-stream-handler.ts`, `handleSendMessage`), so the helper's rule of one message for a Team case is right.

## Findings

No open finding.

## Secret Gate (`R6-SECRETS`)

Not a test-code finding and not a defect of the change. The scan's one finding (`evidence/IMP-70-grok-model-calls.log` line 9, `a8fddf6ca3`)
is a false positive. The probe printed the last 24 characters of each usage record's ID, and that ID ends with Grok's prompt UUID
(`grok-build-usage.ts` line 80, `idempotency_key`). It names a record and gives no access.

`RELEASE.md` ("Secret Gate") asks for the narrowest allowlist entry, with its reason. The entry at the end of `R6/R6-secrets.log` is that: only the
generic rule, only this shape, only this file in its two ticket paths. I ran the scan with the entry on a temporary copy of the configuration:
86 commits, no leaks; without it, the one finding. Delivery runs this gate before the first push and adds the entry there, as earlier
tickets did. It changes no product or test code, so nothing has to run again but the gate.

### Resolved in round 2

| Finding ID | Resolution | Evidence |
| --- | --- | --- |
| TR-001 (was Medium) | `IR-006` ends the waiting message as interrupted, without an error (source review `CRR-008`, `CRR-009`). `E4-STOP-TERM` now asserts no `ERROR` frame and no `error` status, and fails on the old backend with the old error. In the app with real `agy`, no error shows, live or after a reload; I looked at the picture | `R5-E4-STOP.log`; `R5-J4-TERM.md`, `-1-ended.png` |
| TR-002 (was Low) | `SDD-20` asserts for each waiting message: shown once, no longer "Queued", answered once by a reply that quotes it, in the order sent; then Idle, an empty box and no error. With the Stop left out it fails, because both still wait. The header text states the approved rule | `R5-SDD.log`, `R5-SDD-CTL.log`, `R5-SDD-20-after-stop.png` |
| TR-003 (was Low) | The header comment has a real line break | Diff |

`CR-005` (source review) is also shown on real `agy`, for a skill and for a tool list: before "continue" the program's own
conversation files do not hold the notice, afterwards they do (`R5-J5-NOTICE.md`, `R5-J5-NOTICE-TOOLS.md`). Its durable tests are
the two integration cases reviewed in `CRR-009`; the app journeys are ticket probes and need no durable copy.

## Follow-ups

- Follow-ups this review added: None
- `FU-019`: not a follow-up; it was `TR-001` and is fixed. Its row says so.
- `FU-020`: agreed, a follow-up. `AC-016` lets stopping a member end what waits, no release code changed, and the missing notice
  is that release path's own gap on every runtime that queues. It was not run on the base; the row says so.

## Latest Authoritative Result

- Result: `Pass`
- Changed durable test paths reviewed: all in the table above; the one of round 3 from its diff and the whole file
- Unresolved finding IDs: None
- Recommended Recipient: `/delivery_engineer`
- Notes: I reran none of the suites; the recorded results and the control answer the question. For `AC-017` I also read the app picture (`R6/J6-GK-PRICE-token-tab.png`): 8 calls, all at the standard price step. `Large` / `High` unchanged.
