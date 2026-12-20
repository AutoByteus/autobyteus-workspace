# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/mcp-gateway-routes-to-api/requirements-doc.md` (SR-001, revised SR-003, Approved)
- Upstream Investigation Notes: `tickets/in-progress/mcp-gateway-routes-to-api/investigation-notes.md` (E1–E15)
- Upstream Solution Revision Record: `tickets/in-progress/mcp-gateway-routes-to-api/solution-revision-record.md`
- Reviewed Design Spec: `tickets/in-progress/mcp-gateway-routes-to-api/design-spec.md`
  - SR-004, commit `2ebfca107a`, on implementation's DI-001 record `bca580c242`;
  - SR-003, reviewed in round 2.
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`, `follow-ups.md` (FU-001, FU-002), `evidence/SD-01-measure.log`, `evidence/SD-02-revised-measure.log`, `evidence/SD-03-access-decision-export.log`, `evidence/IMP-01-access-export.log`, `implementation-handoff.md`
- Relevant Solution Revision IDs: SR-001, SR-002, SR-003, SR-004
- Architecture Review Revision Record: `tickets/in-progress/mcp-gateway-routes-to-api/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-003`
- Current Review Round: 3
- Trigger: the Design Impact revision SR-004, for implementation's DI-001. The touched access gate's export `McpGatewayAccessDecision` is used only in its own file. Small/Low, reviewed under the standing user rule.
- Prior Review Round Reviewed: 2 (ARCH-REV-002, Pass 10)
- Latest Authoritative Round: 3
- Current-State Evidence Basis:
  - base `origin/personal` `fc9a8c2d01`;
  - my own reproductions in throwaway worktrees, both removed:
    - on `69d6cfdad0` (round 2), with design steps 1–5 applied as written;
    - on `2ebfca107a` (round 3), with steps 1–5 including SR-004's step 3 edit;
  - S = `autobyteus-server-ts`.

## Routing Classification Review

- Task size: `Small`. Two files move, two one-line functions move, and 3 import paths and the docs line change: 22 insertions and 23 deletions in all.
- Architectural risk: `Low`. Nothing is stored and no build input changes.
- Independent Architecture Review required by the classification: `No` by size and risk, `Yes` by the standing rule. This is not a routing inconsistency.
- Classification evidence or correction required: none.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`

The current code is as verified in round 1 (E1–E5, E11, E14). The routes file and `mcp-gateway-http-helpers.ts` move together. `mcp-gateway-access.ts` receives the two functions it uses.

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 (module-cycle check) | Changed | Pass | Pass (E6, SD-02; reproduced) | Pass | Confirmed | None |
| UC-002 (an MCP client calls `/mcp/gateway`) | Passing through | Pass: the route's HTTP layer is in api/mcp, and the gate reads its own headers | Pass (E8, E9, E14, SD-02; reproduced) | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/SD-02-revised-measure.log` | Pass | Pass (E14, AC-001, AC-002) | Pass | Pass. My rebuild from the steps has the same changed lines; only blank lines differ, because the log omits them | Pass | None |
| `evidence/SD-01-measure.log` | Pass (marked as the first proposal) | Pass | Pass | Pass | Pass | None |
| `follow-ups.md` | Pass | Pass | Pass (FU-001, FU-002) | Pass | Pass | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec | None |
| Root cause explicit | Pass | An HTTP entry point, with its route-only helpers, kept in a feature module | None |
| Decision explicit | Pass | DEC-002 to DEC-005, DEC-007 | None |
| Decision supported | Pass | E1–E15, SD-02 | None |

## Data Contract Verdict

`N/A`. No data contract changes.

## Persisted-Data Transition Verdict

`N/A`. No stored data is affected.

## Spine Inventory Verdict

