# Round 33 · Dead-exports sweep part 2b: Round 32 FU-001's 16 subfolder flags and `src/agent-org-execution`'s 19

## Document Status

- Status: **Approved** (SR-001, 2026-12-21) by the Solution Designer, within the user's standing direction for Task 98 and Task autobyteus-145's saved text. No decision needs the user.
- Task **autobyteus-145** (part of autobyteus-98). Requested by /project_task_manager. Base origin/personal `7003bfef84`.
- Evidence: investigation-notes.md E1–E12.

## Problem And Desired Outcome

- **The problem:** 35 dead-export flags in four folders (E1, E2). Verified, they are:
  - 31 exports used only in their own file (E4);
  - 2 declarations nothing uses at all, one of them a whole class dead since `b324211623` (E5);
  - 2 production values tests also use (E6).
- The whole-file check finds one more unused private type in a touched file (E9).
- **Desired:**
  - the 31 lose `export`;
  - the 2 dead declarations and the unused type are deleted;
  - the 2 production values stay;
  - nothing the node does changes.

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Structure · Changed | A maintainer reads the modules' interfaces; the module-cycle check | Exports without importers; dead declarations (E4, E5, E9) | None of them remain. Pairs stay 76/220/254, 0 new pairs, no review finding | Task text |
| UC-002 | Behaviour · Passing through | At runtime: provider relays (local route and relay node), configured MCP tools, Org runs (creation, placement, membership, views, collaborators) | As today | Unchanged | Task text |

### Rejected Or Unclear Scenarios

- None.

## Scope Guardrail (Mandatory)

### In Scope

- Drop `export` from the 31 declarations of E4 (design-spec step 1 lists them).
- Delete `RelayReplyMarker`, and `AgentOrgRunCollaborators` with its doc comment and the 6 import statements only it used (E5).
- Delete the unused private type `ConfiguredMcpRegistryToolAdapterDeps`, and add the missing space in the touched line `const resolveExecutionAgentId =(` (E9).

### Out Of Scope

- Any behaviour, value or test.
- `parseRelayedNodeSettings` and `createProviderRelayTable` (E6).
- `…ForTests` hooks (autobyteus-135).
- Flags in other folders (later parts of the sweep).
- The 58 unused-local diagnostics in untouched files (Round 32 FU-002).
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
| REQ-001 | UC-001 | Every item of In Scope is done as stated. Nothing else in the touched files changes. | E4, E5, E9 |
| REQ-002 | UC-002 | No behaviour change: emitted JavaScript as in the Preserved Behavior Boundary, and the tests of AC-003 pass. | E8, E11 |
| REQ-003 | All | All of: | E2, E7, E9, E10 |
|  |  | Cycle check: totals 76/220/254, 0 new pairs, no review finding. | |
|  |  | Typecheck gate passes at its baseline. | |
|  |  | In the 4 folders the flag tool reports only E6's 2 kept names. | |
|  |  | `--noUnusedLocals --noUnusedParameters` reports nothing in the touched files. | |

## Acceptance Criteria

| ID | Requirement · use case | Condition → expected outcome | Verification intent |
| --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-003 · UC-001 | Grep checks: | Grep, flag tool, cycle check |
|  |  | For each of the 31 names of design-spec step 1, `git grep -nE "^export (declare )?(const|function|class|type|interface|enum) <name>\b" -- S/src` is empty. | |
|  |  | The declaration is still found once, in its file. | |
|  |  | `git grep -nw -e RelayReplyMarker -e AgentOrgRunCollaborators -e ConfiguredMcpRegistryToolAdapterDeps -- S/src S/tests` is empty. | |
|  |  | Flag tool on the 4 folders: only `parseRelayedNodeSettings` and `createProviderRelayTable` (TEST-ONLY). | |
|  |  | `check.mjs --ticket`: totals 76/220/254, 0 new pairs; review: no finding. | |
| AC-002 | REQ-002 · UC-002 | Emitted JavaScript (`ts.transpileModule`, `module: ESNext`, `target: ES2022`, comments removed), unified diff per modified file against the base: | Emitted-JS comparison |
|  |  | identical for type-only changes (19 files); | |
|  |  | otherwise only the dropped `export` keywords of value declarations, plus, in `agent-org-run-collaborators.js`, the deleted class and its one runtime import (E8). | |
| AC-003 | REQ-002, REQ-003 · UC-002 | Tests and typecheck: | Typecheck, suites |
|  |  | `pnpm -C autobyteus-server-ts typecheck` passes: production 0, tests 840 in 272 (the baseline), with `typecheck-baseline.json` unchanged. | |
|  |  | `tsc -p tsconfig.build.json --noUnusedLocals --noUnusedParameters` shows nothing in the touched files. | |
|  |  | The 36 suites of `evidence/SD-02-test-files.txt` pass with `--maxWorkers=2`; the 3 gated runtime e2e files skip. | |
|  |  | `tests/architecture` passes except NAS-80. | |
|  |  | NAS-80 (autobyteus-827 B) and the seven app-data-migration order tests (827 C) are recorded as predating if seen. | |
|  |  | No test file changes. | |

## Data Continuity And Acceptable Loss

- Nothing stored changes.

## External Contracts And Dependencies

- No HTTP, GraphQL, MCP, CLI or file contract changes. No env var changes.

## Decisions

| ID | Reasoning and decision | Owner · status |
| --- | --- | --- |
| DEC-001 | The user's standing Task 98 rule: the Solution Designer chooses each round. This is part 2b of the sweep, as the Task text sets it (E1). | User · Applies |
| DEC-002 | Delete `AgentOrgRunCollaborators`: nothing constructs it since `b324211623`, and its port function stays (E5). Delete `RelayReplyMarker`: no use (E5). | Solution Designer · Decided |
| DEC-003 | Keep the 2 TEST-ONLY names production uses in their file (E6). | Solution Designer · Decided |
| DEC-004 | Whole-file check of every touched file (the lesson of autobyteus-146 DI-001 and autobyteus-144 AR-001): delete `ConfiguredMcpRegistryToolAdapterDeps` here, not in a later round (E9). The 58 diagnostics in untouched files stay with Round 32 FU-002. | Solution Designer · Decided |
| DEC-005 | No fresh-start proof: no build input changes (E12). | Solution Designer · Decided |
| DEC-006 | Standing user rules: architecture review, then code review; finalization without asking; no release or tag. Tell the Project Task Manager the merge commit, and send it the follow-ups file. | User · Applies |

## Traceability

- UC-001 → REQ-001, REQ-003 → AC-001, AC-003
- UC-002 → REQ-002 → AC-002, AC-003
