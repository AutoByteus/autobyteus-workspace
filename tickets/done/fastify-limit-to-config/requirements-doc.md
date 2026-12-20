# Round 30 · The Fastify route-parameter limit moves to config (api <-> credential-proxy)

## Document Status

- Status: **Approved** (SR-001, 2026-12-20) by the Solution Designer within the user's standing direction for Task 98 ("you decide, same approach, slowly and steady"; 2026-12-16: "Let's continue") and Task autobyteus-140's saved text. No decision needs the user.
- Task **autobyteus-140** (part of autobyteus-98). Requested by: /project_task_manager. Base origin/personal `b05034e857`.
- Evidence: investigation-notes.md E1–E14.

## Problem And Desired Outcome

- **The problem:** `api` and `credential-proxy` depend on each other. api uses credential-proxy's integrations and provider relays; credential-proxy's own loopback listener reaches into api for one constant, the route-parameter limit every Fastify server of the node uses (E1–E3).
- **Desired:** the constant lives in `config/`, the node's configuration, which all its users already import (E4); the pair disappears at depth 1; nothing any server does changes.

## Stakeholders, Actors And Outcomes

- Clients of the node's four Fastify servers (studio, standalone application, agent-tools' local MCP, the credential proxy's listener): the same routing, the same 4,096-character parameter limit. Maintainers: one direction (api → credential-proxy); one owner for the limit.

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Structure · Changed | Module-cycle check | Pair at d1 (E7) | Gone; 0 new pairs | Task text |
| UC-002 | Behaviour · Passing through | A client calls any route of the four servers | Each server is built with `maxParamLength: SERVER_ROUTE_PARAM_MAX_LENGTH` (E3) | Unchanged | Task text |

### Rejected Or Unclear Scenarios

- None.

## Scope Guardrail (Mandatory)

### In Scope

- `git mv S/src/api/fastify-runtime-config.ts S/src/config/fastify-runtime-config.ts`; content unchanged.
- The import path in the 4 source users (E3) and the 11 test users (E5).
- `S/src/credential-proxy/credential-proxy-local-server.ts:12`: `CredentialProxyLocalServerRoutes` loses `export`; the type stays (E11).

### Out Of Scope

- Any behaviour or value; the config barrel (`config/index.ts`); the rest of config, credential-proxy, agent-tools/mcp and compositions, including the dead code of E12 (FU-001); the per-route `bodyLimit` constants (E6); the tests' locations; rule files; `app-data-migrations/frozen/`.

### Non-Goals

- Other pairs, including `agent-tools <-> api` (agent-tools also imports api/security).

### Preserved Behavior Boundary

- Emitted JavaScript: the moved file identical; the 4 importers identical apart from the import specifier (E9).

### Prerequisites

- None.

### Review Authority

- Standing user rule: architecture review, then an independent code review.

## Requirements

| ID | Use cases | Requirement | Basis |
| --- | --- | --- | --- |
| REQ-001 | UC-001 | credential-proxy imports nothing from api. The file moves with `git mv` to `config/`; every user imports it from there; no file remains at, or re-exports from, the old path. | E1–E5 · DEC-002 |
| REQ-002 | UC-002 | No behaviour change: emitted JavaScript as in the Preserved Behavior Boundary; the tests of AC-003 pass. | E9, E10 |
| REQ-003 | All | The pair is gone at d1 (totals 77/221/255) with 0 new pairs and no review finding. Typecheck at its baseline; declaration emit clean. The touched files keep no export used only in their own file. | E7, E8, E11 |

## Acceptance Criteria

