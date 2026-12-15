# Design Spec · Round 20 · Admission types a load failure in its own shape

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001 (UC-001–003, REQ-001–003, AC-001–004, DEC-001–004). Task autobyteus-116.
- Evidence: investigation-notes.md E1–E8. Design: SR-002, 2026-12-15 UTC, Solution Designer.
- Authorities read: design-principles.md (whole), repository `DESIGN.md` (whole); precedent `tickets/done/remote-collab-run-history-leaf/design-spec.md` (Round 19, ARCH-REV 10/10).

## Current-State Read

- `DefinitionAdmissionService` names agent-package-definitions' `DefinitionLoadIssue` only to type `failureOf`'s parameter, which reads `code` and `reason` (E1).
- Its callers pass `entry.issue` from the Team and Org definition services' admission entries (:129, :135).

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** One src file, types only.
- **architectural_risk: Low.** No runtime change: the emitted JavaScript is byte-identical (E7).
- **Route:** Small/Low matches the direct rule. The user requires the Architecture Reviewer first, then an independent code review.

## Architecture Investigation Evidence

| Source | Path | Observation | Decision supported | Remaining uncertainty |
| --- | --- | --- | --- | --- |
| E1 | definition-admission-service.ts:11, :35–36, :129, :135 | Type-only, two fields read | Own shape | — |
| E2 | agent-package-definitions → admission's source descriptor (3 files) | Real reverse dependency | Keep agent-package-definitions → admission | — |
| E3 | :30; definition-admission-result.ts:7–13; agent-package-definition-types.ts:14–18 | Admission's shape exists; codes are a subset | Use it; the typecheck enforces the fit | — |
| E4, E5 | test :72–116; store :117–129, :240–258 | Issue path pinned; default path not produced | No new test; FU-001 | — |
| E6, E7 | SD-01 | d1 88→87, 0 new; typecheck baseline; 44/44; emitted JS identical | Feasible, no behaviour risk | — |

## Intended Change

### `autobyteus-server-ts/src/collaboration-definition-admission/services/definition-admission-service.ts`

- Remove line 11, `import type { DefinitionLoadIssue } from "../../agent-package-definitions/domain/agent-package-definition-types.js";`.
- Replace lines 35–36 with:
  ```ts
  /** Why a package definition has no current definition, as its definition service reports it (its load issue). */
  const failureOf = (issue: Readonly<{ code: DefinitionAdmissionDiagnosticCode; reason: string }> | null): AdmissionSource["failure"] =>
    issue ? { code: issue.code, reason: issue.reason } : { code: "DEFINITION_CONTRACT_INVALID", reason: "The definition could not be loaded." };
  ```
  The second line, the body with its default failure, is unchanged character for character. `DefinitionAdmissionDiagnosticCode` is already imported (:15).
- Nothing else changes. The exact diff is in `evidence/SD-01-measure.log`.

No test change; no doc change needed (E8).

## Change Scope (Mandatory)

| File | Change | Requirement |
| --- | --- | --- |
| `src/collaboration-definition-admission/services/definition-admission-service.ts` | `failureOf` takes admission's own failure shape; no agent-package-definitions import | REQ-001 |

Deliberately left alone: the default failure (Task direction), `AdmissionSource`, the Team and Org definition services and their admission entry types, agent-package-definitions, tests. Follow-ups found during design: FU-001.

## Terminology

- **Load issue** (agent-package-definitions) and **admission failure** (`code`, `reason`; admission): existing words, unchanged. No new word.

## Use Cases And Production Paths (Mandatory)

- UC-002: startup admission scan / `requireAvailable` / Definition Problems → `DefinitionAdmissionService.scan` → `teams.listAdmissionEntries()` / `orgs.listAdmissionEntries()` (store entries) → `failureOf(entry.issue)` when `entry.definition` is null (:129, :135) → an unavailable admission result with that code and reason. Unchanged.
- UC-003: the same path with `entry.issue` null → the default failure. Unchanged; not produced by the store (E5).

