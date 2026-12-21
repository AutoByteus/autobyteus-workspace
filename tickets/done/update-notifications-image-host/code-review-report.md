# Code Review Report — autobyteus-149 `update-notifications-image-host` (urgent)

## CRR-002: Implementation Review of IR-002 (latest authoritative result)

### Review Round Meta

- **Review entry point:** `Implementation Review`, round 2.
- **Scope:** `Targeted Delta Review`.
  - The only code change since CRR-001 is `abaf056b48`: +12 lines in `agent-runtime-update-notifications.e2e.test.ts`, exactly SD-19 (SR-005).
  - Merge `4414cd4cd7`, by Delivery, brought in origin/personal `37759a4616` (autobyteus-779 Key Vault).
  - Cumulative: 4 files, +59. No production or shared-harness change, and no case, assertion or time-limit change.
  - This stays a targeted review: the change is a fixture addition in one suite and touches no shared interface or spine.
- **Trigger:** Delivery's DR-001 Design Impact. On the integrated base, API-21/22 fail with `SECRET_VAULT_UNAVAILABLE`, because since 779 every runtime row reads its key through the node's vault. SR-005 added REQ-006, ARCH-REV-003 passed at 9.95, and SR-006 changed wording only.
- **Classification:** Small / Low, unchanged.

### Carried-forward check (merge)

- **IR-001's code came through the merge unchanged.** The code diff `61c1561f6d..285178c96a` is identical to `37759a4616..4414cd4cd7` once `index` lines are ignored. My CRR-001 conclusions on the pin and on the policy's coverage therefore stand.
- **The base changed nothing the pin depends on.** Between `61c1561f6d` and `37759a4616`:
  - `agent-runtime-node-policy.ts`, `desktop-embedded-node.ts` and both e2e harness helpers are unchanged;
  - the policy still has exactly four exports that call `nodeFacts()`.
- **The clock-ordering argument still holds.** The base changed `agent-runtime-status-service.ts` only by adding the `readAuth` passthrough and its dependency type. `runChange`, `check()` and `checkInBackground()` are unchanged, so an operation still ends in the same synchronous block that sets `checking`.
- **The merge is covered where the two sides meet:**
  - the runtime suite, now reading keys, was rerun 5 × 3/3 (IMP-15);
  - the notifications and settings suites ran 12/12 and 7/7, loopback only, after integration (DR-001);
  - type, import and cycle checks pass at the integrated head.

### The delta: fixture ownership and ordering

- **What the 12 lines do.** In `beforeAll`, after `setCustomAppDataDir(fake.dataDir)`:
  1. initialize the config if needed;
  2. bind `repository_prisma` to a migrated copy of the database at this data folder's own location (`useMigratedTestDatabase`);
  3. `resetSecretVaultRuntimeForTests()`, then open the empty vault with `initialize({ kind: "application", location })`, the way server startup does.

  In `afterAll`, after `fastify.close()` and `vi.useRealTimers()`: `resetSecretVaultRuntimeForTests()` closes the vault, then `restoreDatabase()` binds Prisma back to the shared test database.
- **Ownership.** The suite owns its own data folder, so it owns that folder's database and vault. That matches autobyteus-623's rule that a server's database is its data folder's own. No shared harness or production module changes.
  - The steps and their order are the convention in nine other suites. The closest is the sibling `available-agent-runtimes-graphql.e2e.test.ts:198–216`, which runs config init, migrated database, vault reset, vault initialize, then server start, and tears down with server close, vault reset, database restore.
  - The duplication across ten suites is FU-005, already recorded: one shared helper, or an option on `startStudioE2eRuntimeServer`.
- **Ordering is correct.**
  - **Before fake timers:** the vault opens before `vi.useFakeTimers` and before the server starts, so nothing in its setup runs on the fake clock, and the server finds an open vault the way it would after startup.
  - **Teardown order:** the vault closes after the server has closed (no request can still read a key) and after real timers are back. Prisma is rebound only after the vault has closed.
  - **Teardown inverts setup.** IMP-14 checks this with the inverse diff.
