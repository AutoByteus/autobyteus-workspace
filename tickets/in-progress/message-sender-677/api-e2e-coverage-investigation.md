# API/E2E Coverage Investigation

## Package

- Ticket: autobyteus-677 (message-sender-677). Worktree `autobyteus-worktrees/message-sender-677`, branch
  `codex/message-sender-677`, base `a6fbab07eb`, code head `4e8f1d9fbf`, review docs `7d3ee046d5`.
- Upstream: requirements SR-003 (REQ-001…005, AC-001…005, DEC-001…003), design SR-003, IR-001, code review CRR-001 Pass.
- Route: Large / High, reviewed. A Pass goes to `/code_reviewer` for test-code review; a Fail to `/code_reviewer` for
  failure-origin review.
- Working root: `/tmp/api677` (mine). The architecture reviewer's untracked files are left as they are.

## Existing Coverage Found

| Area | Existing coverage | Gap |
| --- | --- | --- |
| Delegation packet as a notice (REQ-002) | MS-E2E-001 (agent), MS-E2E-002 (Team); probe D-001, D-002, P-001 | **an Org run** (REQ-002 names it): no E2E or probe case |
| Peer owner (REQ-003) | MS-E2E-003 (pending entry, member input, trace, reload); probe D-003 | **the pending row rendered** (the reviewer asked: live, pending, after a reload) |
| Model input unchanged | MS-E2E-001 (`modelSaw === packetTrace.content`), MS-E2E-003 (the heading) | none |
| Migration (REQ-004) | specs (every released shape from released recorders, retry, leftovers, unparseable, injected write error, torn re-read); MS-E2E-004 (one fixture file written into a fresh, terminated run) | **an upgrade of data a released build actually wrote**: real delegations of every root kind and a real peer pair, in place, on a built node; a real I/O failure at startup and its retry |
| 674 privacy, architecture test (REQ-005) | `tests/e2e/person-profile`, `tests/architecture/person-profile-boundaries.test.ts` | rerun |

## Coverage Plan

| Criteria | Case | Durable? |
| --- | --- | --- |
| AC-004 (upgrade) | **UP-001, UP-002** in new `tests/e2e/agent-collaboration/message-sender-upgrade.e2e.test.ts`, gated on `MESSAGE_SENDER_UPGRADE_BASE_APP` (a released build's `dist/app.js`): the released build (`a6fbab07eb`) writes the runs on two paired nodes; this build starts on them in place | new, gated |
| AC-001 Org | **O-001** (desktop Org task agent, live and reloaded), P-001's Org row (phone), **O-002** (the Org manager's person message) in `message-sender-probe.mjs` | new |
| AC-003 pending | **D-004** (the `HOLD-TURN` stand-in holds beta's turn; alpha's owner's message waits as "queued") | new |
| AC-001…AC-003 | MS-E2E-001…003; D-001…D-003, P-001 (rerun) | existing |
| AC-004 | migration specs, MS-E2E-004 (rerun) | existing |
| AC-005 | `tests/e2e/person-profile`, the architecture test | existing |
| Build | fresh-start build (contract packages' `src/` and tracked `dist/` changed) | — |
| Suites | server unit, autobyteus-ts, web, typechecks, `check:contract-dist`, guards | — |
