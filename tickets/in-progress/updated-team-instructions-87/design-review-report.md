# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-006: SR-003, approved by the user; DEC-006, DEC-007 and UC-014 by the Solution Designer within the direction, user informed)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` (SR-006, commit `c29de80007`)
- Supplemental Task Artifacts Reviewed: `probes/updated-instructions.mjs`, `evidence/before/result.json`, `follow-ups.md`
- Relevant Solution Revision IDs: SR-003, SR-004, SR-005, SR-006
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-003`
- Current Review Round: 3, the change of SR-006 only
- Trigger: SR-006, after the Pass: agents of the old version hold skill folders
- Prior Review Round Reviewed: 2 (`ARCH-REV-002`, Pass on SR-005)
- Latest Authoritative Round: 3
- Current-State Evidence Basis: the code, unchanged since `ca58cf87d2`, read by me, and an import parser (`evidence/architecture-review/import-graph.mjs`). I ran no test, build or probe. The reproduction results are the Solution Designer's. For round 3 I also read the skill-folder code and the uncommitted continuation service in the worktree, which still restores one at a time. That is not a code review of the implementation.

Paths are under `autobyteus-server-ts/src/`; `orch/` = `application-orchestration/`.

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Classification rationale reviewed: installing now stops live agents, a stored record gains a field, the member handle loses a state
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: an agent reads its texts when it starts; an install over a running application is Stop, then install, then stopped until Enter; an application that is off stays off and unmarked, and its open conversations at rest go on with the new version; an application's team follows its definition; the binding shows the current members
- Relevant existing behavior and evidence confirmed: yes, at the lines the design cites
- Scope guardrail confirmed: yes; UC-010 and UC-014 are in scope
- Approved change, preserved behavior, and outside scope understood: yes. DEC-006 and DEC-007 are the Solution Designer's decisions within the user's direction; the user is informed
- Every prospective blocking `Design Impact` finding is traceable to an approved requirement, acceptance criterion, or use-case ID: no blocking finding
- Remaining material ambiguity, if any: none
- Use cases missing from the design: none
- Statements about existing code the design relies on: hold. The Reload statement is corrected

| UC ID | UC Status | Alignment With Approved Intent | Trigger And Current-State Evidence | Spines; Outcome / Path Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001, UC-002 | Changed | Pass | Pass | Pass (DS-001, DS-003) | Confirmed | — |
| UC-003, UC-004 | Changed | Pass | Pass | Pass (DS-002) | Confirmed | — |
| UC-005 | Changed | Pass | Pass | Pass (DS-003, DS-005) | Confirmed | — |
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
| Binding record: `members`, `formerMemberRunIds` | Pass | Pass | Pass | Pass: the codec reads a record without the field, and must keep it when it writes, as the file mapping says | Pass | Pass |
| `ObservedRunLifecycleEvent`, phase `MEMBERS` | Pass; `bindingMember` makes the stored name | Pass | Pass | N/A | Pass | Pass |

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
| Telling the application platform of new members | Pass | Pass | N/A | Pass | One phase more on an existing event |

## Ownership Overlap Verdict

| Item | Owners (`path:line`) | Design's Verdict | Holds? | Problem |
| --- | --- | --- | --- | --- |
| The team's text | Definition service; `agent-team-execution/services/member-team-context-builder.ts:30`; the handle's stored context | One owner | Pass | None. I found no further copy in the org, collaboration or definition folders |
| A run's members | The run's tree; `runtime.members` | Separate owners | Pass | None: the binding is read while the run is not loaded |
| Runs of a binding | `application-run-observer-service.ts:47`, `application-run-binding-launch-service.ts:49`, `application-orchestration-recovery-service.ts:26`, `application-run-ownership-service.ts:54`, `application-orchestration-host-service.ts:251`, `464`, `476` | One owner | Pass | None: all are in the file mapping |
| "Running" | `running-applications-feed.ts` `STATE_OF` | One owner | Pass | None: the install and the question use the same list |
| A member's `displayName` | `application-run-binding-launch-service.ts:168`; the observer (new) | One owner | Pass | None: `bindingMember` |
| Ending and restoring a run | Continuation service; its owner | Separate owners | Pass | None: a change to what "quiet" means touches the owner only |

## Dependency Graph Verdict

Module graph: my import parser, type-only imports included, commit `ca58cf87d2` (the code has not changed since), 2528 files, 86 modules, 61 module pairs that import each other. The change adds no such pair.

- Three new edges are inside `application-orchestration`: transition → run control, run control → feed, reentry → continuation. In the file graph no target reaches its source.
- Two more go to the address rule, `agent-collaboration/domain/agent-team-address.ts`: from `orch/domain/models.ts`, and from the stream source. That file imports neither, directly or through others.
- `application-agent-streaming` did not import `agent-collaboration` directly until now; it reached it through `agent-execution`. The direction is right, from a feature to a lower domain rule. The way back (`agent-execution` → `application-agent-tools` → `application-engine` → `application-agent-streaming`) is there today, and this change neither uses nor adds to it.

The planned graph is explicit: `Pass`. The two edges to the address rule are now in the Dependency Rules table. SR-006 adds no edge.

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

Derived consumers of a changed structure listed with a decision for each: `Pass`. The stream source and the computer event relay are now there.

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
| `resolveTeamAgentProducer` | Pass | Pass | Pass | Pass | `producers` itself stays: `interruptRun` reads it |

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
| Something acts on a binding between the passes | Holds with one rule stated wrongly | AR-008 |
| An old agent that works while the program is off | Accepted remainder | It needs work without the program and a moved skill at the moment of the install; the design says so |

The four points of round 1 are unchanged and still hold: the stop before the preparation, the handle without `construction`, `MEMBERS` before `ATTACHED`, and the overlap with autobyteus-97 and -98. For -98 and DS-004, see AR-008.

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

## Unresolved Approved-Behavior Or Current-State Gaps

`None`

## Review Decision

`Pass`: no `Medium` or `High` finding is open; one `Low` one.

## Findings

AR-001 to AR-007 are resolved (`architecture-review-revision-record.md`).

### AR-008 — Two sentences about the time between the passes are not true

- Type: `Design Impact` (wording); Severity and category: `Low`, category 11
- Protects: UC-010, UC-014; scope status: `Within Approved Scope`; changes approved behavior: `No`
- Problem: until SR-005 a conversation was ended and restored in one step of its queue. Now there is a gap between the two, and two sentences do not fit it:
  1. The interface table says nothing else acts on the bindings between the passes, because the application is not ACTIVE. The user's Stop of a run does not ask for that (MP-003).
  2. Risks says autobyteus-98 may apply its waiting switches before or after DS-004 with the same result. Its recovery starts them without waiting, and a switch starts the run. So a run of the new version could start while others of the old one still hold their folders, which is what the two passes prevent. It takes a switch that was refused earlier and a moved skill at once, so it is rare.
- Evidence: `application-orchestration-host-service.ts` `endRunBinding`; autobyteus-98's `design-spec.md`, DS-005, trigger 4, and `switch-quiet-run-as-owner.ts`
- Material premise: MP-003
- Required update: say that the second pass reads the binding again in its queue and leaves one that is no longer ATTACHED or FAILED, as the first pass does; and that at the merge, 98's waiting switches start after DS-004 has finished
- Why proportionate: two sentences, and one check the code already has in its first pass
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
| 11 | `Design Walk` | 9.5 | AR-008 |

Overall: 9.95 (average, for the summary only). Categories 1, 6 and 11 were scored again; the others are carried from `ARCH-REV-002`.

## Classification

`N/A`: Pass

## Recommended Recipient

Implementation Engineer

## Residual Risks

- **The test of UC-014 needs a runtime that links skills into the workspace** (Claude, Codex, Grok or DeepSeek). The AutoByteus runtime, which the recorded endpoint of the other tests uses, makes no such links: the test would pass there without the change.
- An old agent that worked during the install keeps its skill folders until its run ends, also after it is at rest again. A new conversation can then show the collision until the application is stopped or AutoByteus restarts. Accepted by the Solution Designer.
- DS-004 keeps the application unavailable while its conversations are restored one after another. The built-server test should show the time for a few conversations.
- A member's stop during the short context build answers `RUNTIME_RELEASE_PENDING` instead of waiting, as it already does while the workspace is prepared. This lasts milliseconds.
- autobyteus-97 and autobyteus-98 change the same files. Whoever merges second makes the checks the design's Risks name.
- This review rests on reading. The built-server test is the proof, above all of AC-002 with AutoByteus restarted and the application not entered.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.95/10; category 11: 9.5 (AR-008)
- Notes: SR-006 has to be in the code before code review. The code in the worktree still restores one conversation at a time.
