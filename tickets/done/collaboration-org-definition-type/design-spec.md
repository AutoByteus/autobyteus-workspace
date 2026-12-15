# Design Spec · Round 22 · Collaboration declares what it reads of an Org definition

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001 (UC-001–003, REQ-001–005, AC-001–004, DEC-001–005). Task autobyteus-121.
- Evidence: investigation-notes.md E1–E11. Design: SR-002, 2026-12-15 UTC, Solution Designer.
- Authorities read: design-principles.md (whole), repository `DESIGN.md` (whole), ticket-scope.md; precedents Rounds 19–21.

## Current-State Read

- `ResolvedAgentOrgDefinition` (`S/src/agent-collaboration/definition/resolved-collaboration-topology.ts:26–30`) holds the whole `AgentOrgDefinition` class (:1, :27). Collaboration reads two of its fields, in `compileOrg` (`collaboration-handoff-compiler.ts:62–63`). The class itself is built on collaboration's `CollaborationHandoff` (`agent-org-definition.ts:2–5, :37`) (E1–E3).

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** One source file, types only; one new test file.
- **architectural_risk: Low.** No runtime change (emitted JS identical, E8); nothing stored; every reader checked by the compiler (E3, E7).
- **Route:** Small/Low matches the direct rule. The user requires the Architecture Reviewer first, then an independent code review.

## Architecture Investigation Evidence

| Source | Path | Observation | Decision supported |
| --- | --- | --- | --- |
| E1–E2 | topology.ts:1, :27; agent-org-definition.ts:2–5 | One type import back; the class depends on collaboration's handoff type | Declare what collaboration reads |
| E3–E5 | compiler.ts:62–63, :81; resolver.ts:77–81 | Two fields read; mutable array fits readonly; one writer, same object | No copy, no other change |
| E6–E8 | SD-01 | d1 86→85, review no finding; typecheck baseline; 69/69; JS identical | Shape confirmed on current base |
| E9 | tests | Nothing pins `compileOrg`'s result or label | One direct test |
| E10 | git grep | Two exported types imported nowhere | Drop their `export` |

## Data Contract

- None: an in-memory type; nothing stored or exchanged changes. Persisted data: **Not Affected**.

## Intended Change

### 1. `autobyteus-server-ts/src/agent-collaboration/definition/resolved-collaboration-topology.ts`

```diff
-import type { AgentOrgDefinition } from "../../agent-org-definition/domain/agent-org-definition.js";
+import type { CollaborationHandoff } from "../domain/collaboration-handoff.js";
 …
-export type ResolvedAgentOrgDefinitionAgent = Readonly<{
+type ResolvedAgentOrgDefinitionAgent = Readonly<{
 …
-export type ResolvedAgentOrgDefinitionTeam = Readonly<{
+type ResolvedAgentOrgDefinitionTeam = Readonly<{
 …
 export type ResolvedAgentOrgDefinition = Readonly<{
-  definition: AgentOrgDefinition;
+  /** What collaboration reads of the Org definition: its name and its handoffs (the Org definition resolver supplies the definition). */
+  definition: Readonly<{ name: string; handoffs: readonly CollaborationHandoff[] }>;
```

The exact trial diff is in `evidence/SD-01-measure.log`. Nothing else in the file changes.

### 2. New test `autobyteus-server-ts/tests/unit/agent-collaboration/collaboration/org-handoff-compilation.test.ts`

- Builds a `ResolvedAgentOrgDefinition` whose `definition` is `new AgentOrgDefinition({ … name: "Delivery", handoffs: [{ from: "/designer", to: "/engineer", rules }] })` (the real class) with two Agent members `designer` and `engineer`.
- Case 1: `compileOrg` returns `[{ from: "/designer", to: "/engineer", rules: ["When the design is done."] }]`.
- Case 2: with `rules: []` it throws `AgentOrg 'Delivery' handoffs[0].rules must be non-empty.` (the owner label from :63).
- The prototype is in SD-01 ("probe direct compileOrg test"); the implementer owns the final wording. Commit the test before the type change, or run it against both versions of the file (AC-003).

## Change Scope (Mandatory)

| File | Change | Requirement |
| --- | --- | --- |
| `S/src/agent-collaboration/definition/resolved-collaboration-topology.ts` | Modify: import, `definition` type, two dead `export` keywords | REQ-001, REQ-002, REQ-004 |
| `S/tests/unit/agent-collaboration/collaboration/org-handoff-compilation.test.ts` | Add | REQ-003 |

Deliberately left alone (Keep, on the spines): `collaboration-handoff-compiler.ts`, `agent-org-definition-resolver.ts`, `agent-org-definition.ts`, `definition-endpoint-catalog.ts`, `collaboration-launch-configuration-resolver.ts`, `agent-org-container-plan.ts`, `agent-org-run-planner.ts`, `agent-org-definition-service.ts`, `definition-admission-service.ts`; the Team side; `app-data-migrations/frozen/**`. Follow-ups found during design: none.

## Terminology

- No new word. "Org definition", "handoff" as in `GLOSSARY.md` and the collaboration model.

