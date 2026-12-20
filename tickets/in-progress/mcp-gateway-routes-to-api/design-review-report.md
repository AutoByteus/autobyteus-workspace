# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/mcp-gateway-routes-to-api/requirements-doc.md` (SR-001, Approved)
- Upstream Investigation Notes: `tickets/in-progress/mcp-gateway-routes-to-api/investigation-notes.md` (E1–E13)
- Upstream Solution Revision Record: `tickets/in-progress/mcp-gateway-routes-to-api/solution-revision-record.md`
- Reviewed Design Spec: `tickets/in-progress/mcp-gateway-routes-to-api/design-spec.md` (SR-002, commit `7bab9eaa15`)
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`, `follow-ups.md` (FU-001), `evidence/SD-01-measure.log`
- Relevant Solution Revision IDs: SR-001, SR-002
- Architecture Review Revision Record: `tickets/in-progress/mcp-gateway-routes-to-api/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: Architecture Design Complete. Task autobyteus-139 (Round 29 of Task 98), Small/Low, reviewed under the standing user rule.
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis:
  - base `origin/personal` `fc9a8c2d01`;
  - worktree `/home/autobyteus/workspace/.codex/worktrees/mcp-gateway-routes-to-api`, HEAD `7bab9eaa15` (ticket documents only);
  - my own reproduction in a throwaway worktree (removed): design steps 1–3 applied as written, then committed;
  - S = `autobyteus-server-ts`.

## Routing Classification Review

- Task size: `Small`
- Architectural risk: `Low`
- Classification rationale reviewed: one file moved with its specifiers, 3 import paths and 1 docs line. No stored data and no build input change.
- Independent Architecture Review required by the classification: `No` by size and risk, `Yes` by the standing rule. This is not a routing inconsistency.
- Classification evidence or correction required: none. AR-001's correction keeps the task Small/Low.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`

### Current code (verified)

**The routes file:** `S/src/mcp-gateway/mcp-gateway-routes.ts` exports only `registerMcpGatewayRoutes`.
- `build-studio-server.ts:394` registers it.
- It imports `api/security` three times, at `:16`, `:21` and `:25`. These are mcp-gateway's only imports of api (E1).
- It also imports 4 mcp-gateway siblings: http-helpers, result-mapper, access (type-only) and method-dispatcher.

**The reverse edge:** `api/rest/mcp-gateway-token.ts:5` imports `mcp-gateway-token-service`, so api → mcp-gateway exists.

**The layout:** `S/src/api/` holds graphql, rest, security, static and websocket.
- Every other main-server route that `build-studio-server.ts:14–24` imports comes from api.
- `agent-tools/mcp` registers its routes on its own local server (`agent-tools-mcp-local-server.ts:71`), so E3's "only main-server route" claim holds.

**The docs line:** `docs/modules/mcp_gateway.md:32` names `src/server-runtime.ts`. That file only calls `buildStudioServer` (`:32`, `:213`), so E11's "stale" holds.

