# Design Review Report

autobyteus-80: application runs can be deleted and show their real status, on one run machinery (SR-007).

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/application-runs-delete-and-status-80/requirements-doc.md`. Approved at SR-004; the Use Cases table UC-001…UC-024 was added in SR-006 and is evidence-only.
- Upstream Investigation Notes: `tickets/in-progress/application-runs-delete-and-status-80/investigation-notes.md`
- Upstream Solution Revision Record: `tickets/in-progress/application-runs-delete-and-status-80/solution-revision-record.md` (SR-001…SR-007)
- Reviewed Design Spec: `tickets/in-progress/application-runs-delete-and-status-80/design-spec.md` (SR-007, commit `53d21ef7a5`)
- Supplemental Task Artifacts Reviewed:
  - `use-case-spines.md` (SR-007, including §5 and §11)
  - `handoff-sr-006.md`
  - `follow-ups.md`
  - `DESIGN.md` "Anti-patterns from this repository"
- Relevant Solution Revision IDs: SR-007, a clarification after the ARCH-REV-004 Pass: the late host's bind step (AR-013) and a planned dependency graph table.
- Architecture Review Revision Record: `tickets/in-progress/application-runs-delete-and-status-80/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-005`
- Current Review Round: `5`
- Trigger:
  - The user asked me (2026-12-09) to re-review with the architecture reviewer's own scorecard criteria from the skill update `fd011e6`: six categories, a bar of 9.5, and any real architecture problem at least `Medium`. "If it's a fail it's a fail."
  - SR-007 had been recorded as "no re-review (statements only)". It is reviewed here because the user asked.
- Prior Review Round Reviewed: `4` (`ARCH-REV-004`, Pass, scored under the previous skill)
- Latest Authoritative Round: `5`
- Current-State Evidence Basis:
  - Design at `53d21ef7a5`.
  - Base code at `1b9c6c9737`, for the edges the design keeps.
  - Implementation commits `a32722eb86` (step 1) and `876021724b` (steps 2–4) are on the branch. They are cited only where they show a planned edge built as the plan states; this is not a code review.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: unchanged.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: None.

## Review Order And Weight

Reviewed in the order of the design path. The weight went first to ownership (Boundary, Capability Reuse, Overlap) and to the Dependency Graph, with code evidence: I read the imports of the kept and new edges myself. The project has no dependency checker (no dependency-cruiser, madge or knip in any `package.json`); its architecture tests are in `autobyteus-server-ts/tests/architecture/`.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: unchanged since ARCH-REV-004.
- Relevant existing behavior and evidence confirmed: ARCH-REV-002…004's basis.
- Scope guardrail confirmed: In Scope, Out Of Scope, Preserved Behavior Boundary and Review Authority are unchanged. FU-003 is Task autobyteus-82.
- Approved change, preserved behavior, and outside scope understood: Yes.
- Every prospective blocking `Design Impact` finding is traceable to an approved requirement, acceptance criterion, or use-case ID: `Yes`.
  - AR-014 traces to UC-022 and UC-003 (the supervisor input).
  - AR-015 traces to REQ-010 / UC-006…UC-024 (the area's graph).
- Remaining material ambiguity: None.
- Use cases missing from the design: None (as ARCH-REV-004).
- Statements about existing code the design relies on, opened at their cited lines:
  - **AR-013's bind step.** The composition order now names the late host's creation, `lateHost.bind(runtime.hostManagement)` after the platform build, and the release on close (`design-spec.md` Dependency Rules). The UC-022 spine says the same. This matches `build-studio-server.ts:387` and `late-application-host.ts:22-41`. Confirmed.
  - **Supervisor input type.** In the base, the supervisor input imported `ApplicationRunOf` (`runtime-management/domain`) and `ApplicationRunVisibility` (`run-history/services`) (`1b9c6c9737:…/general-process-run-supervisor-input.ts:26-27`). SR-007's graph instead plans "Process run supervisor → `LateApplicationHost` type". That type lives in `compositions/late-application-host.ts`, and the implementation built it so: `agent-execution/runtime/process-run-supervisor-input.ts:26,66`. → AR-014.
  - **Kept edges between `agent-execution` and `run-history`, in both directions.**
    - `agent-execution` imports `run-history` in more than ten files: the metadata service and types, the catalog service, `run-model-config`, the team history service and catalog, and the tree location service.
    - `run-history` imports `agent-execution`: for example `agent-run-history-service.ts:8,11` and `team-run-history-service.ts:9`, plus the catalogs, the resume config and the live projection.
    - `run-history/services/standalone-run-liveness.ts:26-27` reaches `AgentRunManager.getInstance()` through a dynamic `import()`.
    - The new rows edge (`agent-execution` → `run-history/services/application-run-rows.ts`) adds to this. → AR-015.
  - **Workspaces registration.** `createLateApplicationHost` registers the visibility into the process `WorkspaceManager` singleton (`late-application-host.ts:32` → `workspace-manager.ts:61`). It is read at `:206`, and `null` means no filter. SR-006/SR-007 now create a late host in the standalone host too. → AR-015.

| UC ID | Status | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Has Its Spines; Target Outcome / Path / Spine Coherence | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001, UC-002 | New | Pass | Pass | Pass (DS-003, DS-004, DS-006) | Confirmed | — |
| UC-003 | Changed | Pass | Pass | Pass (DS-023) | Confirmed | — |
| UC-004, UC-020, UC-021 | Changed | Pass | Pass | Pass (DS-001, DS-002, DS-005, DS-021) | Confirmed | — |
| UC-005 | New | Pass | Pass | N/A (documentation) | Confirmed | — |
| UC-006…UC-019 | Refactored / Passing through / Changed | Pass | Pass | Pass (DS-007…DS-022) | Confirmed | — |
| UC-022 | Refactored | Pass | Pass | Pass (bind and release stated; AR-013 resolved) | Confirmed | — |
| UC-023 | Passing through | Pass | Pass | Pass (DS-024) | Confirmed | — |
| UC-024 | Changed | Pass | Pass | Pass (DS-025) | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Are Clear? | Linked To Relevant Core Artifacts? | Internally Complete? | Consistent With Related Core Artifacts? | Status And Approval Applicability Are Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `use-case-spines.md` | Pass | Pass | Pass | Pass | Pass | — |
| `DESIGN.md` anti-pattern entry, `follow-ups.md` | Pass | Pass | Pass | Pass | Pass | — |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass | Unchanged since SR-006 | — |
| Root-cause classification is explicit and evidence-backed | Pass | — | — |
| Refactor decision is explicit | Pass | — | — |
| Refactor decision is supported by the concrete design sections | Pass | — | — |

## Data Contract Verdict

Carried from ARCH-REV-002: `Pass`. SR-007 changes no stored or exchanged shape.

## Persisted-Data Transition Verdict (When Applicable)

Carried from ARCH-REV-002: `Not Affected`, `Pass`.

## Spine Inventory Verdict

Carried from ARCH-REV-004: `Pass`. The UC-022 spine now includes the bind step.

## Boundary Encapsulation Verdict

Carried from ARCH-REV-004: `Pass`.

Note: the supervisor needs only `applicationRunOf` and `runVisibility`. Typing its input from `LateApplicationHost` is scored as a dependency problem (AR-014), not as a boundary one.

## Existing Capability / Subsystem Reuse Verdict

Carried: `Pass`.

## Ownership Overlap Verdict

Carried from ARCH-REV-004: `Pass`. I repeated the overlap check for the late host: one per composition root, the only source of app-run visibility and `applicationRunOf`. It holds.

## Dependency Graph Verdict

The planned graph is the table SR-007 added under the design spec's Dependency Rules, together with `use-case-spines.md` §5.

The planned graph is explicit: `Fail` (AR-015).
- **Ends named by owner and path or module:**
  - Several rows name classes only: "`AgentRunManager` → profiles (data), registry, memory recorder, input normalizer, run passes"; "Studio views → managers"; "Router, cross-run delivery, peer receiver, listing, busy-run and running-run recorders → `RunningAgents`".
  - The forbidden rows name modules (`application-platform`, `agent-execution`, `agent-team-execution`), which is enough for a checker.
  - The table doesn't name the kept module edges in both directions between `agent-execution` and `run-history`.
- **Each edge with its user, and forbidden shortcuts listed:** `Pass`.
- **Dependencies static imports do not show, declared with where they are wired:**
  - The Application profile's late attach and the late host's bind are declared.
  - The late host's registration into the `WorkspaceManager` singleton (`late-application-host.ts:32`) is not.
  - The liveness check's `AgentRunManager.getInstance()` through a dynamic `import()` (`standalone-run-liveness.ts:26-27`) appears only in §5 prose. The table that "restates" §5 doesn't list it.
- **Collaborators from the composition root (Principle 13):** `Pass`. They are required inputs. The late host's unbound answer is now covered by a stated bind step and a test.

| Common Dependency Break (Principle 11) | Found In The Planned Graph Or The Kept Code? | Evidence (Edge, `path:line`) | Verdict |
| --- | --- | --- | --- |
| A cycle between modules, directly or through a third | Yes | (1) Planned: `agent-execution/runtime` → `compositions/late-application-host.ts` (`LateApplicationHost` type; table row "Process run supervisor → … `LateApplicationHost` type"; built at `process-run-supervisor-input.ts:26`), while `compositions/` imports `agent-execution` (`build-studio-server.ts`, `collaboration-composition.ts`). (2) Kept: `agent-execution` ↔ `run-history` (above), not recorded, with no reason given | Fail (AR-014; AR-015) |
| An edge pointing back against a spine whose need none of Principle 11's cases resolves | Yes | The run machinery depends on the composition root's type. The need is two read functions whose types already live in `runtime-management/domain` and `run-history/services` | Fail (AR-014) |
| A shared, core, or lower-level module depending on a feature or higher-level module | Yes | `agent-execution` (core) → `compositions` (composition root, the highest level) | Fail (AR-014) |
| A boundary bypass | No | — | Pass |
| A hidden dependency: a lookup or after-construction connection that fails Principle 13's conditions, or an undeclared dependency static imports do not show | Yes | The `WorkspaceManager` registration (`late-application-host.ts:32`, `workspace-manager.ts:61,206`) is undeclared; it is new in the standalone host. The liveness lookup is undeclared in the table | Fail (AR-015) |
| A hidden edge or a missing edge | No | Each table row names its user. The rows edge serves UC-002 | Pass |

## Interface Boundary Verdict

`Pass`, carried. Empty indirection (Principle 8): `Pass`.

The `composeCollaboration` input is still named two ways: `applicationRunVisibility` in the removal plan and AR-010 text, and `applicationHost` in the composition order and the graph table. It is folded into AR-015's naming update.

## Subsystem / Capability-Area Allocation Verdict

Carried: `Pass`.

## Reusable Owned Structures Verdict

Carried: `Pass`.

## Shared Structure Tightness Verdict

Carried: `Pass`. Derived consumers (Principle 14): `Pass`. One vocabulary (Principle 9): `Pass`.

## File Responsibility Mapping Verdict

Carried: `Pass`.

## Subsystem / Folder / File Placement Verdict

Carried: `Pass`.

## Removal / Decommission Completeness Verdict

Carried: `Pass`.

## Legacy / Backward-Compatibility Verdict

Carried: `Pass`.

## Change / Refactor Safety Verdict

`Pass`. Implementation has built steps 1–4. The fixes below touch one type import (AR-014) and the design's graph table (AR-015). No implemented behavior changes.

## Example Adequacy Verdict

Carried: `Pass`.

## Design Walk Verdict

`Pass`. AR-013 is resolved: the standalone host walk now reads create, pass, build, bind, then listen and `recoverAfterListen`, and release on close. No rule is left for implementation. The dependency walk found the breaks above, scored under Dependency Graph.

## Material Premise Validation (Only When Needed)

None new. MP-001 to MP-003 are carried.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`

