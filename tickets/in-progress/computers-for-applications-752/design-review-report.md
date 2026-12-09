# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (Approved; SR-004 delta REQ-006, REQ-010, AC-012, DEC-010 approved by the Solution Designer within DEC-004 / REQ-001, founder informed)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md` (SR-001 to SR-005)
- Reviewed Design Spec: `design-spec.md` (SR-005)
- Supplemental Task Artifacts Reviewed: `handoff-architecture-review.md` § Round 3 and § Round 4, `evidence/implementation/IMP-13-*` (as cited), `follow-ups.md`
- Relevant Solution Revision IDs: SR-005, SR-004 (SR-001 to SR-003 carried)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-004`
- Current Review Round: 4
- Trigger: SR-005, the record-write check that answers AR-006. SR-004 (run deletion after the base refresh brought autobyteus-80's `agentExecution.delete`, IMP-13) was reviewed in round 3 and is carried.
- Prior Review Round Reviewed: 3 (ARCH-REV-003, Fail 9.8, AR-006 Medium)
- Latest Authoritative Round: 4
- Current-State Evidence Basis:
  - worktree `computers-for-applications-752` at HEAD `45a8905c9a`, the merge of `origin/personal` `098398976e`;
  - the 752 implementation that already exists (commit `c92cc8895d`, `src/application-computers/*`) was read as current code;
  - the SD's design edits are not committed yet.

## Routing Classification Review

- Task size: `Large`. Architectural risk: `High`.
- Classification rationale reviewed: SR-004 changes the order of another ticket's delete (80) so that it matches 752's ownership, so it is a lifecycle change across two owners.
- Independent review required: `Yes`.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood:
  - REQ-010 now covers run deletion: the run's computers are removed before its ownership records go. A failed removal fails the delete, and a repeated delete finishes it.
  - REQ-006: run deletion is not reported.
  - AC-012 and DEC-010 (a).
- Relevant existing behavior and evidence confirmed:
  - **The delete.** `deleteRunBinding` (`application-orchestration-host-service.ts:348-362`) runs these steps in order:
    1. `endBinding("explicit_delete")`, which terminates the runs;
    2. `runRemoval.deleteApplicationRun` or `deleteApplicationTeamRun`, which throws on failure;
    3. `deleteBindingLookups`;
    4. `deleteBinding`.
  - **A repeated delete.** `deleteApplicationRun` answers success for a run with no history row (`agent-run-history-service.ts:274-280`), so a repeated delete reaches the new step again.
  - **The lookup rows.** `deleteBindingLookups` (`application-run-lookup-store.ts:80-85`) is the only path that deletes rows outside `replaceBindingLookups` and `rebuildApplication`. A team binding's rows cover its member runs (`replaceBindingLookups(…, runIds)`).
  - **Ownership.** `ownerOf` returns `{applicationId, bindingId}` from `getLookupByRunId` (`studio-application-computer-service.ts:29-32`). So "this binding's computers" can be derived without a new store.
  - **The relay.** It reports only an allow-list, `REPORTED_REASONS` (`application-computer-event-relay.ts:11-16, 50`). A new internal `run_deleted` is therefore skipped without any change to the relay.
  - **The failure shape.** `removeAll` returns its failures (`:56-69`), and its existing caller logs them (`application-catalog-transition-service.ts:177-179`). `removeBindingComputers` reuses the same shape.
  - **Wiring.** The runtime's `computers` is built at `build-application-platform-runtime.ts:109-112`, before `createApplicationOrchestrationServices` at `:155`, as the design says.
  - **`create` and run liveness.**
    - The only caller of `create` is the tool (`computer-tool-manifest.ts:41`). It passes `callerOf(runId)`, with no abort signal and no check that the run is still active.
    - In `create` (`computer-manager.ts:138-170`), `checkPlatform`, `resolveAgentPackages`, `resolveSharedFolders` and two `freePort` calls run before the record is written in the serialized step at `:166-171`.
    - See MP-003. SR-005 closes this window (below).
  - **SR-005 checks (round 4).**
    - `AgentRunManager.hasActiveRun` (`agent-run-manager.ts:183`) is synchronous, so it can run inside the serialized step. It returns `null`/false once the run has been removed from the activation registry or is no longer `isActive()` (`agent-run-activation-registry.ts:189-199, 236`).
    - `endBinding` awaits `terminateAgentRun` or `terminateTeamRun` before it returns (`application-orchestration-host-service.ts:393-397`). So the run is inactive before `removeBindingComputers` lists, and Stop behaves the same way.
    - The serialized tail is `computer-manager.ts:110, 529-531`. Today `listComputers` (`:241-246`) reads records directly, and SR-005 routes it through the tail. A remover that lists after the run's end is then queued behind any record-write step already running, so it sees that record.
    - `callerOf` refuses a missing run id (`computer-tool-manifest.ts:20-22`), so `isRunActive` always gets one.
    - Team members: the member handle passes `agentRunManager` to the member's activation (`flat-team-agent-execution-handle.ts:212`, `configured-agent-execution-registry.ts:64`). That points to member runs being registered in `AgentRunManager`. The design states the rule (active only while its team run is active) and requires a test for it.
    - I checked whether something already owns run activity. `standalone-run-liveness.ts` answers a different question (whether a run is free for a history change), and it reads the same `AgentRunManager.hasActiveRun`. So SR-005 reuses the existing owner.
- Scope guardrail confirmed: `In Scope`. The step belongs to 752's ownership rule: 80's delete keeps its order and gains one step.
- Every prospective blocking `Design Impact` finding is traceable to an approved ID: Yes. None remains open.
- Remaining material ambiguity: none.
- Use cases missing from the design: none. The in-flight `create` is now carried by the walk rows for UC-007 and UC-006.
- Statements about existing code the design relies on: all opened at their cited lines, and all hold. The round-3 false claim has been replaced: the walk now names both cases, "checked-and-written" and "refused `COMPUTER_RUN_ENDED`".

| UC ID | UC Status | Design Alignment | Trigger / Contract And Evidence | Has Its Spines; Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001–UC-006, UC-008, UC-009 | Unchanged since ARCH-REV-002 | Pass | Pass | Pass | Confirmed | — |
| UC-007 run deleted (SR-004) | New case | Pass | Pass | Pass: a record that exists is claimed; a `create` not yet recorded is refused at its record write (SR-005) | Confirmed | AR-006 resolved |
| UC-006 Stop with a `create` in flight | Case (SR-005) | Pass | Pass | Pass (same rule) | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope | Linked | Complete | Consistent | Status Clear | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `handoff-architecture-review.md` § Round 3 | Pass | Pass | Pass | Pass | Pass | — |
| IMP-13 probe evidence | Pass | Pass | Pass | Pass | Pass | Promoted to the regression test (step 7) |
| `follow-ups.md` | Pass | Pass | Pass | Pass | Pass | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Present | Pass | SR-004 states the trigger, the cause and the scope | — |
| Root cause explicit | Pass | 752 derives ownership from 80's store, and 80 added a path that deletes from it. PRL-8 proposes a DESIGN.md lesson | — |
| Refactor decision explicit | Pass | One step in 80's delete, with no store change | — |
| Supported by sections | Pass | Invariant, DS-011, O-17, interface row, file map, tests, risk line | — |

## Data Contract Verdict

| Record / Message | Fields: Meaning, Writer, Reader | Identities, Relationships, Lifecycle | Flows Walked With Examples | Checked Against Existing Data | Layers Follow Without Second Copies | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| C1–C5 | Pass (unchanged; carried from ARCH-REV-002) | Pass | Pass | Pass | Pass | Pass |
| `ComputerRemovalReason` + `run_deleted` (internal) | Pass | Pass. The invariant "lookup rows are deleted only after the binding's computers are removed" is written as part of the derivation's lifecycle | Pass | Pass (the relay's allow-list) | Pass (not in `ApplicationComputerRemovalReason`) | Pass |

## Persisted-Data Transition Verdict

| Subject | Decision | Evidence | Proportionate | Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `computers.json`, event journal, run lookup | No schema change | Pass | Pass | N/A | Pass | A crash between the computer removal and `deleteBindingLookups` leaves the rows and the binding in place, and a repeated delete finishes |

## Spine Inventory Verdict

| Spine | Readable | Narrative | Facade vs Owner | Naming | One Owner Per Node, In Order | Off-Spine Off | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001–DS-010 | Pass | Pass | Pass | Pass | Pass | Pass | Pass (carried) |
| DS-011 run deleted | Pass | Pass | Pass (`deleteRunBinding` sequences; the service decides which computers; the manager removes) | Pass | Pass | Pass | Pass. Since SR-005, an in-flight `create` is refused at its record write |

## Boundary Encapsulation Verdict

| Boundary | Entry Clear | Internals Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `ApplicationComputerService` | Pass | Pass | Pass | Pass | The host service depends on `Pick<…, "removeBindingComputers">` only, not on `ownerOf` or the manager |
| Run lookup store | Pass | Pass | Pass | Pass | It keeps no knowledge of computers (O-17) |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Sound | New Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Which computers belong to a binding | Pass | Pass (filter `ownerOf` on `bindingId`, the same derivation) | Pass | Pass | No new store |
| Failure report | Pass | Pass (`ApplicationComputerRemovalFailure`) | N/A | Pass | — |

## Ownership Overlap Verdict

| Item | Owners (`path:line`) | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| O-17: delete order (end, remove runs, remove computers, delete rows, delete binding) | `application-orchestration-host-service.ts:348-362` | One owner, `deleteRunBinding`, as Stop owns O-11 | Pass | — |
| Who may delete lookup rows | `application-run-lookup-store.ts:80` (the only caller is `:358`) | The rule is written at both ends (`deleteRunBinding`, `ownerOf`) | Pass. I searched for other callers of `deleteBindingLookups` and found none | — |
| Which computers a binding owns | `studio-application-computer-service.ts:29` | One owner (`ownerOf`) | Pass | — |
| Whether a run is active (SR-005) | `agent-run-manager.ts:183`; history's reader at `standalone-run-liveness.ts:25-27` | Reused: `AgentRunManager` is the owner; the manager receives it as a function | Pass | — |
| Whether a record may be written | `computer-manager.ts:166-171` (the serialized step) | One owner, `ComputerManager`, with the limit check and the run check in one step | Pass | — |

## Dependency Graph Verdict

Module graph of the current code:

- Tool: `madge@8 --circular --extensions ts --ts-config tsconfig.json src`, run on `45a8905c9a`. It includes type-only imports.
- Result: 423 cycles in the server, all existing. **None includes a file under `application-computers/`, `computers/` or `desktop-streams/`.**
- `application-computers/application-computer-service.ts` reaches 135 files, none under `application-orchestration/` or `application-engine/`.
- Pairs that import each other at folder level:
  - `application-orchestration` → `application-computers`: run control, catalog transition and now the host service, all type-only, to the interface file;
  - `application-computers` → `application-orchestration`: the service and relay files import stores, the ingress and the startup gate, type-only.
  - At file level there is no cycle: the interface file imports neither side's implementation.

The planned graph is explicit: `Pass`. SR-005 adds no import: `isRunActive` is a function injected by `computer-composition.ts`, so `computers/` still imports nothing from agent execution. Composition roots may import both sides. SR-004's new edge is `application-orchestration-host-service.ts` → `application-computer-service.ts` (`Pick<ApplicationComputerService, "removeBindingComputers">`). It is used by DS-011 and passed in from `create-application-orchestration-services.ts`, which gets the runtime's service. The edge already exists for run control.

| Common Dependency Break | Added Or Extended? | Evidence | Ownership Cause / Move | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | No | madge: no cycle through the interface file | — | Pass |
| An edge against a spine | No | The host service calls the service in its spine step | — | Pass |
| Lower-level → higher-level | No | `computers/` still imports nothing from applications | — | Pass |
| A boundary bypass | No | `Pick` of the interface only | — | Pass |
| A hidden dependency | No | Constructor injection from the composition root | — | Pass |
| An unused edge, or a missing edge | No | — | — | Pass |

Import claims in the design: `computers` never imports applications. Checked with madge: `Pass`.

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `removeBindingComputers(applicationId, bindingId)` | Pass (one binding's computers) | Pass (reason fixed to `run_deleted`) | Pass | Low | Pass |
| `isRunActive(runId)` (manager dependency) | Pass | Pass | Pass | Low | Pass |
| Tool refusal `COMPUTER_RUN_ENDED` | Pass | Pass | Pass | Low | Pass. Recorded as the second additive exception to the 739 tool contract (Change Scope and escalation trigger) |
| Others | carried | carried | carried | Low | Pass |

Empty indirection check: `N/A` (no new interface; one method on an existing interface with two implementations).

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation | Decision | Supports Spines | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| The step in 80's delete; the computer selection in the service | Pass | Pass | Pass | Pass | — |

## Reusable Owned Structures Verdict

| Structure | Evaluated | File Sound | Ownership Clear | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Remove-and-collect-failures loop (`removeAll`, `removeBindingComputers`) | Pass | Pass (same file) | Pass | Pass | Implementation may share a private helper |

## Shared Structure Tightness Verdict

| Structure | One Meaning | Redundancy Removed | Overlap Controlled | Core vs Variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `ComputerRemovalReason` | Pass | Pass | Pass (`run_deleted` is internal, as `application_removed` is) | Pass | Pass | — |

Derived consumers of the changed type: the relay's allow-list and the docs list in `computers.md`. `Pass`.

One meaning per word: `Pass`.

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-Tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `application-orchestration-host-service.ts` (modify) | Pass | Pass | N/A | Pass | — |
| Studio and standalone services, `computer-lifecycle.ts` | Pass | Pass | N/A | Pass | The standalone version returns `[]`, so a standalone delete is not refused |

## Subsystem / Folder / File Placement Verdict

| Path | Clear | Folder Matches | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| All SR-004 files | Pass | Pass | Low | Pass | — |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement | Scope | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| No removal in SR-004; earlier rounds carried | Pass | N/A | Pass | Pass | — |

## Legacy / Backward-Compatibility Verdict

| Area | Wrapper / Dual Path | Clean Cut | Verdict | Notes |
| --- | --- | --- | --- | --- |
| The delete step, the record-write check | No | Pass | Pass | Change Scope records both additive refusal codes: `COMPUTER_REMOVED_WHILE_STARTING` (AR-005) and `COMPUTER_RUN_ENDED` (AR-006) |

## Change / Refactor Safety Verdict

| Area | Realistic | Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| SR-004 step in the existing implementation | Pass | Pass | Pass | Pass. The IMP-13 probe becomes the regression test |

## Example Adequacy Verdict

| Topic | Needed | Present | Avoided Explained | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Run deletion with a ready and a starting computer | Yes | Pass | Pass (the ended-binding control) | Pass | — |
| A `create` held before its record write, with delete and with Stop | Yes | Pass (step 7: a gated `freePort`; a team member; the active-run control; a record written before the end is found) | Pass | Pass | — |

## Design Walk Verdict

`Pass`. I walked UC-007 and UC-006 again with the code:

- **A ready computer, or a `starting` one whose record exists.** It is claimed and removed. On delete the reason is `run_deleted`, with no event. A `create` still running for it ends with `COMPUTER_REMOVED_WHILE_STARTING`.
- **A `create` still preparing when the run ends.**
  - The run ends when `endBinding` returns: it awaits the termination, and `hasActiveRun` is false after removal.
  - Every remover lists only after that point.
  - Either `create`'s record-write step ran before the end, and the listing (queued behind the step on the serialized tail) sees the record, or the step runs after the end and refuses `COMPUTER_RUN_ENDED` with nothing written.
  - There is no third order, because the check and the write are in one step and the listing waits for it.
- **A failed removal.** The delete rejects, the rows and the binding are kept, and a repeated delete finishes.
- **An active run.** Its `create` is unaffected. Step 7 covers this as a control test.

## Material Premise Validation

MP-001 and MP-002 are carried from ARCH-REV-002: reachable and handled.

### MP-003: a `create` already in flight writes its record after the delete's computer listing

- Related requirement: REQ-001 (every application computer has an owning application), REQ-010 and AC-012 (delete removes the run's computers), DEC-010; also DEC-004 for Stop.
- Relevant use cases: UC-007 (run deleted), UC-006 (Stop).
- Initiating basis: `System`. The backend calls `agentExecution.delete(bindingId)`, a supported 80 API, while its agent's `create_computer` call is running, for example when the backend cancels a task it had started.
- Forward path:
  1. The agent's tool call reaches `computer-tool-manifest.ts:41`, then `ComputerManager.create`.
  2. `create` awaits `checkPlatform`, then package and folder resolution, then two `freePort` calls (`computer-manager.ts:139-163`). No record exists yet.
  3. Meanwhile `deleteRunBinding` ends the binding, removes the runs, and calls `removeBindingComputers`. That lists the records, and the new computer is not among them.
  4. `deleteBindingLookups` runs.
  5. `create` then writes its `starting` record in the serialized step (`:166-171`), with `createdByRunId` set to the deleted run, and starts the container.
- Lifecycle preconditions and consequence:
  - The precondition is a tool call that had already entered `create` when the run was terminated.
  - The consequence is a running computer with no owner: unseen, unremovable by the application, unreported, and holding one of the 4 slots for up to 30 minutes.
- Reachability: `Reachable`. The window is short, the length of the awaits before the record is written, but nothing closes it.
- Review consequence: AR-006, resolved at SR-005: the record-write check plus the listing through the serialized tail.

## Unresolved Approved-Behavior Or Current-State Gaps

| Item | Why It Matters | Required Action | Status |
| --- | --- | --- | --- |
| A `create` in flight when its run is deleted or stopped | It can leave the ownerless computer that SR-004 exists to prevent | AR-006 | Resolved (SR-005) |

## Review Decision

`Pass`

## Findings

None open.
- AR-006 is resolved at SR-005; see ARCH-REV-004 in the revision record.
- AR-001 to AR-005 were resolved earlier.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | 10 | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — (AR-005 resolved) |
| 11 | Design Walk | 10 | — (AR-006 resolved) |

- Overall: 10 / 10. Every category is at the 9.5 bar or above.
- Categories 1, 5, 6, 7 and 11 were re-scored for SR-005. The others are carried from ARCH-REV-003, and SR-005 did not touch their sections.

## Classification

- None open.

## Recommended Recipient

The Solution Designer, who asked for the Pass and releases the package to implementation.

## Residual Risks

- **A future path that deletes lookup rows.** It would bring back IMP-13. The rule is written at both ends and guarded by the regression test; PRL-8 proposes the DESIGN.md lesson.
- **A run whose termination fails.** `endBinding` ignores the result of `terminateAgentRun` (`:394`), so a run that could not be terminated stays active and can still create a computer after its binding is deleted. This is 80's existing behavior for a failed termination, not a 752 path; it is noted for the record.
- **Team member runs.** The evidence (`flat-team-agent-execution-handle.ts:212`) suggests member runs are registered in `AgentRunManager`, so `hasActiveRun` already answers for them. Implementation should confirm this first. If a member could stay active after its team ended, the stated rule (active only while the team run is active) needs the member-to-team lookup the design names. If no such lookup exists, implementation returns to design.
- **Folder-level mutual imports.** `application-orchestration` and `application-computers` import each other at folder level, all type-only. There is no file-level cycle (madge). Keeping `application-computer-service.ts` free of orchestration imports keeps it that way.
- Carried from ARCH-REV-002:
  - a crash between the `ready` write and the relay's append;
  - a peer still pairing at removal;
  - failed-start folders;
  - FU-752-03;
  - shared limits.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`. MP-001, MP-002 and MP-003 are reachable and handled.
- Score: overall 10/10. No category is below 10.
- Notes:
  - SR-004's run-deletion step and SR-005's record-write check together keep the invariant that no computer outlives its owner unowned, for delete, Stop and package removal.
  - The dependency graph is unchanged: madge on `45a8905c9a` finds no cycle through the computer folders, and SR-005 adds no import.
