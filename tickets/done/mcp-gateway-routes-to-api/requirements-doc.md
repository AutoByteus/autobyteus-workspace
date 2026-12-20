# Round 29 · The MCP gateway's HTTP routes move to api (api <-> mcp-gateway)

## Document Status

- Status: **Approved** (SR-001, 2026-12-20; revised SR-003, ARCH-REV-001 AR-001) by the Solution Designer within the user's standing direction for Task 98 ("you decide, same approach, slowly and steady"; 2026-12-16: "Let's continue") and Task autobyteus-139's saved text. No decision needs the user.
- Task **autobyteus-139** (part of autobyteus-98). Requested by: /project_task_manager. Base origin/personal `fc9a8c2d01`.
- Evidence: investigation-notes.md E1–E16.

## Problem And Desired Outcome

- **The problem:** `api` and `mcp-gateway` depend on each other. api owns the gateway token's REST route; mcp-gateway reaches up into `api/security` from its HTTP routes file, the only main-server route registered from a feature module (E1–E3).
- **Desired:** the `/mcp/gateway` routes file and its route-only HTTP helpers live in `api/mcp/`, beside api's other protocol entry points (E4, E14), so the route's HTTP layer is in one module; the access gate keeps its own header helpers; the pair disappears at depth 1; nothing the endpoint does changes; the module doc names where the routes live.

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

- `git mv S/src/mcp-gateway/mcp-gateway-routes.ts S/src/api/mcp/mcp-gateway-routes.ts`; only its imports change (specifiers, and `readSingleHeader` now imported from the access gate).
- (SR-003) `git mv S/src/mcp-gateway/mcp-gateway-http-helpers.ts S/src/api/mcp/mcp-gateway-http-helpers.ts`, keeping its 6 route-only exports, `ALLOWED_METHODS` and `applyCorsHeaders`; `readSingleHeader` and `extractBearerToken` leave it for `S/src/mcp-gateway/mcp-gateway-access.ts`, their other user (E14): `readSingleHeader` exported (the HTTP helpers and the routes import it), `extractBearerToken` module-private (only the gate uses it). Function bodies unchanged.
- (SR-004, DI-001) `S/src/mcp-gateway/mcp-gateway-access.ts:15`: drop the `export` keyword of `McpGatewayAccessDecision`, keeping the type (used at :27); the file is touched, so its dead export is removed in this round (E16).
- The import path in `S/src/compositions/build-studio-server.ts:17`, `S/tests/integration/mcp-gateway/mcp-gateway-routes.integration.test.ts:15`, `S/tests/unit/remote-access/remote-access-host-gate.test.ts:15`.
- `S/docs/modules/mcp_gateway.md:31–32` "TS Source": name the routes file's new path and where it is registered (E11).

### Out Of Scope

- Any behaviour; `api/rest/mcp-gateway-token.ts`; the rest of mcp-gateway apart from `mcp-gateway-access.ts` (its two received helpers and its dead export, E16), including the dead code of E12 in the untouched files (FU-001); agent-tools' copies of the MCP HTTP helpers (E15, FU-002); `api/security`; the tests' locations (DEC-003); rule files; `app-data-migrations/frozen/`.

### Non-Goals

- Moving `api/security` out of api (multi-file; SD-01); other pairs.

### Preserved Behavior Boundary

- Emitted JavaScript (SR-003): as AC-002 states, file by file (E8 for the first proposal; SD-02 for this one).

### Prerequisites

- None.

### Review Authority

- Standing user rule: architecture review, then an independent code review.

## Requirements

| ID | Use cases | Requirement | Basis |
| --- | --- | --- | --- |
| REQ-001 | UC-001 | mcp-gateway imports nothing from api, and nothing in mcp-gateway imports api/mcp. The routes file and the route-only HTTP helpers move with `git mv` to `api/mcp/`; the access gate holds its two header helpers; every user imports from the new places; no file remains at, or re-exports from, the old paths. | E1–E5, E14 · DEC-002, DEC-007 |
| REQ-002 | UC-002 | No behaviour change: emitted JavaScript as in the Preserved Behavior Boundary; the tests of E9 pass. | E8, E9 |
| REQ-003 | All | The pair is gone at d1 (totals 78/221/255) with 0 new pairs; the review entries are dispositioned (E6). Typecheck at its baseline; declaration emit clean; the docs name the new path and the registration. | E6, E7, E11 |

