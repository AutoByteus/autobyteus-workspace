# Design Spec · Round 24 · The launch check owns its signed-out detail

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001 (UC-001–003, REQ-001–005, AC-001–004, DEC-001–005). Task autobyteus-124.
- Evidence: investigation-notes.md E1–E13. Design: SR-002, 2026-12-15 UTC, Solution Designer.
- Authorities read: design-principles.md (whole), repository `DESIGN.md` (whole), ticket-scope.md; precedents Rounds 21–23.

## Current-State Read

- `runtimeSignedOutDetail` (`S/src/agent-execution/domain/runtime-not-signed-in-error.ts:21–29`) is the launch check's detail sentence; its only caller is `launch-usability-check.ts:229`, through the import at :16 (E1, E2). The same file's run-time text, code constant and start error are used by agent-execution's backends (E3).

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** Two source files (one function moved, two `export`s dropped); one test case.
- **architectural_risk: Low.** Emitted JS differs only by the moved statement and an `export` keyword (E8); sentences pinned (E10, REQ-003); nothing stored.
- **Route:** Small/Low matches the direct rule. The user requires the Architecture Reviewer first, then an independent code review.

## Architecture Investigation Evidence

| Source | Path | Observation | Decision supported |
| --- | --- | --- | --- |
| E1–E4 | check.ts:16, :229; error.ts:21–29 | One back import, of the check's own text; the rest of the error file is agent-execution's | Move the one function |
| E5 | both texts; 4 src files with the hint | Two facts, not one | Leave the run-time text |
| E6–E8 | SD-01 | d1 84→83, review no finding; typecheck baseline; d.ts 0 errors; JS = moved statement only | Shape confirmed on this base |
| E10–E11 | tests; available-agent-runtimes-service.ts:224–235 | 2 of 5 signable runtimes pinned | One literal-table test |
| E12 | git grep | Two exports imported nowhere | Drop their `export` |

## Data Contract

- No stored shape changes. The detail sentence that crosses to clients and agents is unchanged character for character (REQ-002, REQ-003). Persisted data: **Not Affected**.

## Intended Change

### 1. `autobyteus-server-ts/src/agent-execution/domain/runtime-not-signed-in-error.ts`

- Delete :21–29 (the doc comment and `export const runtimeSignedOutDetail …`) and the blank line after it. Nothing else changes.

### 2. `autobyteus-server-ts/src/launch-preferences/launch-usability-check.ts`

