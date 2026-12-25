# API/E2E Test Review Report

## Review Meta

- Review Round: 1
- Trigger: `API-REV-004` `Pass`; commits `8b759795cb`, `53ca4096da`, `fb3e8c34fd`, `09214c25d9`, `01f3dca144`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (`AC-001` to `AC-016`, `DEC-013`, `DEC-014`)
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`, `SR-012`, `SR-013`
- Design Spec Reviewed As Context: `design-spec.md`, `AgyAgentRunBackend` and the walk rows on Stop and ending the agent
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md` (`FU-018` to `FU-020`)
- Architecture Review Revision Record Reviewed As Context: `ARCH-REV-009`
- Implementation Revision Record Reviewed As Context: `IR-005`
- Original Code Review Report: `code-review-report.md`
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-007`
- Coverage Investigation: `api-e2e-coverage-investigation.md`
- Execution Coverage Report: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed As Context: `API-REV-004`
- Delivery Revision Record Reviewed As Context (delivery re-entry only): `N/A`
- API/E2E Result: `Pass`
- Final Validation Confidence: 94%
- Prior unresolved test-review findings rechecked: none. `CR-004` (source review, Low): resolved in `01f3dca144`, all three texts
- Project testing guideline(s) applied: `TESTING.md`, `TEST-CATALOG.md`. No conflict; no discrepancy found
- Supported Product Scenario Basis Confirmed: `Yes`

## Changed Durable Test Scope

`S/` is `autobyteus-server-ts/tests/`, `W/` is `autobyteus-web/tests/`.

| Durable Test Path | Change | Related Use Case / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `S/e2e/runtime/autobyteus-runtime/autobyteus-busy-agent-message.e2e.test.ts` | Added | UC-001 to 007, 009, 011, 013 | A message for a busy AutoByteus agent, real processes | `TR-003` |
| `S/e2e/runtime/claude-runtime/claude-busy-agent-message-loopback.e2e.test.ts` | Added | UC-001, 004 to 007, 009, 011, 013 | The same on the real Claude CLI | |
| `S/e2e/helpers/grok-busy-messages.ts`, called by `grok-build-real-versions.e2e.test.ts` | Added / Updated | UC-001, 004, 006, 008 to 013 | The same on both real Grok lines | |
| `S/support/grok-local-model.ts` | Updated | UC-008 | Several tool calls in one reply | |
| `S/helpers/outside-request-guard.ts` | Updated | - | Two scripted gates keep the guard on | |
| `S/e2e/helpers/grok-provider-turns.ts` | Updated | REQ-007 | Joined messages inside the running turn | |
| `S/e2e/runtime/grok-runtime/grok-build-live-runtime.e2e.test.ts` | Updated | REQ-007, AC-008 | Two joined messages, real model | |
| `S/e2e/runtime/teams/team-busy-member-mid-turn-delivery.e2e.test.ts` | Updated | UC-002, AC-002 | A teammate's message during a command, real models | |
| `S/e2e/runtime/autobyteus-runtime/autobyteus-native-long-turn-live-built-server.e2e.test.ts` | Updated | AC-008 | `LT90-E2E-002`, `004` on the new rule | |
| `W/e2e/composer/send-delivery-probe.mjs` | Updated | UC-009, 010, 016; AC-015, 016 | `SDD-18` to `20` | `TR-002` |
| `S/e2e/runtime/antigravity-runtime/agy-stop-waiting-messages.e2e.test.ts` | Added | UC-009, 010; AC-016 | Stop with waiting messages | `TR-001` |
| `S/fixtures/agy-failure-cli.mjs` | Updated | AC-016 | Signed-out start and slow exit on demand | |
| `agy-runtime-stop-recovery-live.e2e.test.ts`, `run-status-service.test.ts`, `cross-scope-agent-mentions-live-probe.mjs` | Updated | - | Texts of `CR-004` only | |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | One file per runtime; each header lists its cases with their criteria |
| Assertions prove approved requirements instead of incidental implementation details | **Fail** | They measure when the message reached the model, turns, processes and output. Two gaps: `E4-STOP-TERM` does not look at what the user is shown (`TR-001`); `SDD-20` still accepts outcomes `DEC-013` rejected (`TR-002`) |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | Pass | Uses the live harness, `liveServer`, the collaboration harness and the scripted CLI. The small job script and process lookup are repeated in three runtime files; acceptable |
| Test isolation and determinism are appropriate for the exercised boundary | Pass | Own temp roots, tagged processes, cleanup in `afterEach`; waits on conditions, with fixed waits only to prove that nothing follows |
| Large files remain coherent and navigable | Pass | |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | Pass | Rewritten cases state the new rule. Gates follow `TESTING.md`. The live recovery suite is red on the base: `FU-018` |
| Added, updated, and removed coverage agrees with the coverage investigation and execution evidence | Pass | All paths listed; new suite 4 of 4, and 0 of 4 on the sources before the fix. Inside the groups picked; `check:test-catalog` OK |
| Each test passes the reality check and enters through its scenario's real trigger | Pass | WebSocket, `send_message_to`, the message box. `BAM-09` builds the platform's own notice but posts it through a stand-in for the target lookup; the part under test, a notice reaching a busy run, is real |

The looser live checks are justified, not weakened: Grok 2 hands both messages over in one request, so `AC-022` now proves
their arrival and order in the turn instead of one reply each. The live Codex model is the one `TESTING.md` names.

## Findings

| Finding ID | Test Path / Scenario | Evidence | Required Action | Classification / Owner |
| --- | --- | --- | --- | --- |
| TR-001 (Medium) | `E4-STOP-TERM`, `J4-TERM`; UC-009, AC-016 (ending the agent) | See below | Production: a waiting message whose start is cancelled because the user ends or stops the agent ends as interrupted, with no error. A start that really fails keeps its error, the messages behind follow as now, and "no program left" stays true. Hold it with a unit test. API/E2E then adds "no `ERROR` frame" to `E4-STOP-TERM` and repeats `J4-TERM` | `Local Fix`, `implementation_engineer` |
| TR-002 (Low) | `W/e2e/composer/send-delivery-probe.mjs`, `SDD-20`; AC-016 | The case passes when each message is anywhere in the pane or back in the box, so a message still "Queued" and never sent passes too. Errors are recorded, not checked. It predates `DEC-013`, and `AC-016` names it as proof. The recorded run did show both answered (`IMP-42-SDD-20-after-stop.png`) | Assert the approved outcome: each message shown once and answered, in order; the run Idle; no error. Correct the header text | `Local Fix`, `api_e2e_engineer`, in its next round |
| TR-003 (Low) | `autobyteus-busy-agent-message.e2e.test.ts:11` | A literal `\n *` inside the header comment | Make it a line break | `Local Fix`, `api_e2e_engineer`, with `TR-002` |

### TR-001: ending the agent right after a Stop shows an internal error (`FU-019`, overruled)

- **What the user sees.** Stop with a message waiting, then "Terminate run" within about 2 s: a red box, "An Error Occurred:
  Provider rejected input after publishing a canonical turn start." (`R4-J4-TERM-1-ended.png`). He asked for the end and got it.
- **Reality check.** He pressed Stop, sees the agent about to go on, and ends it. No coincidence; the real program needs about
  2 s to reopen.
- **Cause.** Ending the agent waits for the reopening. The turn then starts and is interrupted before its text is written, and
  `AgyAgentRunBackend.startTurn` answers `forwarded: false`. The input state has seen that turn start, so it reports a protocol
  violation. My probe gives the same text (`evidence/review-agy-terminate-message.log`).
- **Why it is this ticket.** The refusal is the base's, but the base opened the program before the run existed, so only
  milliseconds lay between the turn's start and its text. The wait that lets a user reach it is this ticket's. `AC-016` names
  the sequence, and the design's walk says Claude and ACP do the same. ACP answers such a start as forwarded, so it shows no error.
- **My earlier miss.** In round 6 I rejected this path as `C-18`, "as designed". I checked programs and turns, not what the user is shown.

## Follow-ups

- Follow-ups this review added: None
- `FU-019`: not a follow-up; it is `TR-001`. Its row says so.
- `FU-020`: agreed, a follow-up. `AC-016` lets stopping a member end what waits, no release code changed, and the missing notice
  is that release path's own gap on every runtime that queues. It was not run on the base; the row says so.

## Latest Authoritative Result

- Result: `Fail`
- Changed durable test paths reviewed: all in the table above
- Unresolved finding IDs: `TR-001`, `TR-002`, `TR-003`
- Recommended Recipient: `/implementation_engineer` for `TR-001`; then source review, API/E2E (with `TR-002`, `TR-003`) and this review
- Notes: apart from the three findings the tests are sound, and every other result of `API-REV-004` stands. I reran none of the
  suites. `Large` / `High` unchanged.
