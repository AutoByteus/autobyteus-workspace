# Code Review Report — autobyteus-882

This report covers **part two**, agent runs on Grok 2.x. **Round 7: the one signed-in check failed (APIF-002), and its cause is `Unclear`.** The check can't tell whether the real service ignored the agent's instructions or only added words. No defect in the product code is shown. The source still has the `Pass` of round 6, and the real 1.x and 2.x runs without an account pass.

Earlier rounds: 1, the merged Switch change; 2 and 3, the full review of part two and its fix; 4, the cause of APIF-001 in the design; 5, the plan limits; 6, the turns Grok starts itself, `Pass`. The [revision record](code-review-revision-record.md) has all results.

## Review Round Meta

- Review Entry Point: `Implementation Review` (rounds 1 to 3, 5 and 6); `API/E2E Failure-Origin Review` (rounds 4 and 7)
- Requirements Doc Reviewed As Context: [requirements-doc.md](requirements-doc.md), SR-017
- Investigation Notes Reviewed As Context: [investigation-notes.md](investigation-notes.md), as cited by the design
- Solution Revision Record Reviewed As Context: [solution-revision-record.md](solution-revision-record.md)
- Design Spec Reviewed As Context: [design-spec.md](design-spec.md), SR-017
- Supplemental Task Artifacts Reviewed As Context: `evidence/grok-2-agent-runs/` (turn totals, stop, background command, session options); [follow-ups.md](follow-ups.md)
- Relevant Solution Revision IDs: SR-006 to SR-017
- Design Review Report Reviewed As Context: [design-review-report.md](design-review-report.md)
- Architecture Review Revision Record Reviewed As Context: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Relevant Architecture Review Revision IDs: ARCH-REV-001 to ARCH-REV-007
- Implementation Handoff Reviewed As Context: [implementation-handoff.md](implementation-handoff.md), IR-006
- Implementation Revision Record Reviewed As Context: [implementation-revision-record.md](implementation-revision-record.md)
- Relevant Implementation Revision IDs: IR-003 to IR-006
- Code Review Revision Record: [code-review-revision-record.md](code-review-revision-record.md)
- Current Code Review Revision ID: `CRR-007`
- Current Review Round: 7
- Review Scope: round 7, the origin of APIF-002 only. Round 6, a `Full Re-Audit` of the turns in an ACP session (UC-018, AC-022, DEC-018): every structural check and the whole scorecard. Round 5, a `Targeted Delta Review` of the plan limits only (REQ-014, UC-020, AC-025). Round 4, the origin of APIF-001 only. Round 3 was a `Targeted Delta Review` of CR-002 and CR-003; everything else is carried from the full review in CRR-002
- Review Scope Evidence (round >1): for round 6, `7e24ce3b11..a254021cdd` changes how a turn ends and takes messages, and adds to the profile's interface. Nothing in the source or tests changed after the last test run (`bb105d85a1`), except documents. The start of a run, usage records, limits and pages are unchanged and carried. For round 5, `d18d07e4b7..4dcbd1db93` changes one parser, one row in a document, two test files and one fixture with its README. No interface, data shape or import used elsewhere changed, and nothing in `autobyteus-server-ts` changed after `4dcbd1db93`. For round 3, `c4639074bf..3e825a0e91` changes 6 files outside the ticket: the launcher and session named in CR-002, the two comments of CR-003, one test file and its type baseline. No interface used by other modules, no data shape and no new import changed
- Trigger: API/E2E, API-REV-003, Fail; in round 6 Implementation Engineer, IR-006; in round 5 IR-005; in round 4 API/E2E, API-REV-002, Fail
- Prior Review Round Reviewed: CRR-006
- Latest Authoritative Round: 7; 6 for the source
- Coverage reports: [api-e2e-execution-coverage-report.md](api-e2e-execution-coverage-report.md), [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md)
- Failing case of round 7: APIF-002 (API-15c), "checks one signed-in Grok 2.x instruction and turn total", `grok-build-live-runtime.e2e.test.ts:180`. UC-013, AC-017, U-6. Command and masked results: [API-15c](evidence/grok-2-agent-runs/API-15c-signed.txt)
- Failing case of round 4: APIF-001 (API-12, cases 12e and 12f): "shows a turn started by Grok when a background command ends", Grok 2.x. UC-018, AC-022
- Command: the header of `grok-build-real-versions.e2e.test.ts` with `-t 'background command'`
- Failure evidence: [API-12](evidence/grok-2-agent-runs/API-12-versions.txt) and my own run, [review-self-started-2x](evidence/grok-2-agent-runs/review-self-started-2x.txt)
- Delivery Revision Record Reviewed: [delivery-revision-record.md](delivery-revision-record.md), DR-001 and DR-002, for the release hold

