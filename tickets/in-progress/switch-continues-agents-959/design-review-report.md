# Design Review Report — autobyteus-959

Server paths are under `autobyteus-server-ts/src/` unless written in full. `T/` is this ticket folder.

## Review Round Meta

- Upstream Requirements Doc: `T/requirements-doc.md`
- Upstream Investigation Notes: `T/investigation-notes.md`
- Upstream Solution Revision Record: `T/solution-revision-record.md`
- Reviewed Design Spec: `T/design-spec.md`
- Supplemental Task Artifacts Reviewed: none exist
- Relevant Solution Revision IDs: SR-001 (approved behavior), SR-002 (first design), SR-003 (passed in round 2, implemented), SR-005 (round 3), SR-006 (reviewed now)
- Architecture Review Revision Record: `T/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-004`
- Current Review Round: 4
- Trigger: SR-006, which answers ARCH-REV-003 (AR-005, AR-006)
- Prior Review Round Reviewed: 3 (`ARCH-REV-003`, Fail)
- Latest Authoritative Round: 4
- Current-State Evidence Basis: branch `codex/switch-continues-agents-959` at bd26ed3175 (documents only; the source is that of round 1); the cited code opened; module-cycle check on the planned imports; a temporary test of the hand-over after a notice (removed again), both from round 1. In round 2: every writer of the `preface` field, the reader's tests, and the finder's four sources. In round 3, at e3918eee5c with SR-003 implemented: the three history catalogs, the Org containers, the resolver, every writer of `terminatedAt`; the module-cycle check on SR-005's imports; one temporary e2e case (MP-005, removed again). In round 4, at 22c1ae56b5: every caller of the Team's and the Org's Stop, the memory recorder, the open-failure rule, the module-cycle check on SR-006's imports; only AR-005, AR-006 and what they touch were reviewed. Prototypes E-26 to E-30 were read, not run again. The designer's prototype E-14 was read, not run again.

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Classification rationale reviewed: starts agents by itself while others are being stopped, moves the wake used after every update, removes a field of an answer
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: agents stopped in the middle of work, and agents that stopped at the limit of the account left behind, continue by themselves and are told once why.
- Relevant existing behavior and evidence confirmed: stop, wake after an update, hand-over, Continue, stored conversation account.
- Scope guardrail confirmed: Yes. Application agents and changes to how the journal is handed over are out of scope.
- Approved change, preserved behavior, and outside scope understood: Yes
- Every prospective blocking `Design Impact` finding is traceable: `Yes`
- Remaining material ambiguity: none
- Use cases missing from the design: none.
- Statements about existing code, opened at their lines: E-1 to E-30 hold as far as read.

| UC ID | UC Status | Alignment With Intent | Trigger And Current-State Evidence | Spines And Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-002 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-003 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-004 | Passing through | Pass | Pass | Pass | Confirmed | None |
| UC-005 | Changed | Pass | Pass | Pass | Confirmed | None (AR-005 resolved) |
| UC-006 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-007 | Changed | Pass | Pass | Pass | Confirmed | None |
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
| Notice row `system.account_change` | Pass | Pass | Pass: walked past the first turn too | Pass | Pass | Pass |
| `preface` of a notice row, new reader `runtime-handover-reader.ts` | Pass: only the hand-over is ever stored there. `runtime-handover-notice-service.ts:80` is the one producer with `recordAsNotice: false`; both writers (external runtimes and the native `memory-ingest-input-processor.ts:69-75`) put it on a notice row | Pass | Pass | Pass: rows already stored follow the same rule | Pass | Pass |
| `stopped_turn_failure.json` `{turnId}` in the agent's memory folder, new | Pass: "a Stop ended this failed turn". One writer (`TurnFailureStops`), one reader (`LimitStoppedRuns`) | Pass: names one turn; a newer turn makes it meaningless, so nothing has to delete it. Turn ids of the account runtimes are unique | Pass: member, Team and Org stopped; used again; restart; Continue | Pass: missing or unreadable means not stopped | Pass | Pass |

## Persisted-Data Transition Verdict

