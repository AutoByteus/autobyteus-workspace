# Code Review Report — autobyteus-139 / Task 98 Round 29 `mcp-gateway-routes-to-api`

## CRR-001: Implementation Review of IR-002 (latest authoritative result)

### Review Round Meta

- **Review entry point:** `Implementation Review`, round 1 (the first code review; IR-002 includes IR-001's DI-001 resolved through SR-004).
- **Scope:** `Full Review` of `fc9a8c2d01..7510fb17b7` outside this ticket's folder: commit `2e85f5cc27`, 7 files, +23 −24.
- **Trigger:** the user's standing rule (DEC-006) requires an independent code review, even though Small/Low work would normally go straight to API/E2E.
- **What I read:**
  - Ticket documents: `requirements-doc.md` (DEC-002–007), `design-spec.md`, `solution-revision-record.md` (SR-001–004), ARCH-REV-001–003 (the latest Pass 10), `follow-ups.md` (FU-001, FU-002), `implementation-handoff.md`, and the evidence IMP-03 (cycles and their review entries) and IMP-05 (emitted JS).
  - Code:
    - the full diff
    - `git grep` of mcp-gateway for imports of api: none
    - the importers of the helpers file: only the routes
    - every `readSingleHeader`-style helper in `src`
    - the remaining references to the old paths: one doc line names the integration test, which did not move
- **Classification:** Small / Low. Confirmed: two `git mv`s, import paths, two helpers moved into the gate file unchanged, and one `export` dropped.

### Use Cases And Behavior Basis

- **UC-001, the dependency.**
  - The `/mcp/gateway` HTTP routes and the six helpers only they use now sit in `api/mcp`, next to the server's other protocol folders. That follows R081/R093 history.
  - mcp-gateway keeps the protocol logic and no longer imports api.
  - The cycle check passes (IMP-03): 79→78 / 221 / 255. Only `api <-> mcp-gateway` is gone, with 0 new pairs.
- **The two dependency-review entries (depths 2 and 3).**
  - `api/mcp` is a new folder and joins the existing large cyclic group, which goes from 242 to 243 members.
  - Its three edges (api/mcp → api/security, api/mcp → mcp-gateway, compositions → api/mcp) are the routes file's own edges, re-homed. Before the move the same file, inside mcp-gateway, imported api/security and mcp-gateway, and compositions registered it.
  - Nothing is new beyond the file's new location. Disposition accepted.
- **The header helpers (DEC-007).**
  - `readSingleHeader` and `extractBearerToken` are moved word for word into `mcp-gateway-access.ts`, the gate that uses both.
  - `readSingleHeader` is exported for the routes and helpers, following the api → mcp-gateway direction. Putting it in api would bring the cycle back. `extractBearerToken` is private.
  - `McpGatewayAccessDecision`'s `export` is dropped, since nothing imports it (SR-004).
- **UC-002, gateway requests.**
  - No logic changed, and the four emitted-JS diffs match SD-02 exactly (IMP-05). The function bodies are byte-identical, and the build passes (IMP-04).
  - E9: 35/35 pass, and route permissions, CORS and the separate listener pass 18/18.
  - Server typecheck: 0 production errors; tests 848 in 275 files, the baseline. Web: 85 in 35, the baseline.
  - The architecture suite has 85 passes and 1 failure. The failure is NAS-80, identical on the base (IMP-09b) and owned by autobyteus-827 B.

### Candidate Finding And Mechanism Gate

| ID | Observation | Disposition | Reason |
| --- | --- | --- | --- |
| C-1 | The routes import a general header reader from the access-gate file | Reject | The gate is its main user. Putting it in api would bring the cycle back, and a third mcp-gateway file for one-line helpers would have no owner (DEC-007). The function's long-term home belongs to FU-002's consolidation |
| C-2 | `readSingleHeader`-style helpers exist in several places: agent-tools' HTTP gate `:48`, a stricter private copy in agent-tools' local access `:43`, `firstHeaderValue` in api/security, and the gateway's (FU-002) | Reject (follow-up challenged and accepted) | The copies exist on the base, and this ticket adds none: it moves the gateway's copy unchanged. Merging them needs a decision on repeated headers, because one copy treats a repeated header as absent. That changes behavior, so it cannot be part of a move |
| C-3 | `api/mcp` joins the existing large cyclic group | Reject | Its edges are the moved file's own, re-homed, and the group was already there. The group itself (243 members) is the subject of Task 98's later rounds |
| C-4 | Unused exports in mcp-gateway and compositions files that are not touched (FU-001) | Reject (follow-up accepted) | Those files are not touched. The touched gate's unused export was removed here (DEC-005) |

### Structural Checks

- **Runtime correctness (category 1): Pass.** No logic changed, and the emitted JavaScript matches the design.
- **Data contract (category 2): Pass.** No data or wire format changes. Persisted data: Not Affected.
- **Spines (category 3): Pass.** Request → host gate → origin → access gate → dispatcher is unchanged.
- **Ownership (category 4): Pass.** api owns HTTP exposure, as for every other main-server route, mcp-gateway owns the protocol, and the gate owns how it reads the token.
- **Dependencies (category 5): Pass.** One pair is removed, nothing is added, and mcp-gateway imports no api file.
- **Interfaces, files and naming (categories 6–8): Pass.** The files keep their names under a folder named for the protocol.
- **Legacy and cleanup (categories 9–10): Pass.** No alias or re-export is left at the old paths, the doc line was updated, and the gate's unused export is dropped.
- **Tests and readiness (category 11): Pass.**
  - The tests stay where they are, with import paths updated (DEC-003).
  - The built server is ready (IMP-04).
  - API/E2E still owns AC-003's two e2e files: `tests/e2e/mcp/mcp-gateway-token.e2e.test.ts` and `tests/e2e/tool-management/mcp-http-redirect-and-transport.e2e.test.ts`.

Source size: under 500 lines per file. The change is +23 −24.

### Review Scorecard

All 11 categories score 10. Overall **10/10**, `Pass`. No findings, no Low.

### Follow-ups

None added. I challenged FU-001 and FU-002 above and accept both.

### Recipient

`/api_e2e_engineer` (primary). `/implementation_engineer` (informational).