## Routing Classification Review

- Task size: `Medium`; architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. The change touches the start of every Grok run and the shared ACP layer

## Review Scope

- Changed implementation and behavior reviewed: `git diff d82f742a4e 947fc06afa -- . ':!tickets'` (91 files, +1167/−426), read in full in round 2; `c4639074bf..3e825a0e91` in round 3; `d18d07e4b7..4dcbd1db93` in round 5; `7e24ce3b11..a254021cdd` in round 6 (11 source files and documents, 8 test files)
- Files / areas reviewed: tool-list reads, session authority and dispatcher; ACP launcher, session and profiles; Grok profile, usage, launch, capability and limits; DeepSeek profile; usage record; web meter and settings; smoke script; documents; every changed test and fixture
- Explicit exclusions: the suite with real Grok (API/E2E), accounts and live data. The Switch code is unchanged since round 1
- Checks I ran: in round 7, the failed test, unchanged, seven times with real Grok 2.0.25 and a stand-in model, without an account ([result](evidence/grok-2-agent-runs/review-signed-turn-control.txt)). I used no signed-in session and no quota. In round 6, one probe of failing prompts with real Grok 1.0.116 and 2.0.25, the stand-in model and throwaway homes ([result](evidence/grok-2-agent-runs/review-failing-prompts.txt)); no tests, because IMP-55 to IMP-62 cover the change. In round 2, one temporary unit probe of an early end (CR-002), since removed. In round 3 none: IMP-44 and IMP-45 cover the fix. In round 5 none: IMP-48 to IMP-54 cover the change. In round 4, one temporary copy of the failing case with real Grok 2.0.25, the local model and a throwaway home, since removed. All results below are recorded ones that I read

## Use Cases And Behavior Basis

