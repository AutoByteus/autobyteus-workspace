# Round 29 · The MCP gateway's HTTP routes move to api (api <-> mcp-gateway)

## Document Status

- Status: **Approved** (SR-001, 2026-12-20) by the Solution Designer within the user's standing direction for Task 98 ("you decide, same approach, slowly and steady"; 2026-12-16: "Let's continue") and Task autobyteus-139's saved text. No decision needs the user.
- Task **autobyteus-139** (part of autobyteus-98). Requested by: /project_task_manager. Base origin/personal `fc9a8c2d01`.
- Evidence: investigation-notes.md E1–E13.

## Problem And Desired Outcome

- **The problem:** `api` and `mcp-gateway` depend on each other. api owns the gateway token's REST route; mcp-gateway reaches up into `api/security` from its HTTP routes file, the only main-server route registered from a feature module (E1–E3).
- **Desired:** the `/mcp/gateway` routes file lives in `api/mcp/`, beside api's other protocol entry points (E4); the pair disappears at depth 1; nothing the endpoint does changes; the module doc names where the routes live.

## Stakeholders, Actors And Outcomes

- MCP clients of `/mcp/gateway` (Claude Desktop, IDEs, other agents with the gateway token): the same answers, refusals and headers. Maintainers: one direction (api → mcp-gateway); HTTP exposure in one module.

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Structure · Changed | Module-cycle check | Pair at d1 (E6) | Gone; 0 new pairs | Task text |
| UC-002 | Behaviour · Passing through | An MCP client calls `/mcp/gateway` (POST, GET, OPTIONS, other methods) | `registerMcpGatewayRoutes` handles it (E2) | Unchanged | Task text |

### Rejected Or Unclear Scenarios

- None.

## Scope Guardrail (Mandatory)

### In Scope

- `git mv S/src/mcp-gateway/mcp-gateway-routes.ts S/src/api/mcp/mcp-gateway-routes.ts`; only its import specifiers change.
- The import path in `S/src/compositions/build-studio-server.ts:17`, `S/tests/integration/mcp-gateway/mcp-gateway-routes.integration.test.ts:15`, `S/tests/unit/remote-access/remote-access-host-gate.test.ts:15`.
- `S/docs/modules/mcp_gateway.md:31–32` "TS Source": name the routes file's new path and where it is registered (E11).

### Out Of Scope

- Any behaviour; `api/rest/mcp-gateway-token.ts`; the rest of mcp-gateway, including the dead code of E12 (FU-001); `api/security`; the tests' locations (DEC-003); rule files; `app-data-migrations/frozen/`.

### Non-Goals

- Moving `api/security` out of api (multi-file; SD-01); other pairs.

### Preserved Behavior Boundary

- Emitted JavaScript: the moved file and `build-studio-server.ts` identical to the base apart from import specifiers (E8).

### Prerequisites

- None.

### Review Authority

- Standing user rule: architecture review, then an independent code review.

## Requirements

| ID | Use cases | Requirement | Basis |
| --- | --- | --- | --- |
| REQ-001 | UC-001 | mcp-gateway imports nothing from api. The routes file moves with `git mv` to `api/mcp/`, content unchanged apart from import specifiers; every user imports it from there; no file remains at, or re-exports from, the old path. | E1–E5 · DEC-002 |
| REQ-002 | UC-002 | No behaviour change: emitted JavaScript as in the Preserved Behavior Boundary; the tests of E9 pass. | E8, E9 |
| REQ-003 | All | The pair is gone at d1 (totals 78/221/255) with 0 new pairs; the review entries are dispositioned (E6). Typecheck at its baseline; declaration emit clean; the docs name the new path and the registration. | E6, E7, E11 |

## Acceptance Criteria

