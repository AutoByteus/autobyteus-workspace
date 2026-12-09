# Design Review Report

autobyteus-80: application runs can be deleted and show their real status, on one run machinery (SR-011).

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/application-runs-delete-and-status-80/requirements-doc.md` (Approved at SR-004; Use Cases table evidence-only)
- Upstream Investigation Notes: `tickets/in-progress/application-runs-delete-and-status-80/investigation-notes.md`
- Upstream Solution Revision Record: `tickets/in-progress/application-runs-delete-and-status-80/solution-revision-record.md` (SR-001…SR-011)
- Reviewed Design Spec: `tickets/in-progress/application-runs-delete-and-status-80/design-spec.md` (SR-011, commits `9d051d07a7`, `f8b5bd13e2`)
- Supplemental Task Artifacts Reviewed:
  - `use-case-spines.md` (SR-011, §15)
  - `handoff-sr-011.md`
  - `code-review-report.md` (CRR-003, CR-004) and `evidence/CRR-003-module-graph*.cjs`, `CRR-003-module-graph-diff.txt`
  - `follow-ups.md` (FU-001…FU-006)
- Relevant Solution Revision IDs: SR-011, which answers code review CRR-003 CR-004.
- Architecture Review Revision Record: `tickets/in-progress/application-runs-delete-and-status-80/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-009`
- Current Review Round: `9`
- Trigger: the Solution Designer's handoff `handoff-sr-011.md` (Large / High, design-impact rule after code review).
- Prior Review Round Reviewed: `8` (`ARCH-REV-008`, Pass)
- Latest Authoritative Round: `9`
- Current-State Evidence Basis:
  - Reviewer skill as updated on 2026-12-09: eleven scorecard categories, the dependency check of Review Sequence step 3, and Principle 11's "first, whether it is a need at all" and its scope line.
  - Branch code at `f8b5bd13e2` (implementation `e7ebf6a440` plus documents). The design reads this as "the implementation engineer's head".
  - Imports parsed with the TypeScript 5.9.3 AST, using the code reviewer's `CRR-003-module-graph.cjs` and my own import lister (`/tmp/ar11/imports.cjs`: import, export-from, dynamic `import()`, `import()` types).
  - Three module graphs: base `1b9c6c9737`, head, and a copy of head with the SR-011 move applied (`/tmp/ar11/sim`). Results are in the Dependency Graph Verdict.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: unchanged. SR-011 is a file move with import paths only.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: None.

## Review Order And Weight

Dependencies first, because SR-011 changes only the planned graph, one file's home and its importers. Line agreed with the user and now stated in Principle 11: the dependency findings are the breaks this change adds or extends. A cycle is the change's when the change creates it, whichever of its edges is the new one. The pre-existing tangle is FU-006.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`. Unchanged since ARCH-REV-004; SR-011 changes no runtime path.
- Every prospective blocking `Design Impact` finding is traceable to an approved requirement, acceptance criterion, or use-case ID: `Yes` (none blocking).
- Remaining material ambiguity: None.
- Use cases missing from the design: None.
- Statements about existing code the design relies on, opened at their cited lines and checked with the AST parser:
  - **Importers of the projector:**
    - `run-history/store/agent-run-metadata-store.ts:15`;
    - `agent-tools/published-artifacts/publish-artifacts-tool.ts:18`;
    - `application-orchestration/stores/application-execution-event-journal-store.ts:12`;
    - `application-orchestration/services/application-agent-target-authorization-service.ts:12`;
    - the frozen copy `app-data-migrations/frozen/server/run-history/store/agent-run-metadata-store.ts:15`, which reads its own frozen projector.

    This matches the design. Confirmed.
  - **`APPLICATION_EXECUTION_CONTEXT_KEY`** is declared at `application-orchestration/domain/models.ts:11`. It is used by `agent-execution/backends/autobyteus/autobyteus-agent-run-backend-factory.ts:37` and `publish-artifacts-tool.ts:8`. Confirmed.
  - **"`agent-execution`'s only four imports" from `application-orchestration`:**
    - `agent-run-config.ts:1`, `agent-run-provisioning-service.ts:25`, `agent-run-execution-profile.ts:7`, all type `ApplicationExecutionContext` through `models.ts`;
    - the backend factory's key, at line 37.

    Confirmed.
  - **Not stated by the design.** `agent-team-execution/local/flat-team-execution-callbacks.ts:2` also imports the type `ApplicationExecutionContext` from `application-orchestration/domain/models.ts`. The new forbidden row `agent-team-execution/**` → `application-orchestration/**` covers it, but the change inventory does not list the file (AR-018).
  - **One owner of the codec.** `ApplicationExecutionProducerProjector` is the only parser of the context and producer shapes. A search for `projectContext`, the error texts and `application_execution_context` outside the frozen migrations found no second one. Confirmed.

| UC ID | Status | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Has Its Spines; Target Outcome / Path / Spine Coherence | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001…UC-024 | as ARCH-REV-004…008 | Pass | Pass | Pass | Confirmed | — |

## Supplemental Artifact Coherence Verdict