- Approved requirements basis understood: yes, UC-013 to UC-024, REQ-009 to REQ-017
- Design spec's use cases and production paths verified against the implementation: yes
- Design review report and round confirmed: ARCH-REV-007, Pass
- Behavior-basis status: `Confirmed`. AC-022 now also says that a message joins Grok's own turn (DEC-018)
- Changed or newly discovered behavior, if any: none
- Remaining material ambiguity, if any: none for this review. The form of the plan answer is known (SR-014); only the scale of `usedPercent` is open (U-3), with an owner and a stop before the tag

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence |
| --- | --- | --- | --- |
| UC-013, 014 | Confirmed | Launcher takes the read → spawn → open with `rules` → model, then effort → wait for the run's own `tools/list` → ready. No version check | |
| UC-015, 016 | Confirmed | The same steps for load and resume; instructions are sent again as session `_meta`. A reopen ends the old process first and takes a new read | |
| UC-017 | Confirmed | Not read: 15 s, then the new message. Grok ends at any step of the start: at once, "stopped unexpectedly". A start that we end ourselves keeps its own reason | |
| UC-018 | Confirmed | Queue message → one name per prompt (its last uuid) → a turn opens → the note comes with it (1.x) or after it (2.x) → its end is recognized → the turn ends. A message sent meanwhile goes to Grok at once; the turn ends when every message is answered and no prompt of Grok's own runs. Stop cancels each prompt of the turn | [How it was checked](#structural--design-checks) |
| UC-019 | Confirmed | Zero reports are ignored; `turn_completed` adds the total before the turn ends, unless this session already reported a call. Record, meter and settings show it without a call count | |
| UC-020 | Confirmed | `_x.ai/billing`, then `_x.ai/account/usage` on "method not found" only, over the same connection → `parseGrokAccountUsage` → one limit for the whole runtime → Settings and Model Routing. The plan answer is read since IR-005 | |
| UC-021 | Confirmed | Relay launch is unchanged apart from the removed model and effort arguments | |
| UC-022, 023 | Confirmed | DeepSeek Harness: no wait, no `_meta`, same option selection | |
| UC-024 | Confirmed for this stage | Baseline (API-08), smoke rows and fakes are in place. The rest of the real suite belongs to API/E2E | |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor | Coherent Goal | Supported Entry Surface | Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-013 to 016 | User | Grok user | Start or continue an agent | New agent, restore, changed tools | Normal | As above | The agent has its tools and instructions | REQ-009, REQ-011 | Supported Normal Scenario | Use |
| S-2 | UC-017 | System | Grok process | Grok ends while starting | Any agent start | Edge | Process ends → pending request or wait fails → start fails | Fails at once and says that Grok stopped | REQ-010, AC-021 | Supported Explicit Edge Scenario | Use |
| S-3 | UC-019 | User | Grok 2.x user | See the tokens of a run | Token Meter, Settings | Normal | `turn_completed` → usage record → page | Right totals, nothing counted twice | REQ-013; real 2.0.25 frames | Supported Normal Scenario | Use |
| S-5 | UC-018 | User, system | Grok user | Goes on working while Grok reacts to a finished command or works on a goal | Message box, Stop | Normal | As UC-018 above | The turn ends; the message is answered next; Stop stops all of it | AC-022, DEC-018; 28 recorded real cases | Supported Normal Scenario | Use |
| S-4 | UC-020 | User | Grok 2.x user with a plan | See what is left and when it resets | Settings, Model Routing | Normal | As UC-020 above | Right numbers; a used-up plan blocks Grok's models; never a guessed number | REQ-014, AC-025; signed-in read of 2.0.25 | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario | Independent Trigger | Forward Path / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | An early end outside the wait reports "ACP connection closed" | S-2 | Grok ends during its start | The user does not learn that Grok stopped | Probe, below | Promote | This ticket | CR-002, resolved |
| C-2 | Two comments still describe replaced behavior | Engineering contract: cleanup | | Misleads the next reader | Code | Promote | This ticket | CR-003, resolved |
| C-3 | `awaitToolListRead` gives another text if Grok is already gone when it starts | S-2 | As C-1 | Only between the last option answer and the next line of code | Code | Reject as its own finding | | CR-002's fix covers it |
| C-4 | A total that arrives after the turn would be lost | S-3 | Frame order | None: `turn_completed` comes before the prompt's answer | `turn-totals-2x`, `turn-totals-tool-2x`, `stop-2x`; API-12 counts 360 tokens once | Reject | | Not reachable |
| C-9 | On 2.x the end of a turn that Grok starts itself is not recognized, and its notice is dropped | UC-018 | A background command ends after the turn | The run stays "running"; the next message and Stop wait | API-12; `review-self-started-2x.txt` | Promote | This ticket | CR-004, resolved |
| C-5 | A reused read could be answered by an old Grok | S-1 | Reopen after a failed one | The old process has ended before the new read is taken; its 2.x service ends with it | `AcpSessionLauncher.end`; ARCH-REV-003 | Reject | | AC-021 still checks the service on real Grok |
| C-6 | The price step is chosen from a whole turn's input | S-3 | A long turn | The estimate can be too high | Code | Already recorded | Follow-up | FU-004 |
| C-7 | Settings could say "no usage" for a 2.x-only period | S-3 | Only 2.x used | None: the server's rule needs zero reports and zero tokens | `token-usage-analytics-aggregation-policy.ts:21` | Reject | | Correct |
| C-8 | A failed Grok suite could be overwritten by a later result in the smoke script | UC-024 | The suite fails | None: an error is only replaced by another error | `release_smoke.py`, `main()` | Reject | | Correct |
| C-10 | The plan's percentage could run to 1 instead of 100 | S-4 | A plan with some use | About 99% left would show for a used-up plan | Only 0 was seen; U-3 | Already recorded | This ticket | Owned by DEC-016: compared with the text of `grok usage` before the tag. The code follows the design |
| C-11 | At 99.5% used the page shows 0% left, but the models stay open | S-4 | A nearly used-up plan | Intended: the display rounds down, blocking uses the exact value | `agent_runtimes.md`; same rule for every runtime | Reject | | Correct |
| C-12 | The titles of the four monthly cases print their values in the wrong place | Engineering contract: a test's name says what it proves | | "monthly plan at 99.5% 0 used": a failing case is hard to read | IMP-48 | Promote | This ticket | CR-005, resolved |
| C-13 | If a failed prompt sent no end, the next message in the same turn would not be noticed, and Stop would miss it | S-5 | The model refuses one of two waiting messages | None: a failed prompt sends its end too, with the right name | My probe on both versions | Reject | | Not reachable |
| C-14 | Grok's reaction and the answer to a joined message could run together into one text | S-5 | A message joins | None: the token report at the end of each prompt closes the text | `acp-session-update-converter.ts`, `usage` | Reject | | Correct |
| C-15 | A turn of Grok's own that fails is shown as completed, without a reason | S-5 | The model refuses, or the plan is used up | The user sees the note and then nothing | My probe; the same code before this ticket | Promote | Follow-up | FU-008. The same on 1.x before this ticket |
| C-16 | The real service may not follow an agent's instructions on a signed-in 2.x | S-1 | A signed-in user starts an agent | An agent without its role | APIF-002 fits this, and also a reply with extra words | Hold for Evidence | This ticket | U-6 stays open. No score, no change to the code |
| C-17 | The signed-in check can't name the cause of its failure | Engineering contract: the check is the only proof of U-4 and U-6 | One turn was allowed | Five different replies fail at the same line; the checks behind it never ran | My control runs | Promote | This ticket | CR-006 |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | UC-018 follows the design on both versions; see round 6 below | None |
| Approved behavior-defining artifacts | 1 | Pass | The 15 s message matches the design; no new UI | None |
| Data contract followed | 2 | Pass | `grok_acp_turn`: `per_turn`, gross input, no call, no prompt size. Matches the real 2.x numbers | None |
| Persisted-data decision followed | 2 | Pass | No migration, as decided | None |
| Reusable owned structures | 2 | Pass | One effort rule (`grokBuildModelEfforts`) for the model list and the run | None |
| Shared-structure tightness | 2 | Pass | One predicate, `isUncountedCallsTurn`; a Claude total keeps its old meaning, with a test | None |
| Data-flow spine preserved | 3 | Pass | DS-001 and DS-002 as designed | None |
| Off-spine concern clarity | 3 | Pass | The read tracker only records; it decides nothing | None |
| Task design health assessment preserved | 4 | Pass | The readiness messages, their types and the waiter list are gone | None |
| Ownership boundaries | 4 | Pass | The tool server owns the read, the session the wait and its timer, the profile the limit. Grok's names and texts stay in the Grok profile; `AcpTurnPrompts` decides what a turn holds; the session sends and cancels | None |
| Existing capability reuse | 4 | Pass | Uses the existing option step and run-session authority | None |
| Repeated coordination ownership | 4 | Pass | One place waits, for new, restore and reopen. One rule ends turns of both kinds | None |
| No unjustified duplication | 4 | Pass | None found | None |
| Empty indirection | 4 | Pass | None found | None |
| Authoritative Boundary Rule | 4 | Pass | The launcher uses the run-scoped port, not the host's tracker | None |
| Dependency graph | 5 | Pass | IMP-36 and IMP-62: 0 new reciprocal pairs; the file group stays at 410 | None; see the note below |
| Visible dependencies | 5 | Pass | The tracker is passed in at the host | None |
| API boundary clarity | 6 | Pass | `nextToolListRead(runId)`; ordered limit methods | None |
| Separation of concerns | 7 | Pass | Each file keeps one owner | None |
| File placement | 7 | Pass | One new source file, beside the dispatcher | None |
| Layout judgment | 7 | Pass | Unchanged | None |
| Naming | 8 | Pass | `sessionMeta`, `toolListReadTimeoutMs`, `grok-build-usage.ts` say what they are | None |
| Patch-on-patch control | 9 | Pass | The old wait and the two old rules for a turn's end were replaced, not wrapped | None |
| Test scenarios and assertions | 11 | Pass | Early, late and missing reads, scope, reopen, mixed usage, Claude and DeepSeek controls. Early ends at each step and a deliberate stop, with a run that failed before the fix (IMP-44). Turns of Grok's own: see round 6 | None |
| Fixtures and structure | 11 | Pass | Both fakes read the real tool list; the 2.x turn is cut from a real one | None |
| No stale or compatibility tests | 11 | Pass | `FAKE_ACP_REPORT_MCP_READY` is gone from all code | None |
| Plan: tests outside picked groups | 11 | Pass | None found | None |
| Plan: added, moved or renamed tests | 11 | Pass | One new test file in round 2 and three in round 6, in the folders of their groups | None |
| Plan: catalog | 11 | Pass | IMP-35: 3,661 files, OK. `TESTING.md` and catalog text belong to API/E2E (AC-029) | None |
| API/E2E readiness | 11 | Pass | Safe to run: the suite refuses inherited `GROK_*` and `XAI_*` settings | None |

