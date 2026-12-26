# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-003, approved by the user)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` (SR-004)
- Supplemental Task Artifacts Reviewed: `probes/updated-instructions.mjs`, `evidence/before/result.json`, `follow-ups.md`
- Relevant Solution Revision IDs: SR-003, SR-004
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: first review of SR-004, requested by the Solution Designer
- Prior Review Round Reviewed: none
- Latest Authoritative Round: 1
- Current-State Evidence Basis: the code at `ca58cf87d2`, read by me, and an import parser (`evidence/architecture-review/import-graph.mjs`). I ran no test, build or probe. The reproduction results are the Solution Designer's.

Paths are under `autobyteus-server-ts/src/`; `orch/` = `application-orchestration/`.

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Classification rationale reviewed: installing now stops live agents, a stored record gains a field, the member handle loses a state
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`. The approved text is clear; the design departs from it in UC-010 (AR-001)
- Approved requirements / intended behavior understood: an agent reads its texts when it starts; an install over a running application is Stop, then install, then stopped until Enter; an application's team follows its definition; the binding shows the current members
- Relevant existing behavior and evidence confirmed: yes, at the lines the design cites
- Scope guardrail confirmed: yes. In scope UC-001 to UC-006, UC-009, UC-011; preserved UC-007, UC-008, UC-010, UC-012, UC-013
- Approved change, preserved behavior, and outside scope understood: yes
- Every prospective blocking `Design Impact` finding is traceable to an approved requirement, acceptance criterion, or use-case ID: `Yes`
- Remaining material ambiguity, if any: none in the requirements. They leave "when an application counts as running" to the design, within UC-010 and REQ-002
- Use cases missing from the design: none as a row. One path inside UC-005 has no decision: a page that is already connected to the whole team (AR-002)
- Statements about existing code the design relies on: hold, except that the package is always checked before the transition; Reload checks nothing (AR-005)

| UC ID | UC Status | Alignment With Approved Intent | Trigger And Current-State Evidence | Spines; Outcome / Path Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Pass (DS-001) | Confirmed | — |
| UC-002 | Changed | Pass | Pass | Pass (DS-003, DS-001) | Confirmed | — |
| UC-003, UC-004 | Changed | Pass | Pass | Pass (DS-002) | Confirmed | — |
| UC-005 | Changed | Pass after an install; Fail for an open whole-team page after a live edit | Pass | Fail (DS-003 ends at the binding; the open stream is not decided) | Needs Correction | AR-002 |
| UC-006, UC-007 | Changed / Passing through | Pass | Pass | Pass | Confirmed | — |
| UC-008, UC-009 | Passing through / Changed | Pass | Pass | Pass | Confirmed | — |
| UC-010 | Passing through | Fail | Pass | Fail (DS-002 stops and marks an application that is not running) | Needs Correction | AR-001 |
| UC-011 | Changed | Pass | Pass, Reload excepted | Pass for a file or the list; Reload is not traced | Needs Correction (wording) | AR-005 |
| UC-012, UC-013 | Passing through | Pass | Pass | Pass | Confirmed | — |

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
| `ObservedRunLifecycleEvent`, phase `MEMBERS` | Pass; the source of `displayName` is not said (AR-004) | Pass | Pass | N/A | Pass | Pass |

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

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear? | Internals Stay Internal? | Bypass Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `ApplicationRunControlService` | Pass | Pass | Pass | Pass | The transition calls one method and touches neither marks nor runs |
| `ApplicationRunObserverService` | Pass | Pass | Pass | Pass | The binding's one writer while its run is observed |
| `ConfiguredAgentExecutionHandle` | Pass | Pass | Pass | Pass | It asks for the context and does not decide what it says |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked? | Decision Sound? | New Piece Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Stop with its agents | Pass | Pass | N/A | Pass | Reuses the body of `stop` |
| Following a definition | Pass | Pass | N/A | Pass | One condition goes; application runs are in the same process manager |
| Telling the application platform of new members | Pass | Pass | N/A | Pass | One phase more on an existing event |

## Ownership Overlap Verdict

| Item | Owners (`path:line`) | Design's Verdict | Holds? | Problem |
| --- | --- | --- | --- | --- |
| The team's text | Definition service; `agent-team-execution/services/member-team-context-builder.ts:30`; the handle's stored context | One owner | Pass | None. I found no further copy in the org, collaboration or definition folders |
| A run's members | The run's tree; `runtime.members` | Separate owners | Pass | None: the binding is read while the run is not loaded |
| Runs of a binding | `application-run-observer-service.ts:47`, `application-run-binding-launch-service.ts:49`, `application-orchestration-recovery-service.ts:26`, `application-run-ownership-service.ts:54`, `application-orchestration-host-service.ts:251`, `464`, `476` | One owner | Pass | None: all are in the file mapping |
| "Running" | `running-applications-feed.ts` `STATE_OF`; the check in run control | One owner | Pass as ownership | The meaning added in run control breaks UC-010 (AR-001) |

## Dependency Graph Verdict

Module graph: my import parser, type-only imports included, commit `ca58cf87d2`, 2528 files, 86 modules, 61 module pairs that import each other. All of them are there today, and the change adds or widens none. The two new edges are inside `application-orchestration`. In the file graph neither target reaches its source, so no cycle closes.

The planned graph is explicit: `Pass`.

| Common Dependency Break | Added Or Extended? | Evidence | Ownership Cause | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | No | Transition → run control, run control → feed: no path back | — | Pass |
| An edge back against a spine | No | — | — | Pass |
| A lower-level module depending on a feature | No | `agent-team-execution` imports nothing from `application-orchestration`, today and in the plan | — | Pass |
| A boundary bypass | No | The transition reaches the stop through run control only | — | Pass |
| A hidden dependency | No | Constructor arguments from `build-application-platform-runtime.ts` | — | Pass |
| An unused or missing edge | No | — | — | Pass |

Claims about imports ("the feed does not import run control"): `Pass`. It imports the engine controller, the stop-marks store and the run observer.

## Interface Boundary Verdict

| Interface | Subject Clear? | Singular? | Identity Explicit? | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `buildMemberExecutionContext()` | Pass | Pass | Pass | Low | Pass |
| `stopBeforeReplacement(applicationId)` | Pass | Pass | Pass | Low | Pass; its condition is AR-001 |
| `runningStateOf(status)` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`