- **The fix addresses the real cause.**
  - IMP-13 reproduces both `SECRET_VAULT_UNAVAILABLE` failures before the edit, and IMP-15 shows them gone.
  - The vault is empty, so the runtime rows read "no key", the same as a node with no keys saved. No assertion depends on a key.
  - IMP-16, with `mode=node` in private namespaces and the vault open: the runtime suite fails 3, notifications fails 12, and settings passes 7/7 but attempts 8 `registry.npmjs.org` and 2 updater fetches. So the pin is still what keeps all three suites on a user-install node, and the AR-003 settings check counts attempted hosts as SR-006 asks.

### Candidate Finding And Mechanism Gate (CRR-002)

| ID | Observation | Disposition | Reason |
| --- | --- | --- | --- |
| C-4 | A tenth copy of the vault-opening setup | Reject as a finding; already **FU-005** | The suite follows the convention its nine siblings use, and the ticket may not touch the shared harness (Scope Guardrail). FU-005 names the ownership cause: `startStudioE2eRuntimeServer` does not open the node's vault as real startup does, so each suite opens it itself. DR-001, a suite breaking when 779 made rows read the vault, is a second symptom of that same cause, which strengthens FU-005's case at triage. No new row |
| C-5 | `useMigratedTestDatabase` copies the database only when the file is absent | Reject | `fake.dataDir` is a fresh per-run folder from `prepareFakeRuntimes`, and IMP-15 confirms the fixture folders are removed. There is no stale database to reuse |

### Review Scorecard (CRR-002)

All 11 categories score 10 (categories 2 and 3 are N/A). Overall **10/10**, `Pass`. No findings, no Low. Category 4 (ownership) and category 11 (tests and readiness) were rechecked for the delta. The other categories carry forward from CRR-001: the merge left IR-001's code unchanged.

### Follow-ups

None added. FU-001–005 stand for the Project Task Manager's triage. FU-005 is reinforced by DR-001 (C-4).

---

## CRR-001: Implementation Review of IR-001 (superseded by CRR-002; evidence carried forward)

### Review Round Meta

- **Review entry point:** `Implementation Review`, round 1.
- **Scope:** `Full Review` of `61c1561f6d..92b5e2971b` outside this ticket's folder: test changes `d479bdce43` and `285178c96a`, 4 files, +47. No `src`, assertion, time limit, case or skip changes.
- **Trigger:** the user's standing rule overrides Small/Low's direct route. ARCH-REV-002 passed at 10, and SR-004 changed wording only.
- **Classification:** Small / Low. Confirmed.

### Use Cases And Behavior Basis

- **UC-001–003 / REQ-001–004: the pin.**
  - **What the helper does:** `tests/helpers/user-install-node-facts.ts` returns the real policy module with only its host facts pinned to `{ mode: "user", temporary: false }`. Each of the three suites applies it with `vi.mock(policy, async (original) => withUserInstallNodeFacts(await original()))`.
  - **The pin is complete.** I read `agent-runtime-node-policy.ts` at HEAD:
    - The host is read only by the private `nodeFacts()`: the image marker `/opt/autobyteus/system-level` and `AUTOBYTEUS_TEMPORARY_COMPUTER`.
    - Exactly four exports call `nodeFacts()`, and the helper overrides all four: `agentRuntimeInstallMode`, `isTemporaryComputer`, `installsAgentRuntimesByDefault` and `checksAgentRuntimes`.
    - No other export calls them inside the module, so ESM's local bindings leave no path past the pin.
  - **The policy's rules stay real.** `installsAgentRuntimesByDefaultOf`, `checksAgentRuntimesOf` and `agentRuntimeNodeFactsOf` pass through. The helper's overrides call the original module's rules.
  - **The real desktop flag stays live.** `checksAgentRuntimes` reads `isDesktopEmbeddedNode()` on every call, as production does. So the runtime suite's hoisted `AUTOBYTEUS_DESKTOP_EMBEDDED_NODE=1` still decides that the desktop's node checks its runtimes.
  - **All four production importers see the pin**, because `vi.mock` applies to the test file's whole module graph: `agent-runtimes.ts`, `build-studio-server.ts`, `prepare-agent-runtime-node-installs.ts` and `update-automation-settings-service.ts`.
