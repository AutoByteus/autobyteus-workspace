# Design Spec · autobyteus-149 · update-notifications-image-host

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001 (UC-001–004, REQ-001–004, AC-001–005). Evidence: investigation-notes.md E1–E15. Design: SR-002, 2026-12-21 UTC, Solution Designer.
- The exact change was tried and checked by the Solution Designer and then reverted (evidence/SD-10-fix.diff, the authoritative text). Implementation applies it.

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** One new test helper (27 lines) and one `vi.mock` block in each of three e2e suites (+13 lines).
- **architectural_risk: Low.** Test setup only. No production, assertion or rule-file change.
- **Route:** Small/Low matches the direct rule. The user requires the Architecture Reviewer first, then code review.

## Intended Change

### New file `autobyteus-server-ts/tests/e2e/helpers/user-install-node-facts.ts`

```ts
import { isDesktopEmbeddedNode } from "../../../src/config/desktop-embedded-node.js";
import type * as NodePolicy from "../../../src/runtime-management/agent-runtime-installs/agent-runtime-node-policy.js";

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
 *   vi.mock("../../../src/runtime-management/agent-runtime-installs/agent-runtime-node-policy.js", async (original) =>
 *     (await import("../helpers/user-install-node-facts.js")).withUserInstallNodeFacts(await original()));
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

### The same block in each suite

```ts
vi.mock("../../../src/runtime-management/agent-runtime-installs/agent-runtime-node-policy.js", async (original) =>
  (await import("../helpers/user-install-node-facts.js")).withUserInstallNodeFacts(await original()));
```

| Suite (`autobyteus-server-ts/tests/e2e/…`) | Placement | Comment line(s) above the block |
| --- | --- | --- |
| `update-notifications/update-notifications-live.e2e.test.ts` | After the header comment ending "`UPDATE_NOTIFICATIONS_E2E_EVIDENCE_DIR` keeps a JSON receipt…" and its blank line; before `type Frame`; followed by a blank line | `// A node with user installs (not an AutoByteus image), whatever the host: \`user-install-node-facts.ts\` (autobyteus-149).` |
| `personal-settings/package-personal-settings.e2e.test.ts` | After the header comment ending "`PERSONAL_SETTINGS_E2E_EVIDENCE_DIR` keeps a JSON receipt…" and its blank line; before the existing `schema.js` `vi.mock`; followed by a blank line | the same line |
| `update-notifications/agent-runtime-update-notifications.e2e.test.ts` | After the imports and their blank line; before `const fake = await vi.hoisted(...)`; followed by a blank line | `// The desktop's embedded node has user installs (never an AutoByteus image), whatever the host:` and `// \`user-install-node-facts.ts\` (autobyteus-149).` |

Each comment line is at most 120 characters. Nothing else changes.

## Change Scope (Mandatory)

- The four test files above. No `src/`, no other test, no rule file.

## Use Cases And Production Paths (Mandatory)

- No production path changes. In each suite's process, every server module that imports the policy gets the pinned exports. These modules are `build-studio-server.ts`, `api/graphql/types/agent-runtimes.ts`, `prepare-agent-runtime-node-installs.ts` and `update-automation-settings-service.ts`. The policy's rule functions are the real ones (`...policy`). Only the four fact-reading exports are replaced.
- UC-004: on a desktop host the real facts are already `{ mode: "user", temporary: false }`, so the pin changes nothing there.

## Task Design Health Assessment (Mandatory)

- **Why a module mock and not an environment variable:** the marker is a file the test cannot remove, and the policy offers no override. Adding one would be a production change, which the Task excludes.
- **Why the rules come from the real module:** the suites still exercise the real rule. Only the host input is fixed. If the rule changes, the suites follow it.
- **`checksAgentRuntimes` uses the real `isDesktopEmbeddedNode()`.** So `agent-runtime-update-notifications` keeps its desktop-node behavior: it sets the flag before any server module (`:31`) and expects runtime checks on with automatic runtime updates off (`:138`). `update-notifications-live` has no flag and expects both off (`:261–262`).
- **One helper, three users.** The facts are stated in one place. The doc comment says why, shows the call, and names where the image defaults are covered.
- **The container suite** (`agent-runtime-node-installs-container.e2e.test.ts`) is about an image host on purpose and is not pinned (E15).

## Legacy Removal Policy / Backward-Compatibility (Mandatory)

- Nothing replaced. No compatibility path.

## DESIGN.md Rule 12 Obligations

- Not triggered: no build input.

## Design Walk (Mandatory)

| Step | Evidence |
| --- | --- |
| Base on this image host: 12/12, 3/7, 3/3 fail; npm and other hosts reached | E5–E8 |
| With the change: 12/12, 7/7, 3/3 pass; only 127.0.0.1 | E9 |
| Facts flipped to an image node: base counts again | E10 |
| Typecheck at baseline; no unused findings | E11 |
| Image defaults covered at unit level | E12 |
| No other suite runs the update pass's ticks | E13 |

## Guidance For Implementation

- Apply `evidence/SD-10-fix.diff` (`git apply`) or type it as above. Check with `git diff --stat`: 4 files, +40.
- Checks (server package, `PATH=/tmp/pnpmbin:$PATH`; the worktree is installed and prepared). Run one suite at a time:
  - `pnpm exec vitest run tests/e2e/update-notifications/update-notifications-live.e2e.test.ts --no-watch`
  - the same for `tests/e2e/personal-settings/package-personal-settings.e2e.test.ts`
  - the same for `tests/e2e/update-notifications/agent-runtime-update-notifications.e2e.test.ts`
  - `pnpm typecheck`
- For AC-003, the host recorder is in evidence/SD-11-network-hosts.txt. Save it outside the repository and run with `R149_NET_LOG=<file> NODE_OPTIONS="--import <recorder>"`.
- For AC-004, flip the helper's facts to `{ mode: "node", temporary: false }`, run the three suites, then restore the helper and check it with `git diff`.
- Never `git stash -u` here: it stashes the SDK `dist/` folders that the suites need.
- No release, publish, version or tag. Never commit `dist/`. Do not touch `codex/user-file-stale-etag` or any running node.