**IMP-36, the four new edges.** Accepted: launcher → session authority is a type, in the same direction as the factory. Grok profile → launch profile carries the one effort rule (AR-008). The other two come from renaming the usage file.

**IMP-62, two more edges.** Accepted: the session uses `AcpTurnPrompts`, which was taken out of it, and that class uses one type of the profile contract. Nothing points back.

**Open points of round 1.** P-1 (clean environment is checked), P-2 (before the fix, 1.0.116 passes and 2.0.25 fails) and P-3 (no build output in the commit) are done.

**Recorded checks read.** Round 2: 240 server, 56 web and 27 smoke-script tests passed. Round 3: 69 server tests in 6 files passed (IMP-45), 0 production type errors, test-type baseline 848 → 845 (IMP-46), catalog OK (IMP-47).

**Round 5, the plan limits.** All categories were checked again for this change:

| Design rule | Code | Test |
| --- | --- | --- |
| "Weekly" or "Monthly", one limit for the whole runtime | Any other period is unreadable | Both periods; `daily`; period missing |
| Remaining is 100 − used, rounded down | `wholeRemainingPercent`, the shared rule | 37.5 used → 62 left |
| Reset is in milliseconds | `new Date(resetsAtMs)`, not `toIsoTime`, which takes seconds; an impossible date is unreadable | Exact time with its milliseconds; text, infinite and too large values |
| Used up at 100 or more, also with pay-as-you-go | Decided on the exact value; `onDemand` isn't read | 99.5, 100 and 101 with pay-as-you-go on |
| An incomplete answer gives no number | `partialFailure` must be there and be `null` | `onDemandOnly` with a 0; each field missing |
| Plan name and spending are dropped | Only name, percent, time and scope are returned | Added to the existing privacy test |