**The HTTP helpers:** `S/src/mcp-gateway/mcp-gateway-http-helpers.ts` (55 lines) exports 8 functions, and holds `ALLOWED_METHODS` and `applyCorsHeaders` privately.
- `mcp-gateway-access.ts:4` uses 2 of them: `extractBearerToken` and `readSingleHeader`.
- The other 6 are used only by the routes file:
  - `handleGatewayOptions` (the preflight's 204 answer with its CORS headers);
  - `sendGatewayMethodNotAllowed` (405 with `allow`);
  - `sendGatewayHttpError` (the error body shape);
  - `isSupportedGatewayRouteMethod`;
  - `isGatewayJsonContentType`;
  - `accepts`.
- No test imports the file.

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 (module-cycle check) | Changed | Pass | Pass (E6; reproduced) | Pass | Confirmed | None |
| UC-002 (an MCP client calls `/mcp/gateway`) | Passing through | Fail: the route's HTTP layer ends up in two modules | Pass (E2, E8, E9; reproduced) | Pass at runtime | Confirmed | AR-001 |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/SD-01-measure.log` | Pass | Pass (E6–E9, E12) | Pass | Pass. It shows 2 review entries, one at depth 2 and one at depth 3; the design spec says 1 (AR-002) | Pass | AR-002 |
| `follow-ups.md` | Pass | Pass | Pass (FU-001; my dead-code check finds the same 17 items) | Pass | Pass | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec | None |
| Root cause explicit | Pass | An HTTP entry point kept in a feature module (Principle 11, a misplaced piece) | None |
| Decision explicit | Pass | DEC-002 to DEC-005 | None |
| Decision supported | Fail, in part | The overlap check's reason for leaving the HTTP helpers in mcp-gateway covers 2 of their 8 exports | AR-001 |

## Data Contract Verdict

`N/A`. No data contract changes.

## Persisted-Data Transition Verdict

`N/A`. No stored data is affected.

## Spine Inventory Verdict

| Spine ID | Readable | Narrative | Facade vs Owner | Naming | One Owner Per Node | Off-Spine Off Main | Secondary Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-002: studio start → `registerMcpGatewayRoutes` → onRequest gate (origin, OPTIONS, access, method) → handler (protocol version, content type and Accept, body parse) → dispatcher → reply | Pass | Pass | Pass | Pass | Fail (AR-001: the route's HTTP decisions sit on a node in another module) | Pass | N/A | AR-001 |
| UC-001: `check.mjs --ticket` on the committed tree | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

`Pass`.
- api/mcp calls mcp-gateway's dispatcher, result mapper and access gate type through their exported functions.
- api/security's gates are reused unchanged.
- Nothing in mcp-gateway calls back into api.

## Existing Capability / Subsystem Reuse Verdict

`Pass`.
- No new helper is added.
- `agent-tools/mcp/agent-tools-mcp-http-gate.ts:48` has its own `readSingleHeader` and CORS headers. That belongs to another endpoint in an untouched module (see Residual Risks).

## Ownership Overlap Verdict

`Fail` (AR-001).

**What holds:**
- DEC-002's owner, `api/mcp/`, holds. It is api's protocol-folder layout, and every other main-server route comes from api.
- The three rejected alternatives were rightly rejected.
- The protocol logic (dispatcher, catalog, executor, result mapper, access gate and token service) rightly stays in mcp-gateway.

**What does not hold:**
- The design's ownership map gives "the main server's HTTP entry points" to api. The requirements' outcome promises "HTTP exposure in one module".
- After this change, the `/mcp/gateway` route's own HTTP decisions still live in `mcp-gateway/mcp-gateway-http-helpers.ts`, and nothing in mcp-gateway uses them:
  - which methods the route allows (`ALLOWED_METHODS`, `isSupportedGatewayRouteMethod`);
  - its CORS headers and preflight answer;
  - its 405 and error body shapes;
  - its Content-Type and Accept checks.
- The design's reason for leaving the helpers ("`mcp-gateway-access.ts` also uses them (`extractBearerToken`, `readSingleHeader`)") covers 2 of the 8 exports.

**The change creates this split.** Today the routes file and all its helpers are in one module. After the move, the route's HTTP layer is in two.

**E13's requirement-change test is incomplete.** Adding a method, a CORS header or an Accept type is "a change to how the endpoint is exposed over HTTP". It would touch api/mcp and mcp-gateway together.

## Dependency Graph Verdict

`Pass`. AR-002 is a writing point.

My reproduction of `check.mjs --ticket`:
- Depth 1 goes from 79 to 78; depths 2 and 3 stay at 221 and 255.
- There are 0 new pairs, and `api <-> mcp-gateway` is gone.
- The review block holds 2 entries, one at depth 2 (243 members) and one at depth 3 (276 members). Each says "enlarged or merged … members that were in no cyclic group: api/mcp". Their edges are api/mcp → api/security, api/mcp → mcp-gateway and compositions → api/mcp.

The disposition holds: these are the file's own edges, re-homed.
- compositions → mcp-gateway remains through `node-access-composition.ts:4–5`, as the design says.
- AR-001's correction adds no new module edge: api/mcp → mcp-gateway already exists.
- Rule 12 is not triggered: there is no new workspace-package import and no build input change.

## Interface Boundary Verdict

`Pass`. `registerMcpGatewayRoutes(app, deps)` is unchanged, and so is the call at `build-studio-server.ts:394`.

## Subsystem / Capability-Area Allocation Verdict

`Fail` with AR-001. The allocation is right; only the helper file is left behind.

## Reusable Owned Structures Verdict

`N/A`.

## Shared Structure Tightness Verdict

`N/A`.

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `S/src/api/mcp/mcp-gateway-routes.ts` | Pass | Pass | N/A | Pass | |
| `S/src/mcp-gateway/mcp-gateway-http-helpers.ts` (not in the change) | Fail | Fail | No | Fail | 6 of its 8 exports belong to the route; 2 to the access gate (AR-001) |
| `S/src/compositions/build-studio-server.ts` | Pass | Pass | N/A | Pass | |
| 2 tests and `docs/modules/mcp_gateway.md` | Pass | Pass | N/A | Pass | DEC-003 holds |

## Subsystem / Folder / File Placement Verdict

`Pass` for `api/mcp/`. AR-001 concerns the helpers file.

## Removal / Decommission Completeness Verdict

`Pass`.
- The old path is removed, with no re-export.
- My mechanical dead-code check covered the diff files and every file in `api/mcp`, `mcp-gateway` and `compositions`. It finds exactly FU-001's 17 items:
  - 10 mcp-gateway exports used only in their own file;
  - 3 resets nothing calls;
  - 4 compositions types.
- `composeApplicationPackages` and `composeExtensions` are live: each is used in its own file and by tests.
- The moved file has no unused imports (`--noUnusedLocals`).
- DEC-005, keeping the untouched siblings as a follow-up, matches Rounds 27 and 28. AR-001's correction does touch `mcp-gateway-http-helpers.ts`, which has no FU-001 item.

## Legacy / Backward-Compatibility Verdict

`Pass`. There is no compatibility path, and the rejection log is complete.

## Change / Refactor Safety Verdict

| Area | Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| One commit → cycle check → greps → typecheck → declaration emit → emitted JS → tests (the redirect e2e on a built server) | Pass | Pass | Pass | Pass. AC-002 must follow AR-001's correction |

## Example Adequacy Verdict

`Pass`. Steps 1–3 applied verbatim: 5 files, 11 + / 11 −, rename similarity 94%.

## Design Walk Verdict

`Pass` for what the design changes. My walk, with my own runs:

- **AC-001:** the grep is empty, and the cycle check gives the results above.
- **AC-002:** with `ts.transpileModule` (ESNext, no comments), the moved file's output equals the base output with only its 6 runtime specifiers replaced. `build-studio-server.ts` is exact with its 1 specifier replaced.
- **AC-003:**
  - Build typecheck 0, and declaration emit exits 0.
  - The test typecheck has 848 errors before and after, with an identical set.
  - The 6 E9 files plus the token e2e pass: 7 files, 39 tests.
  - The redirect e2e passes on a built server: 2 tests.
  - `tests/architecture`: 85 passed and 1 failed. The failure is NAS-80, which predates this change (owned by autobyteus-827).
- **The requirement-change walk (E13)**, extended to the helpers' decisions, is where AR-001 comes from.

## Material Premise Validation

No assumed scenario is involved. AR-001 rests on the code's current imports and on the design's own ownership map, E13 and the requirements' stated outcome.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`. Classification: `Design Impact`.

## Findings

### AR-001 — Medium (Design Impact): the move splits the `/mcp/gateway` route's HTTP layer across two modules

- **Protects:**
  - UC-002;
  - the requirements' outcome "HTTP exposure in one module" (Stakeholders);
  - DEC-002's ownership map (api owns the HTTP entry points; mcp-gateway owns the protocol logic);
  - E13.
- **The problem:**
  - `mcp-gateway-http-helpers.ts` keeps 6 functions that only the routes file uses: preflight with CORS headers, 405 with `allow`, the error body, the method set, the JSON content-type check and the Accept check. It also keeps their private `ALLOWED_METHODS` and `applyCorsHeaders`.
  - After the move, the route's HTTP decisions live in api/mcp, and part of them in mcp-gateway. A change to the allowed methods or CORS headers edits both modules.
  - The design's reason for leaving the file ("`mcp-gateway-access.ts` also uses them") holds only for `readSingleHeader` and `extractBearerToken`.
- **Proportionate response** (the Solution Designer chooses the exact files):
  - The route-only part moves with the routes into `api/mcp/`: the 6 functions with `ALLOWED_METHODS` and `applyCorsHeaders`.
    - It can go into the routes file, or into a sibling `api/mcp/` file by `git mv` with the access-gate part removed.
    - DESIGN.md's rule on file size and responsibility decides which.
  - The access gate's part (`readSingleHeader`, `extractBearerToken`) stays in mcp-gateway, in a file the access gate owns. api/mcp imports `readSingleHeader` from there: api → mcp-gateway is the existing direction, so no new module edge.
  - **Who drives:** the routes file calls the HTTP helpers and the access gate in its current order (origin → OPTIONS → access → method → version → content type and Accept → parse → dispatch). The access gate reads its headers through its own helpers. Nothing in mcp-gateway imports api/mcp, and there is no callback.
  - **Updates:**
    - the Scope Guardrail, which currently puts "the rest of mcp-gateway" out of scope;
    - the Change Scope;
    - the overlap check's reason;
    - E13;
    - AC-002's emitted-JS statement: the moved functions' output must equal the base, apart from specifiers and their new location.
  - The task stays Small/Low.

### AR-002 — Low (writing): "1 review entry"

- **Protects:** AC-001's check of the review block.
- **The problem:** `design-spec.md:25` ("1 review entry") and the Folder Boundary Check ("Review entry (E6)") say one entry. The checker prints 2, one at depth 2 and one at depth 3, as E6, AC-001 and SD-01 say.
- **Proportionate response:** write "one entry at each of depths 2 and 3".

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | N/A | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 8 | AR-001 (Medium) |
| 6 | Dependency Graph | 9.5 | AR-002 (Low, writing) |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | N/A | — |
| 9 | Owner-To-File Mapping | 8 | AR-001 (Medium) |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — |

Overall: **9.50 / 10** (9 applicable categories). Categories 5 and 9 are below the 9.5 bar.

## Classification

`Design Impact` (AR-001).

## Recommended Recipient

`/solution_designer`.

## Residual Risks

- **Duplicate header helper:** `agent-tools/mcp/agent-tools-mcp-http-gate.ts:48` has its own `readSingleHeader` and CORS headers for a different endpoint, in a module this ticket does not touch. A possible follow-up; not required.
- **Base failures:** NAS-80 predates this change (autobyteus-827).

## Latest Authoritative Result

- Review Decision: `Fail` (Design Impact)
- Material-Premise Gate: `Pass`
- Score: 9.50/10 (9 applicable categories); categories 5 and 9 are at 8 (AR-001, Medium), and category 6 is at 9.5 (AR-002, Low)
- Notes:
  - DEC-002's owner, the cycle result and the behaviour preservation all hold. My reproduction confirms them.
  - The route's HTTP helpers must move with it (AR-001).
