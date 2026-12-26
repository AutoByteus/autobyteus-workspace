# Design Review Report — autobyteus-959

Server paths are under `autobyteus-server-ts/src/` unless written in full. `T/` is this ticket folder.

## Review Round Meta

- Upstream Requirements Doc: `T/requirements-doc.md`
- Upstream Investigation Notes: `T/investigation-notes.md`
- Upstream Solution Revision Record: `T/solution-revision-record.md`
- Reviewed Design Spec: `T/design-spec.md`
- Supplemental Task Artifacts Reviewed: none exist
- Relevant Solution Revision IDs: SR-001 (approved behavior), SR-002 (design)
- Architecture Review Revision Record: `T/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: first review of the design
- Prior Review Round Reviewed: `N/A`
- Latest Authoritative Round: 1
- Current-State Evidence Basis: branch `codex/switch-continues-agents-959` at c1cd7aa05f; the cited code opened; module-cycle check on the planned imports; a temporary test of the hand-over after a notice (removed again). The designer's prototype E-14 was read, not run again.

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Classification rationale reviewed: starts agents by itself while others are being stopped, moves the wake used after every update, removes a field of an answer
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed` for the approved behavior. The design's path for UC-007 and for UC-005 with application runs needs correction (AR-001, AR-003).
- Approved requirements / intended behavior understood: agents stopped in the middle of work, and agents that stopped at the limit of the account left behind, continue by themselves and are told once why.
- Relevant existing behavior and evidence confirmed: stop, wake after an update, hand-over, Continue, stored conversation account.
- Scope guardrail confirmed: Yes. Application agents and changes to how the journal is handed over are out of scope.
- Approved change, preserved behavior, and outside scope understood: Yes
- Every prospective blocking `Design Impact` finding is traceable: `Yes`
- Remaining material ambiguity: none
- Use cases missing from the design: UC-007 has one trigger that is not walked: a new sign-in by the same person (AR-001).
- Statements about existing code, opened at their lines: E-1 to E-20 hold except two. E-9 is wrong for Team members (AR-003). E-4 cites `compositions/failed-turn-continuation.ts`, which does not exist; the code is in `agent-collaboration/execution/services/failed-turn-continuation.ts` and `compositions/failed-turn-continuation-composition.ts`.

| UC ID | UC Status | Alignment With Intent | Trigger And Current-State Evidence | Spines And Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Pass | Confirmed | AR-002 for what follows the wake |
| UC-002 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-003 | Changed | Pass | Pass | Pass | Confirmed | AR-002 |
| UC-004 | Passing through | Pass | Pass | Pass | Confirmed | None |
| UC-005 | Changed | Pass | Pass | Fail | Needs Correction | AR-003 |
| UC-006 | Changed | Pass | Pass | Fail for a new sign-in by the same person | Needs Correction | AR-001 |
| UC-007 | Changed | Fail | Pass | Fail | Needs Correction | AR-001 |
| UC-008 | Passing through | Pass | Pass | Pass | Confirmed | None |
| UC-009 | Passing through | Pass | Pass | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict

None.

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present | Pass | Design, Task Design Health Assessment | None |
| Root cause explicit and evidence-backed | Pass | `restart-resume/restart-resumer.ts` holds the only wake, private to an update | None |
| Refactor decision explicit | Pass | `RunWaker`, one late composition | None |
| Supported by the design sections | Pass | Ownership Map, sequence step 1 | None |

## Data Contract Verdict

| Record / Message | Meaning, Writer, Reader | Identities, Lifecycle | Flows Walked, Examples | Checked Against Existing Data | Layers Follow It | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Switch answer without `workingAgentsStopped` | Pass | Pass | Pass | Pass | Pass | Pass |
| Notice row `system.account_change` | Fail: `runtime-handover-reader.ts` also reads the rows after the marker, and a notice row does not count for it | Pass | Fail: not walked past the first turn | Fail | Pass | Fail (AR-002) |

## Persisted-Data Transition Verdict

| Subject | Decision | Evidence Sufficient | Proportionate | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Traces, `restart-reminders.json`, `conversation_account.json` | `Not Affected` | Pass | Pass | N/A | Pass | A fix of AR-002 that reads existing rows differently needs no migration |

