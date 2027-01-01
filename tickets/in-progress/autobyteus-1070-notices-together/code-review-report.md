# Code Review Report — autobyteus-1070

Paths: `S/` = `autobyteus-server-ts/src/`, `C/` = `autobyteus-ts/src/agent/`, `T/` = this ticket folder.

Round 3 is a failure-origin review. The sections from "Review Scope" to "Review Scorecard" are the source review of rounds 1 and 2; round 3 changed only the rows it names.

## Review Round Meta

- Review Entry Point: `API/E2E Failure-Origin Review`
- Current entry `CRR-003`, round `3`; prior round reviewed: `2` (CRR-002, Pass). Review Scope: `N/A` (failure origin)
- Trigger: `/api_e2e_engineer`, API-REV-001, `Fail` (82.1%), at `89c9f6a561`
- Reviewed: `T/api-e2e-coverage-investigation.md`, `T/api-e2e-execution-coverage-report.md`, `T/api-e2e-revision-record.md`, `T/requirements-doc.md` (SR-002), `T/evidence/API-04.txt`, `API-07.txt`, `API-08.txt` and their scripts
- Failing cases: API-04 (AC-005) and API-08 (AC-007). Commands: in the headers of the two evidence files
- Evidence of this round: `T/evidence/code-review-002/results.txt` and the probe next to it
- Latest Authoritative Round: `3`

## Failure Origin

### Reality check

| Case | Who does the whole sequence, and why | Coincidences | Held or scripted | Result |
| --- | --- | --- | --- | --- |
| API-04 | A person gives a working agent a tool and a skill with one save, so that it can use them in the work at hand, and then asks for the next thing | 0 | The model answers after about 5 s, as real ones do. No product event delayed | Holds |
| API-08 | A person adds two details while the agent works, and later opens the conversation again. UC-006 names it | 0 | The first answer waits about 1 s, until both messages are there. Then one real tool call | Holds |

### API-04, AC-005: the criterion is wrong about DeepSeek

- **Origin: requirement gap.** AC-005 puts DeepSeek with the runtimes that take a message into a running turn. It takes none. Only Grok's profile has `runningTurnMessages`, so `acceptsJoin` (`acp-agent-session.ts:116`) is false in every DeepSeek turn an input started. The product documents say the same, and said it on the base: "DeepSeek Harness has only input turns and takes none" (`docs/modules/agent_execution.md:631`, table row 653). Commit `58402826c1` put the name into the criterion when it corrected the list of ACP runtimes.
- **The code meets REQ-001 and UC-004.** An input carries what may go with it. DeepSeek read both notices together at its next turn start: in API-04 in turn `0180dc09`, in API-07 with the person's message. No notice was lost or told twice on any of the six runtimes. Making DeepSeek take messages into a running turn would be new behavior and is not proposed.
- Two more sentences of AC-005 need the same look:
  - **Antigravity**, "the message starts the next turn with both", holds when both notices still wait at that turn start (API-07). After a save during work they do not wait: each service posts its own notice at once (`deliverIfBusy`), and Antigravity runs them as two turns of their own, before the person's message. They are two inputs already sent, not two waiting notices, so REQ-001 and REQ-002 are met. The agent has both before the person's next message.
  - **Grok Build 1** takes a message only during a turn Grok started itself (`agent_execution.md:629`), so "Grok" in the criterion means version 2 or later.
- **Asked of the Solution Designer:** correct AC-005 by what a runtime can do. A runtime that takes a message into a running turn (Claude, native, Codex, Grok 2 or later) carries what may go there. One that does not (DeepSeek, Antigravity, Grok 1) carries what still waits at the next turn start. And say whether two turns on Antigravity after one save are as intended.

### API-08, AC-007: an older defect of the native event order