| Subject | Decision | Evidence Sufficient | Proportionate | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Traces, `restart-reminders.json`, `conversation_account.json` | `Not Affected` | Pass | Pass | N/A | Pass | The reader's new rule needs no migration |
| `stopped_turn_failure.json` | `Not Affected` for what is stored | Pass | Pass | N/A | Pass | A new file; runs stopped before it have none, and nothing has to be filled in |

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
| `TurnFailureStops` | Pass | Pass | Pass | Pass | The file name and its meaning stay in one source file |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Wake | Pass | Pass | Pass | Pass | Moved, not copied |
| One continue per failure | Pass | Pass | N/A | Pass | `TurnFailureClaims` |
| Conversation of another account | Pass | Pass | N/A | Pass | One comparison with `mayReopen` |
| Application-owned | Pass | Pass | N/A | Pass | Live run: `RunningAgents`, before the stop; stopped run: `run-failure-facts.ts` |
| Hand-over still to deliver | Pass | Pass | N/A | Pass | The existing reader keeps the decision |
| Which runs exist | Pass | Pass | Pass | Pass | The three history catalogs; `RootHistory` gives the finder and the wake one rule |
| An Org's units | Pass | Pass | N/A | Pass | `OrgContainerPort.placementsOf`, which reads the stored file when the Org is not open |
| Open an Org once for two of its agents | Pass | Pass | N/A | Pass | `resolveOrRestore`: the second one takes the Org the first one opened (`collaboration-root-resolver.ts`, `activeOrRestored`) |
| A Stop inside a run that goes on | Pass | Pass | Pass | Pass | No existing fact holds it: `terminatedAt` is of the whole run and goes back to null when the run is used again |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds | Problem |
| --- | --- | --- | --- | --- |
| Order, limit, checks of a wake | `restart-resume/restart-resumer.ts:114` | One owner | Pass | None |
| May a root be woken | `restart-resumer.ts` prune and `resumeOne` | One owner | Pass | None |
| Idle runs brought back | `running-run-restorer.ts:85` | Separate owners | Pass | It asks who started the run; a change of that rule touches only it |
| Working | `agent-execution/services/busy-runs.ts` | One meaning, two moments | Pass | None |
| Notice and hand-over | notice; `runtime-handover-notice-builder.ts` | Separate owners | Pass | None; the one exception is named |
| Stopped by somebody | `terminatedAt`; `TurnFailureStops` | Separate owners | Pass | The row: the whole run is stopped now. The file: this failed turn is ended, also when the run is used again |

## Dependency Graph Verdict

Module graph of the current code: `scripts/module-cycles/check.mjs` with `--base HEAD~1`, on a clone of c1cd7aa05f with stub files that hold the planned imports. Result: exit 0, no new pair of folders that import each other. `restart-resume` <-> `compositions` (through `collaboration-root-resolver`) already exists and is only moved to `RunWaker`.

Round 4: the same check on SR-006's imports exactly as its Dependency Rules list them: exit 0, no new pair. The two Stop services now import `agent-execution/turn-failures`, which imports neither back. A trial with one import more, the type `RootExecutionIdentity` in `turn-failure-stops.ts`, gave two new pairs and exit 1. The design does not allow that import, so this is no finding; implementation has to keep to the list and describe the root by its own `kind` and `runId`, as `AgentMemoryLocationService` does.

Round 3: the same check on SR-005's imports (`root-history.ts` with types of the three catalogs and `OrgContainerPort`; the finder on it): exit 0, no new pair, also against the ticket's base e1f0d68ee4.

Round 2: the graph is carried from ARCH-REV-001. SR-003 removes imports from the finder (it gets functions) and adds edges only from the new composition to `run-failure-facts.ts`, `AgentMemoryLocationService` and `RuntimeAccounts`, which `compositions` already uses.

The planned graph is explicit: `Pass`. Each source of `LimitStoppedRuns` is named, and `isOutsideCollaboration` is forbidden there.

| Common Dependency Break | Adds Or Extends | Evidence | Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | No | the check above | — | Pass |
| An edge against a spine | No | `agent-execution`, `runtime-management` get functions from the composition | — | Pass |
| Lower module depends on a feature | No | same | — | Pass |
| A boundary bypass | No | | — | Pass |
| A hidden dependency | No | `bindStop` goes; `onOutdated` is registered in the composition before any run is live | — | Pass |
| An unused or a missing edge | No | Dependency Rules, rows of `limit-stopped-runs.ts` | — | Pass |

Claims about imports: `Pass`.

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `restartOutdatedRuns(kind)` | Pass | Pass | Pass | Low | Pass |
| `RunWaker.wake(targets, notices, label)` | Pass | Pass | Pass | Low | Pass |
| `WakeNotices.claim(target)` | Pass | Pass | Pass | Low | Pass |
| `LimitStoppedRuns.find(kind, besides)` | Pass | Pass | Pass | Low | Pass |
| `RootHistory.stateOf(root)`, `present()` | Pass | Pass | Pass | Low | Pass |
| `isConversationOnAnotherAccount(...)` | Pass | Pass | Pass | Low | Pass |
| `TurnFailureStops.record(root, agentRunId?)`, `isTurnFailureStopped(folder, turnId)` | Pass | Pass: a whole root or one of its agents | Pass | Low | Pass |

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
| `WakeTarget` with `org` | Pass | Pass | Pass | Pass | Pass | One fact, used twice: whose history counts, and what is opened first |

