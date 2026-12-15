# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/workspaces-run-history-leaf/requirements-doc.md` (SR-001, Approved)
- Upstream Investigation Notes: `tickets/in-progress/workspaces-run-history-leaf/investigation-notes.md` (E1–E6)
- Upstream Solution Revision Record: `tickets/in-progress/workspaces-run-history-leaf/solution-revision-record.md`
- Reviewed Design Spec: `tickets/in-progress/workspaces-run-history-leaf/design-spec.md` (SR-002, commit `d2d59200a5`)
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`, `evidence/SD-01-measure.log`
- Relevant Solution Revision IDs: SR-001, SR-002
- Architecture Review Revision Record: `tickets/in-progress/workspaces-run-history-leaf/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: Architecture Design Complete. Task autobyteus-114 (Task 98 Round 18), Small/Low, reviewed under the standing user rule.
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis:
  - base `origin/personal` `0c6fd3a63b`;
  - worktree `/home/autobyteus/workspace/.codex/worktrees/workspaces-run-history-leaf`, HEAD `d2d59200a5` (ticket documents only);
  - S = `autobyteus-server-ts`.

## Routing Classification Review

- Task size: `Small`
- Architectural risk: `Low`
- Classification rationale reviewed: one source file, a type-only change, plus one new direct test; no behavior, data, API or gate change.
- Independent Architecture Review required by the classification: `No` by size and risk, `Yes` by the standing rule. This is not a routing inconsistency.
- Classification evidence or correction required: none.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood:
  - REQ-001: workspaces imports nothing from run-history, through a local unexported `FolderListing` type.
  - REQ-002: behavior is unchanged, and a new direct test pins the studio wiring.
  - REQ-003: the pair is gone at D1–D3, with 0 new pairs.

### Current code (verified at the cited lines)

- `grep -rn run-history src/workspaces` finds only `workspace-manager.ts:18`, a type import.
- That type is used only as `Pick<ApplicationRunVisibility, "isFolderListed">`, at `:42` (the field) and `:61` (the parameter of `useApplicationRunVisibility`).
- `listVisibleWorkspaces` calls `visibility.isFolderListed(basePath)` (`:206–208`) and filters on the answer.
- `run-history/services/application-run-visibility.ts:45–47` defines `isFolderListed(rootPath: string): Promise<boolean>`, which is exactly the local type's one member. The rule (`showApplicationRuns() || !folderOwner`) stays run-history's.
- The reverse edge is real (E2), so workspaces → run-history is the back edge: workspaces names the whole run-history class only to describe one method it calls.

### Construction sites (grep)

- `compositions/late-application-host.ts:26–32` creates the real `ApplicationRunVisibility` and passes it.
- The standalone host's lifecycle test (`:62`, `:587`) and delegation test (`:119`) pass `vi.fn()`.
- `workspace-manager.test.ts:169` passes a plain `{ isFolderListed }`.
- All of them fit the structural type.

### The new test's target

- `createLateApplicationHost` takes `Pick<WorkspaceManager, "useApplicationRunVisibility">`, returns `runVisibility` and `bind(host)` (`:9–15`), and calls the manager once, at `:32`.
- So the planned test can pass a spy, check the single call with `host.runVisibility`, and drive the before-binding, bound and setting states through `bind` with stand-in `runOwners`, with no new API.
- `tests/unit/compositions/` exists, and its tests are named `*.test.ts`.
- E3 is right that no direct test of this file exists today. The wiring line is the only place the studio connects the rule.

### Scope

