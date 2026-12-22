# Round 34 · Dead-exports sweep part 3: `src/agent-definition`, `src/agent-team-definition` and `src/skills`

## Document Status

- Status: **Approved** (SR-001, 2026-12-21) by the Solution Designer, within the user's standing direction for Task 98 and Task autobyteus-150's saved text. No decision needs the user.
- Task **autobyteus-150** (part of autobyteus-98). Requested by /project_task_manager. Base origin/personal `e19bc82c07`, merged into the branch as `ff3797fcf3` (SR-004); first measured on `673baca1f7`.
- SR-003 (2026-12-21, ARCH-REV-001 AR-001): three dead members of touched files are added, with the one test case and the doc line that name the dead method (E12). The Task text's "no test change" assumed nothing more needed removal. DESIGN.md rule 11 requires deleting a method only a test reads, together with its test. The Project Task Manager is informed.
- Evidence: investigation-notes.md E1–E14.

## Problem And Desired Outcome

- **The problem:** 32 dead-export flags in three folders (E2). Verified, they are:
  - 30 exports used only in their own file (E4);
  - 2 functions never called since they were added, plus a re-export nothing imports (E5);
  - in touched files, a method only a test reads and two error fields nothing reads (E12).
- **Desired:**
  - the 30 lose `export`;
  - the 2 functions and the re-export are deleted;
  - `SkillService.getSkills` (with its one test case and doc mention) and both parse errors' `filePath` fields are deleted;
  - nothing the node does changes.

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Structure · Changed | A maintainer reads the modules' interfaces; the module-cycle check | Exports without importers; dead functions and a dead re-export (E4, E5) | None of them remain. Pairs stay 76/220/254, 0 new pairs, no review finding | Task text |
| UC-002 | Behaviour · Passing through | At runtime: agent definitions (sources, files, visibility), team definitions (config, source paths, member resolution, flat-team validation), skills (catalog, installers, conflicts, default folders) | As today | Unchanged | Task text |

### Rejected Or Unclear Scenarios

- None.

## Scope Guardrail (Mandatory)

### In Scope

- Drop `export` from the 30 declarations of E4 (design-spec step 1 lists them).
- Delete `getLocalTeamIdFromSourcePaths`, `validateFlatTeamDefinition` and the validator's re-export of `FlatTeamDefinitionLookup` (E5).
- Delete `SkillService.getSkills`, its test case "returns resolved skills by configured names and skips unknown entries", and the mention of `getSkills` in the doc sentence at `S/docs/modules/skills.md:225` (E12).
- Delete `public readonly filePath?: string` from the constructors of `AgentMdParseError` and `TeamMdParseError`, and the second argument `filePath` at each parser's three throw sites (E12).

### Out Of Scope

- Any behaviour or value. Any test other than the one `getSkills` case.
- `assertValidFlatTeamDefinition` and the validator file (E5).
- `autobyteus-web`'s own `SKILL_NAME_CONFLICT_CODE` and `ParsedTeamLocalDefinitionId` (E3).
- `…ForTests` hooks (autobyteus-135).
- Flags in other folders (later parts of the sweep).
- The remove-built-in-project-task-manager root failure (FU-010 of application-configuration-follow-ups).
- Rule files; `app-data-migrations/frozen/`.

### Non-Goals

- Module pairs; a dead-exports tool in the repository.

### Preserved Behavior Boundary

- Emitted JavaScript as E8 states, file by file.

### Prerequisites

- None.

### Review Authority

- Standing user rule: architecture review, then an independent code review.

## Requirements

| ID | Use cases | Requirement | Basis |
| --- | --- | --- | --- |
| REQ-001 | UC-001 | Every item of In Scope is done as stated. Nothing else in the touched files changes. | E4, E5, E12 |
| REQ-002 | UC-002 | No behaviour change: emitted JavaScript as in the Preserved Behavior Boundary, and the tests of AC-003 pass. | E8, E10 |
| REQ-003 | All | All of: | E2, E6, E7, E9 |
|  |  | Cycle check: totals 76/220/254, 0 new pairs, no review finding. | |
|  |  | Typecheck gate passes at its baseline. | |
|  |  | In the 3 folders the flag tool reports no flag. | |
|  |  | `--noUnusedLocals --noUnusedParameters` reports nothing in the touched files. | |

## Acceptance Criteria

