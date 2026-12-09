# Design Review Report

autobyteus-80: application runs can be deleted and show their real status, on one run machinery (SR-005).

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/application-runs-delete-and-status-80/requirements-doc.md` (Approved at SR-004, unchanged in SR-005)
- Upstream Investigation Notes: `tickets/in-progress/application-runs-delete-and-status-80/investigation-notes.md` (A-01…A-28, passes 2 to 4)
- Upstream Solution Revision Record: `tickets/in-progress/application-runs-delete-and-status-80/solution-revision-record.md` (SR-001…SR-005)
- Reviewed Design Spec: `tickets/in-progress/application-runs-delete-and-status-80/design-spec.md` (SR-005, Ready)
- Supplemental Task Artifacts Reviewed:
  - `use-case-spines.md` (SR-005, including §10 Pass 4, U6, U19, U22)
  - `handoff-sr-005.md`
  - `follow-ups.md`
  - the probes, unchanged
- Relevant Solution Revision IDs: SR-005, a design-only revision after the ARCH-REV-002 Pass. It supersedes SR-004.
- Architecture Review Revision Record: `tickets/in-progress/application-runs-delete-and-status-80/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-003`
- Current Review Round: `3`
- Trigger: the Solution Designer's handoff `handoff-sr-005.md` (commit `448109d6fa`; Large / High).
- Prior Review Round Reviewed: `2` (`ARCH-REV-002`, Pass)
- Latest Authoritative Round: `3`
- Current-State Evidence Basis:
  - Platform worktree at `448109d6fa`. Its code equals base `dc9113da0e`; the implementation has not been committed yet.
  - The design is read, not built. The walks are code readings.
- Principles cited by their renumbered numbers (2026-12-09).

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: unchanged. SR-005 changes run-service and publisher construction, which every run passes through.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: None.

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: `Confirmed`
- Approved requirements and intended behavior understood: unchanged since ARCH-REV-002. Two use-case outcomes change, and both stay within REQ-010's "the same machinery":
  - **U2.** An invalid app team is refused at start with the admission's coded error. Today it fails later, while its members are built. Either way the app's `startAgentTeam` rejects.
  - **U19.** The standalone host now routes Stop and refuses app runs as the studio does.
- Relevant existing behavior and evidence confirmed: ARCH-REV-002's basis, plus the SR-005 statements below.
- Scope guardrail confirmed: as before. FU-003 is now Task autobyteus-82.
- Every prospective blocking `Design Impact` finding traces to an approved ID: `Yes`. AR-010 traces to REQ-010 (standalone host parity) and BEH-003 (refusal of an app run's delete).
- Remaining material ambiguity: None.
- Statements about existing code the design relies on, opened at their cited lines:

  **Run services before and after SR-005**
  - The scope's run services differ from the supervisor's only in four inputs:
    - `standaloneRuns: APPLICATION_HOST_STANDALONE_RUNS`;
    - no `peerRunOf`/`applicationRunOf`;
    - the exists-only team admission.

    Evidence: kernel builder `application-execution-scope-kernel-builder.ts:263-347` against supervisor `general-process-run-supervisor.ts:321-351`. Confirmed.
  - `peerRunOf`/`applicationRunOf` are read only by the terminates (`agent-run-service.ts:155,162`; `team-run-service.ts:308,311`). Making them required affects only Stop. Confirmed.

  **Root eligibility without the stub**
  - The root manager refuses an app run from its record at every entry SR-005 cites. `isCollaborationEligibleStandaloneRun` = `!applicationExecutionContext && !systemRunOwner` (`standalone-agent-run-eligibility.ts:8-9`), checked at:
    - `resolveRoot` `:140`;
    - `storedRemoteLinkCheck` `:161`;
    - `stopRootNow` `:219`;
    - `stopRootForTaskClosureNow` `:241`;
    - `:341`.

    Confirmed.
  - `createAgentRun` writes the record before it activates (`agent-run-service.ts:286-292`). So `activate` → `resolveRootAndEnsureAgent` → `resolveRoot` reads the app context and returns null, and the run takes `lifecycleService.activateRunAgent` (`:386-389`), exactly as with the stub. Confirmed.
  - The stub also had `inputRefusal`/`postUserMessage`. Their only user is `AgentRunCommandCoordinator` (`agent-run-command-coordinator.ts:67,143`), the studio's command path, which the app scope never calls. Confirmed.

  **Who calls terminate**
  - The only app-platform callers of a run service's terminate are the scope's port (`application-execution-scope.ts:53,71`), reached from the host (`application-orchestration-host-service.ts:363,365`). Mapping them to `…AsOwner` removes the loop without a second instance. Confirmed.

  **Team admission**
  - The process `DefinitionAdmissionService` admits application-owned Teams. Its sources are `bundleService.listApplicationOwnedTeamSources()` (`host-definition-services.ts:72-79`, `definition-admission-service.ts:122-165`), and it uses the same `teams.getDefinitionById` plus its scan's validation. Confirmed.

  **Non-live publish**
  - The non-live publish branch (`published-artifact-publication-service.ts:100-106, 183-199`) runs only with a `fallbackRuntimeContext`, that is, before the run is published by an activation that holds its profile. Relaying through `executionProfile(application)` at that point does not hit a detached profile. Confirmed.

  **`applicationHost` and app-run visibility**
  - `applicationHost?` is optional (`general-process-run-supervisor-input.ts:62`). It is read with `?.` at `general-process-run-supervisor.ts:330,350,399`, and only the studio passes it (`build-studio-server.ts:256,333,387`). Confirmed.
  - The same app-run visibility reaches the **agent** history service through a second optional input that SR-005 does not mention: `composeCollaboration({ applicationRunVisibility? })` (`collaboration-composition.ts:198, 358, 363`). Only the studio passes it (`build-studio-server.ts:361`); the standalone host does not (`start-standalone-application-host.ts`, `composeCollaboration` call).
  - Inside both history services the visibility is optional with silent no-ops:
    - `agent-run-history-service.ts:82-85, 202, 206, 271` (`this.applicationRuns?.requireDeletable`);
    - `team-run-history-service.ts:71-73, 90-91, 137, 141`.

    → AR-010.

| Behavior ID | Kind | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Target Outcome / Path / Spine Coherence | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001, BEH-002, BEH-004…BEH-007 | User / Contract | Pass | Pass | Pass | Confirmed | — |
| BEH-003 (refusal of an app run's delete) | User | Pass | Pass | Fail in the standalone host: the agent history service gets no visibility, so its refusal is a silent no-op, while the team history service now gets one | Needs Correction | AR-010 |
| UC-006 U1–U5, U7–U18, U20–U22 | Contract / Operational / User | Pass | Pass | Pass | Confirmed | — |
| UC-006 U6 (owner's vs routed Stop) | Contract | Pass | Pass | Pass (no loop; one instance) | Confirmed | — |
| UC-006 U19 (standalone host parity) | Operational | Pass | Pass | Fail ("both hosts route and refuse app runs alike" holds for run services and team history, not for agent history) | Needs Correction | AR-010 |

## Use Case Coverage Verdict

`Pass`. AR-009 is resolved: SCN-014 is U22 / DS-025, with its walk row and test. All other scenarios are as in ARCH-REV-002.

| Requirement Scenario | Listed As | Has Its Spines? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| SCN-001…013 | BEH-001…007, U1–U21 | Pass | Pass | Unchanged |
| SCN-014 | U22 (UC-006) | Pass (DS-025) | Pass | Small wording point: "app tools refuse: the app is not installed". The routes actually resolve to none and are not offered (`application-agent-tool-capability.ts:57-74`). Same outcome |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Are Clear? | Linked To Relevant Core Artifacts? | Internally Complete? | Consistent With Related Core Artifacts? | Status And Approval Applicability Are Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `use-case-spines.md` | Pass | Pass | Pass | Fail (Low): §10 cites old principle numbers | Pass | AR-012 |
| `handoff-sr-005.md`, `follow-ups.md` | Pass | Pass | Pass | Pass | Pass | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass | Refactor + larger requirement; new trigger "behavior by absence; one component in two roles" | — |
| Root-cause classification is explicit and evidence-backed | Pass | Lines above | — |
| Refactor decision is explicit | Pass | Yes; deviations: none | — |
| Refactor decision is supported by the concrete design sections | Pass | Interfaces, Dependency Rules, Removal plan, Pass 4 | — |

## Data Contract Verdict

Carried from ARCH-REV-002: `Pass`. No stored or exchanged shape changes in SR-005. `executionProfile(kind)` is an in-memory read of the existing profile.

## Persisted-Data Transition Verdict

Carried from ARCH-REV-002: `Not Affected`, `Pass`.

## Spine Inventory Verdict

| Spine ID | Scope | Readable? | Narrative Clear? | Facade Vs Owner Clear? | Naming Clear? | One Owner Per Node, In Call Order? | Off-Spine Off Main Line? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-007, DS-008, DS-012 (the one run services) | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-013 (owner's and routed Stop) | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-011 (one publisher, relay by the run's profile) | Return | Pass | Pass | N/A | Pass | Pass | Pass | Pass |
| DS-025 (U22) | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| Others | — | — | — | — | — | — | — | Pass (carried from ARCH-REV-002) |

## Boundary Encapsulation Verdict

| Boundary / Owner | Authoritative Public Entry Point Is Clear? | Internal Owned Mechanisms Stay Internal? | Caller Bypass Risk Is Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `AgentRunService` / `TeamRunService` (one each) | Pass | Pass | Pass | Pass | `…AsOwner` is only for the scope, enforced by an architecture test |
| `ApplicationExecutionScope` over `ApplicationRunAccess` | Pass | Pass | Pass | Pass | Members listed with their users |
| `PublishedArtifactPublicationService` (one) | Pass | Pass | Pass | Pass | Relay from the run's profile |
| Run-history app-run visibility | Pass | Pass | Fail | Fail | AR-010: an absent visibility silently drops the owner refusal and the listing filter |

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Existing Capability Area Was Checked? | Reuse / Extension Decision Is Sound? | New Support Piece Is Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Root eligibility | Pass | Pass | N/A | Pass | The one root manager's record rule |
| Team admission | Pass | Pass | N/A | Pass | `DefinitionAdmissionService` |
| Non-live relay | Pass | Pass | N/A | Pass | The run's profile |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| "App run is never a collaboration root" | eligibility rule (`:8-9`, root manager); stub (`standalone-run-ports.ts:80-87`) | One owner (eligibility) | Pass | — |
| Where a Stop goes | routing in `terminate…`; the instance a caller held | One owner, intent by name | Pass | — |
| Which relay serves a non-live run | the publisher instance; the run's record (`:198`) | One owner (record via profile) | Pass | — |
| App team admission | kernel exists-only; `DefinitionAdmissionService` | One owner | Pass | Invalid app teams refused earlier, with the same outcome (start rejected) |
| MCP session ledgers | General; Application authority | Separate | Pass | Separate state, closed with their own profile |
| App-run visibility for history | supervisor's required `applicationHost.runVisibility` (team history); collaboration's optional `applicationRunVisibility` (agent history) | Not listed | Fail | AR-010: one fact reaches two history services by two routes. One is now required and the other is still optional, so in the standalone host they disagree |

## Dependency Direction / Forbidden Shortcut Verdict

| Owner / Boundary | Allowed Dependencies Are Clear? | Forbidden Shortcuts Are Explicit? | Direction Is Coherent With Ownership? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Run machinery ↔ application platform | Pass | Pass | Fail (Low) | Fail | AR-011: "`runRows`, built by the supervisor" needs `createApplicationExecutionRunRows` and its type, both in `application-platform/execution`. Today `agent-execution` imports nothing from `application-platform`, and the design forbids that direction |
| `ApplicationRunAccess` members | Pass | Pass | Pass | Pass | AR-006 resolved |

Composition root and late connection (Principle 13): `Fail`. AR-010:
- SR-005 makes `applicationHost` required so that "no behavior is decided by an absent collaborator".
- The same visibility reaches `AgentRunHistoryService` through `composeCollaboration`'s optional `applicationRunVisibility`.
- Both history services keep `?.`/`?? null` no-ops.

The design walk's row "Principles 8 and 13 over every new or kept seam | Fixed" does not hold for this seam. The application profile's late attach still meets the conditions (carried from ARCH-REV-002).

## Interface Boundary Verdict

| Interface | Subject Is Clear? | Responsibility Is Singular? | Identity Shape Is Explicit? | Generic Boundary Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `terminateAgentRun` / `terminateAgentRunAsOwner` (team alike) | Pass | Pass (one intent each) | Pass | Low (architecture test) | Pass |
| `AgentRunManager.executionProfile(kind)` | Pass | Pass | Pass | Low | Pass |
| `executionProfileKindOf(agentRunId)` vs `profileKindOf(config)` | Pass | Pass | Pass | Low | Pass (AR-008 resolved) |

Empty indirection (Principle 8): `Pass`. No recorded deviations remain, and none is needed.

## Subsystem / Capability-Area Allocation Verdict

Carried from ARCH-REV-002: `Pass`. The supervisor now builds the one publisher and the one run services. AR-011 covers where `runRows` is built.

## Reusable Owned Structures Verdict

Carried from ARCH-REV-002: `Pass`.

## Shared Structure Tightness Verdict

Carried: `Pass`. Derived consumers (Principle 14): `Pass`. The readers of `ApplicationRunAccess` are listed. One vocabulary (Principle 9): `Pass` (AR-008 resolved).

## File Responsibility Mapping Verdict

`Pass`. The run services, ports, publisher, supervisor and scope rows match their owners. The stale scope row is corrected (AR-007).

## Subsystem / Folder / File Placement Verdict

Carried: `Pass`. AR-011 is scored under Dependency Direction.

## Removal / Decommission Completeness Verdict

`Pass`. The following are removed, each with its replacement named:
- `APPLICATION_HOST_STANDALONE_RUNS` and its doc references;
- the optional `peerRunOf?`/`applicationRunOf?`/`applicationHost?`;
- the scope's run services and admission;
- the Application publisher;
- the publication fallbacks and helpers.

The remaining optional `applicationRunVisibility` is a seam, not dead code, and is scored as AR-010.

## Legacy / Backward-Compatibility Verdict

Carried: `Pass`.

## Change / Refactor Safety Verdict

| Area | Sequence Is Realistic? | Temporary Seams Explicit? | Cleanup Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Steps 1–7; implementation holding steps 2–3's run-service and publisher parts | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

`Pass`. The examples for the app's Stop, root eligibility and deletion order are corrected (AR-007).

## Design Walk Verdict

`Fail`, in one row: AR-010 (scored in category 4).

My walks against the code:
- **U6.** The app's Stop goes host → scope → `…AsOwner` → `stopRoot` (null by record) → manager → record. The user's Stop goes routed → `applicationRunOf` → host → the app's path. No loop, one instance.
- **U1, U2, U5 root eligibility.** The record is written before activation, so the root manager returns null and the run takes the lifecycle path.
- **U2 admission.** Bundle-owned teams go through `DefinitionAdmissionService`.
- **U4 non-live publish.** It happens only while the run is activating.
- **U22.** As DS-025.
- **U19.** The run services route and refuse in both hosts once `applicationHost` is required. Team history also gets visibility through the supervisor.
  - Agent history in the standalone host gets none: `composeCollaboration` is called without `applicationRunVisibility`.
  - So the standalone host's `AgentRunHistoryService` would list an app's agent run with no owner and would not refuse its user delete (`agent-run-history-service.ts:202-206, 271`), while its `TeamRunHistoryService` would. That contradicts the walk's "Fixed" row and the parity statement.

## Material Premise Validation

None new. MP-001 to MP-003 are carried from ARCH-REV-002. AR-010 is structural: it rests on the composition code, not on an assumed scenario.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`

