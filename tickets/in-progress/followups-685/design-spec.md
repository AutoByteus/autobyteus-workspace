# Design Spec

## Basis

- Requirements: `requirements-doc.md` SR-001, Round A (`Approved`).
- Evidence: `investigation-notes.md`. Every item was verified present on `b835c56f5c`.
- Later rounds (B, C, D) are designed in later solution revisions.

## Round A: test code only

### Task Size And Architectural Risk

- `task_size`: **Small**. Three test files and possibly the load-limit helper. No product code.
- `architectural_risk`: **Low**. Tests only, with no contract, store or wire change.
- Route: **direct to implementation** (`get_handoff_rules`).

### Design

**A-1. `autobyteus-web/utils/highlighting/__tests__/languageDetector.spec.ts`**
- Give the `beforeAll` at line 37 its own hook timeout, long enough for a cold Monaco import under load. 654 measured about 10 s at load ~100, and it passed with 120 s.
- If the web specs already have a shared constant for load-bound imports, use it; otherwise use a named constant in the file.
- No global `hookTimeout` change.

**A-2. RC-50 (`remote-delegation-two-server.e2e.test.ts:2100`)**
- Compute the expected order from what the node returns per message (`createdAt`, then message id, the `participantMessageOrder` rule). Do not use the send order.
- Assert that the pages are that order: newest first, every message once, no duplicates across "Load more".
- Remove the "30 ms apart" assumption: drop the spacing or keep it only for realism, but never rely on it.
- Prove it by forcing ties.

**A-3. RC-12, RC-31, RC-35, RC-37**
- Classify each failure from 677's evidence (`tickets/done/message-sender-677/evidence/delivery/DEL-14-investigation/`, `README.md`) by cause, following TESTING.md's failure classification.
- Where the wait is load latency, give it the limit the helper owns. `tests/helpers/os-latency-under-load.ts` is the one owner of load-latency limits; add a named limit with its measured basis if none fits.
- RC-35's failure was a request built from an earlier step's undefined run id. Make RC-35 set up its own run, or assert its precondition with a clear message. Do not lengthen a wait for it.
- A wait that proves something does **not** happen keeps its short quiet window (the helper's own rule).

**A-4. `peer-runtime-switch-two-server.e2e.test.ts`**
- Replace each read of `activeRecords(runId)` taken right after a `receives` with a wait for the trace it asserts on: `until(() => …)` with the file's own helper and a bounded limit. This applies to line 349, and to 420→426 and 436→446 if they assert on traces the turn's end writes.
- Prove it with 677's reproduction: delay the scripted CLI's answer by 600 ms (`agy-failure-cli.mjs` line 316, an uncommitted edit, restored afterwards).

### Isolation

Every server these suites start is the suites' own, under `env -i` with an explicit allowlist. Never inherit `DATABASE_URL`, `ENABLE_*` or `*_API_KEY`, and refuse a data root under `~/.autobyteus` (the PM's rule after autobyteus-675, until autobyteus-623).

### Change Scope

- **Changed:**
  - `autobyteus-web/utils/highlighting/__tests__/languageDetector.spec.ts`;
  - `autobyteus-server-ts/tests/e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts`;
  - `autobyteus-server-ts/tests/e2e/remote-collaboration/peer-runtime-switch-two-server.e2e.test.ts`;
  - possibly `autobyteus-server-ts/tests/helpers/os-latency-under-load.ts`.
- **Not changed:** product code.
- **Follow-ups:** if a case turns out to be a product defect, stop and report it; do not paper over it with a wait.
