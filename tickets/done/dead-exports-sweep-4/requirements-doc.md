# Round 35 · Dead-exports sweep part 4: `src/agent-org-definition` and `src/agent-package-definitions`

## Document Status

- Status: **Approved** (SR-001, revised by SR-003, 2026-12-23) by the Solution Designer, within the user's standing direction for Task 98 and Task autobyteus-152's saved text. No decision needs the user.
- Task **autobyteus-152** (part of autobyteus-98). Requested by /project_task_manager. Base origin/personal `7c1708ef9f` (SR-004); designed and reviewed on `989c02b4ef`.
- Evidence: investigation-notes.md E1–E14. S = `autobyteus-server-ts`.

## Problem And Desired Outcome

- **The problem.** The two folders have 32 dead-export flags. 23 names are used nowhere outside their file; 9 are used outside it only by tests (E2). Reading every file and scanning every member finds more code that production never uses (E5–E8).
- **Desired.** None of it remains, and the tests that named a removed member check the same thing through what production uses. Nothing the node does changes.

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Structure · Changed | A maintainer reads the two modules' interfaces | Exports without importers, members nothing reads, methods only tests call (E2–E8) | None remain, apart from those listed with a reason (E9) | Task text |
| UC-002 | Behaviour · Passing through | The node loads definitions from the registered packages, reloads changed ones and answers reads | As today | Unchanged | Task text |
| UC-003 | Behaviour · Passing through | A definition file or a package folder changes on disk; the folder watcher tells the reloader | As today, including the 300 ms catch-up after a watch is ready | Unchanged | Task text |
| UC-004 | Behaviour · Passing through | The user creates, saves or deletes an AgentOrg, or opens a list with a broken one | A broken file is refused, or listed with its reason; the client gets the code `DEFINITION_CONTRACT_INVALID` (E10) | Unchanged: same message, same code, and a refused save writes nothing to the Org | Task text ("including error cases and fail-before-write behaviour") |

### Rejected Or Unclear Scenarios

- `parseOrgMd` without a file path: no caller does it (E7).

## Scope Guardrail (Mandatory)

### In Scope

- Drop `export` from 22 of the 23 UNUSED names; delete the 23rd, `isAgentOrgOwnedAgentDefinitionId`, which nothing calls (E3).
- Follow-ups of Round 34: `OrgMdParseError.filePath` (FU-003), `DefinitionFolderReader.kind` (FU-004), `AgentOrgDefinitionService.reloadAgentPackageDefinitions` (FU-005) (E4).
- Members nothing reads: `kind`, `folder` and `isFolderRoot` of a store entry; `orgDir` of an org-owned definition source (E5).
- Options nothing sets: `settleQuietMs` and `settleCapMs` of `createAgentPackageDefinitions` (E6); `createParentFolderWatch` of `composeAgentPackageDefinitionFeed`, which only passes it to the watcher (E15).
- The branch of `parseOrgMd` for a missing path (E7).
- What only tests use: `AgentPackageDefinitionStore.getDefinition`; `AgentPackageFolderWatcher.whenReady` with the `ready` promise kept for it; the watcher's `catchUpDelayMs` option (E8); the reloader's `settleQuietMs`, `settleCapMs` and `isRootPresent` options (E15).
- The 8 test files that name one of these (DEC-003).

### Out Of Scope

- Any behaviour or value.
- The 9 TEST-ONLY exports (DEC-002).
- `isAgentFolderName` and `isDefinitionFolderName`, two copies of one rule (FU-002).
- The staging folder a refused create leaves behind (FU-003).
- Flags in other folders (FU-001). The test-only settle options of `skill-update-notices` (FU-004). `…ForTests` hooks (autobyteus-135). Rule files. `app-data-migrations/frozen/`.
- The known failures of autobyteus-827: B (NAS-80) and C (seven app-data-migration order tests).

### Non-Goals

- Module pairs; a dead-exports tool in the repository.

### Preserved Behavior Boundary

- Emitted JavaScript as AC-002 states.
- `code` on both Org parse errors: no source names its reader, but the client gets it (E10, DEC-004).

### Prerequisites

- None.

### Review Authority

- Standing user rule: architecture review, then an independent code review.

## Requirements

| ID | Use cases | Requirement | Basis |
| --- | --- | --- | --- |
| REQ-001 | UC-001 | Every item of In Scope is done as stated. Afterwards no member, export, option or branch of a touched source file is without a production user, except those E9 lists with a reason. | E2–E9 |
| REQ-002 | UC-002, UC-003, UC-004 | No behaviour change. | E10, E12, E13 |
| REQ-003 | UC-002, UC-003 | No production behaviour loses its check: each changed test still fails for the faults it failed for before. | Task text; DESIGN.md rule 11; E11 |
| REQ-004 | All | Cycle totals unchanged by this change (75/217/248 on `7c1708ef9f`), with 0 new pairs; typecheck at its baseline. | Task text; E12 |