- Recorded checks: 7 tests fail before the change (IMP-48) and 51 pass after it (IMP-49); 0 production type errors and unchanged baselines (IMP-51, IMP-52); catalog, licenses and file hygiene OK (IMP-53); no new reciprocal pair, and no new edge from this change (IMP-54).
- The fixture holds invented values. Its README says so.
- The Test Impact Plan names the two changed test files; nothing outside it was touched.
- `origin/personal` has moved on, but none of its changed files touch this parser, Grok, the service that reads the limits or `agent_runtimes.md`.

**Round 6, the turns Grok starts itself.**

| Design rule | Code | Test |
| --- | --- | --- |
| One name per prompt: the uuid it ends with, else the whole name | `grok-build-prompt-signals.ts`, `identity`. The session still compares for equality | All known kinds and an invented one; another end closes nothing |
| The note is shown once, in its turn, without instructions to the model | `noticeText`, `takeNotice`. A user's own message never becomes a note | Each kind of text; note before and after the hand-over; echo of a user message |
| A message joins Grok's own turn | Capability by the running turn → `joinTurn` → `session/prompt` | Two messages keep their order; goal goes on afterwards |
| It isn't lost when the turn ends or starts at that moment | `undeliveredRetryAsStart` on both ways; a second check directly before sending | Turn starts before and during the send (red in IMP-57b), turn ends before it |
| A turn ends when all messages are answered and no prompt of Grok's own runs | `AcpTurnPrompts.isOver`, for both kinds of turn | Answered early, refused, two messages, agent without such signals |
| Stop covers the whole turn | `session/cancel` again for each next prompt of the turn, not for the next turn | 0, 1 and 2 joined messages; 1.x hand-over is not cancelled |

- The three gaps the architecture review found in the prototype are closed, each with a test.
- Recorded checks: 284 server tests in 21 files pass (IMP-58), and 22 limits tests (IMP-56); 0 production type errors, baselines unchanged (IMP-59, IMP-60); catalog, licenses and file hygiene OK (IMP-61).
- The end-to-end suites still expect that a message waits. API/E2E changes them, as the handoff says. Nothing here has run against the real server yet.

## Source File Size And Structure Audit

No changed source file is over 500 non-empty lines, and no change is over 220 lines. The largest:

