# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (Approved; SR-004 delta REQ-006, REQ-010, AC-012, DEC-010 approved by the Solution Designer within DEC-004 / REQ-001, founder informed; SR-006 adds UC statuses and UC-010 to UC-013, recording only)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md` (SR-001 to SR-006)
- Reviewed Design Spec: `design-spec.md` (SR-006)
- Supplemental Task Artifacts Reviewed: `handoff-architecture-review.md` § Rounds 3 to 5, `evidence/implementation/IMP-13-*` (as cited), `implementation-handoff.md` (team-member evidence), `docs/design-cases.md` (Cases 22 and 45), `follow-ups.md`
- Relevant Solution Revision IDs: SR-006, SR-005, SR-004 (SR-001 to SR-003 carried)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-005`
- Current Review Round: 5
- Trigger: SR-006. The Solution Designer re-walked the design under the updated skill and found two issues himself. First, a module cycle `application-orchestration ↔ application-computers`, which ARCH-REV-003 and ARCH-REV-004 accepted because madge found no file-level cycle. Second, the `isRunActive` premise (design case 22). He asks whether deferring the per-runtime proof to implementation is enough.
- Prior Review Round Reviewed: 4 (ARCH-REV-004, Pass 10)
- Latest Authoritative Round: 5
- Current-State Evidence Basis:
  - worktree `computers-for-applications-752` at HEAD `3ada12ca39`, which carries the SR-006 documents. The 752 implementation is already on the branch; code review and API/E2E rounds have run.
  - Module graphs built with `madge@8 --extensions ts --ts-config tsconfig.json --json src`, type-only imports included:
    - HEAD: 2809 files;
    - base `098398976e` (via `git archive`): 2306 files.
  - Collapsed to the top folder (the design's definition of a module) and to the second-level folder.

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
  - **SR-006 checks (round 5).**
    - Termination is ordered generically, not per runtime:
      - `AgentRunManager.terminateAgentRun` returns `(await prepared.commit().finish()).accepted` (`agent-run-manager.ts:274-282`);
      - both prepare paths finish through `finishPublishedAgentRunTermination` (`:218`, `:247`);
      - on an accepted termination, that function throws if `expectedRun.isActive()` is still true, then calls `removeIfCurrent("explicit_termination")` before it returns (`:327-349`).
      - So for every runtime kind, an accepted termination has removed the run from the registry before `terminateAgentRun` resolves, and `hasActiveRun` is false from then on. A runtime whose `isActive()` lags (case 22: Claude, Codex) makes the termination throw. It never resolves as an accepted termination with the run still active.
    - Team members: the implementation handoff's evidence holds. Members activate through `AgentRunManager.beginActivation`, and the team's termination commits each member's termination through the manager (`flat-team-execution-manager.ts` `prepareTerminationOnce`). `team-agent-tools-mcp-lifecycle.integration.test.ts:244-252` asserts the member is gone after an accepted team stop.
    - The port `ApplicationComputerRemoval` (`application-orchestration/domain/`) is new. It imports only types it owns, and `application-computer-service.ts` imports its types from it.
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
- Use cases missing from the design: none. UC-010 to UC-013 are recorded in SR-006 (agent tools, Studio's Computers tab, run deletion, sweeps) and walked; each has its spines.
- Statements about existing code the design relies on: all opened at their cited lines, and all hold. The round-3 false claim has been replaced: the walk now names both cases, "checked-and-written" and "refused `COMPUTER_RUN_ENDED`".

| UC ID | UC Status | Design Alignment | Trigger / Contract And Evidence | Has Its Spines; Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001–UC-006, UC-008, UC-009 | Unchanged since ARCH-REV-002 | Pass | Pass | Pass | Confirmed | — |
| UC-007 run deleted (SR-004) | New case | Pass | Pass | Pass: a record that exists is claimed; a `create` not yet recorded is refused at its record write (SR-005) | Confirmed | AR-006 resolved |
| UC-006 Stop with a `create` in flight | Case (SR-005) | Pass | Pass | Pass (same rule) | Confirmed | — |
| UC-010 agent tools | Changed (SR-006 record) | Pass | Pass | Pass (739 create spine; DS-003 attaches at its ready step) | Confirmed | — |
| UC-011 Studio Computers tab | Passing through | Pass | Pass | Pass | Confirmed | — |
| UC-012 run deleted | Changed (the SR-004 case, now its own ID) | Pass | Pass | Pass (DS-011) | Confirmed | — |
| UC-013 idle and start sweeps | Changed | Pass | Pass | Pass (DS-004, DS-009) | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope | Linked | Complete | Consistent | Status Clear | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `handoff-architecture-review.md` § Rounds 3 to 5 | Pass | Pass | Pass | Pass | Pass | — |
| IMP-13 probe evidence | Pass | Pass | Pass | Pass | Pass | Promoted to the regression test (step 7) |
| `docs/design-cases.md` Cases 22, 45 | Pass | Pass | Pass | Pass for Case 45 on its own terms: the direct cycle and its fix. Case 22's 752 note repeats the per-kind deferral (AR-008) | Pass | AR-008 |
| `follow-ups.md` | Pass | Pass | Pass | Pass | Pass | AR-007 asks for one entry |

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

| Spine | Readable | Narrative | Facade vs Owner | Naming | One Owner Per Node, In Order | Off-Spine Off | Secondary Spine Attached At A Named Node | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001, DS-002, DS-005–DS-008 (primary) | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass (carried) |
| DS-003 ready event (return/event) | Pass | Pass | Pass | Pass | Pass | Pass | Pass: 739's `create_computer` spine at `ComputerManager`, its ready step, where the event is published | Pass |
| DS-004 removed event (return/event) | Pass | Pass | Pass | Pass | Pass | Pass | Pass: DS-005, DS-006, DS-007, DS-011 and 739's destroy, idle and start sweeps, at `ComputerManager.remove` (the removal claim) | Pass |
| DS-009 start order (bounded local) | Pass | Pass | N/A | Pass | Pass | Pass | Pass: Studio startup at the Studio composition root, its own governing owner | Pass |
| DS-010 relay (bounded local) | Pass | Pass | N/A | Pass | Pass | Pass | Pass: DS-003 and DS-004 at `ApplicationComputerEventRelay`, its governing owner | Pass |
| DS-011 run deleted (primary) | Pass | Pass | Pass (`deleteRunBinding` sequences; the service decides which computers; the manager removes) | Pass | Pass | Pass | N/A | Pass. Since SR-005, an in-flight `create` is refused at its record write |

Each chain of attach points ends at a primary spine. Checked against the skill update of 2026-12-09, which adds the attach-point check; the result is unchanged.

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
| Removal-port types (pass 2) | now `application-computers/application-computer-service.ts:12-16`; planned `application-orchestration/domain/application-computer-removal.ts` | One owner, the asker | Pass. The types move, not copied. The reason union stays a subset of `ComputerRemovalReason`, checked by the compiler where the service calls `manager.remove` | — |
| Reported vs internal reasons (pass 2) | `computer-lifecycle.ts:16-18`; relay `REPORTED_REASONS` (`:11-16`) | Separate owners | Pass. "Report `run_deleted`" touches only the relay | — |

## Dependency Graph Verdict

Module graph of the code. In ARCH-REV-003 and ARCH-REV-004 I accepted folder-level mutual imports because madge found no file-level cycle. Principle 11 counts cycles between modules, so that verdict was wrong. The SD caught it in SR-006.

- Tool: madge 8, JSON file graph with type-only imports. A script collapses it to modules: the top folder (the design's definition) and, for comparison, the second-level folder. It then finds strongly connected sets and the shortest cycles through `application-computers`.
- Base `098398976e`, before 752: one strongly connected set of 77 top folders, and of 239 second-level folders. `application-orchestration` and `computers` are both in it. Pre-existing mutual pairs include:
  - `application-orchestration/services ↔ application-engine/services`: the dispatch service imports the engine controller and launcher; the capability handler and launcher import the host service;
  - `application-orchestration/services ↔ application-platform/runtime`;
  - `logging → api` and `computers → agent-collaboration, credential-proxy, remote-collaboration` (739).
- HEAD, the code as built: `application-computers` joins that set. Shortest cycle: `application-computers → application-orchestration/services → application-computers`. This is the direct cycle SR-006 names, and the change created it.
- HEAD with SR-006 applied (all `application-orchestration/** → application-computers/**` edges removed): the direct cycle is gone. `application-computers` still sits in cycles through a third module:
  - `application-computers → application-orchestration → application-engine → application-computers`;
  - `application-computers → application-orchestration → application-platform → application-computers`.

  The first and last edge of each cycle are this change's, and both follow spines (the relay to the ingress, DS-003; the capability handler to the service, DS-005; the runtime build, composition). The closing middle edge is pre-existing.
- No placement inside this ticket avoids those cycles. Simulated even further (no `application-computers → application-orchestration` edge at all), the module still cycles through `logging → api` and through 739's `computers → agent-collaboration → … → application-engine`. Any module that uses `logging` or `computers` and is used by `api` or `application-engine` joins the existing set.

The planned graph is explicit: `Pass`. Every edge names its owner, its path, the spine step that uses it and the forbidden shortcuts (`design-spec.md:667-682`). The contracts table names one owner per shared contract.

| Common Dependency Break | Added Or Extended? | Evidence | Ownership Cause / Move | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules | Direct cycle: fixed. Through a third module: Yes, extended | See above | Direct: an interface declared beside its implementer; SR-006 moves it to the asker (`application-orchestration/domain/application-computer-removal.ts`), the first case of Principle 11. Through a third: the closing edges are pre-existing; no move in this ticket removes them | Pass for the fix. The remaining cycles are not recorded: AR-007 (Low) |
| An edge against a spine | No | Each new edge is a spine step (`design-spec.md:669-680`) | — | Pass |
| Lower-level → higher-level | No | `computers/**` → `application-*/**`, `agent-execution/**` is forbidden; `isRunActive` is injected | — | Pass |
| A boundary bypass | No | Page routes → `computers/**` forbidden; the relay → lookup store forbidden (ownership only through `ownerOf`) | — | Pass |
| A hidden dependency | No | Constructor and registration inputs; one listener wired in the runtime build; no process-wide binding added | — | Pass |
| An unused edge, or a missing edge | No | — | — | Pass |

Import claims in the design:
- `application-orchestration → application-computers` has no edge after the fix: `Pass` (simulated).
- "Module cycle removed" (the Design Walk row "Dependencies from spines") and "Backward dependency … Fixed" (Structural Triggers): `Fail`. Both are true for the direct cycle only (AR-007).

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `removeBindingComputers(applicationId, bindingId)` | Pass (one binding's computers) | Pass (reason fixed to `run_deleted`) | Pass | Low | Pass |
| `isRunActive(runId)` (manager dependency) | Pass | Pass | Pass | Low | Pass |
| `ApplicationComputerRemoval` (`removeAll`, `removeBindingComputers`) | Pass (removal of an application's or a binding's computers) | Pass | Pass | Low | Pass |
| Tool refusal `COMPUTER_RUN_ENDED` | Pass | Pass | Pass | Low | Pass. Recorded as the second additive exception to the 739 tool contract (Change Scope and escalation trigger) |
| Others | carried | carried | carried | Low | Pass |

Empty indirection check: `Pass`. `ApplicationComputerRemoval` is a narrowed port owned by the asker. It has two implementations (Studio, standalone), and it removes a named problem, the direct module cycle.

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
| `application-orchestration/domain/application-computer-removal.ts` | Pass | Pass (the asker's module, beside its existing domain types) | Low | Pass | — |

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
- **SR-006.** UC-010 to UC-013 walk through their spines. The removal sequences now call `ApplicationComputerRemoval` (DS-006, DS-007, DS-011) and behave as before. The walk's premise, "the run is inactive once its termination resolves", holds at one generic owner (MP-004). The design still calls it "not yet shown" (AR-008).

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

### MP-004: the run is inactive once the remover's termination call resolves, on every runtime kind

- Related requirement: REQ-001, REQ-010, DEC-004, DEC-010 (the AR-006 guard rests on it).
- Relevant use cases: UC-007 Stop, UC-012 run deleted, with a `create` in flight.
- Initiating basis: `System`. Stop or `agentExecution.delete` on a binding whose agent runs on any runtime kind (AutoByteus, Codex, Claude), or a team.
- Forward path:
  1. `endBinding` awaits `terminateAgentRun` or `terminateTeamRun` (`application-orchestration-host-service.ts:393-397`).
  2. `AgentRunManager.terminateAgentRun` awaits `prepared.commit().finish()` (`agent-run-manager.ts:274-282`).
  3. `finish` runs `finishPublishedAgentRunTermination` (`:218`, `:247`). On `accepted`, it throws if `isActive()` is still true, then removes the run from the registry (`:327-349`), all before returning.
  4. Team members are committed through the same manager (implementation evidence, with the test at `team-agent-tools-mcp-lifecycle.integration.test.ts:244-252`).
- Consequence: for every kind, the call either resolves with the run gone from the registry, or throws, or returns not accepted. Case 22's lagging `isActive()` cannot produce "resolved, accepted, still active". A not-accepted termination leaves the run active. That is 80's existing failure path (Residual Risks), not this premise.
- Reachability: `Reachable`, and it holds now. The premise is supported by code at one owner; no per-runtime proof is needed.
- Review consequence: AR-008 (Low). The design should cite this instead of deferring a per-kind proof to implementation.

## Unresolved Approved-Behavior Or Current-State Gaps

| Item | Why It Matters | Required Action | Status |
| --- | --- | --- | --- |
| A `create` in flight when its run is deleted or stopped | It can leave the ownerless computer that SR-004 exists to prevent | AR-006 | Resolved (SR-005) |

## Review Decision

`Pass`

## Findings

### AR-007: the design says the module cycle is removed; through a third module it remains

- Type: Design Impact
- Severity: Low. Category 6 (Dependency Graph). A writing problem: the edges are right, and nothing built changes.
- Protected: none at risk. Principle 11 break 1 is resolved only by this record.
- Scope status: `Within Approved Scope`. Changes approved behavior: No.
- Problem:
  - The Dependency Rules define a module as the top folder. They say "After the fix, `application-orchestration → application-computers` has no edge", and the walk and triggers say the cycle is "removed" or "Fixed".
  - By that definition, `application-computers` still closes cycles through a third module: `→ application-orchestration → application-engine →` and `→ application-orchestration → application-platform →`. Their middle edges are pre-existing.
  - Break 1 says "unless the design records why". The record is missing.
  - Without it, code review's check of the real graph (Principle 11) finds cycles that the plan says do not exist.
- Evidence: the Dependency Graph Verdict above (madge 8, top- and second-level collapse, base and HEAD, with the fix simulated).
- Required update:
  - In Dependency Rules, record the cycles that remain with their closing pre-existing edges, and why no placement in this ticket avoids them: the base set of 77 folders; `logging → api`; 739's `computers → agent-collaboration`.
  - Change "removed" and "Fixed" to "direct cycle removed".
  - Add a follow-up in `follow-ups.md` for the pre-existing back edges `application-orchestration/services → application-engine/services` and `→ application-platform/runtime`. The ticket keeps them; it does not add them.
- Recommended recipient: Solution Designer (text only). Implementation may proceed on the design as written.

### AR-008: the `isRunActive` premise is deferred to implementation per runtime, though one generic owner proves it

- Type: Design Impact
- Severity: Low. Category 1 (Use Cases And Behavior Basis: Material Premise). A writing problem.
- Protected: REQ-001, REQ-010, DEC-004, DEC-010.
- Scope status: `Within Approved Scope`. Changes approved behavior: No.
- Problem: `design-spec.md:341-348` says "Not yet shown … Implementation proves it per runtime kind". `docs/design-cases.md` Case 22's 752 note says the same. The premise does not depend on the runtime kind: `AgentRunManager.finishPublishedAgentRunTermination` enforces it for every kind (MP-004).
- Answer to the SR-006 question: neither deferring nor naming each runtime's order. Cite the generic owner:
  - `agent-run-manager.ts:274-282`: `terminateAgentRun` resolves after `finish`;
  - `:218` and `:247`: both prepare paths finish through it;
  - `:327-349`: an accepted termination throws if the run is still active, and removes it from the registry before returning.
  - Then drop the per-kind proof. One test is enough: an accepted termination leaves `hasActiveRun` false. Add the existing team-member test.
- Required update:
  - Replace the "Not yet shown" sentence with this citation.
  - Keep "a not-accepted termination leaves the run active" as 80's residual.
  - Update Case 22's 752 note to match.
- Recommended recipient: Solution Designer (text only).

Earlier findings: AR-001 to AR-006 are resolved.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 9.5 | AR-008 (Low) |
| 2 | Data Contract And Persisted Data | 10 | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 9.5 | AR-007 (Low) |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — (AR-005 resolved) |
| 11 | Design Walk | 10 | — (AR-006 resolved) |

- Overall: 9.9 / 10. Every category is at the 9.5 bar or above.
- Every category was re-scored for SR-006. ARCH-REV-004's category 6 score of 10 rested on a file-level check, which Principle 11 does not accept for modules; it is corrected here.
- Lows passed with: AR-007 (category 6) and AR-008 (category 1).

## Classification

- AR-007, AR-008: `Design Impact` (Low, non-blocking; text only)

## Recommended Recipient

The Solution Designer, who asked for the Pass and releases the package to implementation. AR-007 and AR-008 are text updates he can make alongside it.

## Residual Risks

- **A future path that deletes lookup rows.** It would bring back IMP-13. The rule is written at both ends and guarded by the regression test; PRL-8 proposes the DESIGN.md lesson.
- **A run whose termination fails.** `endBinding` ignores the result of `terminateAgentRun` (`:394`), so a run that could not be terminated stays active and can still create a computer after its binding is deleted. This is 80's existing behavior for a failed termination, not a 752 path; it is noted for the record.
- **Team member runs.** Resolved by the implementation's evidence: members are registered in `AgentRunManager`, and the team commits their termination through it.
- **The module tangle of the server.** At the base, 77 top folders form one strongly connected set. Any new module that uses a core module and is used by a feature joins it. That is the follow-up AR-007 asks for, not this ticket's work.
- Carried from ARCH-REV-002:
  - a crash between the `ready` write and the relay's append;
  - a peer still pairing at removal;
  - failed-start folders;
  - FU-752-03;
  - shared limits.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`. MP-001 to MP-004 are reachable and handled. MP-004 holds now, at `AgentRunManager`.
- Score: overall 9.9/10. Category 1 = 9.5 (AR-008, Low). Category 6 = 9.5 (AR-007, Low). All others 10.
- Notes:
  - SR-006's port removes the direct module cycle this change created. That is the right move: the interface goes to the asker.
  - The cycles left through a third module close only through pre-existing edges, and no placement here avoids them. The design must record them (AR-007).
  - The `isRunActive` premise needs no per-runtime proof (AR-008).