## Acceptance Criteria

| ID | Requirement · use case | Condition → expected outcome | Verification intent |
| --- | --- | --- | --- |
| AC-001 | REQ-001 · UC-001 | Flag tool on the two folders: no UNUSED-EXPORT, and the 9 TEST-ONLY names of E2 with `ParentFolderWatchFactory` (DEC-002). | `rank-dead.py` |
|  |  | `git grep -nw` in `S/src` and `S/tests` finds none of: `isAgentOrgOwnedAgentDefinitionId`, `isFolderRoot`, `catchUpDelayMs`; `settleQuietMs`, `settleCapMs` or `isRootPresent:` in the two folders and their tests; `whenReady` in the watcher and its two test files; `getDefinition(` on the store; `reloadAgentPackageDefinitions` in `S/src/agent-org-definition`. | Grep |
|  |  | The five source scans on the committed change give only the hits E9 rules on. | Scans |
|  |  | `--noUnusedLocals --noUnusedParameters` (build and tests configs) reports nothing in the 28 files. | `tsc` |
| AC-002 | REQ-002 · UC-002–UC-004 | Emitted JavaScript per touched source file: 4 of 20 identical; the others differ only by the dropped `export` keywords and the removals of In Scope. | Emitted-JS comparison (SD-02) |
|  |  | The three `org.md` errors and the config error keep name, code and message; reading a broken Org folder returns the same result. | Before-and-after probe (SD-06), run once and not kept |
| AC-003 | REQ-002, REQ-004 · All | `pnpm -C autobyteus-server-ts typecheck` passes at production 0 and the test errors of `typecheck-baseline.json` (712 in 242 on `7c1708ef9f`), which this change does not edit. | Typecheck gate |
|  |  | `check.mjs`: 75/217/248, 0 new pairs, no finding. | Cycle check |
|  |  | After rebuilding the server, the 44 suites of SD-03 pass; only cases that `chmod` a folder are skipped, and only when run as root. | Suites, under `env -i` |
| AC-004 | REQ-003 · UC-002, UC-003 | The faults M1, M2 and M3 of SD-05 fail the same unit cases as with the base's tests. With the catch-up switched off (M4), the integration suite still passes, so it still covers real file events. The faults R1 to R6 put into the reloader each fail a case, the missing cap included. | Mutants, run once and not kept |

## Data Continuity And Acceptable Loss

- Nothing stored changes.

## External Contracts And Dependencies

- No HTTP, GraphQL, WebSocket, MCP, CLI or file contract changes. No env var changes.

## Decisions

| ID | Reasoning and decision | Owner · status |
| --- | --- | --- |
| DEC-001 | Part 4 of the sweep, as the Task text sets it (E1). | User (standing Task 98 rule) · Applies |
| DEC-002 | Judged one by one, all 9 TEST-ONLY exports stay. Production runs 8 of them in their own file; the export only lets a test name a value, type or function that production really uses, so rule 11 does not ask for their removal. The 9th is a `…ForTests` hook, which autobyteus-135 owns. Rounds 31, 32 and 33 ruled the same. `ParentFolderWatchFactory` becomes a 10th by this change, for the same reason: production types its own watch with it. | Solution Designer · Decided |
| DEC-003 | Rule 11 does apply to a method or option only tests call. `getDefinition`, `whenReady` and `catchUpDelayMs` go, and their tests move to what production offers: `getEntry` (what the three definition services read), `syncPackageFolders` (which already runs after all queued work), and the real chokidar watches. | Solution Designer · Decided |
| DEC-004 | `code` stays on both Org parse errors. The member scan calls it unread, but `api/graphql/types/agent-org-definition.ts:121` reads it from any error with `"code" in error`. Removing it would change what the client gets. | Solution Designer · Decided |
| DEC-005 | Three options that only tests set stay, because they stand for something a test cannot make happen reliably: the operating system's file events (`createWatcher`, `createParentFolderWatch` of the watcher) and the console (`logger`). Production runs each default. Options for a time or for a folder on disk do not stay: a fake clock moves the time (`catchUpDelayMs`, `settleQuietMs`, `settleCapMs`), and a real temporary folder can be removed (`isRootPresent`). Corrected by SR-003 after AR-001: the first version kept the last three. | Solution Designer · Decided |
| DEC-006 | No fresh-start proof (DESIGN.md rule 12): no build input changes. | Solution Designer · Decided |
| DEC-007 | Architecture review, then code review; finalization without asking; no release or tag. The secret scan runs before any push. | User, Project Task Manager · Applies |

## Traceability

- UC-001 → REQ-001, REQ-004 → AC-001, AC-003
- UC-002 → REQ-002, REQ-003 → AC-002, AC-003, AC-004
- UC-004 → REQ-002 → AC-002, AC-003
- UC-003 → REQ-002, REQ-003 → AC-002, AC-003, AC-004