| Spine ID | Readable | Narrative | Facade vs Owner | Naming | One Owner Per Node | Off-Spine Off Main | Secondary Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-002: studio start → `registerMcpGatewayRoutes` → onRequest gate (origin, OPTIONS, access, method) → handler (protocol version, content type and Accept, body parse) → dispatcher → reply | Pass | Pass | Pass | Pass | Pass. The route's HTTP decisions are in api/mcp; the token reading is in the gate | Pass | N/A | Pass |
| UC-001: `check.mjs --ticket` on the committed tree | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

`Pass`.
- api/mcp calls mcp-gateway's dispatcher, result mapper and access gate (with `readSingleHeader`) through exports.
- `extractBearerToken` becomes private to the gate, its only user.
- Nothing in mcp-gateway imports api or api/mcp. Both greps are empty.

## Existing Capability / Subsystem Reuse Verdict

`Pass`.
- No new helper is added, and each function keeps one definition in the gateway.
- agent-tools' parallel copies (E15) belong to another endpoint in an untouched module, so they are rightly FU-002.

## Ownership Overlap Verdict

`Pass`. AR-001 is resolved.
- **The route's HTTP layer is in api/mcp:** the 6 route-only helpers, `ALLOWED_METHODS` and `applyCorsHeaders`.
- **The gate owns its own token reading:** `readSingleHeader` and `extractBearerToken`, in `mcp-gateway-access.ts`.
- **E13's restated requirement-change test now holds:**
  - methods, CORS, content and Accept checks, admission order, origin policy and refusal logging touch api/mcp and api/security;
  - token reading touches only the gate;
  - protocol changes touch only mcp-gateway.
- **The rejected alternatives were weighed correctly:** inlining the helpers, a third mcp-gateway file, and re-exporting from the old path.
- **Placement of `readSingleHeader`:** a generic header reader exported by the gate and imported by api/mcp follows the existing api → mcp-gateway direction. Putting it in api would bring the cycle back. Its long-term home sits with FU-002's consolidation (Residual Risks).

## Dependency Graph Verdict

`Pass`. AR-002 is resolved.

My reproduction of `check.mjs --ticket` matches SD-02 exactly:
- Depth 1 goes from 79 to 78; depths 2 and 3 stay at 221 and 255.
- There are 0 new pairs, and `api <-> mcp-gateway` is gone.
- The review block holds 2 entries, one at depth 2 (243 members) and one at depth 3 (276 members). Each has api/mcp joining, with these edges:
  - api/mcp → api/security (`routes:15`);
  - api/mcp → mcp-gateway (`helpers:2` → access);
  - compositions → api/mcp (`:17`).

The disposition holds: these are the moved files' own edges, in existing module directions.
- The file edge access → helpers is removed.
- Rule 12 is not triggered.

## Interface Boundary Verdict

`Pass`.
- `registerMcpGatewayRoutes(app, deps)` is unchanged.
- `readSingleHeader`'s signature and body are unchanged.
- `extractBearerToken` narrows to module-private.

## Subsystem / Capability-Area Allocation Verdict

`Pass`.

## Reusable Owned Structures Verdict

`N/A`.

## Shared Structure Tightness Verdict

`N/A`.

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `S/src/api/mcp/mcp-gateway-routes.ts` | Pass | Pass | N/A | Pass | |
| `S/src/api/mcp/mcp-gateway-http-helpers.ts` | Pass | Pass | Yes | Pass | All 6 exports are used by the routes |
| `S/src/mcp-gateway/mcp-gateway-access.ts` | Pass | Pass | Yes | Pass | Gains 2 functions, one of them private. `McpGatewayAccessDecision` is no longer exported (SR-004) |
| `S/src/compositions/build-studio-server.ts`, 2 tests, `docs/modules/mcp_gateway.md` | Pass | Pass | N/A | Pass | DEC-003 holds |

## Subsystem / Folder / File Placement Verdict

`Pass`.

## Removal / Decommission Completeness Verdict

