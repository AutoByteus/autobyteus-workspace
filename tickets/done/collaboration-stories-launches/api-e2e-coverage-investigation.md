# Coverage investigation · autobyteus-119 (Task 98, 118 FU-001)
2026-12-15 · Small / Low, reviewed under DEC-004. Approved requirements SR-001, investigation E1–9, design SR-002/003, solution handoff/history, ARCH-REV-001/002, IR-001/002 and CRR-001. DI-001 and this ticket's own FU-001 absorbed by SR-003. AR-001 resolved: no archived Markdown write. Base 7fa69d388f; reviewed e733043a8f. No merge; only ticket records since 91cc05c2c1. Reuse its build and checks.

## Scope, instructions and validation surfaces
Only expected data changes. S = autobyteus-server-ts, M = tickets/done/delegated-copies-outlive-delegator-461/evidence/collaboration-model. UC-001 changes the oracle for newly created runs. UC-002 preserves real tool results for new vs existing delegations. Production, known differences, persisted shapes, contract text and gate unchanged. No migration, legacy, renderer, shell or live model boundary. No fresh-build trigger, GraphQL change or contract package change. No user account, vault or real credentials needed.

Read AGENTS.md, TESTING.md (layers, cheap gates, clean environment, scripted AGY, cleanup), S/AGENTS.md and TEST-CATALOG.md; no nearer testing guide. Same guides and S/vitest.config.ts as 118. Root and S package scripts, fixture generator, S/tests/e2e/projects/collaboration/collaboration-contract-stories.e2e.test.ts header, lines 34–45, 140–178, 203, 263–313. One worker, serialized jobs, scratch HOME and TMPDIR under env -i, offline pnpm, private network with loopback only. Real built dist/app.js, disposable test data and harness-owned ports, scripted S/tests/fixtures/agy-failure-cli.mjs for real tool calls. No contact with user nodes. Use one gated execution with an empty evidence directory; no continue mode. Preserve only summaries, remove scratch data after teardown.

## Cases and durable decisions
| Case | Trace | Method |
|---|---|---|
| API-01 | UC-001/002 REQ-001/002/004/005 AC-001/003 | Reuse IMP-03–06 stale rejection, final export and two-render equality, IMP-08 unit contents. Verify build continuity for IMP-07. |
| API-02 | UC-001/002 REQ-003 AC-002 | Existing story test still valid; run unchanged on reviewed build. Require 3 passes and complete ordered S0–27, U0–11, O0–9 with zero unexpected differences. S/U compare required keys; O direct assertions only. Check known separately. SD-01 base already reproduced; no repeat. |
| API-03 | Both REQ-004 AC-003 | Reuse IMP-10, corrected IMP-11b, IMP-12a–c and IMP-13. Run ticket graph on review tip and three web guards. |

Durable stale expectation fixed by Implementation in M/model.py and S/tests/fixtures/collaboration-contract/contract-states.json at 04f3ea3660. M/model.py and M/stories.py cleanup 91cc05c2c1 has no output change. Keep the existing comparator and unit tests: wildcard means any value but not an absent key. Unit assertions pin content independently. No other reader or additional test needed; no API/E2E source edits.

Receipt verification uses the committed fixture order and the full set of expected step IDs, not an assumption of numeric order. In §5.1 the model schedules S23 and S24 between S15 and S16. Verify case labels and empty unexpected differences per step, and ensure the key is not filtered into known differences. This is a scratch summary check only; no harness or fixture edits.
