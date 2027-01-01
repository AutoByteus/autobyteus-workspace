# Code Review Report — autobyteus-1070

Paths: `S/` = `autobyteus-server-ts/src/`, `C/` = `autobyteus-ts/src/agent/`, `T/` = this ticket folder.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Reviewed: `T/requirements-doc.md` (SR-002, Approved), `T/investigation-notes.md`, `T/solution-revision-record.md`, `T/design-spec.md` (SR-002), `T/design-review-report.md` and `T/architecture-review-revision-record.md` (ARCH-REV-002, Pass), `T/implementation-handoff.md`, `T/implementation-revision-record.md` (IR-001, IR-002)
- Supplemental Task Artifacts: `T/probes/`, `T/evidence/`
- Code Review Revision Record: `T/code-review-revision-record.md`; current entry `CRR-002`
- Current Review Round: `2`. Review Scope: `Targeted Delta Review`. Trigger: IR-002, the fix for CR-001
- Review Scope Evidence: `bcc057f7e8..ca48918b17` changes one source file, `SkillUpdateNoticeService`, its two integration suites, and ticket documents. No interface, spine or data shape changed
- Prior Review Round Reviewed: `1` (CRR-001, Fail). API/E2E and delivery inputs, failing cases: `N/A`
- Latest Authoritative Round: `2`

## Routing Classification Review

- Task size `Medium`, architectural risk `High`, route `Implementation Review`; independent review required: `Yes`.
- Correction required: none. The change touches the input path of every runtime and the message contract between two packages.

## Review Scope

- Round 2: `bcc057f7e8..ca48918b17`, the whole skill notice service and the two changed suites. Everything else is carried from CRR-001.
- Round 1: `c73c82f468..613a8f5c8b`; 21 production files in both packages, the changed tests and fixtures, 8 documents. Also read: every notice source, the collaboration presentation adapter, the Org container, the hand-over reader, the turn failure records, the external recorder.
- Excluded: untracked generated `dist/` folders.
- Base: `origin/personal` fetched again before deciding; still `c73c82f468`.

## Use Cases And Behavior Basis

- Approved requirements understood; design paths verified in the code; ARCH-REV-002 confirmed.
- Behavior-basis status: `Confirmed`. New behavior or ambiguity: none.

| UC ID | Status | Implementation Path And Evidence |
| --- | --- | --- |
| UC-001 | Confirmed | `agent-run.ts:403-408` → `AgentRunPlatformNotices.takePrefaces` asks each source once, in order → `combinePrefaces` → one `dispatchUserInput` |
| UC-002 | Confirmed | `restart-notice.ts:76` uses `present_as_notice`; `canCarryPreface` lets it carry others. The claimed reminder is not `pending`, so it gives no second copy |
| UC-003 | Confirmed | The five posters use the one form. `claimNotice` (`skill-update-notice-service.ts:243-268`) takes the waiting names before its first read, so the busy post and the preface never hold the same change |
| UC-004 | Confirmed | `dispatch.kind` reaches each source; `waitForTurnStart` still holds the tool notice |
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

None open. CR-001 (High, category 1) is resolved; see CRR-002 in `code-review-revision-record.md`.

## Follow-ups

- Follow-ups this review added: None

## Classification

- `N/A`, the review passes.

## Recommended Recipient

- `/api_e2e_engineer`; `/implementation_engineer` is informed.

## Residual Risks

- R-1: no real runtime has read a combined input yet. API/E2E covers it on a restored run's first message and on a real restart wake, and compares the rows live and reopened (AC-001, AC-003, AC-007).
- For delivery: the implementation commits carry the computer's own address as author, not the team identity.

## Latest Authoritative Result

- Review Decision: `Pass`
- Round 2, `CRR-002`. Overall 10; every category meets 9.2. No open `Low` findings.