| Source File | After (non-empty) | Change | `>500` | `>220` Delta | SoC / Ownership | Placement | Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `tokenUsageMeterStore.ts` | 460 | +5/−4 | Pass | Pass | Pass | Pass | None | None |
| `TokenUsageMeterPanel.vue` | 457 | +4/−2 | Pass | Pass | Pass | Pass | None | None |
| `acp-agent-session.ts` | 435 | +69/−75 in round 6 | Pass | Pass | Pass | Pass | None | None |
| `agent-run-input-admission-state.ts` | 486 | comments only | Pass | Pass | Pass | Pass | None | None |
| `acp-agent-run-backend.ts` | 286 | +45/−17 in round 6 | Pass | Pass | Pass | Pass | None | None |
| `acp-turn-prompts.ts` (new) | 67 | +77/−0 | Pass | Pass | Pass | Pass | None | None |
| `agent-run-token-usage.ts` | 391 | +5/−0 | Pass | Pass | Pass | Pass | None | None |
| `release_smoke.py` | 353 | +65/−6 | Pass | Pass | Pass | Pass | None | None |
| `acp-session-launcher.ts` | 225 | +24/−20 | Pass | Pass | Pass | Pass | None | None |
| `grok-build-usage.ts` (new name) | 76 | +82/−0 | Pass | Pass | Pass | Pass | None | None |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | Both Grok lines use one path |
| No legacy old-behavior retention in changed scope | Pass | `_x.ai/billing` first is the approved 1.x method, not a leftover |
| Dead code removed in the touched files and modules | Pass | `grok-build-mcp-readiness.ts` and its types are deleted; in round 6 `ActivePrompt`, `PendingProviderPrompt`, `finishTurn` and the rule that a message waits, also in comments and documents (AR-011) |

Dead / Obsolete / Legacy Items Requiring Removal: None.

## Docs-Impact Verdict

- Docs impact: `Yes`, done for the server documents
- Why: start, usage and limits changed. `grok_build_runtime.md`, `agent_tools_mcp_server.md`, `token_usage.md`, `agent_runtimes.md`, `agent_execution.md` and `skill_update_notices.md` match the code
- Files or areas likely affected: `TESTING.md` and the catalog (API/E2E), `RELEASE.md` (Delivery)

## Additional Material Premise Validation

None beyond the gate above. The design's premises were checked in ARCH-REV-003 and ARCH-REV-007.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 10 | |
| 2 | `Data Contract And Data-Model Tightness` | 10 | |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | |
| 5 | `Dependency Graph And Direction` | 10 | |
| 6 | `API / Interface / Query / Command Clarity` | 10 | |
| 7 | `Separation Of Concerns And File Placement` | 10 | |
| 8 | `Naming Quality And Local Readability` | 10 | |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | |
| 10 | `Cleanup Completeness` | 10 | |
| 11 | `Tests And API/E2E Readiness` | 10 | |

Pass bar 9.2 in every category. Overall 10. All categories were scored again in round 6 for the changed turn path; category 1 rises because CR-004 is resolved, category 11 because CR-005 is.

## Findings

No finding lowers a score of the source: the test of CR-006 was written after the source review.

### APIF-002 — cause `Unclear`

- **What is known:** the signed-in turn completed, and its text was not exactly the marker. No content was kept, on purpose.
- **What I ruled out:** a broken test or a fault on our side in the normal case. With a stand-in model the same test passes completely, and the first model request holds the instructions once.
- **What stays open:** whether the real service gave the model the instructions. A sentence before or after the marker would fail in the same way, and models often write one before a tool call.
- **Not proven, not failed:** the tool call and the token total on that turn (U-4). Those checks stand behind the failed line.
- Not an earlier review gap: the source review could not see how the real service answers. U-6 was open from the start.

### CR-006 — `Medium`: the signed-in check can't say why it failed

- Protects: DEC-016, which uses this one turn to prove U-4 and U-6. Candidate C-17
- `grok-build-live-runtime.e2e.test.ts:178-191` compares all text of the turn with the marker. It stops there, so the tool and the tokens are not checked any more. A denied tool call looks the same as ignored instructions
- It also asks for more than U-6: the marker stands only in the instructions, so a reply that holds it already shows that they arrived
- Required action, before any further signed-in turn: check instructions, tool and tokens separately and report each one, also when another fails. Keep only facts without content: marker present, other text before or after it, tool names, denied calls, stop reason, total equal or not. Prove the new test with the stand-in cases of my control
- The result of API-15c stays a `Fail`. A new oracle doesn't turn it into a pass
- Classification and owner: `Local Fix`, API/E2E, after the Solution Designer's decision

