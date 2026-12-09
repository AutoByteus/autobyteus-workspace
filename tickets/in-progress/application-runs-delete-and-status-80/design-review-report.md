# Design Review Report

autobyteus-80: application runs can be deleted and show their real status, on one run machinery (SR-009).

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/application-runs-delete-and-status-80/requirements-doc.md` (Approved at SR-004; Use Cases table evidence-only)
- Upstream Investigation Notes: `tickets/in-progress/application-runs-delete-and-status-80/investigation-notes.md`
- Upstream Solution Revision Record: `tickets/in-progress/application-runs-delete-and-status-80/solution-revision-record.md` (SR-001…SR-009)
- Reviewed Design Spec: `tickets/in-progress/application-runs-delete-and-status-80/design-spec.md` (SR-009, commit `52e6b23335`)
- Supplemental Task Artifacts Reviewed:
  - `use-case-spines.md` (SR-009, §13)
  - `handoff-sr-009.md`
  - `follow-ups.md`
- Relevant Solution Revision IDs: SR-009, which answers ARCH-REV-006 AR-016.
- Architecture Review Revision Record: `tickets/in-progress/application-runs-delete-and-status-80/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-007`
- Current Review Round: `7`
- Trigger: the Solution Designer's handoff `handoff-sr-009.md` (Large / High).
- Prior Review Round Reviewed: `6` (`ARCH-REV-006`, Fail)
- Latest Authoritative Round: `7`
- Current-State Evidence Basis:
  - Design at `52e6b23335`, read against the branch code.
  - The module-graph scripts from round 6 (`/tmp/ar5/modgraph.py`, `newedges.py`).
  - A file-level reachability script (`/tmp/ar5/reach.py`). It parses multi-line imports, which the `^import` grep the design used to check the leaf does not.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: unchanged.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: None.

## Review Order And Weight

Dependencies first, because SR-009 changes only types and graph rows. The line agreed with the user still applies: findings are dependency breaks this change creates or extends, plus false statements the planned graph rests on. The pre-existing tangle is FU-006.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`. Unchanged.
- Every prospective blocking `Design Impact` finding is traceable to an approved requirement, acceptance criterion, or use-case ID: `Yes`. AR-017 traces to UC-002 and UC-003 and to SR-009's planned graph, which is the design's answer to AR-016.
- Remaining material ambiguity: None.
- Use cases missing from the design: None.
- Statements about existing code the design relies on, opened at their cited lines:
  - **The moved port.** `ApplicationRunBindingProvenance` and `ApplicationRunOwnershipInput` (`application-orchestration/services/application-run-ownership-service.ts:15-23`) are plain types with no imports of their own. `runtime-management/domain/application-owned-run.ts` imports nothing today. Moving them, plus a `LiveApplicationRunOwnershipReader` with `hasLiveRunOwnership`, adds no new module edge. Confirmed.
  - **The contract type.** `ApplicationExecutionContext` is owned by `@autobyteus/application-sdk-contracts` and only re-exported at `application-orchestration/domain/models.ts:13`. Reading it from the contracts package is sound. Confirmed.
  - **The projector.** `application-orchestration/domain/application-execution-producer-projector.ts` imports only `@autobyteus/application-sdk-contracts` (l.1-4). Confirmed.
  - **"`application-orchestration/domain/**` is a leaf module, importing only `@autobyteus/application-sdk-contracts` and itself (checked: `grep -h "^import" application-orchestration/domain/*.ts`); the boundary test asserts it stays a leaf."** False.
    - `application-orchestration/domain/application-catalog-transition-plan.ts:3` imports `../../application-bundles/services/application-bundle-service.js`.
    - `application-orchestration/domain/application-agent-input-validator.ts:11` imports `../../application-communication-limits.js`.
    - Both are multi-line `import … from` statements, so a `^import` grep shows only `import {` / `import type {` and never the path.
    - `application-bundles/services/application-bundle-service.ts` in turn reaches settings, the package registry and, transitively, most of the server, including `application-orchestration/services/**` (`reach.py`: a chain through `services/server-settings-service.ts` … `agent-execution/services/agent-run-manager.ts` … `application-orchestration/services/application-orchestration-host-service.ts`).

    → AR-017.

