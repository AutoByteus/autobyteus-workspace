# Design Spec

## Basis

- Requirements: `requirements-doc.md` SR-001, Round A (`Approved`).
- Evidence: `investigation-notes.md`. Every item was verified present on `b835c56f5c`.
- Round B: SR-002 (below). Rounds C and D are designed in later solution revisions.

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

## Round B: test code and test infrastructure (SR-002)

### Task Size And Architectural Risk

- `task_size`: **Medium**. Five e2e files and three live suites, plus the tracing of three causes.
- `architectural_risk`: **Low**. Tests and test setup only.
- Route: **direct** (`get_handoff_rules`). It starts after Round A is handed to API/E2E, in the same worktree.

### Design

**B-1. Five Org-root journeys (677 FU-003)**
1. **Trace first.** Run each failing case alone on a built server (`pnpm -C autobyteus-server-ts test:integration:prepare` or the folder's own build step).
   - For the two known causes, read the assertion's diff:
     - `project-change-feed` expects `delegatingRun.kind: "agent_org"`, while the product answers `{ kind: "agent", runId: <the manager's agent run> }`;
     - `owner-scoped-member-file-changes` expects the manager's run-id list to be `[]`, while the product lists `org-manager.png`.
   - For the other three, find the first divergence from the current model: `ad-hoc-task-delegation` "Timed out waiting for own ad-hoc Tasks deleted"; `collaboration-contract-stories` §5.3 "no member at /ceo_agent in []"; and EXC-E2E-003.
2. **Judge each against the Collaboration Model.** Since autobyteus-546 and the Task-agent own-run change, an Org member's own agent run is the delegating run, and file changes are read by run id.
   - Cite the section in the change and in the trace notes.
   - Follow how autobyteus-546 Round A brought the other Org-journey suites to the current model (`tickets/done/test-maintenance-546/`; `delegated-runs-own-runs-startup` DRO-1 and `delegated-team-lazy-member-activation`).
3. **Change the expectation, not the product.** If the model says the product is wrong, stop and report it to me.

**B-2. Live Claude suites on the test vault (654 FU-006)**
1. Follow TESTING.md § "Claude Code (`claude`)" exactly; the example is `tests/e2e/runtime/lost-session-renewal-live.e2e.test.ts`:
   - give each suite a throwaway `HOME` and `CLAUDE_CONFIG_DIR` under its own temporary directory;
   - set `CLAUDE_AGENT_SDK_AUTH_MODE=api-key`;
   - call `initializeLiveServerVault()` in-process;
   - remove both directories in teardown.

   654's "Not logged in" came from initializing the vault without the api-key mode and the throwaway homes.
2. Fix the backend-factory suite's builder so it supplies what `autoByteus.nativeCommandProcessScope` now requires, the same way the production builder does. Do not add a test-only parameter to production code (DESIGN.md rule 11).
3. If two suites prove the same path, retiring one is allowed. Record what the kept suite covers and why the other went.
4. **Proof:** run them with `AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault RUN_CLAUDE_E2E=1` (paid, small; use the catalog's haiku). Record the `~/.claude` before/after check: names and modification times only, never contents.

### Isolation

The same rule as Round A. Live suites read keys only from the test vault; setups delete inherited `*_API_KEY`.

### Change Scope

- **Changed:**
  - the five files in `autobyteus-server-ts/tests/e2e/projects/`;
  - the three Claude live suites (`tests/integration/agent-execution/…`, `tests/integration/runtime-management/claude/client/…`);
  - their helpers, if needed.
- **Not changed:**
  - product code;
  - **project rule files** (TESTING.md, DESIGN.md, RELEASE.md and the like) without the founder's agreement. This is the PM's rule of 2026-12-01; record a lesson for them in the handoff instead.