### CR-001 — closed

The full real suite passes on 1.0.116 and 2.0.25, 41 of 41 (API-12i). CR-002 and CR-004 are confirmed there too.

### CR-004 (`High`) — resolved, also on real Grok

On Grok 2.x a turn that Grok started itself never ended, and its note was missing ([details in round 4](code-review-revision-record.md), [frames](evidence/grok-2-agent-runs/review-self-started-2x.txt)).

- **End:** the Grok profile now gives each prompt one name, the uuid that both its start and its end carry. The shared session still compares for equality.
- **Note:** it is taken from its own message and shown once, in the right turn.
- **A command that ends during the user's turn:** the next turn waits with its note, or, when a message is sent into the gap, the turn holds both.
- Two of the three decisions I asked for in round 4 went further than my finding: goals also start turns (AR-009), and a waiting message could be overtaken again and again (AR-010). Both are covered.
- Proven on real 1.x and 2.x: APIF-001 and the new cases (API-12i).

### CR-005 (`Low`) — resolved

The four titles now read "monthly plan with 99.5 percent used and pay-as-you-go enabled" (IMP-56).

### CR-002 (`High`) — resolved

Grok ending at `initialize`, `session/new` or the model and effort step now gives "… stopped unexpectedly", as the wait already did.

- The session keeps the failure it already built for the wait (`acp-agent-session.ts`, `fail`). The launcher's one error path uses it in place of the SDK's own text (`acp-session-launcher.ts`, the end of `open`). Restore and reopen use the same path.
- The order is safe: the SDK reports the closed connection before it rejects the pending request, so the failure is already known there.
- Grok's own answers keep their text: a lost session, a missing sign-in and a refused request.
- A start that we end ourselves now gives its own cancellation reason.
- Proof: the four new cases fail before the fix (IMP-44) and pass after it (IMP-45).

### CR-003 (`Low`) — resolved

The comment in `token-usage-run-record-state.ts` now describes uncounted turns correctly. The one in `github-skill-runtime-harness.ts` is gone.

## Follow-ups

- Follow-ups this review added: FU-008, a turn of Grok's own that fails is shown as completed. Not urgent

## Classification

- APIF-002: `Unclear`
- CR-006: `Local Fix`, API/E2E

## Recommended Recipient

`/solution_designer`: a failed signed-in check comes back to the Solution Designer (DEC-016), and the allowed turn is spent. The decision is how to get the missing proof:

1. **Read only the last reply of that one test session**, if the user agrees. It costs no quota and may answer U-6 at once.
2. **One more signed-in turn**, newly authorized, after CR-006 is fixed. It is the only way that also proves the tool call and U-4. I recommend this one; option 1 can come first.
3. **Leave the proof to the release check, before the tag.** Then a merge happens with U-6 unknown, and a real failure is found late.

If the instructions really don't arrive, the next step is a design change, not a fix in the code.

## Residual Risks

- If the real service doesn't pass on the instructions, every agent of a signed-in 2.x user runs without its role, and nothing in the app shows it.
- A later Grok could name the start and the end of a prompt without a common uuid. Then the turn would hang again; the real suite must fail when any turn stays open.
- A goal created by a signed-in model was never seen. Instructions and token numbers on a signed-in 2.x are not proven (U-4, U-6).
- The scale of the plan's `usedPercent` is not proven (U-3). A monthly plan, a used-up plan and a partial answer were never seen either.
- While a long goal runs and messages only join, a run gets no new tools. The design accepts that; Codex is the same.

## Latest Authoritative Result

- Review Decision: `Fail`, cause `Unclear` (APIF-002). The source keeps its `Pass` of CRR-006
- Review Entry Point: `API/E2E Failure-Origin Review`, round 7
- Supported Product Scenario Gate: `Pass` (S-1)
- Material-Premise Gate: `Unclear`: that a signed-in 2.x gives the model the agent's instructions (U-6)
- Score: unchanged from round 6, overall `10`
- Failure Origin: `Unclear`; the check can't separate the possible causes (CR-006)
- Recommended Recipient: `/solution_designer`
- Notes: no merge. The hold on every release from `personal` (SR-012) stays. No further signed-in turn and no look into the session without a new decision
