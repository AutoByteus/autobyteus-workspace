# Design Review Report

autobyteus-80: application runs can be deleted and show their real status, on one run machinery (SR-008).

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/application-runs-delete-and-status-80/requirements-doc.md`. Approved at SR-004; the Use Cases table UC-001…UC-024 is evidence-only.
- Upstream Investigation Notes: `tickets/in-progress/application-runs-delete-and-status-80/investigation-notes.md`
- Upstream Solution Revision Record: `tickets/in-progress/application-runs-delete-and-status-80/solution-revision-record.md` (SR-001…SR-008)
- Reviewed Design Spec: `tickets/in-progress/application-runs-delete-and-status-80/design-spec.md` (SR-008, commit `416427d3bb`)
- Supplemental Task Artifacts Reviewed:
  - `use-case-spines.md` (SR-008, §12)
  - `handoff-sr-008.md`
  - `follow-ups.md` (FU-004, FU-005)
- Relevant Solution Revision IDs: SR-008, which answers ARCH-REV-005.
- Architecture Review Revision Record: `tickets/in-progress/application-runs-delete-and-status-80/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-006`
- Current Review Round: `6`
- Trigger: the Solution Designer's handoff `handoff-sr-008.md` (Large / High).
- Prior Review Round Reviewed: `5` (`ARCH-REV-005`, Fail)
- Latest Authoritative Round: `6`
- Current-State Evidence Basis:
  - The design at `416427d3bb`.
  - Base code `dc9113da0e`.
  - Implementation steps 1–4 (`a32722eb86`, `876021724b`).
  - For the dependency check I computed the module-level import graph of `autobyteus-server-ts/src` for the base and for the branch, both directions, and diffed them. The script is at `/tmp/ar5/modgraph.py` and `/tmp/ar5/newedges.py`. It reads relative imports and dynamic `import()`, at top-level folder granularity, with `services/*` split per subfolder.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: unchanged.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: None.

## Review Order And Weight

Ownership and the Dependency Graph went first, with code evidence. Where the round's question was "is this module cycle acceptable", I asked whose ownership it shows before asking how to cut it. A cycle between two modules usually means one of them holds something the other owns. The finding below names that ownership and the standard fix.

The line used for dependency findings, agreed with the user (2026-12-09): a dependency break is a finding when this change creates or extends it. Two-way module dependencies that predate the change and that it does not extend go to a follow-up (FU-006).
- The base already has 23 two-way folder pairs in the area, for example `agent-execution` ↔ `agent-collaboration` and `agent-execution` ↔ `agent-team-execution`.
- Against the base, the change creates exactly two:
  - `agent-execution` ↔ `compositions`: AR-014, fixed in SR-008.
  - `application-orchestration` ↔ `run-history`: AR-016.
- No other new module-level direction appears. The change's other new import lines run along directions that already existed, many of them from the supervisor's file rename.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`. Unchanged since ARCH-REV-004/005.
- Approved requirements / intended behavior understood: unchanged.
- Scope guardrail confirmed: unchanged. The design deliberately keeps `StudioRunModelConfigService` as is (`design-spec.md:767`).
- Every prospective blocking `Design Impact` finding is traceable to an approved requirement, acceptance criterion, or use-case ID: `Yes`. AR-016 traces to UC-002 and UC-003, whose spines add the forward edges.
- Remaining material ambiguity: None.
- Use cases missing from the design: None.
- Statements about existing code the design relies on, opened at their cited lines:
  - **AR-014.** SR-008 types the supervisor's `applicationHost` from `runtime-management/domain/application-owned-run.ts` and `run-history/services/application-run-visibility.ts`, and forbids `agent-execution/**` and `agent-team-execution/**` → `compositions/**`, asserted by the boundary test. The implementation still imports the `LateApplicationHost` type (`process-run-supervisor-input.ts:26`); the implementation engineer is holding that change, as agreed. Confirmed.
  - **AR-015.** Confirmed:
    - Every graph end now has a path. I checked every server path in the table, and each exists on the branch.
    - The kept `agent-execution` ↔ `run-history` two-way dependency is recorded with FU-004.
    - The table of dependencies static imports do not show lists the bind, the `WorkspaceManager` registration (FU-005), the profile attach and the liveness `getInstance()`.
    - The `composeCollaboration` input has one name, `applicationHost`.
  - **The new cycle (AR-016).**
    - The design's forward edges, all `Allowed` in the SR-008 graph:
      - `application-orchestration/services/application-orchestration-host-service.ts:26-27,50-51` imports the `AgentRunHistoryService`/`TeamRunHistoryService` types for `ApplicationRunRemoval` (UC-002, DS-004);
      - `application-orchestration/services/application-agent-activity-service.ts:1` imports `ApplicationRunRows` (UC-002 Agent activity).
    - The base's back edges, `run-history` → `application-orchestration`:
      - (a) `run-history/store/agent-run-metadata-types.ts:1` and `agent-run-metadata-store.ts:10,15` import the run record's `ApplicationExecutionContext` and `ApplicationExecutionProducerProjector` from `application-orchestration/domain`.
        - That type is owned by the SDK contracts package; `application-orchestration/domain/models.ts:13` only re-exports it.
        - `application-orchestration/domain` imports nothing from `run-history` or from orchestration's services.
      - (b) `run-history/services/studio-run-model-config-service.ts:5,34,47,60,102,142` imports the `ApplicationRunOwnershipReader` type. It is declared inside its implementation's file, `application-orchestration/services/application-run-ownership-service.ts:15-31`.

    → AR-016.

| UC ID | Status | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Has Its Spines; Target Outcome / Path / Spine Coherence | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001…UC-024 | as ARCH-REV-005 | Pass | Pass | Pass | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Are Clear? | Linked To Relevant Core Artifacts? | Internally Complete? | Consistent With Related Core Artifacts? | Status And Approval Applicability Are Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `use-case-spines.md` §12, `follow-ups.md` FU-004/005, `handoff-sr-008.md` | Pass | Pass | Pass | Pass | Pass | — |

## Task Design Health Assessment Verdict

Carried: `Pass`.

## Data Contract Verdict

Carried from ARCH-REV-002: `Pass`.

## Persisted-Data Transition Verdict (When Applicable)

Carried: `Not Affected`, `Pass`.

## Spine Inventory Verdict

Carried: `Pass`.

## Boundary Encapsulation Verdict

Carried: `Pass`.

## Existing Capability / Subsystem Reuse Verdict

Carried: `Pass`.

## Ownership Overlap Verdict

`Pass` for the design's area, as ARCH-REV-005.

Note for AR-016 and FU-006: "does an application hold this run?" has two pre-existing ports.
- One is the run-ownership ports in `runtime-management/domain/application-owned-run.ts`: `ApplicationRunOf` and `ApplicationRunOwnersReader`, which the design uses for routing and visibility.
- The other is `ApplicationRunOwnershipReader.hasLiveRunOwnership` in `application-orchestration/services`, which `StudioRunModelConfigService` uses for its model-change guard.

The design keeps the second one as is, so the overlap itself is a follow-up. Only its type location is part of AR-016.

## Dependency Graph Verdict

The planned graph is explicit: `Pass`.
- Ends are named by path.
- Each edge has its user.
- The forbidden rows are listed and asserted by the boundary tests.
- The dependencies static imports do not show are declared with where they are wired.
- Principle 13 holds, with the kept lookup and registration recorded in FU-004 and FU-005.

| Common Dependency Break (Principle 11) | Found In The Planned Graph Or The Kept Code? | Evidence (Edge, `path:line`) | Verdict |
| --- | --- | --- | --- |
| A cycle between modules, directly or through a third | Yes | **Created by this change:** `application-orchestration/services` → `run-history/services` (planned rows, above) closes a cycle with the base's `run-history/services/studio-run-model-config-service.ts:5` → `application-orchestration/services/application-run-ownership-service.ts` (type). The graph allows the forward edges but does not record or remove the cycle they create. The kept `agent-execution` ↔ `run-history` cycle is recorded with its reason and FU-004: `Pass — deviation recorded, reason holds` (pre-existing, extended by one forward edge only). `agent-execution` ↔ `compositions` is forbidden (AR-014 resolved) | Fail (AR-016) |
| An edge pointing back against a spine whose need none of Principle 11's cases resolves | Yes | The back edge `run-history` → `application-orchestration/services` exists only to name the type of a port, and that port is declared inside its implementer | Fail (AR-016) |
| A shared, core, or lower-level module depending on a feature or higher-level module | Yes | `run-history` (shared run records) → `application-orchestration/services` (the app feature's implementation) for a port type; and → `application-orchestration/domain` for an SDK contract type that `application-orchestration` only re-exports | Fail (AR-016) |
| A boundary bypass | No | — | Pass |
| A hidden dependency | No | Declared (SR-008 table) | Pass |
| A hidden edge or a missing edge | No | — | Pass |

## Interface Boundary Verdict

Carried: `Pass`. Empty indirection (Principle 8): `Pass`.

## Subsystem / Capability-Area Allocation Verdict

Carried: `Pass`.

## Reusable Owned Structures Verdict

Carried: `Pass`.

## Shared Structure Tightness Verdict

Carried: `Pass`.

## File Responsibility Mapping Verdict

Carried: `Pass`.

## Subsystem / Folder / File Placement Verdict

Carried: `Pass`. The placement of the `ApplicationRunOwnershipReader` port is scored under AR-016.

## Removal / Decommission Completeness Verdict

Carried: `Pass`.

## Legacy / Backward-Compatibility Verdict

Carried: `Pass`.

## Change / Refactor Safety Verdict

`Pass`. AR-014 and AR-016 are type-only moves in code. No runtime behavior changes.

## Example Adequacy Verdict

Carried: `Pass`.

## Design Walk Verdict

`Pass`. I walked the dependencies of UC-002 and UC-003 against the module graph, which found AR-016. No rule is left for implementation.

## Material Premise Validation (Only When Needed)

None new.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`

## Findings

### AR-016: The change creates an `application-orchestration` ↔ `run-history` module cycle; the root cause is a port and a contract type held by the wrong owner

- Type: Design Impact. Severity: `Medium`. Category 5 (Dependencies And Interfaces).
- Protects: UC-002 and UC-003 (REQ-001, REQ-008, REQ-010) and the design's planned graph (Principle 11). Within Approved Scope. Changes approved behavior: No.
- Problem:
  - **What the code shows.** The design adds `application-orchestration/services` → `run-history/services` for two things:
    - deleting an app's runs: `ApplicationRunRemoval`, a `Pick` of the history services, in `application-orchestration-host-service.ts:26-27,50-51`;
    - reading their rows: `ApplicationRunRows` in `application-agent-activity-service.ts:1`.

    That direction is right. It follows the deletion spine (DS-004) and the Agent-activity read: the app asks the owner of stored run records. But `run-history` already imports `application-orchestration` (base code), so the two modules now depend on each other. The SR-008 graph lists the forward edges as `Allowed` without recording the cycle, and this is not the recorded `agent-execution` ↔ `run-history` cycle. I missed it in ARCH-REV-005, where these edges were already planned.
  - **Why the back edges exist: an ownership problem.**
    1. **A port held by its implementer.** `StudioRunModelConfigService` (run-history) needs to know whether an application holds a run. The port it uses, `ApplicationRunOwnershipReader`, is declared inside the implementing service's file (`application-orchestration/services/application-run-ownership-service.ts:15-31`). So the shared run-records module must depend on the app feature's implementation to name a question about runs.
       - This codebase already keeps the ports for "which application owns a run" in one neutral place: `runtime-management/domain/application-owned-run.ts` (`ApplicationRunOf`, `ApplicationRunOwnersReader`). The design uses those for routing and visibility.
       - The model-config guard's port sits apart from them, on the wrong side.
    2. **A contract type borrowed through a re-exporter.** The run record's `ApplicationExecutionContext` is owned by `@autobyteus/application-sdk-contracts`. `run-history` reads it through `application-orchestration/domain/models.ts:13`, which only re-exports it, and parses it with `ApplicationExecutionProducerProjector` from the same folder.
       - The real owner is the contracts package, and `run-history` can depend on it directly.
       - `application-orchestration/domain` imports nothing from `run-history`, so this edge is not part of the cycle. It is the same misplacement, though, and the graph should state it.
  - **Cost.** With the cycle in place, the two modules can't be changed, tested or layered independently. Every later deletion or visibility change has to reason about both, and a future dependency checker or boundary test would reject the graph as planned.
- **The industry practice and how it applies.**
  - *Acyclic Dependencies Principle* and *Dependency Inversion*: the abstraction belongs with the stable, lower module, or with its consumer, not with its implementer. *Ports and adapters*: a port is declared where it is asked, and the adapter implements it.
  - Applied here: keep the forward edges, which follow the spines, and remove the back edge by moving the port, not by inverting the deletion and rows edges.
- Required update:
  1. Move the port `StudioRunModelConfigService` needs, `hasLiveRunOwnership(input)` with `ApplicationRunBindingProvenance`, into `runtime-management/domain/application-owned-run.ts` beside `ApplicationRunOf` and `ApplicationRunOwnersReader`.
     - Name it there, for example `ApplicationRunLiveOwnershipReader`. `ApplicationRunOwnershipService` implements it.
     - The tool-producer method (`requireLiveApplicationToolProducer`) stays on the service's own type, because its readers are app-side.
     - `StudioRunModelConfigService` behavior stays as the design keeps it.
  2. Have `run-history` take `ApplicationExecutionContext` (and the producer type) from `@autobyteus/application-sdk-contracts`. In the graph, either record `application-orchestration/domain` as a leaf module `run-history` may read (it imports neither `run-history` nor orchestration's services), or move the projector beside its readers.
  3. Add the forbidden row `run-history/**` → `application-orchestration/services/**`, asserted by the boundary test, and record the one allowed direction `application-orchestration/services` → `run-history/services` with its users (UC-002, DS-004).
  4. Record the remaining overlap as a follow-up: two ports answer "does an application hold this run" (`hasLiveRunOwnership` vs `applicationRunOf`/`ownersOfRuns`). The design keeps `StudioRunModelConfigService` as is, so merging them is outside this ticket. It is part of FU-006.
- Why proportionate: type moves and two graph rows. No runtime code path changes.
- Recipient: Solution Designer.

## Review Scorecard

The architecture review's own scorecard (`fd011e6`): `10` with no finding, `9.5` with one `Low`, `9` with two or more `Low`, `8` with a `Medium`, `7` with a `High`. The bar is 9.5.

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | 10 | — (carried) |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Ownership | 10 | — (the port's misplacement is scored once, in category 5, where its check found it) |
| 5 | Dependencies And Interfaces | 8 | AR-016 (Medium) (AR-014 and AR-015 resolved) |
| 6 | Decisions Complete | 10 | — |

- Overall: `9.7/10`.
- Below the bar of 9.5: category 5 (8; AR-016).

## Classification

`Design Impact`.

## Recommended Recipient

Solution Designer (`/solution_designer`).

## Residual Risks

- **FU-006 (new, not urgent), the pre-existing two-way module dependencies.** 23 two-way folder pairs in the area predate this ticket. Examples:
  - `agent-execution` ↔ `agent-collaboration`, `agent-team-execution`, `run-history`, `runtime-management`, `services/agent-streaming`, `workspaces`;
  - `agent-collaboration` ↔ `run-history`;
  - `application-orchestration` ↔ `application-platform`.

  Industry practice for a codebase in this state is a ratchet:
  - measure the cycles with a tool (`madge --circular` or a dependency-cruiser `no-circular` rule);
  - record today's set as a baseline and fail the build on any new cycle;
  - then remove the existing ones one at a time by the ownership question above: which module owns the fact or port each side needs.

  This includes the two-port overlap from AR-016 step 4.
- Implementation holds the AR-014 type change. AR-016 adds two type moves.
- Carried: app-team admission with a real package; FU-003 is Task autobyteus-82.

## Latest Authoritative Result

- Review Decision: `Fail`.
- Material-Premise Gate: `Pass`.
- Score: overall `9.7/10`. Below 9.5: category 5 = 8 (AR-016).
- Notes: round 6 (`ARCH-REV-006`). AR-014 and AR-015 are resolved. The one new cycle this change creates comes from a misplaced port and a re-exported contract type. The fix is type moves, keeping the spine-direction edges.