## Subsystem / Capability-Area Allocation Verdict

| Area | Ownership Clear? | Decision Sound? | Right Spine Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Agent collaboration, team execution | Pass | Pass | Pass | Pass | — |
| Application orchestration | Pass | Pass | Pass | Pass | — |
| Web, Applications page | Pass | Pass | Pass | Pass | — |

## Reusable Owned Structures Verdict

| Repeated Logic | Evaluated? | File Choice Sound? | Ownership Clear? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `bindingRunIds` | Pass | Pass | Pass | Pass | — |

## Shared Structure Tightness Verdict

| Structure | One Meaning Per Field? | No Redundancy? | Overlap Controlled? | Variant Decision Sound? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `ObservedRunLifecycleEvent` as a union | Pass | Pass | Pass | Pass | Pass | — |
| Binding `runtime` | Pass | Pass | Pass | N/A | Pass | — |

Derived consumers of a changed structure listed with a decision for each: `Fail`. Two are missing: the open whole-team stream (AR-002) and the computer event relay (AR-003).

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

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Path Exists? | Clean Cut? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Whole change | No | Pass | Pass | — |

## Change / Refactor Safety Verdict

| Area | Sequence Realistic? | Temporary Seams? | Cleanup Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Five steps | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed? | Present And Clear? | Avoided Shape Explained? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `stopBeforeReplacement`, the binding record | Yes | Pass | Pass | Pass | — |

## Design Walk Verdict

`Fail`: UC-010 (AR-001) and UC-005 with an open page (AR-002). The other walks hold.

The four points the Solution Designer named:

| Point | Result | Evidence |
| --- | --- | --- |
| The stop before the reentry preparation | Sound | `stop` never rejects, and its failure is read from `lastFailure` before anything is prepared, so nothing is quarantined. A binding whose end failed stays open, so the next install tries again. An Enter already queued finishes first; one during the install is refused by `requireApplicationActive` or, before the preparation, starts the old program, which the transition stops |
| The handle without `construction` | Sound | `configurationPreparing` is already part of `isStopped` and `releaseRuntime`, and the closed-root check comes after `buildAgentRunConfig`. An ordinary failure can be tried again. Root shutdown, account change and idle stop also hold |
| `MEMBERS` before `ATTACHED` | Sound | The restored tree is final before the run is observed. `reopenEnded` reads the binding after `ATTACHED`, so it returns the new members. A failed write rejects the reopen |
| autobyteus-97 and -98 | Described correctly | Both worktrees read (`373d05ef1e`, `462e126f58`) |

## Material Premise Validation

### `MP-001` — An application is replaced while its program is off and it still has open conversations