Derived consumers of the removed answer field: `Pass`. Domain words: `Pass`.

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-Tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| New files in `restart-resume/` | Pass | Pass | Pass | Pass | |
| `compositions/runtime-account-restart-composition.ts` | Pass | Pass | N/A | Pass | `build-studio-server.ts` has exactly 500 lines and gets shorter |
| `agent-memory/services/runtime-handover-reader.ts` | Pass | Pass | N/A | Pass | In the mapping since SR-003 |
| `agent-execution/turn-failures/turn-failure-stops.ts` | Pass | Pass | N/A | Pass | Beside the open-failure rule it uses |
| `agent-execution/runtime/process-run-supervisor.ts` | Pass | Pass | N/A | Pass | Has exactly 500 non-empty lines; the design does not say so (AR-007, Low) |

## Subsystem / Folder / File Placement Verdict

| Path | Clear | Folder Matches Owner | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `restart-resume/` | Pass | Pass | Low | Pass | |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement Clear | Scope Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Stopper, its composition, `bindStop` | Pass | Pass | Pass | Pass | |
| `workingAgentsStopped`, `note.working` | Pass | Pass | Pass | Pass | All readers in product code are listed; the tests too |
| Wake mechanics in `RestartResumer` | Pass | Pass | Pass | Pass | |
| `openLocalRuns()`, `LimitStoppedRuns.roots()`, `historyRoot`, the `rootHistory` closure | Pass | Pass | Pass | Pass | Step 6 names their description in `restart_resume.md:209-217` (AR-006 resolved) |

## Legacy / Backward-Compatibility Verdict

| Area | Retention Exists | Clean-Cut Removal | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Switch answer | No | Pass | Pass | `DESIGN.md` rule 9 |

## Change / Refactor Safety Verdict

| Area | Sequence Realistic | Seams Explicit | Cleanup Explicit | Verdict |
| --- | --- | --- | --- | --- |
| Seven steps; steps 6 and 7 on the implemented source | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed | Present And Clear | Avoided Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Notice text, texts at the switch | Yes | Pass | Pass | Pass | The text is true for a switch and for a new sign-in |

## Design Walk Verdict

`Pass`.

Walked in round 4, UC-005 with a Stop:

- One member at the limit is stopped, the Team goes on, then the switch: `stopTeamRunMember` accepted -> `record(team, member)` waits for the records, writes the turn -> the finder leaves the member out. The other members are continued.
- A whole Team or Org is stopped, one of its agents gets a message, then the switch: the row is present again, the file still holds for the others. The one with the message has a newer turn.
- A restart in between: the file is on disk.
- His Continue or a message still starts the member: neither asks the file. If the new turn also reaches a limit, it has another turn id and may be continued.
- A single agent has its own row; it runs again only with a new turn, which closes the failure.
- Not taken for a Stop: the stop for the account change and closing a Task do not go through the three callers. The Team stops that do go through `terminateTeamRunAsOwner` without a person are a failed start, an application's run (left out anyway) and a unit that left its Org.
- Writing the file fails: logged, the Stop still succeeds.

From round 3, still valid. Walked again in round 3 with nothing loaded: a single agent, a Team member with an idle coordinator, a delegated run, an Org's agent and its Team's member; a whole run or Org that was stopped, archived or deleted; an Org opened by two of its agents at once; an Org the person stopped stays closed, because it is opened only after the first check. An idle unload of a delegated run writes no `terminatedAt`, so such a run is still found. An Org's direct agent and its Teams can only be stopped with their Org.

From the earlier rounds, still valid: stop, then answer, then continue; a second switch while a wake is queued; Continue pressed while the wake claims the failure; a run started between stop and wake. Walked again in round 2: a new sign-in by the same person (old conversation, the notice tells the facts); continued by the notice, then a restart, then a message (no second hand-over); an application's Team member at the limit (left out by its stored owner).

## Material Premise Validation

### `MP-001` — a run is stopped for its account, and its old conversation is opened again