- **Origin: a problem from before this change.** The probe uses no notice at all. With a tool that ends at once, the open conversation has the two messages before the tool and the stored one after it, 10 of 10 on this branch and 10 of 10 on the base `c73c82f468`. With a command of half a second both orders are equal, 3 of 3 on each.
- **Cause.** The turn takes the waiting messages at its next request and records them there, after the tool. `AgentRun` then publishes their rows directly (`settleInputDispatch`, `agent-run.ts:435-437`), while the tool's events still wait in the native event stream. In the probe the tool was recorded at 377 ms, the message at 421 ms; the message's row went out at 449 ms and the tool's at 464 ms. So the open conversation is wrong and the reopened one is right. The change does not touch the append path, the event stream or the native loop.
- **Scope: follow-up FU-001.** AC-007 and REQ-004 state the order of the input's row and its notice rows, and these are the same live and reopened in API-05, 06 and 08. The tool row is in neither. AC-007 is therefore met.
- One sentence can be read more widely: "live order equals reopened order on every runtime" (UC-006, desired behavior). If the Solution Designer means every row of the conversation, FU-001 blocks AC-007 and becomes a prerequisite, because the event order belongs to other functionality. I read it as the rows UC-006 names.

### Should the earlier review have caught it?

- **AC-005: yes.** My UC-004 row confirmed the code's rule and did not compare the criterion's list of runtimes with `acceptsJoin` and the documented table. My pass message even repeated the sentence. The evidence was there: `acp-agent-session.ts:116`, `agent_execution.md:631`.
- **AC-007: no.** It lies in unchanged code, does not touch the notice rows, and depends on a few milliseconds.

## Routing Classification Review

- Task size `Medium`, architectural risk `High`, route `API/E2E Failure-Origin Review`; the source review of rounds 1 and 2 was required and is done.
- Correction required: none. The change touches the input path of every runtime and the message contract between two packages.

## Review Scope

- Round 2: `bcc057f7e8..ca48918b17`, the whole skill notice service and the two changed suites. Everything else is carried from CRR-001.
- Round 1: `c73c82f468..613a8f5c8b`; 21 production files in both packages, the changed tests and fixtures, 8 documents. Also read: every notice source, the collaboration presentation adapter, the Org container, the hand-over reader, the turn failure records, the external recorder.
- Excluded: untracked generated `dist/` folders.
- Base: `origin/personal` fetched again before deciding; still `c73c82f468`.

## Use Cases And Behavior Basis

- Approved requirements understood; design paths verified in the code; ARCH-REV-002 confirmed.
- Behavior-basis status: `Confirmed`, except AC-005 (round 3): its list of runtimes contradicts the product.

| UC ID | Status | Implementation Path And Evidence |
| --- | --- | --- |
| UC-001 | Confirmed | `agent-run.ts:403-408` → `AgentRunPlatformNotices.takePrefaces` asks each source once, in order → `combinePrefaces` → one `dispatchUserInput` |
| UC-002 | Confirmed | `restart-notice.ts:76` uses `present_as_notice`; `canCarryPreface` lets it carry others. The claimed reminder is not `pending`, so it gives no second copy |
| UC-003 | Confirmed | The five posters use the one form. `claimNotice` (`skill-update-notice-service.ts:243-268`) takes the waiting names before its first read, so the busy post and the preface never hold the same change |
| UC-004 | Code confirmed; AC-005 contradicted (round 3) | `dispatch.kind` reaches each source; `waitForTurnStart` still holds the tool notice. DeepSeek takes no message into a running turn; see Failure Origin |
| UC-005 | Confirmed | `settle` loops with a guard for each notice; the composite settles by id with the giving source; `dropPrefaces` on any undelivered outcome |
| UC-006 | Confirmed | `inputRowEvents` and native ingest both write the input, then each notice; the external recorder follows the published order |
| UC-007, UC-008 | Confirmed | An empty list returns the dispatch untouched; TOOL and already combined messages are refused |
| UC-009 | Confirmed | `isPrefaceOfInput` recognizes only the two writers that stored the notice first |

## Supported Product Scenario And Reachability Gate

| Scenario | UC | Kind | Actor, Goal, Entry | Shape | Path | Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SC-1 | UC-003 | User | A person edits an agent that is working, adds a tool and a skill, and saves once | Normal | One `AgentDefinitionChangeSignal` → tool service and skill service both run their pass → `deliverIfBusy` in each | UC-003 ("a skill or tool notice goes to a busy run"); the suite's own case "a single save that adds both a tool and a skill"; `platform-notice-sources.ts:47-58` | Supported Normal | Use |

### Candidate Finding And Mechanism Gate

