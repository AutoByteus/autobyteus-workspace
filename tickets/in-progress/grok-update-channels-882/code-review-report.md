# Code Review Report — autobyteus-882

This report covers **part two**, agent runs on Grok 2.x. Round 2 was the full review (IR-003) and failed on CR-002. Round 3 rechecked the fix (IR-004) and passes. Round 1 covered part one, the merged Switch change. Round 4 is the failure-origin review of APIF-001, found by API/E2E on real Grok 2.0.25: the cause is in the design, so part two no longer passes. Round 5 reviews only the plan limits on 2.x (IR-005, SR-014): this change passes, and part two still waits for CR-004. The [revision record](code-review-revision-record.md) has all results.

## Review Round Meta

- Review Entry Point: `Implementation Review` (rounds 1 to 3 and 5); `API/E2E Failure-Origin Review` (round 4)
- Requirements Doc Reviewed As Context: [requirements-doc.md](requirements-doc.md), SR-010
- Investigation Notes Reviewed As Context: [investigation-notes.md](investigation-notes.md), as cited by the design
- Solution Revision Record Reviewed As Context: [solution-revision-record.md](solution-revision-record.md)
- Design Spec Reviewed As Context: [design-spec.md](design-spec.md), SR-014
- Supplemental Task Artifacts Reviewed As Context: `evidence/grok-2-agent-runs/` (turn totals, stop, background command, session options); [follow-ups.md](follow-ups.md)
- Relevant Solution Revision IDs: SR-006 to SR-014
- Design Review Report Reviewed As Context: [design-review-report.md](design-review-report.md)
- Architecture Review Revision Record Reviewed As Context: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Relevant Architecture Review Revision IDs: ARCH-REV-001 to ARCH-REV-004
- Implementation Handoff Reviewed As Context: [implementation-handoff.md](implementation-handoff.md), IR-005
- Implementation Revision Record Reviewed As Context: [implementation-revision-record.md](implementation-revision-record.md)
- Relevant Implementation Revision IDs: IR-003 to IR-005
- Code Review Revision Record: [code-review-revision-record.md](code-review-revision-record.md)
- Current Code Review Revision ID: `CRR-005`
- Current Review Round: 5
- Review Scope: round 5, a `Targeted Delta Review` of the plan limits only (REQ-014, UC-020, AC-025). Round 4, the origin of APIF-001 only. Round 3 was a `Targeted Delta Review` of CR-002 and CR-003; everything else is carried from the full review in CRR-002
- Review Scope Evidence (round >1): for round 5, `d18d07e4b7..4dcbd1db93` changes one parser, one row in a document, two test files and one fixture with its README. No interface, data shape or import used elsewhere changed, and nothing in `autobyteus-server-ts` changed after `4dcbd1db93`. For round 3, `c4639074bf..3e825a0e91` changes 6 files outside the ticket: the launcher and session named in CR-002, the two comments of CR-003, one test file and its type baseline. No interface used by other modules, no data shape and no new import changed
- Trigger: Implementation Engineer, IR-005; in round 4 API/E2E, API-REV-002, Fail
- Prior Review Round Reviewed: CRR-004
- Latest Authoritative Round: 5 for the plan limits; 4 for part two
- Coverage reports: [api-e2e-execution-coverage-report.md](api-e2e-execution-coverage-report.md), [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md)
- Failing case: APIF-001 (API-12, cases 12e and 12f): "shows a turn started by Grok when a background command ends", Grok 2.x. UC-018, AC-022
- Command: the header of `grok-build-real-versions.e2e.test.ts` with `-t 'background command'`
- Failure evidence: [API-12](evidence/grok-2-agent-runs/API-12-versions.txt) and my own run, [review-self-started-2x](evidence/grok-2-agent-runs/review-self-started-2x.txt)
- Delivery Revision Record Reviewed: [delivery-revision-record.md](delivery-revision-record.md), DR-001 and DR-002, for the release hold

## Routing Classification Review

- Task size: `Medium`; architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. The change touches the start of every Grok run and the shared ACP layer

## Review Scope