- Related approved requirement: REQ-002, REQ-004; DEC-002 (one rule for every such stop)
- Relevant use cases: UC-006, UC-007
- Initiating basis kind: `User`
- Independent trigger: he presses Sign in on an account whose sign-in ended, and signs in as himself, while another agent on it still works or waits for its background task
- Support evidence: the Sign in button of a signed-out account, `components/settings/agent-runtimes/AgentRuntimeAccounts.vue:47`
- Forward path: `runtime-account-actions.ts:93` stops the runs "however it ended" -> `RuntimeAccounts.isOutdated` (`runtime-accounts.ts:76-79`) is true, because the sign-in is newer than the process -> next start: `mayReopen` (`conversation-account.ts:23-24`) is true, because account and identity are the same -> the old conversation is opened again; no session renewal, so no hand-over
- Lifecycle preconditions and consequence: an existing end-to-end test proves it: `tests/e2e/runtime/runtime-management/runtime-account-switch-agents.e2e.test.ts:312-330`, "the same person": stopped by the sign-in, and the next message arrives without a hand-over
- Reachability: `Reachable`. The person signs in because the page asks for it; the agent with a waiting background task is ordinary. No further coincidence is needed for the automatic notice.
- Review consequence: AR-001, resolved. For a message that arrives between the stop and the wake in exactly this case, see MP-004

### `MP-002` — the first input after a switch is a notice, and later the run is started again

- Related approved requirement: REQ-001, REQ-002
- Relevant use cases: UC-001, UC-002, UC-003, UC-005
- Initiating basis kind: `System`
- Independent trigger: the wake this ticket adds; then AutoByteus restarts, a finished delegated run is unloaded after 10 idle minutes, or he presses Stop; then a message arrives
- Support evidence: all three happen in normal daily use
- Forward path: the wake posts a `present_as_notice` input -> `agent-execution/input/agent-run-input-rows.ts` publishes only the notice, no `user` row -> after the next start `readPendingRuntimeHandover` (`agent-memory/services/runtime-handover-reader.ts:16-32`) finds the marker and no `user` record -> the hand-over is pending again
- Lifecycle preconditions and consequence: run on the real recorder, trace writer, reader and notice service, with the Continue notice in place of the planned one (same shape). First input a notice: the first dispatch carried the hand-over; after unload and restore the next message carried the complete hand-over again. First input a person's message: it did not come again.
- Reachability: `Reachable`
- Review consequence: AR-002, resolved

### `MP-003` — an application's Team member stopped at the usage limit is not live when the finder runs

- Related approved requirement: Scope Guardrail, Out Of Scope "Agents of an application"; REQ-005
- Relevant use case: UC-005
- Initiating basis kind: `User`
- Independent trigger: he switches because his agents reached the limit; an application's Team on the same account reached it too
- Support evidence: application Teams run on the same runtimes and accounts; their roots are registered like others (`agent-team-execution/services/agent-team-run-manager.ts:425-431`), so they are in `liveRoots()`
- Forward path: the member's stop (`agent-collaboration/execution/backends/configured-agent-execution-handle.ts:238-247`) releases it and starts nothing -> DS-003 runs after the stops -> `RunningAgents.isOutsideCollaboration` (`agent-collaboration/running/running-agents.ts:52-54`) asks for the profile of the live run; there is none, so it answers false
- Lifecycle preconditions and consequence: with that fact as its rule, the finder returns the application's member as one to continue
- Reachability: `Reachable`
- Review consequence: AR-003, resolved

### `MP-004` — after a new sign-in by the same person, a message comes between the stop and the wake

- Related approved requirement: REQ-004; DEC-005
- Relevant use case: UC-006
- Initiating basis kind: `User`
- Independent trigger: as MP-001, and a message to that agent in the seconds before its wake
- Support evidence: the Sign in button shows only on a signed-out account
- Forward path: as MP-001; the message is the first input, the wake is then refused
- Lifecycle preconditions and consequence: the agent goes on in its own conversation, which holds the interrupted step. Only the line about stopped background tasks is missing
- Reachability: `Not Reachable` in the sense of the reality check: an agent still at work on a sign-in that has ended, and a message in those seconds, are two coincidences
- Review consequence: no finding. The designer's decision DEC-005 to build nothing holds; the user was told

### `MP-005` — a Team member at the usage limit is stopped by the person, then the account is switched