## Findings

### AR-010: The app-run visibility seam stays optional, so SR-005's sweep for behavior by absence and its U19 parity are incomplete

- Type: Design Impact. Severity: `Medium`. Category 4.
- Protects:
  - REQ-010: the standalone host behaves the same (SCN-013, U19).
  - BEH-003: an app run's delete is refused with its message.
  - Scope: Within Approved Scope. Changes approved behavior: No.
- Problem:
  - SR-005 removes "behavior by absence" by making the supervisor's `applicationHost` required. It states that the standalone host's "run services and history visibility" then know app runs, and that both hosts "route and refuse app runs alike" (Removal plan; Design Walk U19 "Fixed"; Pass 4).
  - The fix covers the run services and `TeamRunHistoryService` (`general-process-run-supervisor.ts:399`). It does not cover `AgentRunHistoryService`, which gets the visibility from `composeCollaboration`'s **optional** `applicationRunVisibility` (`collaboration-composition.ts:198, 358, 363`). The studio passes it (`build-studio-server.ts:361`); the standalone host does not.
  - Inside both history services the visibility stays optional, with silent no-ops: `this.applicationRuns?.requireDeletable(...)`, `this.applicationRuns ? … : null/NO_APPLICATION_RUNS` (`agent-run-history-service.ts:82-85, 202, 206, 271`; `team-run-history-service.ts:71-73, 90-91, 137, 141`). Both files are modified by this design (application entries).
  - Result: in the standalone host the two history services disagree about whether a run is an application's. The agent one silently skips the owner refusal and the listing filter. This is the shape SR-005 set out to remove ("one fact or decision with two routes; a missing collaborator becomes a silent no-op", Principle 13), so the walk's "Fixed" row does not hold.
  - It breaks no supported path in the standalone host today, because it serves no Runs list. It costs later, because whatever reads agent history there gets the wrong answer silently.
