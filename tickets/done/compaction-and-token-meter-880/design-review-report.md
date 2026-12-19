# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (requirements baseline SR-004, Approved: SR-001, with REQ-001 changed by the user)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` (SR-005; user approval of the design `Not required`)
- Supplemental Task Artifacts Reviewed: `handoff.md`, `follow-ups.md`, `probes/README.md`. The two probe source files were not read and not run.
- Relevant Solution Revision IDs: SR-001 to SR-005
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-003`
- Current Review Round: 3
- Trigger: SR-004 (the user's change to REQ-001 and D-1) and SR-005 (after ARCH-REV-002), sent by `/solution_designer`
- Prior Review Round Reviewed: 2 (`ARCH-REV-002`, Fail)
- Latest Authoritative Round: 3
- Current-State Evidence Basis: source read at base `90da83f64f` (still no commits behind `origin/personal`); package commit `16a4ea661c`. Round 3 read the whole change from `89e1cf7dc4` and the native compaction path again: validator, gate, coordinator, executor, planner, size estimate, summary port and `LlmPhase`. `pnpm check:module-cycles` results are carried from ARCH-REV-001, because the base and the planned imports did not change. No test, typecheck, probe or app was run in any round; behavior statements below come from reading the code.

Code paths below are relative to the worktree root; `web/` means `autobyteus-web/`.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: four areas and about 45 files; a stored column, a required field in two strict stream contracts, and a changed rule for replacing an agent's history
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: use a valid compaction summary whatever its size, as long as the context gets smaller; say when the next attempt comes; log why a summary was invalid; the card and the Team total count every call once, show the compaction note in every window, and catch up after a reconnect
- Relevant existing behavior and evidence confirmed: yes, at the cited lines, for the gate, validator, coordinator, executor, summarizer, usage fold, Claude usage path, meter store, scope composable and stream services
- Scope guardrail confirmed: yes. Planning formulas, prompts, attempt counts, `no_recent`/`partial` limits and peer runs stay outside
- Approved change, preserved behavior, and outside scope understood: yes
- Every prospective blocking `Design Impact` finding is traceable: `N/A`, no open finding
- Remaining material ambiguity: none in the requirements
- Use cases missing from the design: none
- Statements about existing code the design relies on: hold, the one added in SR-004 (`partial` already uses the smaller-than-before rule) included

| UC ID | UC Status | Design Alignment With Approved Intent | Trigger / Contract And Current-State Evidence | Spines; Target Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | `Pass` | `Pass` | `Pass` (DS-001) | `Confirmed` | - |
| UC-002 | Changed | `Pass` | `Pass` | `Pass` (DS-002) | `Confirmed` | - |
| UC-003 | Passing through | `Pass` | `Pass` | `Pass` (DS-002) | `Confirmed` | - |
| UC-004 | Changed | `Pass` | `Pass` | `Pass` (DS-003) | `Confirmed` | - |
| UC-005 | Passing through | `Pass` | `Pass` | `Pass` (DS-003) | `Confirmed` | - |
| UC-006 | Changed | `Pass` | `Pass` | `Pass` (DS-004) | `Confirmed` | - |
| UC-007 | Changed | `Pass` | `Pass` | `Pass` (DS-005) | `Confirmed` | - |
| UC-008 | Changed | `Pass` | `Pass` | `Pass` (DS-006) | `Confirmed` | - |

AC-009 now names every kind of card and the read states. That spells out REQ-007 and adds no behavior. REQ-001 changed by the user's own decision (DEC-001, quoted in the requirements doc); D-1, UC-001, AC-001 and the tradeoffs follow it.

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose Clear? | Linked? | Complete? | Consistent? | Status Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `probes/README.md` | `Pass` | `Pass` | `Pass` | `Pass` | `Pass` | None |
| `follow-ups.md` (F-001) | `Pass` | `Pass` | `Pass` | `Pass` | `Pass` | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | `Pass` | Design spec, health assessment | None |
| Root-cause classification is explicit and evidence-backed | `Pass` | The validator used the planning goal as a limit; one `seenUsageKeys` filters two projections | None |
| Refactor decision is explicit | `Pass` | D-1 to D-6 | None |
| Refactor decision is supported by the design sections | `Pass` | Overlap check and removal plan | None |

## Data Contract Verdict

| Record / Message | Fields Have Meaning, Writer, Reader? | Identities And Lifecycle Explicit? | Flows Walked With Examples? | Checked Against Existing Data? | Layers Above Follow It? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Usage record, `compacted_since_latest_prompt` | `Pass` | `Pass` | `Pass` | `Pass` | `Pass` | `Pass` |
| Run summary (two contracts, GraphQL) | `Pass` | `Pass` | `Pass` | `Pass` | `Pass` | `Pass` |
| Observation `compaction_completed` | `Pass` | `Pass` | `Pass` | `Pass` | `Pass` | `Pass` |

D-5, checked against the code:

- The digest check runs before the new branch, so a repeated event changes nothing.
- `applyTokenUsageContribution` merges runtime, model and quality identities. The separate set function is therefore right.
- The zero contribution gives `meter_delta_total_tokens = 0`, so the page's "adds nothing" condition holds for both a changed and a suppressed result. Analytics is not written.
- Server projectors pass the summary as one typed object. They need no change, and the inventory is right to leave them out.
- A required field fits `DESIGN.md` rule 9 (app and server versions match).

## Persisted-Data Transition Verdict

| Stored Subject | Approved Decision | Evidence Sufficient? | Choice Proportionate? | Migration Safety Complete? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `token_usage_run_records` | `Migration Required`, one added column | `Pass` | `Pass` | `Pass` | `Pass` | No stored data can supply the fact, and false is right for old rows. Follows precedent `20261009120000_token_meter_context_readings`, with its test |

## Spine Inventory Verdict

| Spine | Scope | Readable? | Narrative Clear? | Facade Vs Owner? | Naming? | One Owner Per Node? | Off-Spine Off Main Line? | Attached At A Named Node? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | `Pass` | `Pass` | `Pass` | `Pass` | `Pass` | `Pass` | `N/A` | `Pass` |
| DS-002 | Return-Event | `Pass` | `Pass` | `Pass` | `Pass` | `Pass` | `Pass` | `Pass` | `Pass` |
| DS-003 | Primary | `Pass` | `Pass` | `Pass` | `Pass` | `Pass` | `Pass` | `N/A` | `Pass` |
| DS-004 | Return-Event | `Pass` | `Pass` | `Pass` | `Pass` | `Pass` | `Pass` | `Pass` | `Pass` |
| DS-005 | Bounded Local | `Pass` | `Pass` | `N/A` | `Pass` | `Pass` | `Pass` | `Pass` | `Pass`: attached at each stream service, with the projections each one feeds |
| DS-006 | Bounded Local | `Pass` | `Pass` | `N/A` | `Pass` | `Pass` | `Pass` | `Pass` | `Pass` |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear? | Internals Stay Internal? | Bypass Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `MemoryManager` | `Pass` | `Pass` | `Pass` | `Pass` | The outcome object carries the next attempt; the executor does not read the episode |
| `TokenUsageRunStore.recordObservation` | `Pass` | `Pass` | `Pass` | `Pass` | The fold stays the only writer |
| `tokenUsageMeterStore` | `Pass` | `Pass` | `Pass` | `Pass` | The re-read goes through store getters and actions; the store alone repeats a shared read |

## Existing Capability / Subsystem Reuse Verdict

| Need | Existing Area Checked? | Decision Sound? | New Piece Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Store the compaction fact | `Pass` | `Pass` | `N/A` | `Pass` | Extends the record, replaces the page mark |
| Compaction observation builder | `Pass` | `Pass` | `Pass` | `Pass` | Two payload shapes in one place |
| Re-read after a reconnect | `Pass` | `Pass` | `Pass` | `Pass` | Three callers share it |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds Against The Code? | Problem |
| --- | --- | --- | --- | --- |
| "The reading is from before a compaction" | page mark; usage record | `One owner` | `Pass` | - |
| Runtimes that get the note | panel; observation builder | `One owner` | `Pass` | - |
| Next attempt's size | gate; message | `One owner` | `Pass` | - |
| "This event was seen" | two seen-sets | `Separate owners` | `Pass` | Each entry point feeds a different projection |
| "The event adds nothing" | server contribution check; provisional Team total | `Separate owners` | `Pass` | - |
| "This total must be read again" | live event; reconnect | `One owner` | `Pass` | The store's generation; both raise it |
| Upper limit of a result | planner target; validator | `One owner` | `Pass` | The target becomes only the planner's goal; the validator no longer reads it |

## Dependency Graph Verdict

Carried from ARCH-REV-001: same base, same planned files and imports. Splitting the one planned function into three in the same file adds no edge.

Module graph: `scripts/module-cycles/check.mjs`, type-only imports included.

- Unchanged package commit `d6be5e8f68`: exit 0, no new reciprocal folder pair, no review finding.
- Throwaway clone with the two planned files and the planned imports added: exit 0, **0 new reciprocal folder pairs**.
- The clone run lists two review items, the same edge at depth 2 and 3: `agent-execution/events → runtime-management`, inside a cyclic group that already exists (size unchanged).
- Disposition of that edge: accepted. `runtime-kind-enum.ts` imports nothing, so no file cycle can form. 40 files of `agent-execution` (domain, services, runtime, backends) already import it. The reverse edges exist today and come from the Claude client. The implementer will see the same two items; the design's guidance now records this disposition.
- Removing the `agentStatusHandler.ts` import was not part of the clone; it only takes an edge away.

The planned graph is explicit: `Pass`

| Common Dependency Break | Added Or Extended? | Evidence | Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | `No` | Checker, above | - | `Pass` |
| An edge back against a spine | `No` | Memory stays free of `agent/loop` | - | `Pass` |
| A lower module depending on a higher one | `No` | - | - | `Pass` |
| A boundary bypass | `No` | - | - | `Pass` |
| A hidden dependency | `No` | No new binding; Pinia store access as today | - | `Pass` |
| An unused or missing edge | `No` | Each edge names its spine | - | `Pass` |

Claims about imports: `Pass`

## Interface Boundary Verdict

| Interface | Subject Clear? | Singular? | Identity Explicit? | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `settleFailedAttempt` outcome object | `Pass` | `Pass` | `Pass` | `Low` | `Pass` |
| `compactionCompletedObservationOf` | `Pass` | `Pass` | `Pass` | `Low` | `Pass` |
| `recordCompactionSinceLatestPrompt` | `Pass` | `Pass` | `Pass` | `Low` | `Pass` |
| `requireTeamRunSummaryRefresh` | `Pass` | `Pass` | `Pass` | `Low` | `Pass`: a new entry holds `summary: null` |
| `isRunSummaryInUse`, `isStandaloneRunSummaryInUse`, `isTeamMemberSummaryInUse` | `Pass` | `Pass` | `Pass` | `Low` | `Pass` |
| `rereadAgentStreamUsage`, `rereadTeamStreamUsage`, `rereadOrgStreamUsage` | `Pass` | `Pass` | `Pass` | `Low` | `Pass`: one stream kind each |

Empty indirection check: `Pass`

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation Clear? | Decision Sound? | Right Spine Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-ts/src/memory` | `Pass` | `Pass` | `Pass` | `Pass` | - |
| Server token usage | `Pass` | `Pass` | `Pass` | `Pass` | - |
| Contracts | `Pass` | `Pass` | `Pass` | `Pass` | - |
| Web store, services, panel | `Pass` | `Pass` | `Pass` | `Pass` | - |

