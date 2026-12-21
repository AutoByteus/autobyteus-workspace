# Code Review Report — autobyteus-149 `update-notifications-image-host` (urgent)

## CRR-001: Implementation Review of IR-001 (latest authoritative result)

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
