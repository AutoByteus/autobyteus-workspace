# IMP-005 — An existing integration test rewritten to S-4's member shape

- Date: 2026-11-28. Local Fix from delivery DR-002, a test-code change only. The block log is
  `evidence/delivery/DEL-BLOCK-server-integration-org-container-stored.log`.
- Every run used `env -i PATH HOME TMPDIR USER`.

## The failure

The test is `autobyteus-server-ts/tests/integration/agent-org-execution/org-container-stored.integration.test.ts`, "F-1: a
Team unit's member leaving its Team is its row, tagged leaving, only while that Team unit runs".

It pinned each Team-unit member of `RunOwnAgentsReader.ownTreeOf` (an Org container) as exactly `{ address, agentRunId[,
leaving] }`. S-4 (approved) makes every member also carry `definitionId`, so the exact objects no longer matched. The
ticket had not changed the test.

## The change

- The expected members are the approved shape, with the IDs the fixture really holds:
  - `{ address, agentRunId, definitionId: "team-local-agent:software-engineering-team:solution-designer" }`;
  - `{ address, agentRunId, definitionId: "team-local-agent:software-engineering-team:architecture-reviewer", leaving: true }`.
- The intent is unchanged: the leaving member is tagged `leaving`, and its row shows only while the Team unit runs (the
  `rows(true)` and `rows(false)` assertions are untouched).
- The test now also pins S-4 for a leaving member.

## Runs

Each run was `pnpm -C autobyteus-server-ts test:integration:prepare`, then `pnpm -C autobyteus-server-ts test:integration`,
the whole suite.

| Tree | Result |
| --- | --- |
| Before the change (reproduced) | `Test Files 1 failed \| 92 passed \| 21 skipped (114)`, `Tests 1 failed \| 533 passed \| 71 skipped (605)`: only F-1 |
| After | `Test Files 93 passed \| 21 skipped (114)`, `Tests 534 passed \| 71 skipped (605)` |

## Other tests that read run-tree shapes

- Among the integration tests, only this file reads `ownTreeOf` or `rowsOf`.
- The e2e tests that read run trees passed on S-4's code in API/E2E's whole `pnpm test:e2e` run, and the e2e
  agent-definitions folder passed again on delivery's rerun.

## Lesson

IMP-002 ran the server unit suite but not `test:integration`. A change to a shared row or record shape needs the
integration suite as well.