- Related approved requirement: UC-010, REQ-002
- Relevant use case(s): UC-010
- Initiating basis kind: `User`
- Independent trigger: the user installs a newer version of an application he has not opened since AutoByteus last started
- Support evidence: Update on the Applications page. A binding stays `ATTACHED` until its conversation is ended or the application is stopped, and AutoByteus does not start programs again when it starts (autobyteus-732 DEC-011)
- Forward path: he uses the application, quits and starts AutoByteus. `ApplicationOrchestrationRecoveryService` observes each open binding again, and the worker stays off. He presses Update: `runPackageTransition("update")` → `stopBeforeReplacement`, where `listNonterminalBindings` is not empty → `stopNow`
- Preconditions and consequence: the application is not in the running list. Its conversations are ended and it is marked stopped
- Reachability: `Reachable`
- Review consequence: AR-001

### `MP-002` — A team is edited while a page of an application is connected to the whole team

- Related approved requirement: REQ-004, AC-004
- Relevant use case(s): UC-005
- Initiating basis kind: `User`
- Independent trigger: the user adds a member, in the team editor, to a team of his own that an application uses, while that conversation is open in the application's page
- Support evidence: an application may use a shared team (`docs/modules/application_orchestration.md:70`), and the design names this live case itself. `connect({ bindingId, memberAddress: null })` is the documented whole-team connection (frontend SDK README, lines 88 and 89)
- Forward path: page connected → team saved → `TeamDefinitionChangeListener` → tree committed → `MEMBERS` → binding updated. The application or the lead writes to the new member, and its events reach `ApplicationAgentStreamRuntimeSource`
- Preconditions and consequence: the page's `producers` were read when it connected, so the new member has none and its events are dropped until the page connects again
- Reachability: `Reachable`
- Review consequence: AR-002

## Unresolved Approved-Behavior Or Current-State Gaps

`None`

## Review Decision

`Fail`: AR-001 (High) and AR-002 (Medium).

## Findings

### AR-001 — An application that is not running is stopped and marked by an install

- Type: `Design Impact`
- Severity and category: `High`, category 1
- Protects: UC-010, REQ-002, REQ-003
- Scope status: `Within Approved Scope`
- Changes approved behavior: `No`, if the design is brought to the approved text. Keeping the present rule would change it and needs the user's agreement
- Affected behavior: UC-010: "Nothing is stopped or started; it is as before the install." REQ-002: "A replaced application that was not running is not marked stopped."
- Problem: `stopBeforeReplacement` also counts an application as running when its program is off but it has an open binding. After every restart of AutoByteus that is any application with an open conversation (MP-001). The install then:
  - ends its conversations, removes its computers and marks it stopped. The mark also ends its start on demand: held events, its agents' tool calls and its artifact deliveries are refused or wait until Enter;
  - does not say so beforehand, because the question uses the window's meaning of running. By the design's own meaning this breaks REQ-003.

  The design states the choice only under Key Tradeoffs, while its walk of UC-010 says "No stop, no mark".
- Evidence: the design's Interface Boundary Mapping, the code example and the second Key Tradeoff; `application-run-control-service.ts` `stop`; `application-engine-launcher.ts:60`; `application-execution-event-dispatch-service.ts:124`; autobyteus-732 DEC-011
- The reason given ("its agents hold old texts") is partly right, and the solution must cover that part:
  - A single agent's run is started at AutoByteus's startup (`agent-execution/services/agent-run-service.ts` 239–252) and holds the text of that moment. Agents also run on when the program alone has failed.
  - Members of a restored team that nobody has written to since hold nothing. They read the text when they start, and their team follows the definition.
- Material premise: MP-001, `Reachable`
- Required update: one rule for "running" that gives UC-010, REQ-002 and REQ-003 the same answer, and an explicit decision for an open run that already holds old text while the program is off. Such an application must not get the stop mark. If the present rule is preferred, take it to the user as a requirement change, with a question that tells him.
- Why proportionate: it corrects one condition in one method. No new mechanism is asked for.
- Recommended recipient: Solution Designer

### AR-002 — A page connected to the whole team does not get a new member's answers

