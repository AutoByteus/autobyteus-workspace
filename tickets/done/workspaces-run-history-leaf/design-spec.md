# Design Spec · Round 18 · A local folder-listing shape in workspaces

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001 (UC-001–003, REQ-001–003, AC-001–004, DEC-001–004). Task autobyteus-114.
- Evidence: investigation-notes.md E1–E6. Design: SR-002, 2026-12-15 UTC, Solution Designer.

## Current-State Read

- `WorkspaceManager` names run history's class only to type the one method it calls (`isFolderListed`).
- The studio composition, and the standalone host, pass the real `ApplicationRunVisibility`.

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** One src file (type-only), one new test, an optional doc clause.
- **architectural_risk: Low.** No runtime change: the emitted JavaScript is unaffected, since the type import is erased.
- **Route:** Small/Low matches the direct rule. The user requires the Architecture Reviewer first, then an independent code review.

## Architecture Investigation Evidence

| Source | Path | Observation | Decision supported | Remaining uncertainty |
| --- | --- | --- | --- | --- |
| E1 | workspace-manager.ts:18, :42, :61, :208 | Type-only, one method | Local shape | — |
| E2 | run-file-change-projection-service.ts:13; workspace-path-normalizer.ts:1–4 | Real reverse dependency | Keep run-history → workspaces | — |
| E3, E4 | late-application-host.ts:22–32; workspace-manager.test.ts:162–181 | Wiring unpinned; rule pinned | Add a wiring test | — |
| E5 | SD-01 | Pair gone at d1–d3; 0 new; typecheck and suites OK | Feasible | — |

## Intended Change

### 1. `autobyteus-server-ts/src/workspaces/workspace-manager.ts`

- Remove the `import type { ApplicationRunVisibility } …` line.
- Above `export class WorkspaceManager`, add:
  ```ts
  /**
   * Whether Workspaces lists a folder: installed applications' folders only while "Show application runs" is on
   * (autobyteus-732, DS-007). The studio composition supplies run history's rule; this folder needs only the answer.
   */
  type FolderListing = Readonly<{ isFolderListed(rootPath: string): Promise<boolean> }>;
  ```
- Replace `Pick<ApplicationRunVisibility, "isFolderListed">` with `FolderListing` at the field (:42) and the parameter (:61). Nothing else changes.

### 2. New test of the studio wiring (REQ-002, AC-003)

- `autobyteus-server-ts/tests/unit/compositions/late-application-host.test.ts`, or the folder's existing naming if a compositions test folder uses another.
- `createLateApplicationHost({ useApplicationRunVisibility: spy })` → the spy is called once, with `host.runVisibility`.
- That object's `isFolderListed`:
  - lists a folder before binding;
  - once bound with stand-in owners (a folder owned by an app), hides it while "Show application runs" reads false, and lists it while true.
- The setting reader is the module's own default (`readShowApplicationRuns`). Prefer the composition's real setting path through a test-owned config (as the integration test does) over mocking it, if cheap. Otherwise a `vi.mock` of `config/show-application-runs-setting.js`, with a comment.
- The binding call is whatever `LateApplicationHost` exposes for it (read the file; do not add API).
- **Mutation:** remove `workspaces.useApplicationRunVisibility(runVisibility)` → the test fails.

### 3. Docs (optional)

- `docs/modules/workspaces.md:73`. The sentence stays true. Optionally add: "(the workspace manager declares only the `isFolderListed` answer it needs, so it does not import run history)". Delivery's docs sync decides.

## Change Scope (Mandatory)

| File | Change | Requirement |
| --- | --- | --- |
| `src/workspaces/workspace-manager.ts` | Local `FolderListing`; no run-history import | REQ-001 |
| `tests/unit/compositions/late-application-host.test.ts` (new) | Pin the studio wiring | REQ-002 |
| `docs/modules/workspaces.md` (optional) | One clause | — |

## Terminology

- **Folder listing:** the answer "does Workspaces list this folder".

## Use Cases And Production Paths (Mandatory)

- Studio start → `createLateApplicationHost(getWorkspaceManager())` → `useApplicationRunVisibility(runVisibility)` → `listVisibleWorkspaces` → `isFolderListed`. Unchanged.

## Relevant Supplemental Task Artifacts

- SD-01.

## Task Design Health Assessment (Mandatory)

- The consumer owns the shape of what it asks. The supplier (run-history) keeps its class, and the composition joins them. The direction becomes run-history → workspaces only.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

Not applicable.

## Persisted Data / State Transition Decision

None.

## Data-Flow Spine Inventory

- Unchanged.

## Primary Execution Spine(s)

- Unchanged.

## Return Or Event Spine(s)

- Unchanged.

## Bounded Local / Internal Spines

- None.

## Spine Narratives (Mandatory)

- As in Use Cases.

## Spine Actors / Main-Line Nodes

- WorkspaceManager, createLateApplicationHost, ApplicationRunVisibility.

## Ownership Map

- workspaces owns `FolderListing`; run-history owns the rule; compositions own the wiring.

## Thin Entry Facades / Public Wrappers

None.

## Off-Spine Concerns Around The Spine

None.

## Existing Capability / Subsystem Reuse Check

- No canonical one-method type exists for this. The Round 11 precedent is a local type.

## Main Domain Subject Naming Check

- `FolderListing` names what it answers.

## Dependency Rules

- workspaces must not import run-history (this round's outcome); the cycle check enforces it.

## Interface Boundary Mapping

- `useApplicationRunVisibility(visibility: FolderListing)`: the same structural parameter.

## Interface Boundary Check

- Callers (late-application-host and the standalone host) typecheck unchanged.

## Subsystem / Capability-Area Allocation

- workspaces, compositions (test).

## Draft File Responsibility Mapping

See Change Scope.

## Reusable Owned Structures Check

None.

## Shared Structure Tightness Check

None.

## Final File Responsibility Mapping

See Change Scope.

## Applied Patterns

- Consumer-declared interface (Round 11).

## Target Subsystem / Folder / File Mapping

See Change Scope.

## Folder Boundary Check

- 0 new pairs (E5).

## Derived Layering

- run-history above workspaces.

## Legacy Removal Policy (Mandatory)

- Nothing left behind.

## Removal / Decommission Plan (Mandatory)

None.

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Rejected because |
| --- | --- |
| Move the type to a common folder | The plan forbids generic common folders |
| Export `FolderListing` | No other user; keep it unexported, as in Round 11 |
| Rename `useApplicationRunVisibility` | Not needed; it would touch callers and tests |

## Concrete Examples / Shape Guidance

- See Intended Change 1, and the experiment diff in SD-01.

## Change / Refactor Sequence

1. The type change.
2. The wiring test, with its mutation.
3. Cycle check, typecheck and suites.

## DESIGN.md Rule 12 Obligations

- Not triggered.

## Key Tradeoffs

- None material.

## Risks

- None.

## Design Walk (Mandatory)

- Studio: the real visibility fits `FolderListing` → listing unchanged.
- Standalone host: same call, same shape.
- Tests: the plain object in workspace-manager.test.ts fits.

## Guidance For Implementation

- Server tests need `pnpm exec prisma generate` and `pnpm prepare:shared`. Never commit `dist/`.
- The cycle check reads committed trees: commit first, then run `node scripts/module-cycles/check.mjs --ticket`.
- No user nodes or real data; no release, publish, version or tag.
