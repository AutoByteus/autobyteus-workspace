# API/E2E Coverage Investigation

## Package

- Ticket: autobyteus-674 (person-avatar-674). Worktree `autobyteus-worktrees/person-avatar-674`, branch
  `codex/person-avatar-674`, base `0fdf69b620`, code `3ed8a6c847`, handoff `de060194e9`.
- Upstream: requirements and design SR-001 (REQ-001…006, AC-001…005, DEC-001…005), IR-001.
- Route: Medium / Low, direct. A Pass goes to `/delivery_engineer`.
- Working root: `/tmp/api674` (mine).

## Existing Coverage Found

| Area | Existing coverage | Gap |
| --- | --- | --- |
| Server profile (S-1, S-2) | unit specs; built-server PA-E2E-001 (round trip, file, restart, clears) | none |
| Privacy (REQ-005) | PA-E2E-002: model requests, stream frames, run memory and journal hold no address | none |
| Peer 403 on the picture | `person-picture-access.test.ts` (real `NodeAccessGate`, real `/rest/files` routes) | a real peer credential cannot be produced from a probe (requests between nodes are signed); accepted at the spec level |
| Rendered "You" rows | probe S-001, D-001…D-003, P-001, B-001, R-001 | **an Org run** (REQ-003 names it); **a Team member on the phone**; **a peer run rendered** (AC-003 only by spec) |
| Demo, docs | demo coverage spec; docs | none |

## Coverage Plan

| Criteria | Case | Durable? |
| --- | --- | --- |
| AC-001 | PA-E2E-001; probe S-001, R-001 | existing |
| AC-002 desktop | D-001…D-003; **O-001** (an Org member) | O-001 new in `person-avatar-probe.mjs` |
| AC-002 phone | P-001; **P-002** (a Team member and an Org member) | P-002 new |
| AC-002 broken address | B-001 | existing |
| AC-003 | **MSP-124** (`mobile-person-avatar-cases.mjs`): alpha and beta each hold a picture; on alpha's phone its own run shows alpha's, the peer run (beta's Publisher, after the phone's message into it) shows the icon, beta's picture never requested | new; the phone renders the same `AgentEventMonitor` where the peer decision is made |
| AC-004 | PA-E2E-002; P-001's network log; the 403 spec | existing |
| AC-005 | suites, demo coverage, `codegen:check` | — |
| REQ-006 | doc check | — |
| Build | **fresh-start build** (TESTING.md): `autobyteus-web/generated/graphql.ts` changed | — |
