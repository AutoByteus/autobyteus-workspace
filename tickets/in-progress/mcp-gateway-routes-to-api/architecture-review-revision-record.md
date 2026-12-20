# Architecture Review Revision Record

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1; Architecture Design Complete, reviewed under the standing user rule | SR-001, SR-002 | N/A | Fail (Design Impact) | 9.50; 8 | AR-001 (Medium), AR-002 (Low) |

## Revision Entries

### ARCH-REV-001 — The MCP gateway's HTTP routes move to api: initial review, Fail

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/mcp-gateway-routes-to-api/tickets/in-progress/mcp-gateway-routes-to-api/design-review-report.md`
- Review round and trigger: 1. The Solution Designer handed off SR-002 (`7bab9eaa15`). The task is Small/Low and was reviewed under the standing rule.
- Triggering role, report path, and finding IDs: Solution Designer; `solution-handoff.md`; none
- Relevant solution revision IDs: SR-001, SR-002
- Prior authoritative decision: N/A
- Current authoritative decision: Fail (Design Impact)
- What changed in the review result or what baseline was established:
  - **Reproduced.** I applied steps 1–3 verbatim.
    - Cycle check: depth 1 goes from 79 to 78, with 0 new pairs, and the pair is gone. Two review entries (depths 2 and 3), dispositioned as re-homed edges.
    - Build typecheck 0, declaration emit clean, and the test typecheck set is identical (848).
    - Emitted JS equals the base apart from specifiers.
    - Tests: 7 files, 39 tests pass, and the redirect e2e passes on a built server. In the architecture tests, only NAS-80 fails, and it predates this change.
    - My mechanical dead-code check matches FU-001 exactly.
  - **What holds.** DEC-002's owner (`api/mcp/`), the rejected alternatives, DEC-003, DEC-004 and DEC-005.
  - **AR-001 (Medium, Design Impact).** `mcp-gateway-http-helpers.ts` keeps 6 functions used only by the moved routes file: the preflight and CORS headers, the 405 with its `allow` header, the error body, the method set, and the Content-Type and Accept checks. The move therefore splits the route's HTTP layer across api/mcp and mcp-gateway. That contradicts the design's ownership map, E13 and the outcome "HTTP exposure in one module". The design's reason (the access gate uses the helpers) covers only `readSingleHeader` and `extractBearerToken`. Fix: move the route-only part with the routes, and keep the access gate's 2 helpers in mcp-gateway. No new module edge.
  - **AR-002 (Low, writing).** The design spec says "1 review entry", but the checker prints 2, one at each of depths 2 and 3.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: AR-001 (Medium), AR-002 (Low)
- Material classification changes: none. The task stays Small/Low.
- Score change and the resolved or new findings behind it: initial 9.50 (9 applicable categories). Categories 5 and 9 are at 8 (AR-001), and category 6 is at 9.5 (AR-002).
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: `agent-tools/mcp/agent-tools-mcp-http-gate.ts` has its own `readSingleHeader` and CORS headers. That is a different endpoint in an untouched module, so at most a follow-up.