`Pass`. `use-case-spines.md` §15 records CR-004, the move, the option not taken (the contracts package) and why. The handoff, the design spec and the revision record agree.

## Task Design Health Assessment Verdict

Carried: `Pass`.

## Data Contract Verdict

Carried from ARCH-REV-002: `Pass`. No stored or exchanged shape changes; the key's value (`application_execution_context`) stays the same.

## Persisted-Data Transition Verdict (When Applicable)

Carried: `Not Affected`, `Pass`. The frozen migration copy keeps its own projector, untouched.

## Spine Inventory Verdict

Carried from ARCH-REV-004: `Pass`.

## Boundary Encapsulation Verdict

Carried: `Pass`.

## Existing Capability / Subsystem Reuse Verdict

`Pass`. The projector stays the one codec of the run's application context; it moves, nothing is duplicated.

## Ownership Overlap Verdict

`Pass` (carried from ARCH-REV-007). The two ports for one fact are in FU-006.

| Item | Owners (`path:line`) | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| Parsing a run's application execution context and producer | `ApplicationExecutionProducerProjector` only (to move to `agent-execution/domain/application-execution-context.ts`) | One owner, homed with the run's record (`agent-run-config.ts` carries the context) | Pass | — |

## Dependency Graph Verdict

The design's Dependency Rules are its planned graph (Principle 11).

Module graph of the current code:
- **Tool:** TypeScript 5.9.3 AST, with the code reviewer's `CRR-003-module-graph.cjs`. A module is a top-level folder; `services/*` and `api/*` count at two levels.
- **Graphs built:** base `1b9c6c9737` (745 edges, 83 two-way pairs); head `f8b5bd13e2` (741 edges, 84 pairs); head with the SR-011 move applied (739 edges, 82 pairs). One strongly connected set of 87 modules in all three (FU-006).
- **Head with the move, against head:**
  - no new module edge;
  - edges removed: `run-history` → `application-orchestration` and `agent-execution` → `application-orchestration`;
  - pairs removed: `application-orchestration` ↔ `run-history` (CR-004) and `agent-execution` ↔ `application-orchestration`.
- **Head with the move, against base:** no new two-way pair; one fewer pair.
- **New file edges, all on existing module edges:** `application-orchestration` → `agent-execution` (target authorization, journal store), `run-history` → `agent-execution`, `agent-tools` → `agent-execution`. These follow the spines: the run owners carry the context, the others read it.

The planned graph is explicit: `Pass`.
- Every end is named by path, and each edge has its user.
- The forbidden rows are listed, and the boundary test asserts them:
  - core → `compositions`;
  - `run-history/**` and `agent-execution/**`, `agent-team-execution/**` → `application-orchestration/**`, in full;
  - the new file imports only the contracts package;
  - platform → run owners' constructors and catalogs;
  - core → platform;
  - `…AsOwner` callers.
- Dependencies static imports do not show are declared (SR-008), and Principle 13 holds.

| Common Dependency Break (Principle 11) | The Change Adds Or Extends It? | Evidence (Edge, `path:line`) | Ownership Cause And The Move That Removes It | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules, directly or through a third | No, once SR-011 is built. At head, yes (CR-004) | Simulated graph: the `application-orchestration` ↔ `run-history` pair is gone, and no new pair against base. The kept `agent-execution` ↔ `run-history` pair is FU-004 | The projector, a codec of a shape the contracts package owns, sat in `application-orchestration` though the run's record carries the context; moved beside `agent-run-config.ts`. The type had been borrowed through a re-export (`models.ts`); now read from the contracts package (Case 12) | Pass |
| An edge pointing back against a spine whose need none of Principle 11's cases resolves | No | The two back edges into orchestration go away | as above | Pass |
| A shared, core, or lower-level module depending on a feature or higher-level module | No | `agent-execution` (core) no longer imports `application-orchestration`; the new file imports only the contracts package | as above | Pass |
| A boundary bypass | No | — | — | Pass |
| A hidden dependency | No | Declared (SR-008 table) | — | Pass |
| A hidden edge or a missing edge | No new one | One importer of `application-orchestration` under a newly forbidden row is missing from the change inventory: `agent-team-execution/local/flat-team-execution-callbacks.ts:2`. It is a one-way edge with no reverse (`application-orchestration` → `agent-team-execution` is absent), so not a break. The boundary test fails until it moves (AR-018) | The same borrowed type: read `ApplicationExecutionContext` from the contracts package, like the three `agent-execution` files | Pass (Low AR-018 in category 6) |

Each design claim about imports, checked with the AST parser: `Pass` for the four `agent-execution` imports, the projector's contracts-only imports, the importer list and "no module edge is added". The one omission is AR-018.

Not taken, recorded with its reason: the contracts package as the projector's home. It is a published types package, so a runtime parser there would mean an SDK release (DEC-003) with no reader outside this server. The reason holds: `Pass — deviation recorded, reason holds`.

## Interface Boundary Verdict

Carried: `Pass`. Empty indirection (Principle 8): `Pass`; no interface or wrapper is added.

## Subsystem / Capability-Area Allocation Verdict