- Type: `Design Impact`
- Severity and category: `Medium`, category 11
- Protects: UC-005, REQ-004, AC-004
- Scope status: `Within Approved Scope`
- Changes approved behavior: `No`
- Affected behavior: a new member can be reached by the application, and it answers
- Problem: a whole-team connection keeps the list of members it read when it connected and drops every agent event from anyone else. Members were fixed until now, so the list was always right. With this change a live edit makes it wrong: the new member works and the page shows nothing of it until it connects again. The design lists neither this consumer nor a decision for it. After an install the page is closed, so only the live edit is affected.
- Evidence: `application-agent-streaming/services/application-agent-stream-runtime-source.ts` 52–78 (`if (… && !producer) return`); `orch/services/application-agent-target-authorization-service.ts` 110–117
- Material premise: MP-002, `Reachable`
- Required update: decide how an open whole-team connection learns of a new member, name its owner and add the file to the mapping. For example, the source takes the producer from the event's own member identity when the connection is for the whole team. Add a check for it to AC-004's tests.
- Why proportionate: one lookup in one file; no new event or subscription is needed.
- Recommended recipient: Solution Designer

### AR-003 — The list of the members' readers misses the computer event relay

- Type: `Design Impact` (wording); Severity and category: `Low`, category 8
- Protects: UC-005, REQ-005; scope status: `Within Approved Scope`; changes approved behavior: `No`
- Problem: `application-computers/application-computer-event-relay.ts:57` reads `runtime.members` for the producer's `displayName`. For a former member it sends `null`, which the contract allows, so nothing breaks. The list of derived consumers is incomplete.
- Required update: add the reader, with the decision that `null` is right for a former member
- Why proportionate: one line in the design
- Recommended recipient: Solution Designer

### AR-004 — Where a new member's `displayName` comes from is not said

- Type: `Design Impact` (wording); Severity and category: `Low`, category 2
- Protects: REQ-005; scope status: `Within Approved Scope`; changes approved behavior: `No`
- Problem: the `MEMBERS` event has the address and the run ID, and the stored member also has a `displayName`. The example shows the result (`editor`), so what is built is clear. The rule, the last part of the address, stands in `application-run-binding-launch-service.ts` 166–170, and the observer would write it a second time.
- Required update: say that the observer and the launch service use the same rule, from one place
- Why proportionate: one sentence
- Recommended recipient: Solution Designer

### AR-005 — "Checked before the stop" is not true for Reload

- Type: `Design Impact` (wording); Severity and category: `Low`, category 1
- Protects: UC-003, UC-011, REQ-006; scope status: `Within Approved Scope`; changes approved behavior: `No`
- Problem: the design says a broken package is refused with nothing stopped. That holds for a file and for the list. `reloadApplicationPackage` checks nothing before the transition, and its `rollbackSource` always throws, because AutoByteus has no old copy of a linked folder. So a Reload of a broken folder first stops the application, and the old version cannot come back. The second half is so today.
- Evidence: `application-packages/services/application-package-command-service.ts` 78–97; `application-bundles/services/application-bundle-service.ts` `stagePackageCatalog`
- Required update: correct the statement and add Reload to the walk of UC-011, with its outcome
- Why proportionate: it describes the behavior and asks for no new check
- Recommended recipient: Solution Designer

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 7 | AR-001, AR-005 |
| 2 | `Data Contract And Persisted Data` | 9.5 | AR-004 |
| 3 | `Data-Flow Spines` | 10 | — |
| 4 | `Boundary Encapsulation` | 10 | — |
| 5 | `Ownership Overlap And Reuse` | 10 | — |
| 6 | `Dependency Graph` | 10 | — |
| 7 | `Interface Boundaries` | 10 | — |
| 8 | `Shared Structures` | 9.5 | AR-003 |
| 9 | `Owner-To-File Mapping` | 10 | — |
| 10 | `Removal And Legacy` | 10 | — |
| 11 | `Design Walk` | 8 | AR-002 |

Overall: 9.5 (average, for the summary only). The bar is 9.5 in every category; categories 1 and 11 are below it.

## Classification

`Design Impact`

## Recommended Recipient

Solution Designer

## Residual Risks

- A member's stop during the short context build answers `RUNTIME_RELEASE_PENDING` instead of waiting, as it already does while the workspace is prepared. This lasts milliseconds.
- autobyteus-97 and autobyteus-98 change the same files. Whoever merges second makes the checks the design's Risks name.
- The open pages, the stop of a held turn and the reopened conversations are judged by reading only. The built-server test is their proof.

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass` (both premises are reachable)
- Score: overall 9.5/10; category 1: 7 (AR-001, AR-005); category 2: 9.5 (AR-004); category 8: 9.5 (AR-003); category 11: 8 (AR-002)
- Notes: the structure is sound. Both blocking findings are single decisions inside existing owners.