## Findings

### AR-014: The planned graph makes the run machinery depend on the composition root

- Type: Design Impact. Severity: `Medium`. Category 5 (Dependencies And Interfaces).
- Protects: UC-022 and UC-003 (REQ-010) and the design's own forbidden-direction rule (`use-case-spines.md` §5). Within Approved Scope. Changes approved behavior: No.
- Problem:
  - SR-007's planned graph allows "Process run supervisor (`agent-execution/runtime`) → … `LateApplicationHost` type". That type is declared in `compositions/late-application-host.ts`, the composition root's module, which itself imports `agent-execution` (`build-studio-server.ts`, `collaboration-composition.ts`).
  - Planned this way, the core run machinery depends on the highest-level module, and the two form a cycle: `agent-execution` → `compositions` → `agent-execution`.
  - The implementation built it as planned: `process-run-supervisor-input.ts:26` imports the type and `:66` uses `Pick<LateApplicationHost, "applicationRunOf" | "runVisibility">`.
  - The need is two read functions whose types already live lower down. The base input imported them directly (`ApplicationRunOf` from `runtime-management/domain/application-owned-run.ts`, `ApplicationRunVisibility` from `run-history/services/application-run-visibility.ts`).
  - Cost: any later change to the composition root's late host now ripples into the run machinery's types. A checker enforcing "core does not import `compositions`" would fail on this edge.
