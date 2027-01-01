# Code Review Report — autobyteus-1070

Paths: `S/` = `autobyteus-server-ts/src/`, `C/` = `autobyteus-ts/src/agent/`, `T/` = this ticket folder.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Reviewed: `T/requirements-doc.md` (SR-002, Approved), `T/investigation-notes.md`, `T/solution-revision-record.md`, `T/design-spec.md` (SR-002), `T/design-review-report.md` and `T/architecture-review-revision-record.md` (ARCH-REV-002, Pass), `T/implementation-handoff.md`, `T/implementation-revision-record.md` (IR-001)
- Supplemental Task Artifacts: `T/probes/`, `T/evidence/`
- Code Review Revision Record: `T/code-review-revision-record.md`; current entry `CRR-001`
- Current Review Round: `1`. Review Scope: `Full Review`. Trigger: IR-001 implementation complete
- Prior round, API/E2E and delivery inputs, failing cases: `N/A`
- Latest Authoritative Round: `1`

## Routing Classification Review

- Task size `Medium`, architectural risk `High`, route `Implementation Review`; independent review required: `Yes`.
- Correction required: none. The change touches the input path of every runtime and the message contract between two packages.

## Review Scope

- Reviewed: `c73c82f468..613a8f5c8b`; 21 production files in both packages, the changed tests and fixtures, 8 documents. Also read: every notice source, the collaboration presentation adapter, the Org container, the hand-over reader, the turn failure records, the external recorder.
- Excluded: untracked generated `dist/` folders.
- Base: `origin/personal` fetched again before deciding; still `c73c82f468`.

## Use Cases And Behavior Basis

- Approved requirements understood; design paths verified in the code; ARCH-REV-002 confirmed.
- Behavior-basis status: `Confirmed`. New behavior or ambiguity: none.

| UC ID | Status | Implementation Path And Evidence |
| --- | --- | --- |
| UC-001 | Confirmed | `agent-run.ts:403-408` → `AgentRunPlatformNotices.takePrefaces` asks each source once, in order → `combinePrefaces` → one `dispatchUserInput` |
| UC-002 | Confirmed | `restart-notice.ts:76` uses `present_as_notice`; `canCarryPreface` lets it carry others. The claimed reminder is not `pending`, so it gives no second copy |
| UC-003 | Confirmed; **code fails it, CR-001** | The five posters use the one form. The skill source can give its notice a second time |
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
| CA-1 | The skill source gives its notice twice | SC-1 | One person, one save, because he wants the working agent to have both. No coincidence: the save itself starts both passes | See CR-001. The agent reads the same skill change twice and the conversation shows two equal rows | `T/evidence/code-review-001/results.txt`: 78 and 72 of 100 saves; 0 of 100 with the old rule | Promote | This ticket | CR-001 |
| CA-2 | A hand-over carried by a wake might stay pending after a restart | UC-002 | A switch, then a restart | `runtime-handover-reader.ts:16` accepts a notice with a `preface`, and both writers store it there | Code trace | Reject | – | Works |
| CA-3 | The `message_id` now on four posters might change admission or the pending list | UC-003 | – | Admission does not read it; the pending DTO already carries ids for the wake and the account change | `agent-run-input-entry.ts:43` | Reject | – | Works |
| CA-4 | Readers of trace order might break, because native now stores the notice after the input | UC-006 | – | Turn failure walk, hand-over reader and replay do not rely on notice first | Code trace | Reject | – | Works |

## Structural / Design Checks

| Check | Cat. | Result | Evidence |
| --- | --- | --- | --- |
| Runtime correctness of each use case's path | 1 | **Fail** | CR-001 (UC-003). The other paths hold |
| Behavior-defining supplements | 1 | N/A | None |
| Data contract followed | 2 | Pass | `notices[]`, `original_content`, `present_as_notice` and `PlatformNotice` exactly as the contract table; one writer, `combinePrefaces` |
| Persisted-data decision followed | 2 | Pass | No migration; the replay rule is limited to the old writers |
| Reusable owned structures; tight shared shapes | 2 | Pass | One `combineNoticesWithInput` for joining and stripping; no nullable second meaning left |
| Spine preserved; off-spine concerns clear | 3 | Pass | DS-001, DS-002 and DS-003 run through the designed owners |
| Task design health preserved | 4 | Pass | D-3 done for all five writers |
| Ownership, reuse, coordination, duplication, empty indirection | 4 | Pass | The handle's filter is gone; the adapter and the Org container each decide for their own stream |
| Authoritative Boundary Rule | 4 | Pass | `AgentRun` knows only the port |
| Dependency graph | 5 | Pass | IMP-19: 0 new reciprocal pairs, no finding; the new edges are those of the design's Dependency Rules |
| Visible dependencies | 5 | Pass | No new lookup or late connection |
| Interface clarity | 6 | Pass | Port gives many, source gives at most one; the types say so |
| Separation of concerns, placement, layout | 7 | Pass | No file added or moved |
| Naming | 8 | Pass | Plural of the existing names |
| Patch-on-patch control | 9 | Pass | Old form replaced, not wrapped |
| Test scenarios and assertions | 11 | Pass | Fixed clock for native and external order; take and settle failures separate. The missing busy-run save is the regression test CR-001 asks for, not a second finding |
| Fixtures, stale tests | 11 | Pass | Port doubles updated; the notice-only cases are gone |
| Test plan: changed tests inside the picked groups | 11 | Pass | `None` outside |
| Test plan: added, moved or renamed files | 11 | N/A | None |
| Test plan: catalog entry and check | 11 | Pass | `running-agent-updates` text updated; IMP-22 |
| Test plan: Group Evaluation | 11 | Pass | 12 touched groups answered; file counts unchanged and the answers fit the files |
| API/E2E readiness | 11 | Pass | After CR-001 |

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
| `S/skill-update-notices/services/skill-update-notice-service.ts` | 344 → 345 | +5/−4 |
| `S/run-history/projection/transformers/raw-trace-to-historical-replay-events.ts` | 298 → 295 | +7/−9 |
| `S/background-task-notices/services/background-task-notice-service.ts` | 194 → 194 | +4/−4 |
| The 12 other files | each below 105 | at most +36/−51 |

