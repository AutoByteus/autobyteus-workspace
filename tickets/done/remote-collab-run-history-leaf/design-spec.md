# Design Spec · Round 19 · A local closed-delegation check in run-history

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001 (UC-001–003, REQ-001–003, AC-001–004, DEC-001–004). Task autobyteus-115.
- Evidence: investigation-notes.md E1–E11. Design: SR-002, 2026-12-15 UTC, Solution Designer.
- Authorities read: design-principles.md (whole), repository `DESIGN.md` (whole); precedent `tickets/done/workspaces-run-history-leaf/design-spec.md` (Round 18, ARCH-REV 10/10).

## Current-State Read

- `WorkspaceRunHistoryService` names remote collaboration's class only to type the one method it asks (`has`), used by `listed()` (E1).
- The studio passes the loaded `ClosedDelegations` through `composeCollaboration`; the standalone host passes `NO_CLOSED_DELEGATIONS` (E5).

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** One src file, types only.
- **architectural_risk: Low.** No runtime change: the emitted JavaScript is byte-identical (E9).
- **Route:** Small/Low matches the direct rule. The user requires the Architecture Reviewer first, then an independent code review.

## Architecture Investigation Evidence

| Source | Path | Observation | Decision supported | Remaining uncertainty |
| --- | --- | --- | --- | --- |
| E1 | workspace-run-history-service.ts:7, :67, :78, :94 | Type-only, one method | Local shape | — |
| E2, E10 | `src/remote-collaboration` → run-history/store, domain, projection | Real reverse dependency, never to services | Keep remote-collaboration → run-history; d2/d3 unaffected | — |
| E3, E4 | remote-run-channel.ts:76; run-history already imports agent-collaboration/execution/remote | The run reference has an owner run-history already depends on | Import it, do not re-declare | — |
| E6 | workspace-run-history-service.test.ts:119 | DN-6 pinned directly | No new test | — |
| E8, E9 | SD-02 | d1 89→88, 0 new; typecheck baseline; 81/81; emitted JS identical | Feasible, no behaviour risk | — |

## Intended Change

### `autobyteus-server-ts/src/run-history/services/workspace-run-history-service.ts`

- Replace line 7, `import type { ClosedDelegations } from "../../remote-collaboration/inbound/closed-delegations.js";`, with
  `import type { RemoteStartedRunRef } from "../../agent-collaboration/execution/remote/remote-run-channel.js";`
- Directly above `export class WorkspaceRunHistoryService`, add:
  ```ts
  /** Whether the delegating node closed a run it started here (DN-6); remote collaboration supplies the record. */
  type ClosedDelegationCheck = Readonly<{ has(run: RemoteStartedRunRef): boolean }>;
  ```
- Replace `Pick<ClosedDelegations, "has">` with `ClosedDelegationCheck` at the field (:67) and the constructor option (:78). Nothing else changes. The exact diff is in `evidence/SD-02-variant-b-measure.log`.

No test change; no doc change needed (E11: `remote_collaboration.md:419–424` stays true). Delivery's docs sync may add nothing or one clause; the module docs do not describe imports.

## Change Scope (Mandatory)

| File | Change | Requirement |
| --- | --- | --- |
| `src/run-history/services/workspace-run-history-service.ts` | Local `ClosedDelegationCheck`; no remote-collaboration import | REQ-001 |

Deliberately left alone: `remote-collaboration/inbound/closed-delegations.ts` (its `NO_CLOSED_DELEGATIONS` keeps its `Pick<ClosedDelegations, "has">` type, which fits the new shape), the compositions, the standalone host, the tests. Follow-ups found during design: none.

## Terminology

- **Closed delegation** (existing, autobyteus-591): a peer-started run whose delegating node closed every Task naming it. No new word; `ClosedDelegationCheck` names the question asked of that record.

## Use Cases And Production Paths (Mandatory)

- UC-002: desktop/phone list → GraphQL run-history resolver → `WorkspaceRunHistoryService.listWorkspaceRunHistory` / `getWorkspaceRunHistory` → `listed()` → `closedDelegations.has({ kind, runId })` → row left out or listed. Unchanged.
- UC-003: `build-studio-server.ts:226–227` creates and loads `ClosedDelegations` → `composeCollaboration({ closedDelegations })` (:288) → `new WorkspaceRunHistoryService({ closedDelegations })` (collaboration-composition.ts:386). Standalone host: `NO_CLOSED_DELEGATIONS` (start-standalone-application-host.ts:282). Unchanged.

## Relevant Supplemental Task Artifacts

- SD-01 (variant A), SD-02 (chosen variant B).

## Task Design Health Assessment (Mandatory)

