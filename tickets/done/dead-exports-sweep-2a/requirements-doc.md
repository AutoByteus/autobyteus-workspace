# Round 32 · Dead-exports sweep part 2a: Round 30 FU-001's 73 flags

## Document Status

- Status: **Approved** (SR-001, 2026-12-20) by the Solution Designer within the user's standing direction for Task 98 and Task autobyteus-143's saved text. No decision needs the user.
- Task **autobyteus-143** (part of autobyteus-98). Requested by: /project_task_manager. Base origin/personal `1b4121f8d3`.
- Evidence: investigation-notes.md E1–E13.

## Problem And Desired Outcome

- **The problem:** Round 30 recorded 73 heuristic dead-export flags in server `config/`, the `credential-proxy/` root files and `agent-tools/mcp` (E2). Verified, they are 59 exports nothing outside their file imports, 4 declarations nothing uses at all, 1 production function only a test calls (with its 2 private constants), and 9 production values tests also assert against (E3–E6).
- **Desired:** the 59 lose `export`; the 4 and the test-only function with its constants are deleted, with that function's assertions in its one test file; the 9 stay. Nothing the node does changes.

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Structure · Changed | A maintainer reads the module's interface; the module-cycle check | Exports without importers; dead declarations; a test-only function (E3–E6) | None of them; 76/220/254, 0 new pairs, no review finding | Task text |
| UC-002 | Behaviour · Passing through | Config parsing (featured catalog, logging, media defaults, streaming flush, idle shutdown, env assignment lines, desktop-embedded flag), the credential proxy, the agent-tools MCP endpoint at runtime | As today | Unchanged | Task text |

### Rejected Or Unclear Scenarios

- None.

## Scope Guardrail (Mandatory)

### In Scope

- Drop `export` from the 59 UNUSED-EXPORT declarations of E5 (design-spec "Intended Change" step 1 lists them).
- Delete the 4 fully dead declarations of E4, and `isAgentToolMcpRunSessionId` with `SHA256_BASE64URL_LENGTH` and `RUN_SESSION_ID_PATTERN` (E6).
- In `S/tests/unit/agent-tools/mcp/agent-tool-mcp-run-session-id.test.ts`: remove the import of `isAgentToolMcpRunSessionId` and its 3 assertions (:16, :21, :22–23); the second test's name loses "and malformed route IDs", which only those assertions covered. No other expectation changes.

### Out Of Scope

- Any behaviour or value; the 9 production-used TEST-ONLY exports (E6); every `…ForTests` hook a test calls (Round 27 FU-002, autobyteus-135); flags in other folders (later parts of the sweep); Round 28 FU-001 and Round 29 FU-002 (duplications); other packages' own same-named declarations (E3); rule files; `app-data-migrations/frozen/`.

### Non-Goals

- Module pairs; a dead-exports tool in the repository.

### Preserved Behavior Boundary

- Emitted JavaScript as E10 states, file by file.

### Prerequisites

- None.

### Review Authority

- Standing user rule: architecture review, then an independent code review.

## Requirements

| ID | Use cases | Requirement | Basis |
| --- | --- | --- | --- |
| REQ-001 | UC-001 | Every item of In Scope is removed as stated; nothing else in the touched files changes. | E4–E6 |
| REQ-002 | UC-002 | No behaviour change: emitted JavaScript as in the Preserved Behavior Boundary; the tests of AC-003 pass. | E7, E10, E12 |
| REQ-003 | All | Totals 76/220/254, 0 new pairs, no review finding; typecheck at its baseline; declaration emit clean; in the touched folders the flag tool reports only E6's 9 kept names. | E8, E9, E11 |

## Acceptance Criteria

| ID | Requirement · use case | Condition → expected outcome | Verification intent |
| --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-003 · UC-001 | For each of the 59 names of design-spec step 1: `git grep -nE "^export (declare )?(const|function|class|type|interface|enum) <name>\b" -- S/src` is empty (declaration form only) and `git grep -nE "^(declare )?(const|function|class|type|interface|enum) <name>\b" -- S/src` finds it once, in its file. `git grep -nw -e resetDesktopEmbeddedNodeForTests -e createDefaultFeaturedCatalogItemsSetting -e AgentToolMcpDefinitionProvider -e McpTextContent -e isAgentToolMcpRunSessionId -e RUN_SESSION_ID_PATTERN -e SHA256_BASE64URL_LENGTH -- S/src S/tests` is empty. `check.mjs --ticket`: totals 76/220/254, 0 new pairs, review: no finding. | Grep, cycle check |
| AC-002 | REQ-002 · UC-002 | Emitted JavaScript (`ts.transpileModule`, `module: ESNext`, `target: ES2022`, comments removed), unified diff per modified source file against the base: identical for the type-only files; otherwise only dropped `export` keywords of value declarations and the deleted code of In Scope (E10). Declaration emit with no error. | Emitted-JS comparison |
| AC-003 | REQ-002, REQ-003 · UC-002 | Typecheck at its baseline (production 0; tests 845 in 274). The 98 test files of `evidence/SD-01-test-files.txt` pass with `--maxWorkers=2`. Brief Studio's importable package is built first as TESTING.md "In-repository applications" says; if it cannot be built, the 4 Brief Studio integration tests (E12) must fail identically on the base, and the reason is recorded. NAS-80 (autobyteus-827 B) and the seven app-data-migration order tests (827 C) are recorded as predating if seen. The only test change is the one of In Scope. | Typecheck, suites |

## Data Continuity And Acceptable Loss

- Nothing stored changes.

## External Contracts And Dependencies

- No HTTP, GraphQL, MCP, CLI or file contract changes; no env var name or value changes.

## Decisions

| ID | Reasoning and decision | Owner · status |
| --- | --- | --- |
| DEC-001 | The user's standing Task 98 rule: the Solution Designer chooses each round. This round is part 2a of the sweep the Project Task Manager recorded: Round 30 FU-001's list only (E1). | User · Applies |
| DEC-002 | Delete `isAgentToolMcpRunSessionId` and its assertions: production keeps nothing only tests use (DESIGN.md rule 11); a test of code production never runs proves nothing about the node (E6, E7). Its two private constants go with it (principle 17). | Solution Designer · Decided |
| DEC-003 | Keep the 9 TEST-ONLY exports production uses in their file (E6): tests assert against production values. `…ForTests` hooks tests call stay for Round 27 FU-002's decision; `resetDesktopEmbeddedNodeForTests` goes because no test calls it (as Round 31's three reset functions). | Solution Designer · Decided |
| DEC-004 | No fresh-start proof: no build input changes (E13). | Solution Designer · Decided |
| DEC-005 | Standing user rules: architecture review, code review, finalization without asking, no release or tag. Tell the Project Task Manager the merge commit and send the follow-ups file. | User · Applies |

## Traceability

- UC-001 → REQ-001, REQ-003 → AC-001, AC-003
- UC-002 → REQ-002 → AC-002, AC-003

## Architecture Phase Input

- DEC-002–004, E1–E13.

## Readiness Check

- Content ready for approval: yes. Approved basis ready for design: yes, SR-001.