`agent-run.ts` has one line left before the limit; the fix for CR-001 does not belong there.

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms | Pass | One tag shape. The replay rule reads stored conversations, as approved |
| No old behavior kept | Pass | No reader or writer of `original_content: null`, and no first-only path |
| Dead code removed in touched files | Pass | Searched both packages for the removed names |

Dead, obsolete or legacy items: none.

## Docs-Impact Verdict

- Docs impact: `Yes`, done in the change; the changed text matches the code. CR-001's fix needs no new text unless it changes when a busy run is told.

## Additional Material Premise Validation

`None` beyond SC-1. Upstream premises unchanged, except that the design walk's `Pass` for UC-003 ("own source is in flight, others asked") does not cover a second source that is still working out its own notice. The design's rule is right (a source gives at most one notice per input and repeats nothing), so this is a bounded implementation fix, not a design change.

## Review Scorecard

| # | Category | Score | Open findings |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 7 | CR-001 |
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

Overall: 9.7. Category 1 is below the bar of 9.2.

## Findings

### CR-001 — One save that adds a tool and a skill tells a working agent about the skill twice

- Severity: `High`, category 1. Protects UC-003, REQ-003 ("No notice is lost or told twice as new") and AC-004 ("adds nothing of its own a second time"). Candidate CA-1, scenario SC-1.
- Problem: `SkillUpdateNoticeService` has two places that turn waiting skill changes into a notice. Both read the changes, then await `computeNotice` (it hashes the skill's files), and only then set `state.inFlight`:
  - `deliverIfBusy` (`S/skill-update-notices/services/skill-update-notice-service.ts:257-272`) checks `inFlight` again after the wait, but not whether its changes were delivered in the meantime;
  - `takePreface` (`:115-131`) does not check again at all and overwrites `inFlight`.
- Path: the save starts both passes. The tool service posts its notice to the busy run. Since this change that input asks the other sources, so it calls `takePreface` while the skill service is still computing for its own post. Both produce the same notice. One rides on the tool notice, the other goes as its own message.
- New with this change: before it, a tool notice asked no source (`canCarryPreface`). The weak spot in the service is older, but this change puts it on a normal path.
- Evidence: `T/evidence/code-review-001/` (real tool and skill services, composite and `AgentRun`; fake runtime). Skill told twice in 78 of 100 saves, and in 72 of 100 when the runtime takes 30 ms to accept an append. With the old rule as control: 0 of 100.
- Required action: in `SkillUpdateNoticeService`, one waiting change becomes one notice, whichever of the two places gets there first, also when the first is already delivered when the second finishes computing. A second check of `inFlight` in `takePreface` alone does not cover that last case; claiming the changes before the await, in both places, would. Keep: a failed or undelivered notice waits again, and a change that arrives during the computation is not lost. Add the regression case for a busy run to the "single save" test (today it covers an idle run only).
- Proportionate: one file, one existing owner, no new mechanism elsewhere. The other sources need nothing: background tasks, tools, team changes and the reminder claim without an await in between, and the hand-over has only one place that takes it.
- Classification: `Local Fix`, implementation engineer.

## Follow-ups

- Follow-ups this review added: None

## Classification

- `Local Fix`, implementation-owned (CR-001).

## Recommended Recipient

- `/implementation_engineer`

## Residual Risks

- R-1 stays for API/E2E after the next review: a real runtime on a restored run's first message and on a real restart wake, and the same rows live and reopened.

## Latest Authoritative Result

- Review Decision: `Fail`
- Round 1, `CRR-001`. Overall 9.7; category 1 at 7.
- Notes: everything else reviewed holds and need not be redone; the next round can be a Targeted Delta Review.