- Evidence: the lines above.
- Required update:
  1. Make the app-run visibility a required input of `AgentRunHistoryService`, `TeamRunHistoryService` and `composeCollaboration`, and remove the `?.`/`?? null` branches.
  2. Have both hosts pass the same late host's `runVisibility`. The standalone host now creates one for `applicationHost`.
  3. Give the visibility one route: either both history services get it from the supervisor's `applicationHost`, or both get it from the composition root.
  4. Add a standalone-host test: an app's agent run and team run are both refused for the user delete.
  5. Correct the U19 walk row and Pass 4 to name this seam.
- Why proportionate: two constructor inputs become required, plus one argument in the standalone host. It is the same change SR-005 already makes for `applicationHost`.
- Recipient: Solution Designer.

### AR-011: "`runRows` built by the supervisor" makes the run machinery depend on the application platform

- Type: Design Impact (statement and dependency direction). Severity: `Low`. Category 4.
- Problem:
  - Dependency Rules puts `runRows: ApplicationExecutionRunRows, built by the supervisor over the process catalogs` into `ApplicationRunAccess`.
  - The factory `createApplicationExecutionRunRows` and the type `ApplicationExecutionRunRows` live in `application-platform/execution` (`application-execution-run-rows.ts`, `application-execution-scope-contracts.ts`).
  - Today `agent-execution` imports nothing from `application-platform`, and `use-case-spines.md` §5 forbids "the run machinery importing application-platform types beyond `ApplicationExecutionContext`".
  - Built as written, the supervisor gains that back-edge, or the rewritten boundary test fails.