## Use Cases And Production Paths (Mandatory)

- UC-002: Org save/admission (`agent-org-definition-service.ts:118–125`, `definition-admission-service.ts:93`), launch (`agent-org-run-planner.ts:37, :80`), container plan (`agent-org-container-plan.ts:81`) → `AgentOrgDefinitionResolver.resolve` (sets `definition: input.definition`, :78) → `CollaborationHandoffCompiler.compileOrg` reads `definition.handoffs` and `definition.name` (:62–63) → compiled handoffs, or a `CollaborationContractError` naming `AgentOrg '<name>'`. Unchanged.
- UC-003: the same resolved Org → endpoint catalog / launch configuration / container plan read `members`, `definitionId`. Unchanged.

## Task Design Health Assessment (Mandatory)

- Change posture: refactor (dependency direction). Root cause: a consumer naming the producer's class for two fields (Principle 11, misplaced piece). Refactor needed now: yes, this is the round.

## Spines

- Unchanged (Use Cases above). No return or bounded local spine is touched.

## Ownership Map

- agent-org-definition owns the Org definition class and its resolver (which produces `ResolvedAgentOrgDefinition`); agent-collaboration owns the handoff contract, the resolved-topology types and the compiler. After the change, collaboration's type states its need; the class satisfies it.

## Ownership Overlap Check (Principle 10)

- One pass. The narrowed `definition` type is not a second owner of the class's fields: it declares no field of its own meaning; `name` and `handoffs` keep one owner (the class), and `CollaborationHandoff` keeps one owner (collaboration), imported, not redeclared. Principle 13's "shape the consumer declares again" concerns a consumer copying an owner's type; here the consumer declares its own need, the precedent accepted in Rounds 11 and 18–20 (DEC-002), and the compiler checks the fit at the resolver (E4). Nothing new found.

## Existing Capability / Subsystem Reuse Check

- Searched agent-collaboration for an existing "definition with handoffs" type (`handoffs:`, `name: string`, `Definition`): none reusable; `ResolvedFlatTeamDefinition` is the Team side's own type.

## Dependency Rules

- agent-collaboration must not import agent-org-definition (this round's outcome); the cycle check enforces it.
- Added edge: `resolved-collaboration-topology.ts → agent-collaboration/domain/collaboration-handoff.ts` (same module, type-only; the compiler already imports that file).
- Removed edge: `resolved-collaboration-topology.ts → agent-org-definition/domain/agent-org-definition.ts`.
- Kept: agent-org-definition → agent-collaboration (E2), the main line.

## Interface Boundary Mapping / Check

- `ResolvedAgentOrgDefinition.definition` narrows to exactly what is read (E3). The resolver's assignment of the real class is checked by the compiler (typecheck baseline, E7).

## Empty Indirection Check (Principle 8)

- No new layer: a field type narrowed in place.

## Folder Boundary Check

- 0 new pairs; review "no finding" (E6).

## Legacy Removal Policy / Removal Plan (Mandatory)

- Removed: collaboration's type import of the Org definition class.
- Dead code in the touched file, checked export by export and import by import (E10, the whole file, not only the changed lines): the `export` of `ResolvedAgentOrgDefinitionAgent` (:7) and `ResolvedAgentOrgDefinitionTeam` (:14), imported nowhere in the repository; the types are used in the file and stay. All other exports and both imports are live (counts in E10).

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Rejected because |
| --- | --- |
| `Pick<AgentOrgDefinition, …>` | Keeps the import and the cycle |
| Copy the handoffs in the resolver | A behaviour change, not needed (E4) |

## Change / Refactor Sequence

1. Add the direct test; run it (passes on the base file).
2. The type change in one commit.
3. Cycle check (commit first) including its review block; typecheck; the eight affected files plus the new test; emitted-JS comparison.

## DESIGN.md Rule 12 Obligations

- Not triggered (no script, tsconfig, codegen or workflow change; the new test is in a project the tests typecheck already compiles, reading only server source).

## Key Tradeoffs / Risks

- None beyond DEC-002's narrowed-type precedent.

## Design Walk (Mandatory)

- UC-001: grep empty; d1 85, 0 new, review no finding (measured).
- UC-002: save/admission/launch/plan → resolver assigns the real class (fits, typecheck) → `compileOrg` reads `handoffs`, `name` → same output and messages (JS identical; direct test passes on both).
- UC-003: readers of `members`/`definitionId` unaffected (typecheck, suites).
- Dependencies: the added edge is used by the field type; the removed edge has no remaining use.

## Guidance For Implementation

- Server tests need `pnpm exec prisma generate` and `pnpm prepare:shared` (from `autobyteus-server-ts`). Never commit `dist/`.
- The cycle check reads committed trees: commit first, then `node scripts/module-cycles/check.mjs --ticket`; read its review block.
- Emitted-JS comparison: `ts.transpileModule` with `removeComments`, from a directory that has `typescript` (see SD-01).
- No user nodes or real data; no release, publish, version or tag. Do not touch `codex/user-file-stale-etag`, its worktree, or `app-data-migrations/frozen/`.