`Pass`.
- Both old paths are gone, with no re-export. `extractBearerToken`'s export is removed, and no duplicate is left.
- **Round 2 miss.** My round-2 check found `McpGatewayAccessDecision` (used only in `mcp-gateway-access.ts`). I accepted leaving it in FU-001, even though SR-003 had made that file a touched file. Implementation caught it (DI-001).
- **SR-004 removes the export** and keeps the type. I verified on the full change:
  - `git grep -w` finds it only at its declaration and as `validateRequest`'s return type;
  - build typecheck 0 errors, and declaration emit exits 0;
  - the `.d.ts` keeps a local `type McpGatewayAccessDecision`, used in the exported class's signature, matching SD-03 (tsconfig has `declaration: true` and no `isolatedDeclarations`);
  - the emitted JS is identical with or without the `export`;
  - the 7 test files (39 tests) pass.
- After SR-004 the touched files have no dead code. FU-001's other 16 items are all in untouched files (DEC-005, narrowed).
- `--noUnusedLocals` is clean for the changed files.
- The only remaining mentions of the old paths outside the ticket are historical build logs under `test-results/`.

## Legacy / Backward-Compatibility Verdict

`Pass`. There is no compatibility path, and the rejection log is complete.

## Change / Refactor Safety Verdict

| Area | Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| One commit → cycle check → greps → typecheck → declaration emit → emitted JS → tests (the redirect e2e on a built server) | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

`Pass`. I applied steps 1–5 verbatim with asserted anchors. The result is 7 files, 22 + / 23 −, matching SD-02.

## Design Walk Verdict

`Pass`. My walk, with my own runs:

- **AC-001:**
  - Both greps are empty, and both old files are gone.
  - Both renames are detected (`{mcp-gateway => api/mcp}`).
  - The cycle check gives the results above.
- **AC-002:** with `ts.transpileModule` (ESNext, no comments), the per-file unified diffs equal AC-002's statement:
  - routes: import lines only, with the `readSingleHeader` import added;
  - helpers: +1 import, −2 functions;
  - access: the helpers import is replaced by the 2 functions, with `extractBearerToken` not exported;
  - build-studio-server: line 17.
- **AC-003:**
  - Build typecheck 0, and declaration emit exits 0.
  - The test typecheck has 848 errors before and after, with an identical set.
  - E9's 6 files plus the token e2e pass: 7 files, 39 tests.
  - The redirect e2e passes on a built server: 2 tests.
  - `tests/architecture`: 85 passed and 1 failed. The failure is NAS-80, which predates this change (owned by autobyteus-827).

## Material Premise Validation

No assumed scenario is involved.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass` (round 3).

## Findings

### AR-001 — resolved (was Medium, Design Impact)

DEC-007 and design steps 2–3 move the route's HTTP layer whole into api/mcp. The gate keeps its own header helpers. I verified this in the artifacts and by reproduction.

### AR-002 — resolved (was Low, writing)

The Folder Boundary Check, E14 and AC-001 now say there are 2 review entries, one at depth 2 and one at depth 3.

### Round 3

No new findings. DI-001 (implementation's) is resolved by SR-004.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | N/A | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | N/A | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — |

Overall: **10 / 10** (9 applicable categories).

## Classification

N/A (Pass).

## Recommended Recipient

`/implementation_engineer`, then an independent code review before merge. An informational note goes to `/solution_designer`.

## Residual Risks

- **FU-002:** agent-tools keeps parallel MCP HTTP helpers and two more copies of `readSingleHeader`, one of them stricter. When those are consolidated, that round decides the shared reader's home.
- **Base failures:** NAS-80 predates this change (autobyteus-827).

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: 10/10 (9 applicable categories)
- Notes:
  - Round 3: SR-004 removes the touched access gate's dead export. Typecheck, declaration emit, emitted JS and tests are verified on the full change.
  - AR-001 and AR-002 are resolved.
  - My rebuild from the steps matches SD-02 exactly: the changed lines, the cycle check and the emitted-JS diffs.
  - The tests and the redirect e2e on a built server pass.