| Candidate | Observation | Scenario | Reality Check | Path, Consequence | Evidence | Disposition | Scope | Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CA-1 (round 1, resolved) | The skill source gives its notice twice | SC-1 | One person, one save, because he wants the working agent to have both. No coincidence: the save itself starts both passes | See CR-001. The agent reads the same skill change twice and the conversation shows two equal rows | `T/evidence/code-review-001/results.txt`: 78 and 72 of 100 saves; 0 of 100 with the old rule | Promote | This ticket | CR-001 |
| CA-5 | A change that arrives while another one is computed, and that one turns out to need no notice, waits for the next input instead of an own post | UC-003 | Two separate edits of the same agent within the few milliseconds of one file read, the first without effect. Two coincidences | Nothing lost: the change stays pending and goes with the next input, as the service does for an idle run | `claimNotice`, null branch | Reject | – | None |
| CA-6 | A claim could stay "computing" forever | UC-005 | – | Every way out of `claimNotice` sets or clears the claim; where it returns because the run was released or the service closed, the state itself is dropped | `:258-268`, `untrack`, `close` | Reject | – | Works |
| CA-2 | A hand-over carried by a wake might stay pending after a restart | UC-002 | A switch, then a restart | `runtime-handover-reader.ts:16` accepts a notice with a `preface`, and both writers store it there | Code trace | Reject | – | Works |
| CA-3 | The `message_id` now on four posters might change admission or the pending list | UC-003 | – | Admission does not read it; the pending DTO already carries ids for the wake and the account change | `agent-run-input-entry.ts:43` | Reject | – | Works |
| CA-4 | Readers of trace order might break, because native now stores the notice after the input | UC-006 | – | Turn failure walk, hand-over reader and replay do not rely on notice first | Code trace | Reject | – | Works |

## Structural / Design Checks

| Check | Cat. | Result | Evidence |
| --- | --- | --- | --- |
| Runtime correctness of each use case's path | 1 | Pass | CR-001 resolved; the other paths carried from CRR-001 |
| Behavior-defining supplements | 1 | N/A | None |
| Data contract followed | 2 | Pass | `notices[]`, `original_content`, `present_as_notice` and `PlatformNotice` exactly as the contract table; one writer, `combinePrefaces` |
| Persisted-data decision followed | 2 | Pass | No migration; the replay rule is limited to the old writers |
| Reusable owned structures; tight shared shapes | 2 | Pass | One `combineNoticesWithInput` for joining and stripping; no nullable second meaning left |
| Spine preserved; off-spine concerns clear | 3 | Pass | DS-001, DS-002 and DS-003 run through the designed owners |
| Task design health preserved | 4 | Pass | D-3 done for all five writers |
| Ownership, reuse, coordination, duplication, empty indirection | 4 | Pass | The two copies of "take the changes, settle them" in the skill service are now one `claimNotice` and one `settle`. The handle's filter is gone; the adapter and the Org container each decide for their own stream |
| Authoritative Boundary Rule | 4 | Pass | `AgentRun` knows only the port |
| Dependency graph | 5 | Pass | IMP-19 and IMP-34: 0 new reciprocal pairs, no finding; the new edges are those of the design's Dependency Rules |
| Visible dependencies | 5 | Pass | No new lookup or late connection |
| Interface clarity | 6 | Pass | Port gives many, source gives at most one; the types say so |
| Separation of concerns, placement, layout | 7 | Pass | No file added or moved |
| Naming | 8 | Pass | Plural of the existing names |
| Patch-on-patch control | 9 | Pass | Old form replaced, not wrapped |
| Test scenarios and assertions | 11 | Pass | Fixed clock for native and external order; take and settle failures separate. New: a busy save held inside the skill read until the tool notice has entered the turn, an edit during the read (idle and busy), a failed read; all three failed before the fix (IMP-26) |
| Fixtures, stale tests | 11 | Pass | Port doubles updated; the notice-only cases are gone |
| Test plan: changed tests inside the picked groups | 11 | Pass | `None` outside |
| Test plan: added, moved or renamed files | 11 | N/A | None |
| Test plan: catalog entry and check | 11 | Pass | `running-agent-updates` text updated; IMP-22, IMP-33 |
| Test plan: Group Evaluation | 11 | Pass | 12 touched groups answered; file counts unchanged and the answers fit the files |
| API/E2E readiness | 11 | Pass | IMP-28: 90 passed; IMP-29: my probe, 200 of 200 saves with one tool and one skill notice |