| ID | Requirement · use case | Condition → expected outcome | Verification intent |
| --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-003 · UC-001 | `grep -rnE "from ['\"](\.\./)+api/" S/src/mcp-gateway` is empty; `S/src/mcp-gateway/mcp-gateway-routes.ts` does not exist; `git log --follow` shows the rename. `check.mjs --ticket`: `api <-> mcp-gateway` gone at d1, totals 78/221/255, 0 new pairs; the review block holds exactly the entries of E6 (api/mcp joins the group at d2 and d3 with the edges api/mcp → api/security, api/mcp → mcp-gateway, compositions → api/mcp), and no other. | Grep, git, cycle check |
| AC-002 | REQ-002 · UC-002 | Emitted JavaScript (`ts.transpileModule`, `module: ESNext`, comments removed): the moved file equals the base with only its 6 runtime import specifiers replaced; `build-studio-server.ts` equals the base with only line 17's specifier replaced. Declaration emit with no error. The diff is the rename, its specifier lines, 3 one-line import changes and the docs lines. | Emitted-JS comparison, diff |
| AC-003 | REQ-002, REQ-003 · UC-002 | Typecheck at its baseline (production 0; tests 848 in 275). The 6 test files of E9 pass; `tests/e2e/mcp/mcp-gateway-token.e2e.test.ts` and `tests/e2e/tool-management/mcp-http-redirect-and-transport.e2e.test.ts` pass through the studio server (the second on a built server, as it requires). | Typecheck, suites |

## UI, Interaction, And Experience Requirements

- None.

## Quality And Non-Functional Requirements

- The file keeps its comments.

## Data Continuity And Acceptable Loss

- Nothing stored changes.

## External Contracts And Dependencies

- The `/mcp/gateway` HTTP contract (path, methods, status codes, headers) is unchanged.

## Supplemental Artifacts

None behaviour-defining. Evidence: SD-01.

## Assumptions

- None.

## Decisions

| ID | Reasoning and decision | Owner · status |
| --- | --- | --- |
| DEC-001 | The user's standing Task 98 rule: the Solution Designer chooses each round; one cut per round. | User · Applies |
| DEC-002 | Owner `api/mcp/` (E3, E4): every other main-server route is registered from api; api's folders are by protocol; the routes file is the MCP endpoint's HTTP exposure and already uses api/security's gates. mcp-gateway keeps the protocol logic (E13). Considered: `src/api/mcp-gateway-routes.ts` at api's root (same graph result, E6; breaks the protocol-folder layout); moving `api/rest/mcp-gateway-token.ts` into mcp-gateway instead (api/rest/index.ts would still import it, so the pair stays); moving `api/security` out of api (multi-file, Medium; not one round). The file keeps its name. | Solution Designer · Decided |
| DEC-003 | The tests stay where they are: the integration test exercises the whole gateway (dispatcher, catalog, executor) through its routes, a gateway test; the Host-gate unit test tests the gate. Only their import paths change. | Solution Designer · Decided |
| DEC-004 | No fresh-start proof: no build input changes (E10). | Solution Designer · Decided |
| DEC-005 | The untouched siblings' dead code (E12) is FU-001, not this round: those files are not touched (ticket-scope.md "found along the way"), as Rounds 27 (FU-003) and 28 (FU-002) did; the Project Task Manager recorded a later "dead-exports sweep" round as a candidate. | Solution Designer · Decided |
| DEC-006 | Standing user rules: architecture review, code review, finalization without asking, no release (the #882 release hold also stands). Tell the Project Task Manager the merge commit. Base failures owned elsewhere (the Mac PM's autobyteus-827: NAS-80 in B, the seven app-data-migration order tests in C) are recorded as predating if seen. | User · Applies |

## Traceability

- UC-001 → REQ-001, REQ-003 → AC-001, AC-003
- UC-002 → REQ-002 → AC-002, AC-003

## Architecture Phase Input

- DEC-002–005, E1–E13.

## Readiness Check

### Content Ready For Approval

- Yes.

### Approved Basis Ready For Design

- Yes. SR-001.
