# Architecture Review Revision Record

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1; Architecture Design Complete, reviewed under the standing user rule | SR-001, SR-002 | N/A | Fail (Design Impact) | 9.50; 8 | AR-001 (Medium), AR-002 (Low) |
| ARCH-REV-002 | Round 2; Design Impact revision SR-003 | SR-003 | Fail | Pass | 10; 10 | AR-001, AR-002 resolved |
| ARCH-REV-003 | Round 3; Design Impact revision SR-004 (implementation's DI-001) | SR-004 | Pass | Pass | 10; 10 | none (DI-001 resolved) |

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

### ARCH-REV-002 — The route-only HTTP helpers move with the routes: re-review, Pass

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/mcp-gateway-routes-to-api/tickets/in-progress/mcp-gateway-routes-to-api/design-review-report.md`
- Review round and trigger: 2. The Solution Designer handed off SR-003 (`e251901509`). I reviewed against the branch head `69d6cfdad0`, which only adds wording about the lifted #882 hold and authorizes no release.
- Triggering role, report path, and finding IDs: Solution Designer; `solution-handoff.md`; AR-001, AR-002
- Relevant solution revision IDs: SR-003
- Prior authoritative decision: Fail (ARCH-REV-001, 9.50)
- Current authoritative decision: Pass
- What changed in the review result or what baseline was established:
  - **The design.** DEC-007 and steps 2–3 move `mcp-gateway-http-helpers.ts` to api/mcp with its 6 route-only exports. `readSingleHeader` (exported) and `extractBearerToken` (private) go into the access gate's file. The Scope Guardrail, Change Scope, overlap reason, E4, E13, AC-001 and AC-002 were updated to match.
  - **Reproduced.** I rebuilt steps 1–5 from the design text: 7 files, 22 + / 23 −, the same changed lines as SD-02.
    - Cycle check exactly as SD-02: depth 1 goes from 79 to 78, with 0 new pairs, and the pair is gone. 2 review entries, which are re-homed edges.
    - Both mcp-gateway greps are empty.
    - Build typecheck 0, declaration emit clean, and the test typecheck set is identical (848).
    - Emitted-JS diffs per file equal AC-002.
    - Tests: 7 files, 39 tests pass, and the redirect e2e passes on a built server. In the architecture tests, only NAS-80 fails, and it predates this change.
    - My mechanical dead-code check equals FU-001, with nothing new.

#### Prior Finding Resolution

| Finding | Status | Evidence |
| --- | --- | --- |
| AR-001 (Medium) | Resolved | DEC-007; design steps 2–3; E13 restated; my reproduction |
| AR-002 (Low) | Resolved | Folder Boundary Check, E14, AC-001 say 2 entries (d2, d3) |

- New or remaining finding IDs: none
- Material classification changes: none. The task stays Small/Low.
- Score change and the resolved or new findings behind it: 9.50 → 10 (9 applicable categories). AR-001 and AR-002 are resolved.
- Recommended recipient: `/implementation_engineer`, then an independent code review before merge. An informational note goes to `/solution_designer`.
- Remaining risks or uncertainty: FU-002 (agent-tools' parallel MCP HTTP helpers; the home of the shared header reader is decided there). NAS-80 predates this change.

### ARCH-REV-003 — The touched access gate's dead export is removed: re-review, Pass

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/mcp-gateway-routes-to-api/tickets/in-progress/mcp-gateway-routes-to-api/design-review-report.md`
- Review round and trigger: 3. The Solution Designer handed off SR-004 (`2ebfca107a`), raised by implementation's DI-001 (`bca580c242`).
- Triggering role, report path, and finding IDs: Implementation Engineer, via the Solution Designer; `implementation-handoff.md`, `evidence/IMP-01-access-export.log`; DI-001
- Relevant solution revision IDs: SR-004
- Prior authoritative decision: Pass (ARCH-REV-002, 10)
- Current authoritative decision: Pass
- What changed in the review result or what baseline was established:
  - **The design.** Step 3 drops `export` from `McpGatewayAccessDecision` (`mcp-gateway-access.ts:15`) and keeps the type. DEC-005 is narrowed: the touched files' dead code is removed here. FU-001 goes from 17 items to 16. AC-002 states that the emitted JS is unchanged.
  - **Reproduced.** I rebuilt the full change (steps 1–5 with SR-004): 7 files, 23 + / 24 −.
    - Build typecheck 0, and declaration emit exits 0. The `.d.ts` keeps a local alias in `validateRequest`'s signature, as SD-03 says.
    - The emitted JS is identical with or without the `export`.
    - 7 test files with 39 tests pass.
  - **My miss in round 2.** I found this export and accepted it as FU-001, even though SR-003 had made its file a touched file. My rule ("dead code in a touched file is in scope") should have flagged it. Recorded in my review lessons.

#### Prior Finding Resolution

None open. DI-001 (implementation's) is resolved by SR-004.

- New or remaining finding IDs: none
- Material classification changes: none. The task stays Small/Low.
- Score change and the resolved or new findings behind it: 10 → 10 (9 applicable categories).
- Recommended recipient: `/implementation_engineer`, then an independent code review before merge. An informational note goes to `/solution_designer`.
- Remaining risks or uncertainty: FU-002; NAS-80 predates this change.