## Spine Inventory Verdict

| Spine ID | Scope | Readable | Narrative | Facade Vs Owner | Naming | One Owner Per Node, Call Order | Off-Spine | Secondary Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-003 | Bounded Local | Pass | Pass | N/A | Pass | Pass | Pass | Pass | Pass |
| DS-004 | Bounded Local | Pass | Pass | N/A | Pass | Pass | Pass | Pass | Pass |
| DS-005 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear | Internals Stay Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `RuntimeAccountRestart` | Pass | Pass | Pass | Pass | All three stops for an account go through it |
| `RunWaker` | Pass | Pass | Pass | Pass | Both callers pass targets and notices only |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Wake | Pass | Pass | Pass | Pass | Moved, not copied |
| One continue per failure | Pass | Pass | N/A | Pass | `TurnFailureClaims` |
| Conversation of another account | Pass | Pass | N/A | Pass | One comparison with `mayReopen` |
| Application-owned | Pass | Pass | N/A | Pass | The table names the right owner; the planned graph then drops it (AR-003) |
| Open delegated runs here | Pass | Pass | N/A | Pass | `DelegationIndex` |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds | Problem |
| --- | --- | --- | --- | --- |
| Order, limit, checks of a wake | `restart-resume/restart-resumer.ts:114` | One owner | Pass | None |
| May a root be woken | `restart-resumer.ts` prune and `resumeOne` | One owner | Pass | None |
| Idle runs brought back | `running-run-restorer.ts:85` | Separate owners | Pass | It asks who started the run; a change of that rule touches only it |
| Working | `agent-execution/services/busy-runs.ts` | One meaning, two moments | Pass | None |
| Notice and hand-over | notice; `runtime-handover-notice-builder.ts` | Separate owners | Pass | The boundary between them rests on a false invariant (AR-001) |

## Dependency Graph Verdict

Module graph of the current code: `scripts/module-cycles/check.mjs` with `--base HEAD~1`, on a clone of c1cd7aa05f with stub files that hold the planned imports. Result: exit 0, no new pair of folders that import each other. `restart-resume` <-> `compositions` (through `collaboration-root-resolver`) already exists and is only moved to `RunWaker`.

The planned graph is explicit: `Fail`. `LimitStoppedRuns` has no way named to get three facts it decides by (AR-003).

| Common Dependency Break | Adds Or Extends | Evidence | Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | No | the check above | — | Pass |
| An edge against a spine | No | `agent-execution`, `runtime-management` get functions from the composition | — | Pass |
| Lower module depends on a feature | No | same | — | Pass |
| A boundary bypass | No | | — | Pass |
| A hidden dependency | No | `bindStop` goes; `onOutdated` is registered in the composition before any run is live | — | Pass |
| An unused or a missing edge | Yes | Dependency Rules, row `limit-stopped-runs.ts` | The stored facts of a run belong to `createRunFailureFacts`; the finder must be given them (AR-003) | Fail |