- Related approved requirement: REQ-005 ("Not one that somebody stopped"); DEC-001 ("not one he stopped, archived or closed")
- Relevant use case: UC-005
- Initiating basis kind: `User`
- Independent trigger: several members of a Team reached the limit. He does not want one of them to go on, stops that one, and switches the account for the others. The texts at the switch say that agents at the limit continue by themselves, so Stop is his way to say no
- Support evidence: Settings, **This agent**, Stop (`autobyteus-web/docs/agent_teams.md:475`, `composables/runSettings/useRunStopAction.ts`); offered while the member is live, a failed turn included
- Forward path: `team-run-service.ts:342` `stopTeamRunMember` -> `releaseRuntimeForUserStop`: the member goes offline, nothing is stored; the Team's row stays present -> Switch -> `RootHistory.present()` holds the Team -> the member is not live, its conversation is on the old account, its limit failure is still open -> it is woken
- Lifecycle preconditions and consequence: run on the real node with the stand-in Codex program (temporary case on the implemented SR-003, whose rule is the same for a loaded Team): `stopTeamRunMember` answered "Stopped.", no member was live; after the Switch one account change notice was sent and the member was live again
- Reachability: `Reachable`. No coincidence. The same sequence for a single agent is already a test of this ticket ("one the person stopped does not")
- Review consequence: AR-005, resolved in SR-006 by the stored fact at the Stop

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

- `Pass`. SR-006 stores the missing fact where the Stop is, with one writer and one reader, and changes nothing else. Two Low findings, both wording.

## Findings

### AR-007 — The design does not say that one file is at its size limit

- Type: wording
- Severity and category: `Low`, category 9 (Owner-To-File Mapping)
- Protects: the file mapping for REQ-005
- Scope status: `Within Approved Scope`
- Changes approved behavior: `No`
- The concrete problem: `agent-execution/runtime/process-run-supervisor.ts` has exactly 500 non-empty lines. SR-006 adds the building of `TurnFailureStops` there, and the team's limit for a changed file is 500. The design names this for `build-studio-server.ts`, not here.
- Required update: none in the structure. Implementation keeps the file at 500 or fewer, for example by moving a small piece of its wiring to an existing composition file.
- Why proportionate: a few lines
- Recommended recipient: Implementation Engineer, in passing

### AR-008 — The baseline line does not name SR-006

- Type: wording
- Severity and category: `Low`, category 1 (Use Cases And Behavior Basis)
- Protects: REQ-005, AC-006
- Scope status: `Within Approved Scope`
- Changes approved behavior: `No`; the user approved "not one he stopped"
- The concrete problem: the design's "Approved requirements baseline" lists SR-002, SR-003 and SR-005 as the changes of wording. SR-006 also made REQ-005 and AC-006 clearer.
- Required update: add SR-006 to that line at the next change of the design
- Why proportionate: one word
- Recommended recipient: Solution Designer, no revision of its own needed

AR-001 to AR-006 are resolved (`architecture-review-revision-record.md`).

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 9.5 | AR-008 (Low) |
| 2 | `Data Contract And Persisted Data` | 10 | |
| 3 | `Data-Flow Spines` | 10 | |
| 4 | `Boundary Encapsulation` | 10 | carried from ARCH-REV-001 |
| 5 | `Ownership Overlap And Reuse` | 10 | |
| 6 | `Dependency Graph` | 10 | |
| 7 | `Interface Boundaries` | 10 | |
| 8 | `Shared Structures` | 10 | |
| 9 | `Owner-To-File Mapping` | 9.5 | AR-007 (Low) |
| 10 | `Removal And Legacy` | 10 | |
| 11 | `Design Walk` | 10 | |

Overall: 9.9 / 10. Pass bar: 9.5 in every category.

## Classification

N/A (`Pass`)

## Recommended Recipient

Implementation Engineer; the Solution Designer is informed

## Residual Risks

None of these blocks.

- Designed but not run: `RootHistory` as a class, a stopped Org staying closed, the Team with an idle coordinator, a run that a peer node started here. The design lists tests for the first three.
- SR-006, designed but not run: Continue on a stopped member, and a restart between the Stop and the switch. Both are in the test list.
- An Org opened for a wake that is then skipped stays open and idle. Harmless; a Team opened for a skipped wake does the same today.
- After a new sign-in by the same person, a message that comes before the wake does not say that background tasks were stopped (DEC-005, decided).
- A sign-in that was started and not finished also stops the runs of that account, as today; the ones at work are then woken and their turn fails, shown on the card.
- The rule for a delivered hand-over was checked by reading the writers, not by running it. Its test cases are in the design.
- The usage-limit path, delegated runs and real vendor programs were not prototyped; API/E2E has to prove them.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass` (MP-001 to MP-003 and MP-005 answered; MP-004 needs nothing)
- Score: overall 9.9 / 10; category 1: 9.5 (AR-008, Low); category 9: 9.5 (AR-007, Low)
- Notes: Medium / High kept.