## Source File Size And Structure Audit

Non-blank lines, base → now. All files: `>500` Pass, `>220` delta Pass, SoC and placement Pass, no action.

| Source File | Lines | Delta |
| --- | --- | --- |
| `S/agent-execution/domain/agent-run.ts` | 498 → 499 | +15/−14 |
| `S/compositions/build-studio-server.ts` | 500 → 499 | +1/−2 |
| `S/agent-collaboration/execution/backends/configured-agent-execution-handle.ts` | 500 → 498 | +2/−4 |
| `S/standalone-application-host/start-standalone-application-host.ts` | 436 → 435 | +1/−2 |
| `S/tool-list-updates/services/tool-list-update-service.ts` | 365 → 365 | +4/−4 |
| `S/model-routing/services/model-router.ts` | 346 → 347 | +3/−2 |
| `S/skill-update-notices/services/skill-update-notice-service.ts` | 344 → 350 | 114 changed lines |
| `S/run-history/projection/transformers/raw-trace-to-historical-replay-events.ts` | 298 → 295 | +7/−9 |
| `S/background-task-notices/services/background-task-notice-service.ts` | 194 → 194 | +4/−4 |
| The 12 other files | each below 105 | at most +36/−51 |

`agent-run.ts` has one line left before the limit; IR-002 does not touch it.

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms | Pass | One tag shape. The replay rule reads stored conversations, as approved |
| No old behavior kept | Pass | No reader or writer of `original_content: null`, and no first-only path |
| Dead code removed in touched files | Pass | Searched both packages for the removed names |

Dead, obsolete or legacy items: none.

## Docs-Impact Verdict

- Docs impact: `Yes`, done in the change; the changed text matches the code. IR-002 needs no new text: the delivery section of `skill_update_notices.md` still holds.

## Additional Material Premise Validation

`None` beyond SC-1. Upstream premises unchanged, except that the design walk's `Pass` for UC-003 ("own source is in flight, others asked") does not cover a second source that is still working out its own notice. The design's rule is right (a source gives at most one notice per input and repeats nothing), so this is a bounded implementation fix, not a design change.

## Review Scorecard

| # | Category | Score | Open findings |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 | – |
| 2 | Data Contract And Data-Model Tightness | 10 | – |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | – |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | – |
| 5 | Dependency Graph And Direction | 10 | – |
| 6 | API / Interface / Query / Command Clarity | 10 | – |
| 7 | Separation Of Concerns And File Placement | 10 | – |
| 8 | Naming Quality And Local Readability | 10 | – |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | – |
| 10 | Cleanup Completeness | 10 | – |
| 11 | Tests And API/E2E Readiness | 10 | – |

Overall: 10. Categories 1, 4 and 11 scored again in round 2; the others carried from CRR-001.

## Findings

- **CR-002, `Requirement Gap`, AC-005 (UC-004).** The criterion expects DeepSeek to take the skill notice into a running turn. It cannot, and the change was never to add that. Evidence and question: Failure Origin above. No source change is asked for.

CR-001 stays resolved (CRR-002).

## Follow-ups

- FU-001 (not urgent): native, a message added during a short tool call shows above the tool until the conversation is reopened.

## Classification

- `Requirement Gap` (CR-002). API-08: unrelated problem from before the change, follow-up FU-001.

## Recommended Recipient

- `/solution_designer`. After the correction, API/E2E can judge API-04 and API-07 again from the evidence it has, if the new AC-005 asks for nothing those runs did not show, and records API-08 as out of scope with FU-001.

## Residual Risks

- R-1 is closed by API-05 and API-06: a real native server and the real app read a combined input on a restored run and on a restart wake. I read this evidence and did not run it again.
- For delivery: the implementation commits carry the computer's own address as author, not the team identity.

## Latest Authoritative Result

- Review Decision: API-REV-001 stays `Fail` until AC-005 is corrected. No implementation defect found.
- Round 3, `CRR-003`. The source review result of CRR-002 (`Pass`) stands; the scorecard was not scored again.