- Change posture: refactor (dependency direction). Root cause classification: a type imported from a module that is not needed to name it; the asking owner should declare what it asks (Principle 11, "a small interface the upstream owner defines"). Refactor needed now: yes, this is the round. The direction becomes remote-collaboration → run-history only.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

Not applicable.

## Persisted Data / State Transition Decision

Not Affected.

## Data-Flow Spine Inventory / Primary / Return / Bounded Local Spines

- Unchanged (Use Cases above). No return or bounded local spine is touched.

## Ownership Map

- run-history owns `ClosedDelegationCheck` (the question it asks) and the listing rule `listed()`; remote-collaboration owns the record (`ClosedDelegations`); agent-collaboration owns `RemoteStartedRunRef`; compositions own the wiring.

## Ownership Overlap Check (Principle 10)

- One pass. `RemoteStartedRunRef`: one owner, imported (not re-declared, DEC-002). `ClosedDelegationCheck` vs `Pick<ClosedDelegations, "has">` in the compositions and `NO_CLOSED_DELEGATIONS`: not a second contract; it is the asker's one-method interface, which the supplier's class satisfies structurally, as in Rounds 11 and 18 (rulings held). Nothing new found.

## Existing Capability / Subsystem Reuse Check

- Searched `src/run-history` and `src/agent-collaboration` for an existing one-method "is closed" type (`has(`, `Closed`, `closedDelegation`): none outside remote-collaboration. The run reference exists and is reused.

## Dependency Rules

- run-history must not import remote-collaboration (this round's outcome); the cycle check enforces it.
- Added file-level edge: `run-history/services/workspace-run-history-service.ts → agent-collaboration/execution/remote/remote-run-channel.ts` (type-only), used by `listed()`'s argument. run-history already depends on `agent-collaboration/execution/remote` (E4); 0 new folder pairs (E8).
- Removed edge: `workspace-run-history-service.ts → remote-collaboration/inbound/closed-delegations.ts`.

## Interface Boundary Mapping / Check

- `new WorkspaceRunHistoryService({ closedDelegations })`: the same structural parameter. All callers (collaboration-composition.ts:386, tests, e2e helper) typecheck unchanged (E8).

## Empty Indirection Check (Principle 8)

- `ClosedDelegationCheck` is a narrowed type of the real owner (exempt by the check's own wording), and it solves a named problem (the cycle). Not empty.

## Applied Patterns

- Consumer-declared interface (Rounds 11, 18).

## Folder Boundary Check

- 0 new pairs (E8).

## Legacy Removal Policy / Removal Plan (Mandatory)

- Removed: the type import of `ClosedDelegations` in run-history; replaced by `ClosedDelegationCheck`. Dead code in the touched file: none found (read of the file: each import and private member is referenced; the implementer confirms with a search).

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Rejected because |
| --- | --- |
| Move `ClosedDelegations` or a shared type to a common folder | The plan forbids generic common folders |
| Re-declare `{ kind; runId }` locally (Task's literal shape) | A second copy of `RemoteStartedRunRef`; equal effect (E7) |
| Export `ClosedDelegationCheck` | No other user; unexported, as in Rounds 11/18 |
| Retype `NO_CLOSED_DELEGATIONS` or the compositions | Not needed; out of scope |

## Concrete Examples / Shape Guidance

- See Intended Change and the SD-02 diff.

## Change / Refactor Sequence

1. The type change (one commit).
2. Cycle check (commit first; it reads committed trees), typecheck, the 11 test files, emitted-JS comparison.

## DESIGN.md Rule 12 Obligations

- Not triggered (no script, tsconfig, codegen, workflow or gate input changes).

## Key Tradeoffs / Risks

- None material.

## Design Walk (Mandatory)

- UC-001: after the change `grep remote-collaboration src/run-history` is empty; check d1 88, 0 new (measured).
- UC-002: `listed()` calls `has({kind, runId})` with the same object; the DN-6 test passes (measured); emitted JS identical.
- UC-003: studio passes the real `ClosedDelegations` (its `has(run: RemoteStartedRunRef)` fits); standalone passes `NO_CLOSED_DELEGATIONS` (`has: () => false` fits); tests' plain `{ has }` objects fit. Typecheck baseline (measured).
- Dependencies: the one added type edge is used by `listed()`'s argument; the removed edge has no remaining use.

## Guidance For Implementation

- Server tests need `pnpm exec prisma generate` and `pnpm prepare:shared` (run from `autobyteus-server-ts`). Never commit `dist/`.
- The cycle check reads committed trees: commit first, then `node scripts/module-cycles/check.mjs --ticket` from the repository root.
- Emitted-JS comparison: `ts.transpileModule` of the file at the base and at the change, `removeComments: true` (see SD-02).
- No user nodes or real data; no release, publish, version or tag. Do not touch `codex/user-file-stale-etag` or its worktree.