- Required update: say where the rows are built. Either the composition root builds them over the supervisor's catalog reads and passes them in the platform's build input, or the factory moves to `run-history` with a run-history type. Keep "the platform never gets catalog services".
- Recipient: Solution Designer.

### AR-012: Pass 4 cites the old principle numbers

- Type: Design Impact (statement). Severity: `Low`. Category 10.
- Problem: `use-case-spines.md` §10 says it applies the renumbered principles, but its table cites "18 (two owners of one rule)" three times (l.576-578), and the §4.4 heading reads "Overlap check (Principle 18)" (l.349). In the renumbered set that is Principle 10, the ownership overlap check; 18 is now the design document.
- Required update: change those references to 10.
- Recipient: Solution Designer.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Behavior Basis And Product Reality | 10 | — (AR-009 resolved) |
| 2 | Data Contract And Persisted-Data Transition | 10 | carried from ARCH-REV-002 |
| 3 | Data-Flow Spine Inventory and Clarity | 10 | — |
| 4 | Ownership Clarity and Boundary Encapsulation | 8 | AR-010 (Medium), AR-011 (Low) (AR-006 resolved) |
| 5 | API / Interface / Query / Command Clarity | 10 | — |
| 6 | Shared-Structure / Data-Model Tightness and Reusable Owned Structures | 10 | — (AR-008 resolved) |
| 7 | Separation of Concerns and File Placement | 10 | carried |
| 8 | No Backward-Compatibility / No Legacy Retention | 10 | carried |
| 9 | Cleanup Completeness | 10 | — |
| 10 | Design Actionability | 9 | AR-012 (Low) (AR-007 resolved) |

