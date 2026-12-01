# API/E2E Coverage Investigation — Round A

Ticket autobyteus-685, Round A (test code only), head `5b0a723b0d`, base `b835c56f5c`. Small / Low, direct route.

## What Round A changes

| Item | Requirement | File | Change |
| --- | --- | --- | --- |
| A-1 | REQ-A1 | `autobyteus-web/utils/highlighting/__tests__/languageDetector.spec.ts` | the cold Monaco import's `beforeAll` gets its own 120 s timeout |
| A-2 | REQ-A2 | `autobyteus-server-ts/tests/e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts` (RC-50) | no 30 ms spacing, so `createdAt` ties happen; the expected order is the product's rule written in the test (`createdAt` descending, then message ID ascending) |
| A-3 | REQ-A3 | the same file | RC-31 records its run early; RC-35 creates its own run; RC-12 wakes the coordinator and asserts its premise; RC-37 names its precondition; a guard refuses a root under `~/.autobyteus` |
| A-4 | REQ-A4 | `peer-runtime-switch-two-server.e2e.test.ts` | PRS-01 waits up to 30 s for the `assistant` `CALLED:` trace; the same guard |
| — | AC-A5 | — | no product code |

## Existing coverage and gaps

- The durable tests are the changed files themselves; no other suite covers their timing.
- The implementation showed each base failure under load (IMP-A1-01, the RC runs at load 165–485, 677's delayed CLI).
- The gap I close: an independent re-run of each, plus 677's delay reproduced by me on the base and on the branch.

## Plan

| Case | Proves | How |
| --- | --- | --- |
| API-001 | AC-A1 | the spec under the machine's load and at a lower load |
| API-002 | AC-A4 | PRS without and with a 600 ms delayed CLI copy beside the fixture; the base's test file with the same delay must fail |
| API-003 | AC-A2, AC-A3 | the whole RC file with its receipt (`REMOTE_E2E_EVIDENCE_DIR`), the load sampled |
| API-004 | AC-A5 | `git diff --stat` from the base, excluding `tickets/` |

No durable test changes are needed from me: the round's change is the tests. All server runs under `env -i` with an
allowlist and a fresh HOME.