| ID | Requirement · use case | Condition → expected outcome | Verification intent |
| --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-003 · UC-001 | `grep -rnE "from ['\"](\.\./)+api/" S/src/credential-proxy` is empty; `S/src/api/fastify-runtime-config.ts` does not exist; `git grep -n "api/fastify-runtime-config" -- S/src S/tests` is empty; `git log --follow S/src/config/fastify-runtime-config.ts` shows the rename. `check.mjs --ticket`: `api <-> credential-proxy` gone at d1, totals 77/221/255, 0 new pairs, review: no finding. | Grep, git, cycle check |
| AC-002 | REQ-002 · UC-002 | Emitted JavaScript (`ts.transpileModule`, `module: ESNext`, comments removed), unified diff against the base: `config/fastify-runtime-config.ts` equals the base `api/fastify-runtime-config.ts`; `credential-proxy-local-server.ts`, `build-studio-server.ts`, `build-standalone-application-server.ts`, `agent-tools-mcp-local-server.ts` differ only in the specifier of their import of it. Declaration emit with no error. | Emitted-JS comparison, diff |
| AC-003 | REQ-002, REQ-003 · UC-002 | Typecheck at its baseline (production 0; tests 845 in 274). The 11 test files of E5, the 3 composition tests and the migration-gate test that import `build-studio-server.ts` (`tests/unit/compositions/studio-application-profile-order`, `studio-file-watch-exit`, `studio-preclose-order`, `tests/unit/migrations/server-runtime-app-data-migration-gate`), the users of `build-standalone-application-server.ts` (`tests/integration/application-backend/standalone-application-server.integration.test.ts`, `tests/unit/standalone-application-host/standalone-application-host-delegation`, `-lifecycle`) and the 4 credential-proxy integration tests (`credential-proxy-host`, `credential-proxy-git-smart-http`, `provider-relay`, `provider-relay-peer`) pass, the application-backend ones with Brief Studio's importable package built as TESTING.md says (E10). | Typecheck, suites |

## UI, Interaction, And Experience Requirements

- None.

## Quality And Non-Functional Requirements

- None beyond the above.

## Data Continuity And Acceptable Loss

- Nothing stored changes.

## External Contracts And Dependencies

- The servers' HTTP contracts are unchanged.

## Supplemental Artifacts

None behaviour-defining. Evidence: SD-01.

## Assumptions

- None.

## Decisions

| ID | Reasoning and decision | Owner · status |
| --- | --- | --- |
| DEC-001 | The user's standing Task 98 rule: the Solution Designer chooses each round; one cut per round. | User · Applies |
| DEC-002 | Owner `config/` (E4, E14): the limit is a configuration value of every Fastify server the node runs, not of the HTTP API; config is below all its users (imports only secret-management) and each already imports it, so no module edge is added. The file keeps its name, which already says what it is. Considered: `server-addressing/` (owns how the node is reached: listen address, URLs, ranges; not router options); a new one-file module (a module with no other content, while config already owns the node's limits); keeping the constant in api and having credential-proxy declare its own (two owners of one limit, principle 10). | Solution Designer · Decided |
| DEC-003 | The tests stay where they are; only their import paths change. | Solution Designer · Decided |
| DEC-004 | No fresh-start proof: no build input changes (E13). | Solution Designer · Decided |
| DEC-005 | The touched files' dead code is removed here (`CredentialProxyLocalServerRoutes`'s export, E11). The untouched siblings' flags (E12) are FU-001, for the dead-exports sweep that the Project Task Manager recorded as a tool-driven pass over whole modules, timing the Solution Designer's call. | Solution Designer · Decided |
| DEC-006 | Standing user rules: architecture review, code review, finalization without asking, no release (the #882 hold is lifted; that authorizes none). Tell the Project Task Manager the merge commit. Base failures owned elsewhere (the Mac PM's autobyteus-827: NAS-80 in B, the seven app-data-migration order tests in C) are recorded as predating if seen. | User · Applies |

## Traceability

- UC-001 → REQ-001, REQ-003 → AC-001, AC-003
- UC-002 → REQ-002 → AC-002, AC-003

## Architecture Phase Input

- DEC-002–005, E1–E14.

## Readiness Check

### Content Ready For Approval

- Yes.

### Approved Basis Ready For Design

- Yes. SR-001.
