# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-007: SR-003, approved by the user; DEC-006 to DEC-008 and UC-014 by the Solution Designer within the direction, user informed)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` (SR-007, commit `590fa71cf4`)
- Supplemental Task Artifacts Reviewed: `probes/updated-instructions.mjs`, `evidence/before/result.json`, `follow-ups.md`; for this round `code-review-report.md` (CR-003, CR-004) and IMP-17
- Relevant Solution Revision IDs: SR-003 to SR-007
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-004`
- Current Review Round: 4, the change of SR-007 only
- Trigger: SR-007, after code review CRR-002: an application refuses the file of a member that left while it worked
- Prior Review Round Reviewed: 3 (`ARCH-REV-003`, Pass on SR-006)
- Latest Authoritative Round: 4
- Current-State Evidence Basis: rounds 1 to 3: the code read by me and an import parser (`evidence/architecture-review/import-graph.mjs`, at `ca58cf87d2`). Round 4: the code at `590fa71cf4`, and one probe of Brief Studio with the planned change in a scratch copy (`evidence/architecture-review/brief-studio-file-order.log`). I ran no test and no build. This is not a code review of the implementation.

Paths are under `autobyteus-server-ts/src/`; `orch/` = `application-orchestration/`.

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Classification rationale reviewed: installing now stops live agents, a stored record gains a field, the member handle loses a state
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: an agent reads its texts when it starts; an install over a running application is Stop, then install, then stopped until Enter; an application that is off stays off and unmarked, and its open conversations at rest go on with the new version; an application's team follows its definition; the binding shows the current members and those that left
- Relevant existing behavior and evidence confirmed: yes, at the lines the design cites
- Scope guardrail confirmed: yes; UC-010 and UC-014 are in scope
- Approved change, preserved behavior, and outside scope understood: yes. DEC-006 to DEC-008 are the Solution Designer's decisions within the user's direction, the user informed. DEC-008 takes nothing from him: a member that left finishes its turn, as in his own teams, and its file appears
- Every prospective blocking `Design Impact` finding is traceable to an approved requirement, acceptance criterion, or use-case ID: no blocking finding
- Remaining material ambiguity, if any: none
- Use cases missing from the design: none
- Statements about existing code the design relies on: hold. The Reload statement is corrected. The list of applications that read the members is complete for this repository: I searched it again, with `members` alone and with the binding's type names

| UC ID | UC Status | Alignment With Approved Intent | Trigger And Current-State Evidence | Spines; Outcome / Path Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001, UC-002 | Changed | Pass | Pass | Pass (DS-001, DS-003) | Confirmed | — |
| UC-003, UC-004 | Changed | Pass | Pass | Pass (DS-002) | Confirmed | — |
| UC-005 | Changed | Pass | Pass: IMP-17 shows the refusal | Pass (DS-003, DS-005) | Confirmed | — |
| UC-006, UC-007 | Changed / Passing through | Pass | Pass | Pass | Confirmed | — |
| UC-008, UC-009 | Passing through / Changed | Pass | Pass | Pass | Confirmed | — |
| UC-010 | Changed | Pass | Pass | Pass (DS-002, DS-004) | Confirmed | — |
| UC-011 | Changed | Pass | Pass | Pass (DS-002), Reload included | Confirmed | — |
| UC-012, UC-013 | Passing through | Pass | Pass | Pass | Confirmed | — |
| UC-014 | Changed | Pass | Pass: reported from a real update, cause read in the code | Pass (DS-002, DS-004) | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Clear? | Linked? | Complete? | Consistent? | Status Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `probes/updated-instructions.mjs`, `evidence/before/result.json` | Pass | Pass | Pass | Pass | Pass | — |
| `follow-ups.md` | Pass | Pass | Pass | Pass | Pass | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass | Bug fix and behavior change | — |
| Root-cause classification is explicit and evidence-backed | Pass | `summaryCache` and the context stored in the handle; both read | — |
| Refactor decision is explicit | Pass | `construction` and the three `collect…RunIds` | — |
| Refactor decision is supported by the design sections | Pass | Removal plan, file mapping | — |

## Data Contract Verdict

| Record / Message | Meaning, Writer, Reader Per Field? | Identities And Lifecycle Explicit? | Each Flow Walked, With An Example? | Checked Against Existing Data? | Layers Above Follow It? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Binding record: `members`, `formerMembers` | Pass | Pass: a member is its address, a former member its run; two may have had the same address | Pass | Pass: the codec reads a record without the field. `formerMemberRunIds` was never released, so it needs no reader | Pass | Pass |
| Public Team binding: `formerMembers` (optional) | Pass: "not a target" is said, and `members` alone answers whom one can write to | Pass | Pass | Pass: events, the journal, artifact events and every answer of the host go through `toPublicApplicationAgentBinding`, so one place publishes it | Pass | Pass; see the public contract below |
| `ObservedRunLifecycleEvent`, phase `MEMBERS` | Pass; `bindingMember` makes the stored name | Pass | Pass | N/A | Pass | Pass |

**The public contract, an optional field with no version change:** right. The packages' own rule asks for a breaking version only when a contract version changes (`RELEASE.md`, Versioning), and 0.5.0 to 0.7.0 added to the contracts in the same way. All four pairs hold:

| Application built with | AutoByteus | Result |
| --- | --- | --- |
| The new SDK | New | Finds both |
| The new SDK | Older | No `formerMembers`; the function reads that as none. There the members are fixed, so none is missing |
| An older SDK | New | Ignores the field. It refuses only the last file of a member that left while it worked, until it is rebuilt |
| An older SDK | Older | As today |

The function runs in the application, from its own bundle, so it cannot meet a server that lacks it.

## Persisted-Data Transition Verdict

| Stored Subject | Approved Decision | Evidence Sufficient? | Choice Proportionate? | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `__autobyteus_run_bindings.summary_json` | `Directly Usable — No Migration` | Pass | Pass | N/A | Pass | Absent has a true meaning: no former member. The terminal transition copies the current record, so the field stays |

## Spine Inventory Verdict

| Spine ID | Scope | Readable? | Narrative? | Facade Vs Owner? | Naming? | One Owner Per Node, In Call Order? | Off-Spine Stays Off? | Attached? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-003 | Return-Event | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-004 | Bounded Local | Pass | Pass | Pass | Pass | Pass | Pass | Pass: DS-002, `recoverParticipants` | Pass |
| DS-005 | Return-Event | Pass | Pass | Pass | Pass | Pass | Pass | Pass: DS-003 | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear? | Internals Stay Internal? | Bypass Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `ApplicationRunControlService` | Pass | Pass | Pass | Pass | The transition calls one method and touches neither marks nor runs |
| `ApplicationRunObserverService` | Pass | Pass | Pass | Pass | The binding's one writer while its run is observed |
| `ApplicationRunBindingContinuationService` | Pass | Pass | Pass | Pass | Reentry calls one method. The run's owner says whether it is quiet |
| `ConfiguredAgentExecutionHandle` | Pass | Pass | Pass | Pass | It asks for the context and does not decide what it says |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked? | Decision Sound? | New Piece Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Stop with its agents | Pass | Pass | N/A | Pass | Reuses the body of `stop` |
| End a quiet conversation and bring it back | Pass | Pass | N/A | Pass | The halves of `endAsIdle` and `reopenEnded` |
| Following a definition | Pass | Pass | N/A | Pass | One condition goes; application runs are in the same process manager |
| Whose run this is | Pass | Pass | Pass | Pass | A pure function beside the binding's type, as `isApplicationAgentTargetErrorCode` is there today |
| Telling the application platform of new members | Pass | Pass | N/A | Pass | One phase more on an existing event |

## Ownership Overlap Verdict

| Item | Owners (`path:line`) | Design's Verdict | Holds? | Problem |
| --- | --- | --- | --- | --- |
| The team's text | Definition service; `agent-team-execution/services/member-team-context-builder.ts:30`; the handle's stored context | One owner | Pass | None. I found no further copy in the org, collaboration or definition folders |
| A run's members | The run's tree; `runtime.members` | Separate owners | Pass | None: the binding is read while the run is not loaded |
| Runs of a binding | `application-run-observer-service.ts:47`, `application-run-binding-launch-service.ts:49`, `application-orchestration-recovery-service.ts:26`, `application-run-ownership-service.ts:54`, `application-orchestration-host-service.ts:251`, `464`, `476` | One owner | Pass | None: all are in the file mapping |
| "Running" | `running-applications-feed.ts` `STATE_OF` | One owner | Pass | None: the install and the question use the same list |
| A member's `displayName` | `application-run-binding-launch-service.ts:168`; the observer (new) | One owner | Pass | None: `bindingMember` |
| Which member a run is | `brief-artifact-reconciliation-service.ts:47`, `164`; `lesson-artifact-reconciliation-service.ts:34`; `application-computer-event-relay.ts:57` | One owner | Pass | None: all four are in the file mapping. Address → member stays with `members` in its three server readers and the backend SDK's target address, rightly |
| Ending and restoring a run | Continuation service; its owner | Separate owners | Pass | None: a change to what "quiet" means touches the owner only |

## Dependency Graph Verdict

Module graph: my import parser, type-only imports included, commit `ca58cf87d2` (the code has not changed since), 2528 files, 86 modules, 61 module pairs that import each other. The change adds no such pair.

- Three new edges are inside `application-orchestration`: transition → run control, run control → feed, reentry → continuation. In the file graph no target reaches its source.
- Two more go to the address rule, `agent-collaboration/domain/agent-team-address.ts`: from `orch/domain/models.ts`, and from the stream source. That file imports neither, directly or through others.
- `application-agent-streaming` did not import `agent-collaboration` directly until now; it reached it through `agent-execution`. The direction is right, from a feature to a lower domain rule. The way back (`agent-execution` → `application-agent-tools` → `application-engine` → `application-agent-streaming`) is there today, and this change neither uses nor adds to it.

The planned graph is explicit: `Pass`. The two edges to the address rule are now in the Dependency Rules table. SR-006 adds no edge. SR-007 adds none between files either: the relay and both applications already import the package they now call, and that package imports nothing of the server.

| Common Dependency Break | Added Or Extended? | Evidence | Ownership Cause | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | No | No file cycle; no new pair of modules | — | Pass |
| An edge back against a spine | No | — | — | Pass |
| A lower-level module depending on a feature | No | `agent-team-execution` imports nothing from `application-orchestration`, today and in the plan | — | Pass |
| A boundary bypass | No | The transition reaches the stop through run control only | — | Pass |
| A hidden dependency | No | Constructor arguments from `build-application-platform-runtime.ts` | — | Pass |
| An unused or missing edge | No | — | — | Pass |

Claims about imports ("the feed does not import run control", "the continuation service does not import reentry"): `Pass`. It imports the engine controller, the stop-marks store and the run observer.

## Interface Boundary Verdict

| Interface | Subject Clear? | Singular? | Identity Explicit? | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `buildMemberExecutionContext()` | Pass | Pass | Pass | Low | Pass |
| `stopBeforeReplacement(applicationId)` | Pass | Pass | Pass | Low | Pass |
| `takeUpOpenConversationsAgain(applicationId)` | Pass | Pass | Pass | Low | Pass |
| `runningStateOf(status)` | Pass | Pass | Pass | Low | Pass |
| `applicationMemberOfRun(binding, agentRunId)` | Pass | Pass | Pass: a run ID, never an address | Low | Pass |

Empty indirection check: `Pass`

## Subsystem / Capability-Area Allocation Verdict

| Area | Ownership Clear? | Decision Sound? | Right Spine Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Agent collaboration, team execution | Pass | Pass | Pass | Pass | — |
| Application orchestration | Pass | Pass | Pass | Pass | — |
| Application agent streaming | Pass | Pass | Pass | Pass | — |
| Web, Applications page | Pass | Pass | Pass | Pass | — |

## Reusable Owned Structures Verdict

| Repeated Logic | Evaluated? | File Choice Sound? | Ownership Clear? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `bindingRunIds`, `bindingMember` | Pass | Pass | Pass | Pass | — |

## Shared Structure Tightness Verdict

| Structure | One Meaning Per Field? | No Redundancy? | Overlap Controlled? | Variant Decision Sound? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `ObservedRunLifecycleEvent` as a union | Pass | Pass | Pass | Pass | Pass | — |
| Binding `runtime` | Pass | Pass | Pass | N/A | Pass | — |

Derived consumers of a changed structure listed with a decision for each: `Pass`. The applications are now there too (SR-007).

Domain words keep one meaning: `Pass`

## File Responsibility Mapping Verdict

| File | Singular? | Matches Owner? | Re-Tightened? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| All files of the target mapping | Pass | Pass | Pass | Pass | No new file |

## Subsystem / Folder / File Placement Verdict

| Path / Item | Clear? | Folder Matches? | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| All paths of the target mapping | Pass | Pass | Low | Pass | — |

## Removal / Decommission Completeness Verdict

| Item | Named? | Replacement Clear? | Scope Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `summaryCache`, `resolveSummary` | Pass | Pass | Pass | Pass | — |
| `construction`, its waits and two errors | Pass | Pass | Pass | Pass | See the design walk |
| The application condition in `followsTeamDefinition` | Pass | N/A | Pass | Pass | — |
| Three `collect…RunIds` | Pass | Pass | Pass | Pass | — |
| `resolveTeamAgentProducer` | Pass | Pass | Pass | Pass | — |
| `producers` of a Team target (CR-004) | Pass | N/A | Pass | Pass | Written in one place, read nowhere in `src`. The single agent's `producer` is read and stays |
| `formerMemberRunIds`; the lookups run → member | Pass | Pass | Pass | Pass | — |

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Path Exists? | Clean Cut? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Whole change | No | Pass | Pass | — |

## Change / Refactor Safety Verdict

| Area | Sequence Realistic? | Temporary Seams? | Cleanup Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Six steps | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed? | Present And Clear? | Avoided Shape Explained? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `stopBeforeReplacement`, `takeUpOpenConversationsAgain`, the binding record | Yes | Pass | Pass | Pass | — |

## Design Walk Verdict

`Pass`. My walk of the new paths, against the code:

| Walk | Result | Evidence |
| --- | --- | --- |
| UC-010, a single agent's conversation | Holds | `prepareIdleShutdownAsOwner` answers "prepared" only for a quiet run. The observer goes before the end, so no `RUN_TERMINATED` is written; those events come from the terminal transition only. The run is restored from its stored record, as `reopen` does |
| UC-010, a team's | Holds | The restore follows the definition before the run is observed, then `MEMBERS` and `ATTACHED` |
| Are the new texts there by then? | Holds | `recoverParticipants` runs after the catalog is committed, and an application's definitions are read from the committed package (`readBaseDefinition`) |
| A page that stays connected meanwhile (the program crashed, or the node restarted under an open window) | Holds | A team run's event stream is kept by run ID for the life of the process (`RunViewStreams`, "its views stay subscribed"), and a single agent's stream follows the run by its ID (`followRun`). The page gets the restored run's answers |
| A conversation that works then | Holds | `not_quiet`: untouched, as DEC-006 says |
| A run that cannot be restored | Holds | TERMINATED, which `reopen` accepts; ORPHANED would not be |
| The application was just stopped, quarantined, or repaired | Holds | Stopped: no open binding, nothing to do. Quarantined: skipped with the recovery. Repaired: runs then |
| The install is rolled back after DS-004 | Holds | It runs again on the old version |
| An earlier Stop did not finish | Holds | Marked stopped with an open binding: the Stop is repeated, not left to DS-004 |
| UC-005, a page connected to the whole team | Holds | A team run publishes agent events for its own members only, so naming the producer from the event lets nobody else in |

Round 3, the change of SR-006:

| Walk | Result | Evidence |
| --- | --- | --- |
| The cause | Holds | `workspace-skill-materializer.ts` `acquireResolved` refuses another source folder for a skill name while any run holds it |
| UC-014, running | Holds | The Stop ends each run before the replacement |
| UC-014, off, two conversations at rest | Holds | All are ended, then all restored. Claude, Codex, Grok and DeepSeek release their links as part of the run's end, and an end waits for it. A release still under way is waited for by the next run |
| UC-014, off, a renamed agent | Holds | Its conversation is ended first, so the folder is free. It cannot be restored and becomes TERMINATED; it continues when a version with that agent is installed again |
| AutoByteus ends between the two passes | Holds | The bindings are still open, so the next start's recovery restores them, on the new version |
| One binding fails in a pass | Holds | Logged; the others go on |
| Something acts on a binding between the passes | Holds | Corrected since (AR-008) |
| An old agent that works while the program is off | Accepted remainder | It needs work without the program and a moved skill at the moment of the install; the design says so |

The four points of round 1 are unchanged and still hold: the stop before the preparation, the handle without `construction`, `MEMBERS` before `ATTACHED`, and the overlap with autobyteus-97 and -98. For -98 and DS-004, the design now says the order.

Round 4, the change of SR-007:

| Walk | Result | Evidence |
| --- | --- | --- |
| The writer is replaced while it drafts; its file arrives live | Holds | The tree keeps the address of a former member; `MEMBERS` carries it; the artifact event takes the binding as stored. Run: the draft is shown |
| The same file, live delivery missed | Holds | `list` and `readRevision` accept every run of the binding, former members too, and the tree finds their folder. Run: the draft is shown |
| It publishes before the binding is written | Holds | The binding still lists it among `members`; the function finds it there |
| A member is replaced twice at the same address | Holds | Two former members with one address, two runs; the function asks by run |
| A former member returns | Holds | Its run moves back to `members`; the codec refuses a run in both |
| A former and a current writer both have a file | Holds, with its reason stated wrongly | AR-009 |
| A lesson of Socratic Math Teacher | Holds | It keeps every message, so the order of the runs changes nothing |
| A computer of a member that left | Holds | The event now carries its name; `null` for a single agent, as before |
| An application writes to a former member | Holds | Refused as before: the target lookup reads `members` |

## Material Premise Validation

### `MP-001` — An application is replaced while its program is off and it still has open conversations

- Related approved requirement: UC-010, REQ-002
- Relevant use case(s): UC-010
- Initiating basis kind: `User`
- Independent trigger: the user installs a newer version of an application he has not opened since AutoByteus last started
- Support evidence: Update on the Applications page. A binding stays `ATTACHED` until its conversation is ended or the application is stopped, and AutoByteus does not start programs again when it starts (autobyteus-732 DEC-011)
- Forward path: he uses the application, quits and starts AutoByteus. `ApplicationOrchestrationRecoveryService` observes each open binding again, and the worker stays off. He presses Update: `runPackageTransition("update")` → no stop → commit → `recoverParticipants` → DS-004
- Preconditions and consequence: the application is not in the running list. A single agent's run was started when AutoByteus started, so it holds the old text
- Reachability: `Reachable`
- Review consequence: DS-004 is justified; AR-001 is resolved

### `MP-002` — A team is edited while a page of an application is connected to the whole team

- Related approved requirement: REQ-004, AC-004
- Relevant use case(s): UC-005
- Initiating basis kind: `User`
- Independent trigger: the user adds a member, in the team editor, to a team of his own that an application uses, while that conversation is open in the application's page
- Support evidence: an application may use a shared team (`docs/modules/application_orchestration.md:70`), and the design names this live case itself. `connect({ bindingId, memberAddress: null })` is the documented whole-team connection (frontend SDK README, lines 88 and 89)
- Forward path: page connected → team saved → `TeamDefinitionChangeListener` → tree committed → `MEMBERS` → binding updated. The application or the lead writes to the new member, and its events reach `ApplicationAgentStreamRuntimeSource`
- Preconditions and consequence: the page's `producers` were read when it connected; DS-005 no longer uses them
- Reachability: `Reachable`
- Review consequence: DS-005 is justified; AR-002 is resolved

### `MP-003` — A binding is touched between the two passes

- Related approved requirement: UC-010, UC-014
- Relevant use case(s): UC-010, UC-014
- Initiating basis kind: `User`
- Independent trigger: the user stops one of the application's runs from the run list while the install finishes
- Support evidence: `endRunBinding` works without the availability check, on purpose (`application-orchestration-host-service.ts`, its comment; `application-owned-run-lookup.ts`)
- Forward path: install → pass 1 ends the run → Stop of that run: TERMINATED → pass 2 restores it
- Preconditions and consequence: the Stop must fall into the short time between the passes, on a run that is at rest. It would then be undone
- Reachability: `Reachable`, but he has no reason to do both within that moment
- Review consequence: not a blocking finding. The rule that prevents it costs nothing and goes into AR-008

### `MP-004` — The current writer's file is already shown when the catch-up finds a former writer's

- Related approved requirement: REQ-005, AC-004
- Relevant use case(s): UC-005
- Initiating basis kind: `System`
- Independent trigger: the application's program, or AutoByteus, ends after the former writer's file was stored and before it was delivered
- Support evidence: the delivery waits in memory only (`application-published-artifact-delivery-queue.ts`); the application's catch-up at its start exists for this
- Forward path: new writer's file delivered and recorded → former writer's file stored → program ends → start → catch-up: the former's file is new and is written over the shown one → the current writer's is already recorded and skipped
- Preconditions and consequence: the former writer's file is shown. It was published last, so this is what the live path shows too
- Reachability: `Reachable`
- Review consequence: the result is right and the stated reason is not (AR-009). The opposite case, an older file of the former writer found after a newer one was delivered, needs one failed delivery with no restart after it. I found no supported trigger for that, so nothing is asked for it

## Unresolved Approved-Behavior Or Current-State Gaps

`None`

## Review Decision

`Pass`: no `Medium` or `High` finding is open; one `Low` one.

## Findings

AR-001 to AR-008 are resolved (`architecture-review-revision-record.md`).

### AR-009 — "So that a current member's file stays the one shown" holds only for files not taken yet

- Type: `Design Impact` (wording); Severity and category: `Low`, category 11
- Protects: AC-004, UC-005; scope status: `Within Approved Scope`; changes approved behavior: `No`
- Problem: the file mapping gives this reason for reading former members' runs first in Brief Studio's catch-up. Brief Studio records each file it takes and skips it later. So a current member's file that was delivered live is not written again, and a former member's file found by the catch-up replaces it, whatever the order of reading. Live, the file published last is shown, whoever published it. A test written for the stated reason would fail, and somebody could then add a mechanism to make it true
- Evidence: `brief-artifact-revision-repository.ts` (`INSERT OR IGNORE`); `evidence/architecture-review/brief-studio-file-order.log`, cases 1 to 3
- Material premise: MP-004
- Required update: state the rule as it is: the file published last is shown; the order of reading decides only between files the catch-up takes in the same pass. No mechanism is needed. If the implementer prefers one rule for both paths, the catch-up can take the files of all runs in the order of publication, which needs no order between former and current members
- Why proportionate: one sentence
- Recommended recipient: Implementation Engineer, in passing

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | — |
| 2 | `Data Contract And Persisted Data` | 10 | — |
| 3 | `Data-Flow Spines` | 10 | — |
| 4 | `Boundary Encapsulation` | 10 | — |
| 5 | `Ownership Overlap And Reuse` | 10 | — |
| 6 | `Dependency Graph` | 10 | — |
| 7 | `Interface Boundaries` | 10 | — |
| 8 | `Shared Structures` | 10 | — |
| 9 | `Owner-To-File Mapping` | 10 | — |
| 10 | `Removal And Legacy` | 10 | — |
| 11 | `Design Walk` | 9.5 | AR-009 |

Overall: 9.95 (average, for the summary only). The categories the change touches were scored again: 1, 2, 5 to 8, 10 and 11. The others are carried from `ARCH-REV-003`.

## Classification

`N/A`: Pass

## Recommended Recipient

Implementation Engineer

## Residual Risks

- **The test of UC-014 needs a runtime that links skills into the workspace** (Claude, Codex, Grok or DeepSeek). The AutoByteus runtime, which the recorded endpoint of the other tests uses, makes no such links: the test would pass there without the change.
- An old agent that worked during the install keeps its skill folders until its run ends, also after it is at rest again. A new conversation can then show the collision until the application is stopped or AutoByteus restarts. Accepted by the Solution Designer.
- DS-004 keeps the application unavailable while its conversations are restored one after another. The built-server test should show the time for a few conversations.
- A member's stop during the short context build answers `RUNTIME_RELEASE_PENDING` instead of waiting, as it already does while the workspace is prepared. This lasts milliseconds.
- autobyteus-98 changes the same files. Whoever merges second makes the checks the design's Risks name.
- An application built with an older SDK, or one that searches `members` itself, still refuses the last file of a member that left while it worked, until it uses `applicationMemberOfRun`. The developer guide says so from this change on; the next SDK release carries the function.
- Brief Studio's catch-up can put an older file over a newer one when a single delivery failed and nothing restarted. It is older than this ticket (one writer's draft and final brief are enough) and I found no supported trigger; nothing is asked for it.
- The design's escalation trigger still names "a change of an `@autobyteus/application-*` package". SR-007 is that change, and it came back for review as the trigger asks.
- Rounds 1 to 3 rest on reading. For round 4 one probe of Brief Studio's own code was run; the server's part is read. The built-server test is the proof.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.95/10; category 11: 9.5 (AR-009)
- Notes: only SR-007 was reviewed. CR-004 goes with it.