- Changed implementation and behavior reviewed: `git diff d82f742a4e 947fc06afa -- . ':!tickets'` (91 files, +1167/−426), read in full in round 2; `c4639074bf..3e825a0e91` in round 3; `d18d07e4b7..4dcbd1db93` in round 5
- Files / areas reviewed: tool-list reads, session authority and dispatcher; ACP launcher, session and profiles; Grok profile, usage, launch, capability and limits; DeepSeek profile; usage record; web meter and settings; smoke script; documents; every changed test and fixture
- Explicit exclusions: real Grok, accounts and live data. The Switch code is unchanged since round 1
- Checks I ran: in round 2, one temporary unit probe of an early end (CR-002), since removed. In round 3 none: IMP-44 and IMP-45 cover the fix. In round 5 none: IMP-48 to IMP-54 cover the change. In round 4, one temporary copy of the failing case with real Grok 2.0.25, the local model and a throwaway home, since removed. All results below are recorded ones that I read

## Use Cases And Behavior Basis

- Approved requirements basis understood: yes, UC-013 to UC-024, REQ-009 to REQ-017
- Design spec's use cases and production paths verified against the implementation: yes, except UC-018 on 2.x (CR-004)
- Design review report and round confirmed: ARCH-REV-003, Pass
- Behavior-basis status: `Confirmed`. The requirement for APIF-001 is clear (AC-022); the design's premise for it is wrong
- Changed or newly discovered behavior, if any: none
- Remaining material ambiguity, if any: none for this review. The form of the plan answer is known (SR-014); only the scale of `usedPercent` is open (U-3), with an owner and a stop before the tag

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence |
| --- | --- | --- | --- |
| UC-013, 014 | Confirmed | Launcher takes the read → spawn → open with `rules` → model, then effort → wait for the run's own `tools/list` → ready. No version check | |
| UC-015, 016 | Confirmed | The same steps for load and resume; instructions are sent again as session `_meta`. A reopen ends the old process first and takes a new read | |
| UC-017 | Confirmed | Not read: 15 s, then the new message. Grok ends at any step of the start: at once, "stopped unexpectedly". A start that we end ourselves keeps its own reason | |
| UC-018 | Wrong on 2.x for a turn that Grok starts itself | Its end is never recognized and its notice is missing. Tools, approvals, stop of a normal turn and compaction work (API-12) | [CR-004](#findings) |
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
| S-4 | UC-020 | User | Grok 2.x user with a plan | See what is left and when it resets | Settings, Model Routing | Normal | As UC-020 above | Right numbers; a used-up plan blocks Grok's models; never a guessed number | REQ-014, AC-025; signed-in read of 2.0.25 | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario | Independent Trigger | Forward Path / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | An early end outside the wait reports "ACP connection closed" | S-2 | Grok ends during its start | The user does not learn that Grok stopped | Probe, below | Promote | This ticket | CR-002, resolved |
| C-2 | Two comments still describe replaced behavior | Engineering contract: cleanup | | Misleads the next reader | Code | Promote | This ticket | CR-003, resolved |
| C-3 | `awaitToolListRead` gives another text if Grok is already gone when it starts | S-2 | As C-1 | Only between the last option answer and the next line of code | Code | Reject as its own finding | | CR-002's fix covers it |
| C-4 | A total that arrives after the turn would be lost | S-3 | Frame order | None: `turn_completed` comes before the prompt's answer | `turn-totals-2x`, `turn-totals-tool-2x`, `stop-2x`; API-12 counts 360 tokens once | Reject | | Not reachable |
| C-9 | On 2.x the end of a turn that Grok starts itself is not recognized, and its notice is dropped | UC-018 | A background command ends after the turn | The run stays "running"; the next message and Stop wait | API-12; `review-self-started-2x.txt` | Promote | This ticket | CR-004 |
| C-5 | A reused read could be answered by an old Grok | S-1 | Reopen after a failed one | The old process has ended before the new read is taken; its 2.x service ends with it | `AcpSessionLauncher.end`; ARCH-REV-003 | Reject | | AC-021 still checks the service on real Grok |
| C-6 | The price step is chosen from a whole turn's input | S-3 | A long turn | The estimate can be too high | Code | Already recorded | Follow-up | FU-004 |
| C-7 | Settings could say "no usage" for a 2.x-only period | S-3 | Only 2.x used | None: the server's rule needs zero reports and zero tokens | `token-usage-analytics-aggregation-policy.ts:21` | Reject | | Correct |
| C-8 | A failed Grok suite could be overwritten by a later result in the smoke script | UC-024 | The suite fails | None: an error is only replaced by another error | `release_smoke.py`, `main()` | Reject | | Correct |
| C-10 | The plan's percentage could run to 1 instead of 100 | S-4 | A plan with some use | About 99% left would show for a used-up plan | Only 0 was seen; U-3 | Already recorded | This ticket | Owned by DEC-016: compared with the text of `grok usage` before the tag. The code follows the design |
| C-11 | At 99.5% used the page shows 0% left, but the models stay open | S-4 | A nearly used-up plan | Intended: the display rounds down, blocking uses the exact value | `agent_runtimes.md`; same rule for every runtime | Reject | | Correct |
| C-12 | The titles of the four monthly cases print their values in the wrong place | Engineering contract: a test's name says what it proves | | "monthly plan at 99.5% 0 used": a failing case is hard to read | IMP-48 | Promote | This ticket | CR-005 |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Fail | UC-018 on 2.x: a turn that Grok starts itself never ends. UC-020 on 2.x is right (round 5) | CR-004 |
| Approved behavior-defining artifacts | 1 | Pass | The 15 s message matches the design; no new UI | None |
| Data contract followed | 2 | Pass | `grok_acp_turn`: `per_turn`, gross input, no call, no prompt size. Matches the real 2.x numbers | None |
| Persisted-data decision followed | 2 | Pass | No migration, as decided | None |
| Reusable owned structures | 2 | Pass | One effort rule (`grokBuildModelEfforts`) for the model list and the run | None |
| Shared-structure tightness | 2 | Pass | One predicate, `isUncountedCallsTurn`; a Claude total keeps its old meaning, with a test | None |
| Data-flow spine preserved | 3 | Pass | DS-001 and DS-002 as designed | None |
| Off-spine concern clarity | 3 | Pass | The read tracker only records; it decides nothing | None |
| Task design health assessment preserved | 4 | Pass | The readiness messages, their types and the waiter list are gone | None |
| Ownership boundaries | 4 | Pass | The tool server owns the read, the session the wait and its timer, the profile the limit | None |
| Existing capability reuse | 4 | Pass | Uses the existing option step and run-session authority | None |
| Repeated coordination ownership | 4 | Pass | One place waits, for new, restore and reopen | None |
| No unjustified duplication | 4 | Pass | None found | None |
| Empty indirection | 4 | Pass | None found | None |
| Authoritative Boundary Rule | 4 | Pass | The launcher uses the run-scoped port, not the host's tracker | None |
| Dependency graph | 5 | Pass | IMP-36: 0 new reciprocal pairs; the file group shrinks from 410 to 409 | None; see the note below |
| Visible dependencies | 5 | Pass | The tracker is passed in at the host | None |
| API boundary clarity | 6 | Pass | `nextToolListRead(runId)`; ordered limit methods | None |
| Separation of concerns | 7 | Pass | Each file keeps one owner | None |
| File placement | 7 | Pass | One new source file, beside the dispatcher | None |
| Layout judgment | 7 | Pass | Unchanged | None |
| Naming | 8 | Pass | `sessionMeta`, `toolListReadTimeoutMs`, `grok-build-usage.ts` say what they are | None |
| Patch-on-patch control | 9 | Pass | The old wait was replaced, not wrapped | None |
| Test scenarios and assertions | 11 | Pass | Early, late and missing reads, scope, reopen, mixed usage, Claude and DeepSeek controls. Early ends at each step and a deliberate stop, with a run that failed before the fix (IMP-44) | None |
| Fixtures and structure | 11 | Pass | Both fakes read the real tool list; the 2.x turn is cut from a real one | None |
| No stale or compatibility tests | 11 | Pass | `FAKE_ACP_REPORT_MCP_READY` is gone from all code | None |
| Plan: tests outside picked groups | 11 | Pass | None found | None |
| Plan: added, moved or renamed tests | 11 | Pass | One new test file, in the `grok-runtime` folder | None |
| Plan: catalog | 11 | Pass | IMP-35: 3,661 files, OK. `TESTING.md` and catalog text belong to API/E2E (AC-029) | None |
| API/E2E readiness | 11 | Pass | Safe to run: the suite refuses inherited `GROK_*` and `XAI_*` settings | None |

**IMP-36, the four new edges.** Accepted: launcher → session authority is a type, in the same direction as the factory. Grok profile → launch profile carries the one effort rule (AR-008). The other two come from renaming the usage file.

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

## Source File Size And Structure Audit

No changed source file is over 500 non-empty lines, and no change is over 220 lines. The largest:

| Source File | After (non-empty) | Change | `>500` | `>220` Delta | SoC / Ownership | Placement | Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `tokenUsageMeterStore.ts` | 460 | +5/−4 | Pass | Pass | Pass | Pass | None | None |
| `TokenUsageMeterPanel.vue` | 457 | +4/−2 | Pass | Pass | Pass | Pass | None | None |
| `acp-agent-session.ts` | 442 | +30/−39 | Pass | Pass | Pass | Pass | None | None |
| `agent-run-token-usage.ts` | 391 | +5/−0 | Pass | Pass | Pass | Pass | None | None |
| `release_smoke.py` | 353 | +65/−6 | Pass | Pass | Pass | Pass | None | None |
| `acp-session-launcher.ts` | 225 | +24/−20 | Pass | Pass | Pass | Pass | None | None |
| `grok-build-usage.ts` (new name) | 76 | +82/−0 | Pass | Pass | Pass | Pass | None | None |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | Both Grok lines use one path |
| No legacy old-behavior retention in changed scope | Pass | `_x.ai/billing` first is the approved 1.x method, not a leftover |
| Dead code removed in the touched files and modules | Pass | `grok-build-mcp-readiness.ts` and its types are deleted |

Dead / Obsolete / Legacy Items Requiring Removal: None.

## Docs-Impact Verdict

- Docs impact: `Yes`, done for the server documents
- Why: start, usage and limits changed. `grok_build_runtime.md`, `agent_tools_mcp_server.md`, `token_usage.md` and `agent_runtimes.md` match the code
- Files or areas likely affected: `TESTING.md` and the catalog (API/E2E), `RELEASE.md` (Delivery)

## Additional Material Premise Validation

None beyond the gate above. The design's premises were checked in ARCH-REV-003.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 7 | CR-004 |
| 2 | `Data Contract And Data-Model Tightness` | 10 | |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | |
| 5 | `Dependency Graph And Direction` | 10 | |
| 6 | `API / Interface / Query / Command Clarity` | 10 | |
| 7 | `Separation Of Concerns And File Placement` | 10 | |
| 8 | `Naming Quality And Local Readability` | 10 | |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | |
| 10 | `Cleanup Completeness` | 10 | |
| 11 | `Tests And API/E2E Readiness` | 9.5 | CR-005 |

Pass bar 9.2 in every category. Overall 9.7. The table is for part two as a whole. The plan limits alone (round 5) have 10 in every category except 11, which has 9.5 (CR-005): overall 10, rounded, and Pass.

## Findings

### CR-005 — `Low`, category 11: four test titles print their values in the wrong place

- Protects: the testing rule that a test's name says what it proves. Candidate C-12
- `usage-limit-parsers.test.ts`, the monthly cases: the title `monthly plan at %s%% used, …` prints "monthly plan at 99.5% 0 used, …" (IMP-48). The assertions are right
- Required action: let the title name the values, for example "monthly plan, 99.5 used, 0 left". It doesn't block; do it with the next change to this ticket's tests
- Classification and owner: `Local Fix`, Implementation Engineer

### CR-004 — `High`, category 1: on Grok 2.x a turn that Grok starts itself never ends

- Protects: UC-018, REQ-012, AC-022 ("the self-started turn [is] shown as on 1.x"). Candidate C-9, APIF-001
- **What the user sees:** a background command ends and Grok answers, but the run stays "running". The next message is accepted and waits. **Stop** doesn't end the turn, and ending the run hangs. The only way out in the code is the five-minute idle limit, which fails the run. The note "Background task … completed", shown on 1.x, is missing too
- **Cause of the missing end:** 2.x names this prompt differently at its start and at its end. The end is accepted only when both names are equal (`acp-agent-session.ts`, `onPromptCompleted`), and `grok-build-prompt-signals.ts` passes both on unchanged

  | | Start, `runningPromptId` | End, `prompt_id` |
  | --- | --- | --- |
  | 1.x | `task-completed-<task>` | the same |
  | 2.x | `remote-turn-<uuid>` | `task-completed-<tool call>#<the same uuid>` |

  It is the same when the user stops the turn: the end says `cancelled`, again with the second name. A user's own prompt has equal names on both versions
- **Cause of the missing note:** 1.x sends its text as `runningText` with the start. 2.x sends none there. The same text follows about 10 ms later as a `user_message_chunk`, marked `hideFromScrollback`, which the shared converter drops
- **The hanging Stop is a result, not a second defect:** it waits for the end that was not recognized
- **Origin:** the design. It left the prompt signals alone as "proven on 2.x" (`design-spec.md:54-55`), and the investigation says the turn is "announced as on 1.x" and that the extra user message frame is ignored (`investigation-notes.md:91`). Neither holds. The implementation did what the design says. The test is right
- **Not from this ticket's new code:** the signals work on 1.x and are unchanged; 2.x only became reachable now. It still belongs here, because AC-022 does
- Required action, for the design:
  1. Decide in the Grok signals how the two names are matched. The shared uuid is the only link seen. Keep the equality check in the shared session, so an unrelated end closes nothing
  2. Decide how the note reaches the turn. Its text now comes in a standard message after the turn has started, so the shared session or its profile needs a path for it. It must not turn every user message frame into a note
  3. Cover the order when the command ends while the user's turn still runs: the next turn is then held back until that turn has ended, and the note may arrive before it opens
- Tests needed: the two names matching, a different uuid not matching, a stopped turn, the note shown once, the next message running afterwards; a 2.x replay recording with the real names; the real pair again. Two commands that end close together have not been seen on 2.x
- Classification and owner: `Design Impact`, Solution Designer. The name match alone would be a small local fix; the note needs a new path in the shared ACP layer, which the approved design rules out

**Earlier review gap, mine.** `background-command-2x.txt` already showed the end's name with a `#`, the queue message without its content, and the reminder text in a user message frame. In round 2 I checked only the order of the frames and confirmed UC-018. I should have asked for the missing queue content, because the session compares the names. That the two names differ was not visible in the recorded files.

### CR-002 (`High`) — resolved

Grok ending at `initialize`, `session/new` or the model and effort step now gives "… stopped unexpectedly", as the wait already did.

- The session keeps the failure it already built for the wait (`acp-agent-session.ts`, `fail`). The launcher's one error path uses it in place of the SDK's own text (`acp-session-launcher.ts`, the end of `open`). Restore and reopen use the same path.
- The order is safe: the SDK reports the closed connection before it rejects the pending request, so the failure is already known there.
- Grok's own answers keep their text: a lost session, a missing sign-in and a refused request.
- A start that we end ourselves now gives its own cancellation reason.
- Proof: the four new cases fail before the fix (IMP-44) and pass after it (IMP-45).

### CR-003 (`Low`) — resolved

The comment in `token-usage-run-record-state.ts` now describes uncounted turns correctly. The one in `github-skill-runtime-harness.ts` is gone.

### CR-001 — starts are proven, stays open with part two

Agents now start on real 1.x and 2.x (API-12). CR-001 closes when the other part-two criteria pass too. It lowers no score.

## Follow-ups

- Follow-ups this review added: None

## Classification

- Plan limits (round 5): none, `Pass`
- Part two (CR-004): `Design Impact`

## Recommended Recipient

- Plan limits (round 5): `/api_e2e_engineer`, and `/implementation_engineer` for information
- CR-004 (round 4): `/solution_designer`, already sent. After the design change: architecture review, implementation, source review, then API/E2E.

## Residual Risks

- The full real 1.x and 2.x suite has not passed in one run yet; API/E2E repeats it after the fix.
- A signed-in 2.x was never seen taking instructions or reporting tokens (U-4, U-6).
- The scale of the plan's `usedPercent` is not proven, because the plan was unused when it was read (U-3). A monthly plan, a used-up plan and a partial answer were never seen either; their names come from the program.

## Latest Authoritative Result

- Review Decision for the plan limits (IR-005, round 5): `Pass`
- Review Decision for part two: still `Fail`, because of CR-004 (round 4)
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass` for the plan limits. `Fail` for CR-004: the design's premise that the prompt signals are proven on 2.x is wrong
- Score: overall `9.7`; category 1 `7` (CR-004), category 11 `9.5` (CR-005), all others `10`
- Failure Origin of CR-004: the design, with an earlier review gap
- Recommended Recipient: `/api_e2e_engineer` for the plan limits
- Notes: the hold on every release from `personal` (SR-012) stays. This review authorizes no merge, release or deployment