## Reusable Owned Structures Verdict

| Structure | Evaluated? | Choice Sound? | Ownership Clear? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| The two run-summary contracts | `Pass` | `Pass` | `Pass` | `Pass` | Existing packages; each gets one field |

## Shared Structure Tightness Verdict

| Structure | One Meaning? | No Redundancy? | Overlap Controlled? | Core Vs Variant? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Run summary | `Pass` | `Pass` | `Pass` | `N/A` | `Pass` | The fact cannot be computed from other fields |

Derived consumers listed with a decision each: `Pass`

Words and names keep one meaning: `Pass`

## File Responsibility Mapping Verdict

| File | Singular? | Matches Owner? | Re-Tightened? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `compaction-completed-observation.ts` | `Pass` | `Pass` | `N/A` | `Pass` | - |
| `tokenUsageReconnectRead.ts` | `Pass` | `Pass` | `N/A` | `Pass` | - |
| Modified files in the inventory | `Pass` | `Pass` | `N/A` | `Pass` | Each keeps its concern |

## Subsystem / Folder / File Placement Verdict

| Path | Placement Clear? | Folder Matches Owner? | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| The two new files | `Pass` | `Pass` | `Low` | `Pass` | Beside the files that use them |

## Removal / Decommission Completeness Verdict

| Item | Named? | Replacement Clear? | Scope Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `tokenUsageCompactionMarks.ts` and its API | `Pass` | `Pass` | `Pass` | `Pass` | - |
| The panel's runtime check | `Pass` | `Pass` | `Pass` | `Pass` | - |
| Old error code and episode field | `Pass` | `Pass` | `Pass` | `Pass` | - |
| Dead code already in the touched files | `Pass` | `N/A` | `Pass` | `Pass` | All six names are listed. A name scan of the other touched source files found no other dead function or class |
| The target check and the two old no-progress/target codes | `Pass` | `Pass` | `Pass` | `Pass` | One check and one code replace them |

