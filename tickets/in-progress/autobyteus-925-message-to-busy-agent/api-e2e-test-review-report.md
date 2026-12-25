# API/E2E Test Review Report

## Review Meta

- Review Round: 2
- Trigger: `API-REV-005` `Pass`, commit `2a2dad910c`. Round 1 reviewed `API-REV-004` (`8b759795cb`, `53ca4096da`, `fb3e8c34fd`, `09214c25d9`, `01f3dca144`); its results are carried, because only three of its files changed since
- Requirements Doc Reviewed As Context: `requirements-doc.md` (`AC-001` to `AC-016`, `DEC-013`, `DEC-014`)
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`, `SR-012`, `SR-013`
- Design Spec Reviewed As Context: `design-spec.md`, `AgyAgentRunBackend` and the walk rows on Stop and ending the agent
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md` (`FU-018` to `FU-020`)
- Architecture Review Revision Record Reviewed As Context: `ARCH-REV-009`
- Implementation Revision Record Reviewed As Context: `IR-005` to `IR-007`
- Original Code Review Report: `code-review-report.md`
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-010`
- Coverage Investigation: `api-e2e-coverage-investigation.md`
- Execution Coverage Report: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed As Context: `API-REV-005`
- Delivery Revision Record Reviewed As Context (delivery re-entry only): `N/A`
- API/E2E Result: `Pass`
- Final Validation Confidence: 94%
- Prior unresolved test-review findings rechecked: `TR-001`, `TR-002`, `TR-003`, all resolved. `CR-004` was resolved in round 1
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
| `S/e2e/runtime/antigravity-runtime/agy-stop-waiting-messages.e2e.test.ts` | Added | UC-009, 010; AC-016 | Stop with waiting messages | Round 2: no error at Terminate (`TR-001`) |
| `S/fixtures/agy-failure-cli.mjs` | Updated | AC-016 | Signed-out start and slow exit on demand | |
| `agy-runtime-stop-recovery-live.e2e.test.ts`, `run-status-service.test.ts`, `cross-scope-agent-mentions-live-probe.mjs` | Updated | - | Texts of `CR-004` only | |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | One file per runtime; each header lists its cases with their criteria |
| Assertions prove approved requirements instead of incidental implementation details | Pass | They measure when the message reached the model, turns, processes and output. The two gaps of round 1 are closed: `E4-STOP-TERM` checks that no error is sent, and `SDD-20` checks the outcome `DEC-013` approved. Each fails when its behavior is taken away (`R5-E4-STOP.log`, `R5-SDD-CTL.log`) |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | Pass | Uses the live harness, `liveServer`, the collaboration harness and the scripted CLI. The small job script and process lookup are repeated in three runtime files; acceptable |
| Test isolation and determinism are appropriate for the exercised boundary | Pass | Own temp roots, tagged processes, cleanup in `afterEach`; waits on conditions, with fixed waits only to prove that nothing follows |
| Large files remain coherent and navigable | Pass | |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | Pass | Rewritten cases state the new rule. Gates follow `TESTING.md`. The live recovery suite is red on the base: `FU-018` |
| Added, updated, and removed coverage agrees with the coverage investigation and execution evidence | Pass | All paths listed; new suite 4 of 4, and 0 of 4 on the sources before the fix. Inside the groups picked, except `SDD-20` and the header line, which round 1 asked for; `check:test-catalog` OK (`R5-GUARD.log`) |
| Each test passes the reality check and enters through its scenario's real trigger | Pass | WebSocket, `send_message_to`, the message box. `BAM-09` builds the platform's own notice but posts it through a stand-in for the target lookup; the part under test, a notice reaching a busy run, is real |

The looser live checks are justified, not weakened: Grok 2 hands both messages over in one request, so `AC-022` now proves
their arrival and order in the turn instead of one reply each. The live Codex model is the one `TESTING.md` names.

## Findings

No open finding.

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
- Changed durable test paths reviewed: all in the table above; the three of round 2 from their diff
- Unresolved finding IDs: None
- Recommended Recipient: `/delivery_engineer`
- Notes: I reran none of the suites; the recorded results and their controls answer the round 1 findings. `Large` / `High` unchanged.