- In scope: `workspace-manager.ts`, the new composition test and an optional docs clause.
- Every prospective blocking `Design Impact` finding is traceable: `Yes` (none raised).
- Remaining material ambiguity: none.

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 (structure) | Changed | Pass | Pass (E1, E2, E5) | Pass | Confirmed | None |
| UC-002 (injected rule) | Preserved | Pass | Pass (`workspace-manager.test.ts:162–181`) | Pass | Confirmed | None |
| UC-003 (studio wiring) | Preserved, now pinned | Pass | Pass (`late-application-host.ts:22–41`; new test with a mutation) | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/SD-01-measure.log` | Pass | Pass (E5) | Pass. It was measured twice, the second time on this base. | Pass. The base pairs 90/225/259 agree with the series (Round 11 ended at 90/225/259; Rounds 12–17 were test-only; autobyteus-113 added an import-free leaf). | Pass | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec | None |
| Root cause explicit | Pass | A consumer typed its input by the supplier's class, against the real direction run-history → workspaces | None |
| Decision explicit | Pass | DEC-002 (the Round 11 pattern) | None |
| Decision supported | Pass | E1–E5 | None |

## Data Contract Verdict

`N/A`.

## Persisted-Data Transition Verdict

`N/A`.

## Spine Inventory Verdict

| Spine ID | Readable | Narrative | Facade vs Owner | Naming | One Owner Per Node | Off-Spine Off Main | Secondary Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Studio composition → `ApplicationRunVisibility` (run-history owns the rule) → `workspaces.useApplicationRunVisibility` → `listVisibleWorkspaces` → `isFolderListed` | Pass | Pass | N/A | Pass (`FolderListing`) | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear | Internals Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `WorkspaceManager.useApplicationRunVisibility` | Pass | Pass | Pass | Pass | The consumer states the one answer it needs. The composition still connects the two features. |
| `ApplicationRunVisibility` (run-history) | Pass | Pass | Pass | Pass | Unchanged. It still owns the rule. |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| A folder-listing input | Pass | Pass | Pass. A local unexported type with one user. | Pass | The same pattern as Round 11. |

## Ownership Overlap Verdict

| Item | Owners (`path:line`) | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| The rule "an installed app's folder is listed only while the setting is on" | run-history `application-run-visibility.ts:45–47` | Stays in run-history. Workspaces' type comment only describes the answer it consumes. | Pass | None |
| The `isFolderListed` signature | run-history `:45`, restated by `FolderListing` | Accepted. It states what workspaces needs, and drift would fail the type check at `late-application-host.ts:32`. | Pass | None |

**DEC-002 holds.** The cut removes the back edge without moving the rule, adding a shared folder or adding a port.

## Dependency Graph Verdict

- Module graph: I accept SD-01's measured run (measured twice, the second time on this base). The base pairs agree with my own Round 11 baseline and the change history since then.
- SD-01 shows `run-history ↔ workspaces` gone at D1 and `run-history/services ↔ workspaces` gone at D2 and D3, with 0 new pairs and totals going 90/225/259 → 89/224/258.
- It also follows from the structure: `:18` is the only edge, and nothing is added.
- The new test lives in `tests/`, outside the checker's scope.
- The planned graph is explicit, and the import claim was checked by grep: `Pass`.
- Rule 12 is not triggered: `Pass`.

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity Shape | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `useApplicationRunVisibility(visibility: FolderListing)` | Pass | Pass | Pass | Low | Pass. The name is kept (the rename was rightly rejected). |

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation | Reuse/Create | Supports Spines | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `S/src/workspaces` and `S/tests/unit/compositions` | Pass | Pass | Pass | Pass | |

## Reusable Owned Structures Verdict

`N/A`.

## Shared Structure Tightness Verdict

| Shared Structure / Type / Schema | One Clear Meaning Per Field? | Redundant Attributes Removed? | Overlapping Representation Risk Is Controlled? | Shared Core Vs Specialized Variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `FolderListing` | Pass | Pass | Pass | N/A | Pass | |

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `src/workspaces/workspace-manager.ts` | Pass | Pass | Pass | Pass | |
| `tests/unit/compositions/late-application-host.test.ts` | Pass | Pass | N/A | Pass | It pins the one wiring line nothing tested. Using the real setting path through a test-owned config is preferred; a commented `vi.mock` is acceptable. |

## Subsystem / Folder / File Placement Verdict

`N/A`. No files move.

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement | Scope Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| The `ApplicationRunVisibility` type import | Pass | Pass (`FolderListing`) | Pass | Pass | No alias. |

## Legacy / Backward-Compatibility Verdict

| Area | Compat Path | Clean Cut | Verdict | Notes |
| --- | --- | --- | --- | --- |
| The input type | No | Pass | Pass | |

## Change / Refactor Safety Verdict

| Area | Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| Type → typecheck → existing tests plus the new composition test and its mutation → cycle check | Pass | Pass (none) | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed | Present | Bad Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `FolderListing` and the composition test | Yes | Pass | Pass (a common folder, an export, a rename) | Pass | |

## Design Walk Verdict

`Pass`. My walk:
- **Studio start:** `createLateApplicationHost(getWorkspaceManager())` creates the real rule and passes it as a `FolderListing`.
- **Before the platform binds:** `folderOwner` is null, so every folder is listed.
- **After `bind`:** an app's folder is hidden while "Show application runs" is off and listed while it is on.
- **Standalone host and unit tests:** their structural objects fit.
- **Graph:** the pair is gone at D1–D3.

## Material Premise Validation

None.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`.

## Findings

None.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | N/A | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — |

Overall: **10.0 / 10** (10 applicable categories).

## Classification

N/A (Pass).

## Recommended Recipient

`/implementation_engineer`, then an independent code review before merge. An informational note goes to `/solution_designer`.

## Residual Risks

- None material. A drift in `isFolderListed`'s signature would fail the type check at the composition.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10.0/10; no category below 10
- Notes:
  - DEC-002 (a local `FolderListing`, the Round 11 pattern) holds.
  - The new composition test fills a real gap: the studio's one wiring line had no direct test.