| UC ID | Status | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Has Its Spines; Target Outcome / Path / Spine Coherence | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001…UC-024 | as ARCH-REV-006 | Pass | Pass | Pass | Confirmed | — |

## Supplemental Artifact Coherence Verdict

`Pass`. `use-case-spines.md` §13 records AR-016 and its lesson.

## Task Design Health Assessment Verdict

Carried: `Pass`.

## Data Contract Verdict

Carried: `Pass`.

## Persisted-Data Transition Verdict (When Applicable)

Carried: `Not Affected`, `Pass`.

## Spine Inventory Verdict

Carried: `Pass`.

## Boundary Encapsulation Verdict

Carried: `Pass`.

## Existing Capability / Subsystem Reuse Verdict

`Pass`. The live-ownership port joins the existing run-ownership ports in `runtime-management/domain` instead of starting a new place.

## Ownership Overlap Verdict

`Pass`. The two ports for "does an application hold this run" now sit side by side in one file. Merging them stays in FU-006, because the design keeps `StudioRunModelConfigService` as is.

## Dependency Graph Verdict

The planned graph is explicit: `Fail` (AR-017). One of its rules rests on a false premise and cannot hold as stated. Everything else is explicit, as in ARCH-REV-006.

| Common Dependency Break (Principle 11) | Found In The Planned Graph Or The Kept Code? | Evidence (Edge, `path:line`) | Verdict |
| --- | --- | --- | --- |
| A cycle between modules, directly or through a third | No new one | The planned edges, with AR-016's moves, leave no direct two-way pair between `run-history` and `application-orchestration/services|stores`. `run-history` reads only the projector file from `application-orchestration/domain`, and that file imports only the contracts package. Cycles through a third module via `application-bundles` and settings predate the change and are FU-006 | Pass |
| An edge pointing back against a spine whose need none of Principle 11's cases resolves | No | The `run-history` → orchestration-services back edge is removed (port moved) | Pass |
| A shared, core, or lower-level module depending on a feature or higher-level module | No new one | `run-history` → `runtime-management/domain` (neutral ports) and → the contracts package | Pass |
| A boundary bypass | No | — | Pass |
| A hidden dependency | No | Declared (SR-008 table) | Pass |
| A hidden edge or a missing edge | No | — | Pass |
| *(Planned graph explicit)* A rule the graph relies on that is false against the code | Yes | "`application-orchestration/domain/**` is a leaf … the boundary test asserts it stays a leaf": false at `application-catalog-transition-plan.ts:3` and `application-agent-input-validator.ts:11` | Fail (AR-017) |

## Interface Boundary Verdict

Carried: `Pass`. `LiveApplicationRunOwnershipReader` has one subject and one method, and the tool-producer method stays on the service's own type.

## Subsystem / Capability-Area Allocation Verdict

Carried: `Pass`.

## Reusable Owned Structures Verdict

Carried: `Pass`.

## Shared Structure Tightness Verdict

Carried: `Pass`.

## File Responsibility Mapping Verdict

`Pass`. The four file rows SR-009 adds match the moves.

## Subsystem / Folder / File Placement Verdict

`Pass`.

## Removal / Decommission Completeness Verdict

Carried: `Pass`.

## Legacy / Backward-Compatibility Verdict

Carried: `Pass`.

## Change / Refactor Safety Verdict

`Pass`. Type moves only.

## Example Adequacy Verdict

Carried: `Pass`.

## Design Walk Verdict

`Pass`, apart from AR-017: the boundary test the design plans, built as stated, fails on today's code. Implementation would then have to decide how to scope it, which is a rule left for implementation.

## Material Premise Validation (Only When Needed)