`Pass`. `agent-execution/domain` owns the run's record, which carries the context on every run. Every reader's module already depends on `agent-execution`.

## Reusable Owned Structures Verdict

Carried: `Pass`.

## Shared Structure Tightness Verdict

Carried: `Pass`.

## File Responsibility Mapping Verdict

`Pass`. `application-execution-context.ts` holds the context's key and its codec: one concern, the run's application context.

## Subsystem / Folder / File Placement Verdict

`Pass`. The file sits beside `agent-run-config.ts`; the old file is removed (Rename/Move row).

## Removal / Decommission Completeness Verdict

`Pass`. `application-orchestration/domain/application-execution-producer-projector.ts` is removed, and the key leaves `models.ts:11`. The boundary test's AR-017 assertion (`application-framework-boundaries.test.ts:2893-2895`), which names the old path, is rewritten. The frozen copy is untouched on purpose.

## Legacy / Backward-Compatibility Verdict

`Pass`. No re-export is left at the old path.

## Change / Refactor Safety Verdict

`Pass`. Move the file, update the importers and type imports, then rewrite the boundary assertion. No runtime path changes; the code reviewer reruns the graph in its targeted delta review.

## Example Adequacy Verdict

Carried: `Pass`.

## Design Walk Verdict

`Pass`. Every use case still runs on the same spines (no runtime path changes). I walked the dependencies of the move against the simulated graph. The change inventory misses one file (AR-018). The forbidden row decides that file's edit, so no rule is left for implementation.

## Material Premise Validation (Only When Needed)

None. MP-001 to MP-003 are carried.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`, with one `Low` (AR-018).

## Findings

### AR-018 — Design Impact — Low — category 6 (Dependency Graph): one importer under the new forbidden row is missing from the change inventory

- Protects: the planned graph's forbidden row `agent-team-execution/**` → `application-orchestration/**` (CR-004; DS-004, UC-002 unchanged).
- Scope: Within Approved Scope. Changes approved behavior: No.
- Problem: `agent-team-execution/local/flat-team-execution-callbacks.ts:2` imports the type `ApplicationExecutionContext` from `application-orchestration/domain/models.ts`. SR-011 forbids this edge in full, and the boundary test will assert it. But neither the change inventory nor the handoff lists the file, so the inventory does not cover the area the row covers.
- Why `Low`: the row and its boundary test decide the edit, which is the same one the design already makes for three `agent-execution` files: read the type from `@autobyteus/application-sdk-contracts`. Nothing different can be built that passes the design's own test, and the edge is one-way, so it is no break.
- Evidence: AST import listing (`/tmp/ar11/imports.cjs`) of `agent-execution/**` and `agent-team-execution/**` into `application-orchestration/**`. Module graph: `agent-team-execution` → `application-orchestration` exists in base and head; the reverse does not.
- Required update: change that file's type import to the contracts package along with the three `agent-execution` files. Name it in the change inventory when the design is next revised.
- Recommended recipient: Implementation Engineer, fixed in passing.

## Review Scorecard

The architecture review's own scorecard (eleven categories, skill of 2026-12-09); the bar is 9.5 in each. Earlier rounds used the six-category card.

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | 10 | — (carried) |
| 3 | Data-Flow Spines | 10 | — (carried) |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 9.5 | AR-018 (Low) |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — (carried) |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — |

- Overall: `9.95/10` (average of the eleven).
- No category is below the bar. The pass carries one `Low`: AR-018.

## Classification

N/A (Pass).

## Recommended Recipient

Implementation Engineer (`/implementation_engineer`), with an informational notice to the Solution Designer.

## Residual Risks

- **ARCH-REV-008 passed the edge CR-004 found.** That round accepted `run-history` → the projector file as a sink with "no path back". At module level, the change's new forward edges made the pair two-way, and under the refined Principle 11 such a pair is the change's, whichever edge is new. Code review caught it with the base-vs-branch AST graph. This round checks the move against the same graph, built three ways.
- **Implementation.** Build the move, update the importers and the AR-018 file, and rewrite the boundary assertion to the full forbidden rows. The code reviewer reruns the graph in its targeted delta review. The project still has no dependency checker; the boundary tests, with their AST import parsing, are the enforcement.
- **Admission.** App-team admission through the process scan must be tested with a real application package (carried).
- **Follow-ups.** None of these blocks this ticket:
  - FU-004: the `agent-execution` ↔ `run-history` two-way dependency;
  - FU-005: the `WorkspaceManager` absence fallback;
  - FU-006: the pre-existing module cycles, with a ratchet, and the two ports for one fact. `agent-tools` → `application-orchestration` (type via `models.js`) stays one-way and pre-existing;
  - FU-003: urgent, Task autobyteus-82.

## Latest Authoritative Result

- Review Decision: `Pass`.
- Material-Premise Gate: `Pass`.
- Score: overall `9.95/10`; category 6 at 9.5 (AR-018, Low); every other category 10.
- Notes: round 9 (`ARCH-REV-009`). SR-011 resolves CR-004 by moving the projector to its owner. The simulated graph confirms no new module edge and no new two-way pair, and two back edges removed. Ready for implementation; AR-018 is fixed in passing.