## Relevant Supplemental Task Artifacts

- SD-01.

## Task Design Health Assessment (Mandatory)

- Change posture: refactor (dependency direction). Root cause: a consumer typed what it reads with the supplier's record, although it reads two fields it already has its own shape for (Principle 11, a type imported from a module it need not name). Refactor needed now: yes, this is the round. The direction becomes agent-package-definitions → collaboration-definition-admission only.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

Not applicable.

## Persisted Data / State Transition Decision

Not Affected.

## Spines

- Unchanged (Use Cases above). No return or bounded local spine is touched.

## Ownership Map

- agent-package-definitions owns `DefinitionLoadIssue` and produces it; admission owns its failure shape and the decision "unavailable, with which code and reason"; the definition services pass the issue on.

## Ownership Overlap Check (Principle 10)

- One pass. `DefinitionLoadIssue`: one owner, not re-declared; admission names only its own failure shape, which already existed (:30), so no contract gets a second copy. The default failure: one owner (admission), unchanged. Nothing new found.

## Existing Capability / Subsystem Reuse Check

- Admission's own `AdmissionSource["failure"]` shape (:30) is reused in substance; the parameter adds `| null` exactly as the return type does.

## Dependency Rules

- collaboration-definition-admission must not import agent-package-definitions (this round's outcome); the cycle check enforces it.
- Removed edge: `definition-admission-service.ts → agent-package-definitions/domain/agent-package-definition-types.ts`. No edge added.

## Interface Boundary Mapping / Check

- `failureOf` is module-private; its two callers pass `entry.issue` (`DefinitionLoadIssue | null`), which fits because the codes are a subset (E3). Typecheck baseline (E6).

## Empty Indirection Check (Principle 8)

- No new type, interface or wrapper.

## Applied Patterns

- Consumer-declared shape (Rounds 11, 18, 19).

## Folder Boundary Check

- 0 new pairs (E6).

## Legacy Removal Policy / Removal Plan (Mandatory)

- Removed: the type import of `DefinitionLoadIssue`; replaced by admission's own shape. Dead code in the touched file: the default branch of `failureOf` is not reached by the store's entries (E5). It is kept as the Task directs, and recorded as FU-001 (a tighter entry type or the branch's removal is a decision for its own Task). Nothing else found.

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Rejected because |
| --- | --- |
| Move `DefinitionLoadIssue` to a common folder | The plan forbids generic common folders |
| A named exported type for the parameter | No other user; admission's shape already exists |
| `Pick<DefinitionLoadIssue, "code" \| "reason">` | Still imports the supplier |
| Remove the default branch | The Task keeps it; FU-001 |

## Concrete Examples / Shape Guidance

- See Intended Change and the SD-01 diff.

## Change / Refactor Sequence

1. The type change (one commit).
2. Cycle check (commit first), typecheck, the admission test files, emitted-JS comparison.

## DESIGN.md Rule 12 Obligations

- Not triggered.

## Key Tradeoffs / Risks

- None material.

## Design Walk (Mandatory)

- UC-001: `grep agent-package-definitions src/collaboration-definition-admission` empty; check d1 87, 0 new (measured).
- UC-002: an Org with an unsupported key, a duplicated Team, a legacy Team → `failureOf(issue)` returns that issue's code and reason; the three cases pass (measured).
- UC-003: `failureOf(null)` → the same default object, same text; emitted JS identical (measured).
- Dependencies: one edge removed, none added.

## Guidance For Implementation

- Server tests need `pnpm exec prisma generate` and `pnpm prepare:shared` (run from `autobyteus-server-ts`). Never commit `dist/`.
- The cycle check reads committed trees: commit first, then `node scripts/module-cycles/check.mjs --ticket` from the repository root.
- Emitted-JS comparison: `ts.transpileModule` of the file at the base and at the change, `removeComments: true` (see SD-01).
- No user nodes or real data; no release, publish, version or tag. Do not touch `codex/user-file-stale-etag` or its worktree.