- Overall: `9.7/10`.
- Below the bar of 9: category 4 (8; AR-010).

## Classification

`Design Impact` (AR-010 Medium; AR-011, AR-012 Low).

## Recommended Recipient

Solution Designer (`/solution_designer`).

## Residual Risks

- SR-005's main change is sound and an improvement:
  - one run service and one publisher, with no instance deciding by absence;
  - an owner's Stop by name;
  - the stub's rule left to the record.

  Implementation can keep building the parts outside steps 2–3's run-service, publisher and composition work. AR-010 and AR-011 only touch the compositions and the history services' inputs.
- App team admission now goes through the process scan. A valid app team must still be admitted. Suggestion: make the planned test use a real application team package, not a synthetic definition, because the scan validates references that the scope's exists-only check did not.
- `createLateApplicationHost` answers "not an application's run" before it is bound and after release (`late-application-host.ts:20-41`). This is unchanged and meets Principle 13's conditions, because nothing reads it before the platform binds it, after listen. It is noted because the standalone host now uses it too.
- Carried: the merge is read, not built; team-run removal is not prototyped; FU-003 is Task autobyteus-82.

## Latest Authoritative Result

- Review Decision: `Fail`.
- Material-Premise Gate: `Pass` (no new premise).
- Score: overall `9.7/10`. Below 9: category 4 = 8 (AR-010).
- Notes: round 3 (`ARCH-REV-003`) of SR-005. AR-006 to AR-009 are resolved, and SR-005's run-service and publisher changes hold against the code. One Medium remains: the visibility seam left optional.