## Legacy / Backward-Compatibility Verdict

| Area | Legacy Retention? | Clean-Cut Removal? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Contracts and page mark | `No` | `Pass` | `Pass` | The optional field and the page fallback are rejected |

## Change / Refactor Safety Verdict

| Area | Sequence Realistic? | Seams Explicit? | Cleanup Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Native, server with contracts, web, regression | `Pass` | `Pass` | `Pass` | `Pass` |

## Example Adequacy Verdict

| Topic | Needed? | Present And Clear? | Avoided Shape? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Failure text, next attempt, status payloads, Team total | `Yes` | `Pass` | `Pass` | `Pass` | - |

## Design Walk Verdict

`Pass`. Every use case walks through, errors and refusals included.

UC-001 and UC-003, after a `normal` result is accepted under the new D-1:

| Size of the accepted context | What happens next | Evidence |
| --- | --- | --- |
| Next reading below the trigger | The gate is ready again; later growth compacts again | `compaction-threshold-gate.ts`, `evaluate` |
| Next reading at or above the trigger | One diagnostic, then no proactive attempt until a reading below the trigger. No loop | same: `suppress`, then `remain_suppressed` |
| It grows to the input budget | The hard limit requests a compaction even while suppressed | same: `hard_input_cap` is checked first |
| Not smaller than before | Rejected with `compaction_no_progress`; the turn continues with the growth wait, or holds at the hard limit | coordinator, `settleFailedAttempt` |