- **Policy coverage is preserved (REQ-004).**
  - The image node's defaults keep their unit coverage, and the three files the helper cites exist:
    - `agent-runtime-node-policy.test.ts`;
    - `update-automation-settings-service.test.ts` ("autobyteus-344 C-8");
    - `update-notifications-composition.test.ts`.
  - The container suite is about an image host on purpose and is left unpinned (E15).
  - AC-004: with the facts flipped to `node`, each suite fails at its base count again (12, 3/4, 3), so the pin is what makes them pass.
- **UC-004 / REQ-005: the clock ordering in `nextTick`.**
  - Before advancing the shared fake clock, `nextTick` now waits until no row reports `updates.state === "CHECKING"`.
  - **No gap between an update ending and its re-check.** In `agent-runtime-status-service.ts`, `runChange` sets `row.operation` to failed or succeeded and then calls `void this.check(row)`. `check()` sets `row.updateState = "checking"` before its first `await`. Both happen in one synchronous block, so any read that sees the operation end also sees CHECKING until the version and newest reads settle (`:350`/`:356`). `checkInBackground` sets the state the same way (`:234`).
  - **The wait starts nothing.** It polls the plain `agentRuntimes` read (E18), and it runs on the suite's existing `until`, which waits in real time (`shouldAdvanceTime`).
  - **It sits in the one place every tick goes through**, so all five tick calls are covered.
  - IMP-04: five consecutive 3/3 passes.

### Candidate Finding And Mechanism Gate

| ID | Observation | Disposition | Reason |
| --- | --- | --- | --- |
| C-1 | In `check()`, `updateState` leaves `checking` once the newest version is read (`:350`/`:356`). The sign-in read may still be running, and its command limit runs on the same fake clock | Reject | The race this ticket fixes is the version read, whose cut-off marks the runtime not installed and removes the notification (E18). That read finishes while the state is CHECKING, so the wait covers it. A cut-off sign-in read changes only `accountState`. Nothing in `src/update-notifications` reads `accountState`, and no assertion in this suite does. The consequence would not reach any case |
| C-2 | The mock factory imports a test helper, and the helper imports the real `desktop-embedded-node.js` | Reject | That keeps the desktop fact real, as REQ-003 intends. The helper sits in the shared `tests/helpers/` folder (AR-001), and IMP-09 confirms both tracked-import checks pass after SR-004 |
| C-3 | Mocking a production module could hide policy behavior | Reject | Only the four host-reading functions are replaced. The rules stay real, and the image-node defaults keep their unit tests. The AC-004 mutation shows the suites still depend on the facts |

### Structural Checks

- **Runtime correctness (category 1): Pass.** The pin is complete. The tick wait closes the version-read race without a gap.
- **Data contract, spines (categories 2–3): N/A.** Tests only.
- **Ownership (category 4): Pass.** One shared helper owns the "user-install node" facts for the three suites, instead of three copies. The policy keeps its own rules.
- **Dependencies (category 5): Pass.** The suites import `tests/helpers`, and the helper imports the src config and policy, which tests already do. No cycle change.
- **Interfaces, files and naming (categories 6–8): Pass.** The names say what is pinned. The JSDoc gives the reason, the unit coverage, and the real place the mock is applied.
- **Legacy and cleanup (categories 9–10): Pass.** No leftover code. The JSDoc's sample import, which was not tracked, was replaced by a pointer (SR-004).
- **Tests and readiness (category 11): Pass.**
  - Isolated suites: 12/12 and 7/7, and the runtime suite five consecutive 3/3. All 752 recorded fetches went to 127.0.0.1.
  - Typecheck at baseline, 0 production. Architecture: only NAS-80 fails.
  - API/E2E can reuse the unchanged results.

### Review Scorecard

All 11 categories score 10 (categories 2 and 3 are N/A). Overall **10/10**, `Pass`. No findings, no Low.

### Follow-ups

None added. FU-001–003 stand for the Project Task Manager.

### Recipient

`/api_e2e_engineer` (primary). `/implementation_engineer` (informational).