- Delete :16 (the import).
- Insert the same doc comment and function, without `export`, before the first declaration (`/** Where a candidate takes its workspace and auto-approve from. */`, today :20). Body unchanged:
  ```ts
  /**
   * The launch check's detail for a signed-out runtime, before a run exists (SR-004, DEC-010). One sentence ending with
   * its period: the frames that embed it (delegation refusals, collaborator add, launch fallback notes) strip the period
   * and may append text, so the hint sits in parentheses.
   */
  const runtimeSignedOutDetail = (runtimeKind: RuntimeKind): string => {
    const name = agentRuntimeName(runtimeKind);
    return `${name} isn't signed in on the node the agent would run on (sign in to ${name} in Settings → Agent Runtimes for that node).`;
  };
  ```
- `export type LaunchUsabilityResult` (:41) → `type LaunchUsabilityResult`; `export const invalidModelMessage` (:70) → `const invalidModelMessage`.
- The exact trial diff (both steps) is in `evidence/SD-01-measure.log`.

### 3. One test case in `S/tests/unit/launch-preferences/launch-usability-check.test.ts`

- In the "signed-out runtimes" describe (:68–), a case over a literal table of the five external runtimes (E11), each through the node's facts path (as :94–106 does for Codex App Server), expecting `{ usable: false, reason: "signed_out", detail: <literal sentence> }`:
  - Claude Agent SDK, Codex App Server, Antigravity CLI, Grok Build, DeepSeek Harness, e.g. `"Grok Build isn't signed in on the node the agent would run on (sign in to Grok Build in Settings → Agent Runtimes for that node)."`.
- Prototyped (SD-02): passes on the base files; one changed character fails it.
- Sentences written out, not computed. The implementer owns the exact form; commit it before the move, or run it at both (AC-003).

## Change Scope (Mandatory)

| File | Change | Requirement |
| --- | --- | --- |
| `S/src/agent-execution/domain/runtime-not-signed-in-error.ts` | Modify: function removed | REQ-001 |
| `S/src/launch-preferences/launch-usability-check.ts` | Modify: import removed, function added (private), two `export`s dropped | REQ-001, REQ-004 |
| `S/tests/unit/launch-preferences/launch-usability-check.test.ts` | Modify: one case | REQ-003 |

Deliberately left alone (Keep): the run-time text, `RUNTIME_NOT_SIGNED_IN`, `RuntimeNotSignedInStartError` and their users; `process-run-supervisor.ts`; the collaborator launch resolver and the delegation paths that embed the detail; docs (E13). Follow-ups found during design: FU-001 (the settings-location hint has no owner; ARCH-REV-001 AR-001).

## Terminology

- No new word.

## Use Cases And Production Paths (Mandatory)

- UC-002: delegation / collaborator add / launch → `CollaboratorLaunchResolver` (or the team membership planner) → `LaunchUsabilityCheck.check` → `runtimeVerdict` (:225–233): signed out by availability (Antigravity CLI) or by the node's facts (any external runtime) → `{ usable: false, reason: "signed_out", detail: runtimeSignedOutDetail(kind) }` → the refusal, note or remote answer that embeds it. Only the function's location changes.
- UC-003: backends → `runtimeNotSignedInText` / `RuntimeNotSignedInStartError` / `RUNTIME_NOT_SIGNED_IN`. Untouched.

## Task Design Health Assessment (Mandatory)

- Change posture: refactor (dependency direction). Root cause: a function in the module that does not use it (Principle 11, misplaced piece). Refactor needed now: yes, this is the round.

## Spines

- Unchanged. The function becomes a module-private helper of the launch check's owner.

## Ownership Map

- launch-preferences (the launch check) owns the launch detail sentence; agent-execution owns the run-time text, the code and the start error.

## Ownership Overlap Check (Principle 10)

- One pass. Items: the launch detail sentence (after: the launch check only), the run-time text (agent-execution only). Separate owners, with the requirement-change test (E5): different situation and caller (`launch-usability-check.ts:229` vs the backends, e.g. `codex-sign-in-failure.ts`), different sentence form (DEC-010; the launch frames strip the period, hence its parentheses); a change to how launch frames embed the detail touches only the launch sentence; a change to how a running turn reports the failure touches only the run-time text. The shared settings hint is one unowned UI-location fact (user-facing in these two sentences and in two web localization strings; 3 more server mentions are comments; ARCH-REV-001 AR-001). This change keeps its copies as they are; FU-001 records it. Nothing else found.

## Existing Capability / Subsystem Reuse Check

- Searched launch-preferences for an existing detail-text helper (`Detail`, `detail:`): `exhaustedDetail`, `blockedDetail` live in the same file, the same kind of helper; the moved function joins them there.

## Dependency Rules

- launch-preferences must not import agent-execution (this round's outcome); the cycle check enforces it.
- Removed edge: `launch-usability-check.ts → agent-execution/domain/runtime-not-signed-in-error.ts`. No edge added (`agentRuntimeName` and `RuntimeKind` are already imported, :2, :15).
- Kept: agent-execution → launch-preferences (`process-run-supervisor.ts:83`), the main line.

## Interface Boundary Mapping / Check

- `LaunchUsabilityCheck`'s public interface is unchanged; `check()`'s return type keeps its shape (now a non-exported alias; d.ts emit 0 errors, E7).

## Empty Indirection Check (Principle 8)

- No new layer.

## Folder Boundary Check

- 0 new pairs; review "no finding" (E6).

## Legacy Removal Policy / Removal Plan (Mandatory)

- Removed: launch-preferences' import of agent-execution; the function's old location.
- Dead code in the touched files, checked export by export and import by import (E12, E3): the `export` of `LaunchUsabilityResult` and `invalidModelMessage` (imported nowhere; used in the file). Every other export of both files has importers; every remaining import is used.

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Rejected because |
| --- | --- |
| Re-export the function from agent-execution | Keeps a second path; nothing else uses it |
| A new file in launch-preferences | One small function with one caller; the check's file already holds its sibling detail helpers |

## Change / Refactor Sequence

1. Add the test case; run it (passes on the base files).
2. The move and the `export` drops (one commit, or the move then the drops).
3. Cycle check (commit first) including its review block; typecheck; declaration emit; emitted-JS comparison; the 19 affected test files: `grep -rlE "launch-usability-check|LaunchUsabilityCheck|runtime-not-signed-in-error|isn't signed in on the node" tests` from `autobyteus-server-ts` (three gated e2e files skip; `grok-build-runtime-replay.e2e.test.ts` runs).

## DESIGN.md Rule 12 Obligations

- Not triggered.

## Key Tradeoffs / Risks

- None beyond DEC-002's choice of file.

## Design Walk (Mandatory)

- UC-001: grep empty; d1 83, 0 new, review no finding (measured).
- UC-002: each of the five runtimes signed out → the same literal sentence (new case, existing cases; JS of the function identical).
- UC-003: the run-time text and start error untouched (JS of the error file = base minus the moved statement).
- Dependencies: the removed edge has no remaining use; no new edge.

## Guidance For Implementation

- Server tests need `pnpm exec prisma generate` and `pnpm prepare:shared` (from `autobyteus-server-ts`). Never commit `dist/`.
- The cycle check reads committed trees: commit first, then `node scripts/module-cycles/check.mjs --ticket`; read its review block.
- Emitted-JS comparison and declaration emit: SD-01 method.
- No user nodes or real data; no release, publish, version or tag. Do not touch `codex/user-file-stale-etag`, its worktree, or `app-data-migrations/frozen/`.