- Both sizes in the new check use the same estimate and the same scale, so the comparison is fair (`message-budget-strategy.ts`).
- The new check rejects nothing that passed before: a result within the target was always smaller than a context that had reached the trigger.

UC-007 by card, after SR-003:

| Workspace target | Projection its card reads | Stream that has it read again | Covered? |
| --- | --- | --- | --- |
| `standalone_agent` | standalone roll-up | agent stream, `run` | Yes |
| `agent_run_task_agent`, `agent_org_task_agent`, same node | run summary | agent stream, `run` | Yes |
| The same two, run on a peer node | run summary | none, `peerRun` | Out of scope |
| `agent_run_task_team_member`, `agent_org_task_team_member` | run summary | the member's agent stream, `teamMember` | Yes (AR-001 resolved) |
| `standalone_team_member` | Team member summary, Team total | Team stream | Yes |
| `agent_org_direct_agent`, `agent_org_team_member` | run summary | Org stream; the shown one also by its agent stream | Yes |

UC-007 by read state when the snapshot arrives:

| State | Run and member summary | Standalone roll-up | Team total |
| --- | --- | --- | --- |
| Loaded, no read running | Read again | Read again | Generation moves, the watcher reads |
| Earlier read failed | Read again | Read again | Generation moves, the watcher reads (AR-002 resolved) |
| Read running | Second read; higher revision wins | Repeated after it, also after an error | Repeated after it, also after an error |
| First read failed | Asked for, so read; the summary replaces the row's error | Same | An entry with `summary: null` is created, so the watcher starts; the card shows loading or unavailable, never 0 (AR-004 resolved) |
| Never asked for, not loaded | Nothing, as today | Nothing | Nothing |