## Acceptance Criteria

| ID | Requirement · use case | Condition → expected outcome | Verification intent |
| --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-003 · UC-001 | `grep -rnE "from ['\"](\.\./)+api/" S/src/mcp-gateway` is empty; `S/src/mcp-gateway/mcp-gateway-routes.ts` and `S/src/mcp-gateway/mcp-gateway-http-helpers.ts` do not exist; `git log --follow` shows both renames. `check.mjs --ticket`: `api <-> mcp-gateway` gone at d1, totals 78/221/255, 0 new pairs; the review block holds exactly 2 entries, one at d2 and one at d3 (api/mcp joins the group with the edges api/mcp → api/security, api/mcp → mcp-gateway, compositions → api/mcp; SD-02), and no other. `grep -rn "api/mcp" S/src/mcp-gateway` is empty. | Grep, git, cycle check |
| AC-002 | REQ-002 · UC-002 | Emitted JavaScript (`ts.transpileModule`, `module: ESNext`, comments removed), unified diff against the base (SD-02): **routes:** only its import lines differ (5 specifiers re-pathed: result mapper and dispatcher to `../../mcp-gateway/`, the 3 security helpers to `../security/`; the helpers import keeps `./mcp-gateway-http-helpers.js` without `readSingleHeader`; one added line imports `readSingleHeader` from `../../mcp-gateway/mcp-gateway-access.js`); **HTTP helpers:** one added import line of `readSingleHeader` from the access gate, and the two removed functions `readSingleHeader`, `extractBearerToken`; **access gate:** its import of the helpers replaced by those two functions' bodies, unchanged (`readSingleHeader` exported, `extractBearerToken` not); the type-only change of SR-004 emits nothing; **build-studio-server:** line 17's specifier. Declaration emit with no error. | Emitted-JS comparison, diff |
| AC-003 | REQ-002, REQ-003 · UC-002 | Typecheck at its baseline (production 0; tests 848 in 275). The 6 test files of E9 pass (all import the changed files; no test imports the HTTP helpers); `tests/e2e/mcp/mcp-gateway-token.e2e.test.ts` and `tests/e2e/tool-management/mcp-http-redirect-and-transport.e2e.test.ts` pass through the studio server (the second on a built server, as it requires). | Typecheck, suites |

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
| DEC-005 | (Narrowed SR-004) The touched files' dead code is removed here: `McpGatewayAccessDecision`'s export, once SR-003 made `mcp-gateway-access.ts` a touched file (E16). The untouched siblings' dead code (E12, the other 16 items) is FU-001, not this round: those files are not touched (ticket-scope.md "found along the way"), as Rounds 27 (FU-003) and 28 (FU-002) did; the Project Task Manager recorded a later "dead-exports sweep" round as a candidate. | Solution Designer · Decided |
| DEC-006 | Standing user rules: architecture review, code review, finalization without asking, no release (the #882 release hold, lifted 2026-12-20, authorizes none). Tell the Project Task Manager the merge commit. Base failures owned elsewhere (the Mac PM's autobyteus-827: NAS-80 in B, the seven app-data-migration order tests in C) are recorded as predating if seen. | User · Applies |
| DEC-007 | (SR-003, ARCH-REV-001 AR-001) The route's HTTP layer moves whole: the 6 helpers only the routes use, with `ALLOWED_METHODS` and `applyCorsHeaders`, go with them (`git mv` of the helpers file, so their history follows); the two the access gate also uses go into the gate's file, `readSingleHeader` exported for the HTTP helpers and routes (api/mcp → mcp-gateway, an existing direction), `extractBearerToken` private. Considered: inlining the 6 into the routes file (no `git mv` history, a longer file); a third mcp-gateway file for 2 one-line helpers (a file with no owner of its own). | Solution Designer · Decided |

## Traceability

- UC-001 → REQ-001, REQ-003 → AC-001, AC-003
- UC-002 → REQ-002 → AC-002, AC-003

## Architecture Phase Input

- DEC-002–005, DEC-007, E1–E16.

## Readiness Check

### Content Ready For Approval

- Yes.

### Approved Basis Ready For Design

- Yes. SR-001.
