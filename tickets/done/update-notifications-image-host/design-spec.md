# Design Spec · autobyteus-149 · update-notifications-image-host

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001, revised SR-003 (UC-001–004, REQ-001–006, AC-001–006). Evidence: investigation-notes.md E1–E22. Design: SR-002, revised SR-003 (ARCH-REV-001 AR-001, and the API-22 tick race found while re-checking), wording SR-004, revised SR-005 (the runtime suite's own vault on the new base, delivery DR-001), 2026-12-21 UTC, Solution Designer.
- The Solution Designer tried and checked the exact change, then reverted it. The authoritative text is this spec. `evidence/SD-15-fix.diff` (which supersedes SD-10) matches it except for the helper's two-line doc-comment example, which SR-004 replaced with two prose lines. Implementation applies it. SR-005 adds `evidence/SD-19-vault-fix.diff`, made on top of the implemented change on the integrated tree.

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** One new test helper (27 lines), one `vi.mock` block in each of three e2e suites, a 5-line wait in one suite's tick helper, and that suite's own vault lifecycle (+12): 4 files, +59.
- **architectural_risk: Low.** Test setup only. No production, assertion or rule-file change.
- **Route:** Small/Low matches the direct rule. The user requires the Architecture Reviewer first, then code review.

## Intended Change

### New file `autobyteus-server-ts/tests/helpers/user-install-node-facts.ts`

```ts
import { isDesktopEmbeddedNode } from "../../src/config/desktop-embedded-node.js";
import type * as NodePolicy from "../../src/runtime-management/agent-runtime-installs/agent-runtime-node-policy.js";

/**
 * The agent-runtime node policy with this process's node facts pinned to user installs on a node that is not a
 * temporary computer: a desktop or standalone node, not an AutoByteus image. The policy's rules stay its own; only the
 * facts it reads from the host (`/opt/autobyteus/system-level`, `AUTOBYTEUS_TEMPORARY_COMPUTER`) are fixed. A suite
 * about such a node uses it, so the host it runs on decides nothing: on an image host the real facts turned the runtime
 * switch on by default and made every update pass check the agent runtimes against the real npm registry
 * (autobyteus-149). The image node's own defaults are covered by
 * `tests/unit/runtime-management/agent-runtime-installs/agent-runtime-node-policy.test.ts`,
 * `tests/unit/update-notifications/update-automation-settings-service.test.ts` ("autobyteus-344 C-8") and
 * `tests/unit/compositions/update-notifications-composition.test.ts`.
 *
 * See `tests/e2e/update-notifications/update-notifications-live.e2e.test.ts` for the vi.mock call.
 * Import this helper inside the mock factory and pass it the original policy module.
 */
export const withUserInstallNodeFacts = (policy: typeof NodePolicy): typeof NodePolicy => {
  const facts: NodePolicy.AgentRuntimeNodeFacts = { mode: "user", temporary: false };
  return {
    ...policy,
    agentRuntimeInstallMode: () => facts.mode,
    isTemporaryComputer: () => facts.temporary,
    installsAgentRuntimesByDefault: () => policy.installsAgentRuntimesByDefaultOf(facts),
    checksAgentRuntimes: () => policy.checksAgentRuntimesOf(facts, isDesktopEmbeddedNode()),
  };
};
```

The doc comment points to a suite's `vi.mock` call instead of quoting it. A quoted `import("…")` in the comment is read as code by `tests/architecture/others/tracked-imports.test.ts`, which resolves it from the helper's own folder and fails (SR-004).

### The same block in each suite

```ts
vi.mock("../../../src/runtime-management/agent-runtime-installs/agent-runtime-node-policy.js", async (original) =>
  (await import("../../helpers/user-install-node-facts.js")).withUserInstallNodeFacts(await original()));
```

| Suite (`autobyteus-server-ts/tests/e2e/…`) | Placement | Comment lines above the block |
| --- | --- | --- |
| `update-notifications/update-notifications-live.e2e.test.ts` | After the header comment ending "`UPDATE_NOTIFICATIONS_E2E_EVIDENCE_DIR` keeps a JSON receipt…" and its blank line; before `type Frame`; followed by a blank line | `// A node with user installs (not an AutoByteus image), whatever the host:` and ``// `tests/helpers/user-install-node-facts.ts` (autobyteus-149).`` |
| `personal-settings/package-personal-settings.e2e.test.ts` | After the header comment ending "`PERSONAL_SETTINGS_E2E_EVIDENCE_DIR` keeps a JSON receipt…" and its blank line; before the existing `schema.js` `vi.mock`; followed by a blank line | the same two lines |
| `update-notifications/agent-runtime-update-notifications.e2e.test.ts` | After the imports and their blank line; before `const fake = await vi.hoisted(...)`; followed by a blank line | `// The desktop's embedded node has user installs (never an AutoByteus image), whatever the host:` and ``// `tests/helpers/user-install-node-facts.ts` (autobyteus-149).`` |

### The tick wait in `agent-runtime-update-notifications.e2e.test.ts` (base `:82–85`)

```ts
  const nextTick = async (jumpMs?: number) => {
    // A runtime check reads versions under a 10 s command limit on this same fake clock; a tick taken while one runs
    // would fire that limit and the runtime would read as not installed (autobyteus-149). On a real node a check
    // finishes well within a tick, so the tick waits for it.
    await until(async () => Object.values(await client.rows()).every((row) => row.updates.state !== "CHECKING"),
      "no runtime check in flight");
    if (jumpMs) vi.setSystemTime(Date.now() + jumpMs);
    await vi.advanceTimersByTimeAsync(TICK_INTERVAL_MS);
  };
```

### The suite's own vault in `agent-runtime-update-notifications.e2e.test.ts` (SR-005)

Two imports, after the `update-check-scheduler.js` import:

```ts
import { getSecretVaultRuntime, resetSecretVaultRuntimeForTests } from "../../../src/secret-management/secret-vault-runtime.js";
import { useMigratedTestDatabase } from "../../helpers/migrated-test-database.js";
```

One variable, after `let agentDefinitionId = "";`:

```ts
  let restoreDatabase: (() => Promise<void>) | undefined;
```

In `beforeAll`, right after `appConfigProvider.config.setCustomAppDataDir(fake.dataDir);`, before the vendor stub and the fake timers:

```ts
    if (!appConfigProvider.config.isInitialized()) appConfigProvider.config.initialize();
    // The node's own vault, empty, opened as server startup opens it: each runtime row reads its key through it
    // (autobyteus-779). The vault opens this data folder's own migrated database (autobyteus-623).
    const location = appConfigProvider.config.getOperationalDatabaseLocation();
    restoreDatabase = await useMigratedTestDatabase(location);
    await resetSecretVaultRuntimeForTests();
    await getSecretVaultRuntime().initialize({ kind: "application", location });
```

In `afterAll`, right after `vi.useRealTimers();`:

```ts
    await resetSecretVaultRuntimeForTests();
    await restoreDatabase?.();
```

The first import line is as long as the file's other `src` imports, and so is over 120 characters. Every other new line is at most 120 characters. Nothing else changes.

## Change Scope (Mandatory)

- The four test files above. No `src/`, no shared harness or starter, no other test, no rule file.

## Use Cases And Production Paths (Mandatory)

- No production path changes. In each suite's process, every server module that imports the policy gets the pinned exports: `build-studio-server.ts`, `api/graphql/types/agent-runtimes.ts`, `prepare-agent-runtime-node-installs.ts` and `update-automation-settings-service.ts`. The policy's rule functions are the real ones (`...policy`). Only the four fact-reading exports are replaced.
- UC-004: on a desktop host the real facts are already `{ mode: "user", temporary: false }`, so the pin changes nothing there.

## Task Design Health Assessment (Mandatory)

- **Why a module mock and not an environment variable:** the marker is a file the test cannot remove, and the policy offers no override. Adding one would be a production change, which the Task excludes.
- **Why the rules come from the real module:** the suites still exercise the real rule; only the host input is fixed. If the rule changes, the suites follow it.
- **`checksAgentRuntimes` uses the real `isDesktopEmbeddedNode()`.** So `agent-runtime-update-notifications` keeps its desktop-node behavior. It sets the flag before any server module (`:31`) and expects runtime checks on with automatic runtime updates off (`:138`). `update-notifications-live` has no flag and expects both off (`:261–262`).
- **Ownership and reuse (AR-001):** the helper lives in `tests/helpers/`, the server tests' shared helper folder, so unit, integration and e2e tests can share it.
  - Two existing tests mock the same module (E16).
  - `update-notifications-schema.test.ts:17–24` pins the same node in its own form, two hard-coded answers. With no desktop flag the helper gives it the same two answers, so it can adopt the helper. It is outside the three suites the Task names, so its adoption is FU-002; until then the two pins agree.
  - `agent-runtimes-resolver.test.ts:18–22` switches the install mode per case. That is a different need, and it stays separate.
- **The container suite** (`agent-runtime-node-installs-container.e2e.test.ts`) is about an image host on purpose and is not pinned (E15).
- **The tick wait (REQ-005):** the suite moves one fake clock for both the scheduler and the vendor commands' time limits. Its comments already say why the first tick is never jumped past (`:12`, `:107–109`). The same hazard applies to every later tick taken while a runtime re-check runs, after each update operation (E18).
  - Waiting in `nextTick` covers all five tick calls in one place.
  - It polls the plain `agentRuntimes` read (E18), the same read `runtimeRow` uses, so it starts no check and no vendor command.
  - It reuses the suite's own `until`, with the same 20 s limit and the same error form.
  - A check that never ends would fail with "no runtime check in flight" instead of a misleading assertion.
  - Assertions, cases and time limits are unchanged.
- **The suite's own vault (REQ-006):** since autobyteus-779 every runtime row reads its key from the node's vault (E20). A real server opens that vault at startup or stops (E21), but the in-process server this suite starts does not, so the suite now sets up what startup does. That is test setup only.
  - It reuses the established pattern of nine e2e suites (E21): the shared `useMigratedTestDatabase` helper, then `resetSecretVaultRuntimeForTests` and `initialize({ kind: "application", location })`, with the matching teardown. The vault is empty: no keys and no keyrings, because the suite selects no key.
  - The vault opens before the fake timers start, so its opening runs on the real clock.
  - The other two suites pass on the integrated tree without a vault (DR-001), so they are unchanged.
  - **Not in the shared starter:** `startStudioE2eRuntimeServer` serves 126 suites. Opening the vault there is a wider change with its own risks (the database binding of every suite). The nine suites' repeated setup could share one helper later (FU-005).
  - **Not in production:** `authOf`'s `.catch` misses a synchronous throw from an unopened vault. A served query never meets one (E21), so this is a robustness note (FU-004), not this Task's cause. Changing production is outside the Task.
- **Why not fix it in production:** on a real clock a version read takes milliseconds and a tick is 60 s apart. The cut-off happens only because the test jumps time while a read is still running.

## Legacy Removal Policy / Backward-Compatibility (Mandatory)

- Nothing replaced. No compatibility path.

## DESIGN.md Rule 12 Obligations

- Not triggered: no build input.

## Design Walk (Mandatory)

| Step | Evidence |
| --- | --- |
| Base on this image host: 12/12, 3/7, 3/3 fail; npm and other hosts reached | E5–E8 |
| Pin only: 12/12 and 7/7 pass with only 127.0.0.1; the runtime suite's API-22 fails 3 of 6 | E9, E17 |
| Cause of API-22: a tick fires a running version read's 10 s limit | E18 |
| Pin and tick wait: the runtime suite passes 6 of 6 at load 3.2–7.8 | E19 |
| Facts flipped to an image node: base counts again for the two update-notifications suites; outside hosts reached again for personal-settings | E10, E19 |
| Typecheck at baseline; no unused findings | E11, E19 |
| Image defaults covered at unit level | E12 |
| No other suite runs the update pass's ticks; the other policy mocks are recorded | E13, E16 |
| New base: runtime rows read keys from a vault the suite's server never opens; API-21/22 fail on any host | E20, E21 |
| With the suite's own empty vault: 6 of 6 pass, only 127.0.0.1; image flip 3 of 3 fail with no vault error | E22 |

## Guidance For Implementation

- Apply `evidence/SD-15-fix.diff` (`git apply`) and then replace the helper's two example lines as above (SR-004), or type it all as above. Then apply `evidence/SD-19-vault-fix.diff` (SR-005). Check with `git diff --stat` against the integrated base: 4 files, +59.
- Checks (server package, `PATH=/tmp/pnpmbin:$PATH`; the worktree is installed and prepared). Run one suite at a time:
  - `pnpm exec vitest run tests/e2e/update-notifications/update-notifications-live.e2e.test.ts --no-watch`
  - the same for `tests/e2e/personal-settings/package-personal-settings.e2e.test.ts`
  - the same for `tests/e2e/update-notifications/agent-runtime-update-notifications.e2e.test.ts`, 5 runs in a row (AC-005)
  - `pnpm typecheck`
  - `pnpm exec vitest run tests/architecture/others/tracked-imports.test.ts --no-watch` (a new file must not quote an import that resolves outside the repository's tracked files)
- For AC-003, the host recorder is in evidence/SD-11-network-hosts.txt. Save it outside the repository and run with `R149_NET_LOG=<file> NODE_OPTIONS="--import <recorder>"`.
- For AC-004, flip the helper's facts to `{ mode: "node", temporary: false }`, run the three suites, then restore the helper and check it with `git diff`. Run `package-personal-settings` with the host recorder: its failure count depends on npm time-outs (SR-006), so the check is the outside hosts it reaches.
- Never `git stash -u` here: it stashes the SDK `dist/` folders that the suites need.
- No release, publish, version or tag. Never commit `dist/`. Do not touch `codex/user-file-stale-etag` or any running node.