The additions, checked against the code:

- The repeats end. Each one needs a new ask, and without one an error ends the read as today.
- Reading any member by its run ID works: `getAgentRunSummary` looks the record up by run ID alone (`token-usage-run-store.ts:45`).
- A delegated Team's member summaries may be read as well. Its card does not use them, so this is harmless.
- `turn_id` on the observation and the low-trigger regression case are in place.

## Material Premise Validation

### `MP-001` — A Team-total read can have failed, or still be running, when the connection returns

- Related approved requirement: REQ-007, AC-009
- Relevant use case: UC-007
- Initiating basis kind: `System`
- Independent trigger: the connection drops while the Team works, the event UC-007 names
- Support evidence: UC-007 and AC-009, "Model calls complete while the page is disconnected"
- Forward path: a member's call arrives → `applyTeamTokenUsage` sets `refresh_required` and raises `liveGeneration` → the scope watcher starts `fetchTeamRunSummary` → the connection drops during that read → the read fails and the entry stays `refresh_required` → the connection returns and the snapshot is applied
- Lifecycle preconditions and consequence: the Team's card is open. The watched values have not changed since the failed read, so no new read starts unless the re-read changes one of them
- Reachability: `Reachable`
- Review consequence: AR-002 and, when the failed read was the first one, AR-004; both resolved

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`. The design is ready for implementation. All findings are resolved, and the user's change to D-1 is sound.

## Findings

None open. AR-001 to AR-005 are resolved; see `architecture-review-revision-record.md`.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | - |
| 2 | `Data Contract And Persisted Data` | 10 | - |
| 3 | `Data-Flow Spines` | 10 | - |
| 4 | `Boundary Encapsulation` | 10 | - |
| 5 | `Ownership Overlap And Reuse` | 10 | - |
| 6 | `Dependency Graph` | 10 | - |
| 7 | `Interface Boundaries` | 10 | - |
| 8 | `Shared Structures` | 10 | - |
| 9 | `Owner-To-File Mapping` | 10 | - |
| 10 | `Removal And Legacy` | 10 | - |
| 11 | `Design Walk` | 10 | - |

- Overall: `10/10` (average, for the summary only). Every category reaches the pass bar of `9.5`.
- Categories 2, 4, 6, 7, 8 and 9 are carried from ARCH-REV-002: what they rest on did not change. Categories 1, 3, 5, 10 and 11 were scored again for D-1 and the resolved findings.

## Classification

`N/A`: no open finding. Task size `Large` and architectural risk `High` are unchanged.

## Recommended Recipient

`/implementation_engineer`; `/solution_designer` is informed.

## Residual Risks

- **R-001:** an accepted context can still read at or above the trigger. The existing rule after a success reports it and prevents a loop.
- **Very small context windows:** a `normal` result is no longer checked against the input budget. To exceed it, the summary would need more than about 65 % of that budget. I found no supported case that produces one. If it happened, the request would be sent, the provider would refuse it, and the existing size-refusal path would compact again. REQ-001 asks for exactly this rule, so it is not a finding.
- **D-1 as now designed has not been run.** The Solution Designer's trial used a stricter limit. AC-001 and AC-002 must prove the wider rule, with results above the target and above the trigger.
- Suggestion: the gate's episodes copy `postCompactionTargetTokens`, and no product code reads those copies (the diagnostic takes the value from the planning budget). D-2 edits the same type, so this is a cheap moment to drop them.
- Suggestion: `TokenUsageUnitPriceSummaryDto` and `TokenUsageUnitPricesDto` in `token-usage-run-summary-dto.ts` have no user in the repository. They are exported from a contract package, so check whether that is intended while adding the field.
- The contracts, the migration and the full suites are unproven until implementation.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass` (MP-001 is `Reachable`)
- Score: overall `10/10`; no category below `10`
- Notes: covers SR-001 to SR-005 at `16a4ea661c`. No `Low` finding is passed on.