- Evidence: the lines above.
- Required update:
  - In the graph table, replace the row's `LateApplicationHost` type with `{ applicationRunOf: ApplicationRunOf; runVisibility: ApplicationRunVisibility }`, from their own modules. If a named type is wanted, declare it in `runtime-management/domain`, and have `compositions/late-application-host.ts` implement it.
  - Add a forbidden row: `agent-execution`, `agent-team-execution` → `compositions`.
  - The implementation change is one type import.
- Why proportionate: one type and two table rows; no behavior changes.
- Recipient: Solution Designer.

### AR-015: The planned graph is not explicit enough to check, and omits kept two-way edges and dependencies that static imports do not show

- Type: Design Impact. Severity: `Medium`. Category 5 (Dependencies And Interfaces).
- Protects: REQ-010 (UC-006…UC-024; the area's graph). Within Approved Scope. Changes approved behavior: No.
- Problem:
  1. **The kept cycle is not recorded.** The design keeps and extends edges both ways between `agent-execution` and `run-history`:
     - `agent-execution` imports run-history's metadata, catalogs, run-model config and team history, and SR-006 adds `application-run-rows.ts`;
     - `run-history`'s history services, catalogs, resume config and live projection import `agent-execution` (for example `agent-run-history-service.ts:8,11`; `team-run-history-service.ts:9`);
     - the liveness check reaches `AgentRunManager.getInstance()` by a dynamic `import()` (`standalone-run-liveness.ts:26-27`).

     The table shows only the forward direction ("Process run supervisor → history catalogs, `application-run-rows.ts`"; "History services → catalogs"). It doesn't show `run-history` → `agent-execution` or why the two-way dependency is acceptable. Principle 11 requires a cycle the design keeps to be recorded with its reason.
  2. **A registration is undeclared.** `createLateApplicationHost` registers its visibility into the process `WorkspaceManager` singleton (`late-application-host.ts:32` → `workspace-manager.ts:61`; read at `:206`, where `null` means no filter). This connection doesn't appear as a static import, and the graph doesn't declare it. SR-006/SR-007 add it to the standalone host.
  3. **Some ends are named by class only,** not by path or module, for example "profiles (data), registry, memory recorder, input normalizer, run passes" and "Studio views → managers". The `composeCollaboration` input is named two ways (`applicationRunVisibility` / `applicationHost`).
  - Cost: code review is to compare the real imports with this table (SR-007's own note). As written, the kept cycle and the two undeclared connections would either be flagged as unplanned or pass unexamined.
- Evidence: the lines above.
- Required update:
  - Name each end by path or module.
  - Add the kept `run-history` → `agent-execution` edges with their users, and record the two-way dependency with the Principle 11 case that holds, or the reason it is kept. If it should be untangled, record a follow-up; untangling is not required by this ticket.
  - Declare the `WorkspaceManager` registration and the liveness lookup, each with where it is wired and why Principle 13's conditions hold.
  - Use one name for the `composeCollaboration` input.
- Why proportionate: the update is to the graph table only. No design decision changes.
- Recipient: Solution Designer.

## Review Scorecard

Scored with the architecture review's own scorecard (`fd011e6`): six categories, `10` with no finding, `9.5` with one `Low`, `9` with two or more `Low`, `8` with a `Medium`, `7` with a `High`.

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | 10 | — (carried from ARCH-REV-002) |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Ownership | 10 | — |
| 5 | Dependencies And Interfaces | 8 | AR-014 (Medium), AR-015 (Medium) |
| 6 | Decisions Complete | 10 | — (AR-013 resolved) |

- Overall: `9.7/10`.
- Below the bar of 9.5: category 5 (8; AR-014, AR-015).

## Classification

`Design Impact`.

## Recommended Recipient

Solution Designer (`/solution_designer`).

## Residual Risks

- Implementation of steps 1–4 is on the branch. AR-014 asks for a one-line type change in `process-run-supervisor-input.ts`. AR-015 changes only the design's table, so code review can then compare against a complete plan.
- With no dependency checker in the project, code review traces imports by hand.
  - Suggestion, not a finding: a small architecture test asserting the forbidden rows (`agent-execution` / `agent-team-execution` must not import `compositions`, `application-platform` or `application-orchestration` services) would make the plan enforceable.
- Carried:
  - app-team admission is to be tested with a real package;
  - the standalone Workspaces gain app-folder visibility, which is intended parity;
  - FU-003 is Task autobyteus-82.

## Latest Authoritative Result

- Review Decision: `Fail`.
- Material-Premise Gate: `Pass`.
- Score: overall `9.7/10`. Below 9.5: category 5 = 8 (AR-014, AR-015).
- Notes: round 5 (`ARCH-REV-005`), re-scored with the reviewer's own criteria at the user's request. AR-013 is resolved. The design's decisions stand; the two findings are about the planned dependency graph only.