Claims about imports: `Pass`.

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `restartOutdatedRuns(kind)` | Pass | Pass | Pass | Low | Pass |
| `RunWaker.wake(targets, notices, label)` | Pass | Pass | Pass | Low | Pass |
| `WakeNotices.claim(target)` | Pass | Pass | Pass | Low | Pass |
| `LimitStoppedRuns.find(kind, besides)` | Pass | Pass | Pass | Low | Pass |
| `DelegationIndex.openLocalRuns()` | Pass | Pass | Pass | Low | Pass |
| `isConversationOnAnotherAccount(...)` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`. `WakeNotices` has two implementations that differ.

## Subsystem / Capability-Area Allocation Verdict

| Area | Ownership Clear | Decision Sound | Supports Spine Owners | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `restart-resume/` | Pass | Pass | Pass | Pass | Runs the platform stopped |
| `agent-execution/` | Pass | Pass | Pass | Pass | |
| `runtime-management/agent-runtimes/` | Pass | Pass | Pass | Pass | |

## Reusable Owned Structures Verdict

| Structure | Extraction Evaluated | Shared File Sound | Ownership Clear | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `WakeTarget` | Pass | Pass | Pass | Pass | |
| `RootHistoryState` | Pass | Pass | Pass | Pass | |

## Shared Structure Tightness Verdict

| Structure | One Meaning | Redundancy Removed | Overlap Controlled | Core Vs Variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `WakeTarget` | Pass | Pass | Pass | Pass | Pass | The account change adds its own two fields to its own target |

Derived consumers of the removed answer field: `Pass`. Domain words: `Pass`.

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-Tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| New files in `restart-resume/` | Pass | Pass | Pass | Pass | |
| `compositions/runtime-account-restart-composition.ts` | Pass | Pass | N/A | Pass | `build-studio-server.ts` has exactly 500 lines and gets shorter |
| `agent-memory/services/runtime-handover-reader.ts` | N/A | N/A | N/A | N/A | Missing from the mapping; the omission is AR-002 |

## Subsystem / Folder / File Placement Verdict

| Path | Clear | Folder Matches Owner | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `restart-resume/` | Pass | Pass | Low | Pass | |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement Clear | Scope Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Stopper, its composition, `bindStop` | Pass | Pass | Pass | Pass | |
| `workingAgentsStopped`, `note.working` | Pass | Pass | Pass | Pass | All readers in product code are listed; more tests use it (Residual Risks) |
| Wake mechanics in `RestartResumer` | Pass | Pass | Pass | Pass | |

## Legacy / Backward-Compatibility Verdict

| Area | Retention Exists | Clean-Cut Removal | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Switch answer | No | Pass | Pass | `DESIGN.md` rule 9 |

## Change / Refactor Safety Verdict

| Area | Sequence Realistic | Seams Explicit | Cleanup Explicit | Verdict |
| --- | --- | --- | --- | --- |
| Five steps, the wake moved first and alone | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed | Present And Clear | Avoided Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Notice text, texts at the switch | Yes | Pass | Pass | Pass | The notice for a new sign-in is part of AR-001 |

## Design Walk Verdict

`Fail`. UC-001 to 004, 008 and 009 hold in my walk, among them: stop, then answer, then continue; a second switch while a wake is queued; Continue pressed while the wake claims the failure; a run started between stop and wake. UC-007 fails for a new sign-in by the same person, and UC-006 with it (AR-001).

## Material Premise Validation

### `MP-001` — a run is stopped for its account, and its old conversation is opened again

- Related approved requirement: REQ-002, REQ-004; DEC-002 (one rule for every such stop)
- Relevant use cases: UC-006, UC-007
- Initiating basis kind: `User`
- Independent trigger: he presses Sign in on an account whose sign-in ended, and signs in as himself, while another agent on it still works or waits for its background task
- Support evidence: the Sign in button of a signed-out account, `components/settings/agent-runtimes/AgentRuntimeAccounts.vue:47`
- Forward path: `runtime-account-actions.ts:93` stops the runs "however it ended" -> `RuntimeAccounts.isOutdated` (`runtime-accounts.ts:76-79`) is true, because the sign-in is newer than the process -> next start: `mayReopen` (`conversation-account.ts:23-24`) is true, because account and identity are the same -> the old conversation is opened again; no session renewal, so no hand-over
- Lifecycle preconditions and consequence: an existing end-to-end test proves it: `tests/e2e/runtime/runtime-management/runtime-account-switch-agents.e2e.test.ts:312-330`, "the same person": stopped by the sign-in, and the next message arrives without a hand-over
- Reachability: `Reachable`. The person signs in because the page asks for it; the agent with a waiting background task is ordinary. No further coincidence is needed.
- Review consequence: AR-001

### `MP-002` — the first input after a switch is a notice, and later the run is started again

- Related approved requirement: REQ-001, REQ-002
- Relevant use cases: UC-001, UC-002, UC-003, UC-005
- Initiating basis kind: `System`
- Independent trigger: the wake this ticket adds; then AutoByteus restarts, a finished delegated run is unloaded after 10 idle minutes, or he presses Stop; then a message arrives
- Support evidence: all three happen in normal daily use
- Forward path: the wake posts a `present_as_notice` input -> `agent-execution/input/agent-run-input-rows.ts` publishes only the notice, no `user` row -> after the next start `readPendingRuntimeHandover` (`agent-memory/services/runtime-handover-reader.ts:16-32`) finds the marker and no `user` record -> the hand-over is pending again
- Lifecycle preconditions and consequence: run on the real recorder, trace writer, reader and notice service, with the Continue notice in place of the planned one (same shape). First input a notice: the first dispatch carried the hand-over; after unload and restore the next message carried the complete hand-over again. First input a person's message: it did not come again.
- Reachability: `Reachable`
- Review consequence: AR-002

### `MP-003` — an application's Team member stopped at the usage limit is not live when the finder runs

- Related approved requirement: Scope Guardrail, Out Of Scope "Agents of an application"; REQ-005
- Relevant use case: UC-005
- Initiating basis kind: `User`
- Independent trigger: he switches because his agents reached the limit; an application's Team on the same account reached it too
- Support evidence: application Teams run on the same runtimes and accounts; their roots are registered like others (`agent-team-execution/services/agent-team-run-manager.ts:425-431`), so they are in `liveRoots()`
- Forward path: the member's stop (`agent-collaboration/execution/backends/configured-agent-execution-handle.ts:238-247`) releases it and starts nothing -> DS-003 runs after the stops -> `RunningAgents.isOutsideCollaboration` (`agent-collaboration/running/running-agents.ts:52-54`) asks for the profile of the live run; there is none, so it answers false
- Lifecycle preconditions and consequence: with that fact as its rule, the finder returns the application's member as one to continue
- Reachability: `Reachable`
- Review consequence: AR-003

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

- `Fail`, `Design Impact`. The structure is good: one wake, one owner of the change, the existing claim reused, no new cycle. Two facts about the hand-over on which "nothing stored" rests do not hold in the code, and the finder is given the wrong fact about applications.

## Findings

### AR-001 — After a new sign-in by the same person there is no hand-over, and the notice is untrue

- Type: `Design Impact`
- Severity and category: `High`, category 11 (Design Walk)
- Protects: REQ-002, REQ-004, UC-006, UC-007, AC-005
- Scope status: `Within Approved Scope`
- Changes approved behavior: `No`, if the facts are told. If the design wants to tell nothing in this case, REQ-004 must say so, and the user decides.
- Affected behavior: every stop for an account continues the working agents and tells them the facts, whichever input comes first.
- The concrete problem: the design's reason for storing nothing is "every input that starts the run after an account change carries the hand-over, because the old conversation is refused". After a sign-in on the account in use by the same person the runs are stopped, but the old conversation is opened again and no hand-over exists. Then:
  1. a message that comes first tells the agent nothing: not that it was stopped, nor that its background tasks were;
  2. the automatic notice says "The account this agent runs on was changed … now continue on the new one". The account is the same.
- Evidence: MP-001. The Design Walk's UC-007 row covers only "same account, other identity".
- Required update: walk this case and decide both points. A notice text that is true for a switch and for a new sign-in answers the second. For the first, name what tells the facts when no hand-over rides, and who owns that. Correct the invariant in Data Contract, Key Tradeoffs and the Backward-Compatibility Rejection Log.
- Why proportionate: it closes one trigger of a stop the design already owns; it asks for no particular mechanism.
- Recommended recipient: Solution Designer

### AR-002 — The hand-over is delivered again after a run was continued by the notice

- Type: `Design Impact`
- Severity and category: `High`, category 2 (Data Contract)
- Protects: REQ-002 ("told once"), REQ-001, UC-001, UC-002, UC-003, UC-005
- Scope status: `Within Approved Scope`. The guardrail leaves the way the journal is handed over alone; delivering it once is what holds today for a switch followed by a message, and this change ends that.
- Changes approved behavior: `No`
- Affected behavior: one hand-over per switch.
- The concrete problem: whether a hand-over is pending is read from the traces: the marker is the first record and no `user` record follows. The planned first input leaves only a notice row. So the next start of the run (restart of AutoByteus, a delegated run unloaded and messaged again, Stop and then a message) delivers the whole hand-over again: "Another agent worked on this run before you … You are taking over", read the old journal completely, and the new line about background tasks. All of it is false by then, and it costs the agent a full read of an old journal. It also takes the one place for a notice, so a waiting restart reminder is held back to a later message. Today this can happen only after Continue; with this change it is the normal case after a switch of a working agent.
- Evidence: MP-002. The design's list of derived consumers of the new notice does not name `runtime-handover-reader.ts`.
- Required update: add this reader to the Data Contract and the file mapping, and state the rule for "delivered" so that it also holds when the first input is a notice that carried the hand-over. The notice row already has the carried text in its `preface` field, so the fact is in the traces. Rows that do not start a turn with the hand-over (`turn_failure`, `system_instruction`) must still not count. Add the case "continued by the notice, then restarted, then a message" to the tests; the same rule covers Continue.
- Why proportionate: one condition in the owner that already decides this, nothing new stored.
- Recommended recipient: Solution Designer

### AR-003 — The finder is not given the facts it decides by, and the one it is given does not leave applications out

- Type: `Design Impact`
- Severity and category: `Medium`, category 6 (Dependency Graph)
- Protects: Scope Guardrail (agents of an application are out of scope), REQ-005, UC-005, AC-006
- Scope status: `Within Approved Scope`
- Changes approved behavior: `No`
- Affected behavior: applications continue their own agents.
- The concrete problem: DS-003 says "An application's run is left out". The Dependency Rules give `limit-stopped-runs.ts` only `RunningAgents` for that, which knows live runs only, while the finder looks only at runs that are not live. A member of an application's Team would be continued by the platform. The rules also name no source for the account in use, nor for the runs' folders, though both are needed to compare and to read.
- Evidence: MP-003. Note E-9 says an application's run is started again by "the member and standalone stop"; only the standalone stop does it (`agent-execution/services/standalone-agent-run-lifecycle-service.ts:132-143`).
- Required update: name the finder's sources in the Dependency Rules: the stored fact `applicationOwned` and the run's folder (`compositions/run-failure-facts.ts:15-40` answers both, also for runs that are not live), and the account in use (`RuntimeAccounts.environmentOf(kind)`; `launchFor` prepares folders). They can come as functions from the composition. Correct E-9.
- Why proportionate: the owners exist and the reuse table already names the first one.
- Recommended recipient: Solution Designer

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | |
| 2 | `Data Contract And Persisted Data` | 7 | AR-002 |
| 3 | `Data-Flow Spines` | 10 | |
| 4 | `Boundary Encapsulation` | 10 | |
| 5 | `Ownership Overlap And Reuse` | 10 | |
| 6 | `Dependency Graph` | 8 | AR-003 |
| 7 | `Interface Boundaries` | 10 | |
| 8 | `Shared Structures` | 10 | |
| 9 | `Owner-To-File Mapping` | 10 | |
| 10 | `Removal And Legacy` | 10 | |
| 11 | `Design Walk` | 7 | AR-001 |

Overall: 9.3 / 10. Pass bar: 9.5 in every category.

## Classification

`Design Impact`

## Recommended Recipient

Solution Designer

## Residual Risks

None of these blocks.

- Suggestion: the update's log lines name the reminder ("its next input carried the reminder"). In `RunWaker` the words need to fit both reasons, while UC-009 keeps them for an update.
- Suggestion: these tests also use `workingAgentsStopped` and are not in the design's test list: `runtime-account-switch-org-units.e2e`, `runtime-account-switch-restart-built-server.e2e`, `runtime-accounts-graphql.e2e`, `runtime-accounts.test.ts`, `agent-runtimes-resolver.test.ts`, `tests/helpers/runtime-account-fixtures.ts`.
- A run that a peer node started here, stopped at the limit and not loaded since a restart, is not found by `openLocalRuns()`. Narrow; Continue remains.
- The usage-limit path, delegated runs and real vendor programs were not prototyped; API/E2E has to prove them.

## Latest Authoritative Result

- Review Decision: `Fail` (`Design Impact`)
- Material-Premise Gate: `Pass` (three premises, all reachable)
- Score: overall 9.3 / 10; category 2: 7 (AR-002); category 6: 8 (AR-003); category 11: 7 (AR-001)
- Notes: Medium / High kept.