| ID | Requirement · use case | Condition → expected outcome | Verification intent |
| --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-003 · UC-001 | Grep checks: | Grep, flag tool, cycle check |
|  |  | For each of the 30 names of design-spec step 1, `git grep -nE "^export (declare )?(const|function|class|type|interface|enum) <name>\b" -- S/src` is empty. | |
|  |  | The declaration is still found once, in its file. | |
|  |  | `git grep -nw -e getLocalTeamIdFromSourcePaths -e validateFlatTeamDefinition -- S` is empty. | |
|  |  | `git grep -n "export type { FlatTeamDefinitionLookup }" -- S/src/agent-team-definition/services/flat-team-definition-validator.ts` is empty. | |
|  |  | `git grep -nw getSkills -- S` is empty. | |
|  |  | `git grep -n "readonly filePath" -- S/src/agent-definition/utils/agent-md-parser.ts S/src/agent-team-definition/utils/team-md-parser.ts` is empty, and no `new AgentMdParseError(` or `new TeamMdParseError(` call passes a second argument. | |
|  |  | Flag tool on the 3 folders: no flag. | |
|  |  | `check.mjs --ticket`: totals 76/220/254, 0 new pairs; review: no finding. | |
| AC-002 | REQ-002 · UC-002 | Emitted JavaScript (`ts.transpileModule`, `module: ESNext`, `target: ES2022`, comments removed), unified diff per modified file against the base: | Emitted-JS comparison |
|  |  | identical for type-only changes (9 files); | |
|  |  | otherwise only the dropped `export` keywords of the 7 values, the two deleted functions, the deleted `getSkills` method, and in the two parsers the removed `filePath` field, its assignment and the second constructor argument (E8, E13). | |
| AC-003 | REQ-002, REQ-003 · UC-002 | Tests and typecheck: | Typecheck, suites |
|  |  | `pnpm -C autobyteus-server-ts typecheck` passes: production 0, tests 773 in 265 (the baseline since SR-004's base), with `typecheck-baseline.json` unchanged. | |
|  |  | `tsc -p tsconfig.build.json --noUnusedLocals --noUnusedParameters` shows nothing in the touched files. | |
|  |  | Built first (server, devkit, offline reinstall, Brief Studio importable package). Rebuild the server after the change. Then the 78 suites of `evidence/SD-06-test-files.txt` pass with `--maxWorkers=2`, apart from the 7 that skip and the known root-only E-002/E-004 (FU-010 of application-configuration-follow-ups). | |
|  |  | NAS-80 (autobyteus-827 B) and the seven app-data-migration order tests (827 C) are recorded as predating if seen. | |
|  |  | The only test change is the deleted `getSkills` case in `tests/unit/skills/services/skill-service.test.ts`. | |

## Data Continuity And Acceptable Loss

- Nothing stored changes.

## External Contracts And Dependencies

- No HTTP, GraphQL, MCP, CLI or file contract changes. No env var changes.

## Decisions

| ID | Reasoning and decision | Owner · status |
| --- | --- | --- |
| DEC-001 | The user's standing Task 98 rule: the Solution Designer chooses each round. This is part 3 of the sweep, as the Task text sets it (E1). | User · Applies |
| DEC-002 | Delete the two never-called functions and the dead re-export (E5): they have had no caller since they were added, and the live paths (`getCanonicalTeamDefinitionIdFromSourcePaths`, `assertValidFlatTeamDefinition`) stay. | Solution Designer · Decided |
| DEC-003 | Whole-file check of every touched file, as in every round. Since SR-003 it covers all members, not only private ones. The three dead members it finds are removed here (E12). | Solution Designer · Decided |
| DEC-006 | Delete `getSkills`'s one test case with the method (DESIGN.md rule 11). This narrows the Task text's "no test change", which assumed nothing more needed removal. It is within the user's standing Task 98 direction; the Project Task Manager is informed. | Solution Designer · Decided |
| DEC-004 | No fresh-start proof: no build input changes (E11). | Solution Designer · Decided |
| DEC-005 | Standing user rules: architecture review, then code review; finalization without asking; no release or tag. Tell the Project Task Manager the merge commit, and send it the follow-ups file. | User · Applies |

## Traceability

- UC-001 → REQ-001, REQ-003 → AC-001, AC-003
- UC-002 → REQ-002 → AC-002, AC-003