None new.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`

## Findings

### AR-017: The leaf rule for `application-orchestration/domain` is false as stated, so the planned boundary test cannot pass

- Type: Design Impact. Severity: `Medium`. Category 5 (Dependencies And Interfaces).
- Protects: UC-002 and UC-003 and the planned graph that answers AR-016 (Principle 11). Within Approved Scope. Changes approved behavior: No.
- Problem:
  - SR-009 allows `run-history/store/agent-run-metadata-*.ts` → `application-orchestration/domain/application-execution-producer-projector.ts` on the ground that "`application-orchestration/domain/**` is a leaf module, importing only `@autobyteus/application-sdk-contracts` and itself". It also plans "the boundary test asserts it stays a leaf".
  - The folder is not a leaf: `application-catalog-transition-plan.ts:3` imports `application-bundles/services/application-bundle-service.ts`, and `application-agent-input-validator.ts:11` imports `application-communication-limits.ts`.
  - The check that found it a leaf, `grep -h "^import"`, can't see the path of a multi-line import.
  - Built as stated, the planned boundary test fails on current code. The implementer then has to choose between weakening it, exempting files, or moving them, which is a rule the design leaves open. The `application-bundles` import also leads, through settings, to most of the server, including orchestration's services. A "leaf" that reaches the module it is meant to be safe from is not a safe basis for an allowed edge.
  - The architecture itself is sound. What `run-history` actually needs, the projector file, imports only the contracts package, so the fix is to state the rule for the right unit.
- Evidence: the lines above.
- Required update (one of these):
  1. **Scope the rule to the file `run-history` reads.** Allow `run-history/**` → `application-orchestration/domain/application-execution-producer-projector.ts` only, forbid the rest of `application-orchestration/**`, and have the boundary test assert that this one file imports only `@autobyteus/application-sdk-contracts`.
  2. **Or move the projector to its readers' neutral side.** It is a parser of a contracts type used by `run-history`, `agent-tools` and `application-orchestration`. Moving it to a module that imports only the contracts package, for example next to the run-ownership ports or a small `application-contracts` helper folder, lets `run-history/**` → `application-orchestration/**` be forbidden whole.

  Either way:
  - correct the leaf statement;
  - check imports with a parser-based tool rather than `^import` (`tsc --traceResolution` or `madge`; `/tmp/ar5/reach.py` parses multi-line imports);
  - drop "stays a leaf" for the whole folder, or move its two outside imports.
- Why proportionate: one graph rule and one test assertion; option 2 adds one file move. No runtime path changes.
- Recipient: Solution Designer.

## Review Scorecard

The architecture review's own scorecard (`fd011e6`); the bar is 9.5.

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | 10 | — (carried) |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Ownership | 10 | — |
| 5 | Dependencies And Interfaces | 8 | AR-017 (Medium) (AR-016 resolved) |
| 6 | Decisions Complete | 10 | — |

- Overall: `9.7/10`.
- Below the bar of 9.5: category 5 (8; AR-017).

## Classification

`Design Impact`.

## Recommended Recipient

Solution Designer (`/solution_designer`).

## Residual Risks

- AR-016's ownership fix is right and resolved: the port moves to `runtime-management/domain` and the contract type is read from the contracts package. Only the statement that justifies the remaining edge needs correcting.
- Transitive reachability: from `application-orchestration/domain`, imports reach 1,177 server files, through `application-bundles`, settings and the package registry. This is the pre-existing tangle in FU-006. The ratchet with a real dependency checker is the industry way out, and it would also have caught AR-017's grep blind spot.
- Carried:
  - the implementation engineer holds AR-014's and AR-016's type changes;
  - app-team admission with a real package;
  - FU-003 is Task autobyteus-82.

## Latest Authoritative Result

- Review Decision: `Fail`.
- Material-Premise Gate: `Pass`.
- Score: overall `9.7/10`. Below 9.5: category 5 = 8 (AR-017).
- Notes: round 7 (`ARCH-REV-007`). AR-016 is resolved. One false premise in the planned graph remains (AR-017). The fix is to scope the leaf rule to the projector file or move the projector.
