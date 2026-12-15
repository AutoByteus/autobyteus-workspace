# Investigation Notes · autobyteus-110 (Task 98 Round 15) · app-config-and-update-schema-tests

## Investigation Meta

- Date: 2026-12-15 UTC. Investigator: Solution Designer.
- Worktree `/home/autobyteus/workspace/.codex/worktrees/app-config-and-update-schema-tests`, branch `codex/app-config-and-update-schema-tests`, created right after `git fetch origin personal` from origin/personal `243af4955bfd6ecacb851cd9fc8f9c1908653323` (Round 14's records commit).
- S = `autobyteus-server-ts`. This container runs as uid 0, has `/.dockerenv` and is an AutoByteus image: `/opt/autobyteus/system-level` exists.
- Setup: `pnpm install --frozen-lockfile`, `pnpm exec prisma generate`, `pnpm prepare:shared` (the schema test loads the SDK contracts). The `dist/` folders this builds are untracked and are never committed.

## Initial Request And Clarifications

- Standing user rule "urgent first" (Round 12 FU-001; Tasks 107–112, one at a time). **autobyteus-110**, IN_PROGRESS. Done-when as saved: "(1) The tests no longer depend on the machine they run on: they pass in the build container and on an ordinary machine, with the machine fact (the root user; for update-notifications-schema whatever the cause is shown to be) stood in by the tests. (2) The real case keeps a test of its own (a read-only config file behaves as before; the schema case is still tested). (3) No src file changes behaviour. (4) Merged on origin/personal, worktree and branches cleaned up, follow-ups recorded, and the Project Task Manager told so that autobyteus-16 can be updated."
- Constraints as saved: only `app-config.test.ts`, `update-notifications-schema.test.ts` and the test support they use; do not change src behaviour; "The update-notifications-schema cause comes first: if it turns out to be a real code defect (not the machine), report it instead of hiding it behind a stand-in."; re-fetch before the merge and tell the manager the merge commit; no rule-file change without the user's yes; no publish, version or tag; no node touched.

## Source Log And Findings

| ID | Finding | How established |
| --- | --- | --- |
| E1 | `S/tests/unit/api/graphql/updates/update-notifications-schema.test.ts:125` "reads the automation settings (defaults) …" fails at the base: it expects `automaticUpdates.agentRuntimes: false` and `checksAgentRuntimes: false`, and here it gets `true` and `true` (1 failed \| 4 passed). It fails as root **and** as an unprivileged uid with no capabilities, so the cause is not root. | Run (evidence/SD-01, base root and base nobody) |
| E2 | **Cause: the image marker, by design.** `S/src/runtime-management/agent-runtime-installs/agent-runtime-node-policy.ts` reads `/opt/autobyteus/system-level` once per process (`fs.existsSync`, :5, :37). Where it exists, the node is an image node (`mode: "node"`). Then `installsAgentRuntimesByDefault()` is true unless the host set `AUTOBYTEUS_TEMPORARY_COMPUTER=1`, and `checksAgentRuntimes()` is true (:25–30). `S/src/update-notifications/services/update-automation-settings-service.ts` reads an absent agent-runtime switch as `installsAgentRuntimesByDefault()` (:81) and reports `checksAgentRuntimes()` (:97), from its `deps` or else the policy module. The schema test builds the real singleton, so it reads the policy. This rule was introduced on purpose by autobyteus-344 (`0aa8dca914` "install and update agent runtimes on every image node"); its doc comments say the same. **Not a code defect:** the test's case assumes an ordinary node, and this container is an image node. | Read, `git log` |
| E3 | The image-node defaults have their own tests, green at the base: `S/tests/unit/update-notifications/update-automation-settings-service.test.ts:35` ("autobyteus-344 C-8: agent runtimes update automatically by default where the node installs them; a stored value wins"), with the facts injected through `deps` (:17–18), and `S/tests/unit/runtime-management/agent-runtime-installs/agent-runtime-node-policy.test.ts` (26/26 together). autobyteus-344's CR-001 (`3260c9deb0`) removed a test-only setter of the node facts from src, so the stand-in belongs in the test. | Read, Run |
| E4 | `S/tests/unit/config/app-config.test.ts:446` "keeps the retired key inert in-session when its persisted file is read-only" fails at the base as root only: it makes `.env` `0o400` and expects the line `AUTOBYTEUS_STREAM_PARSER=json` to stay in the file. Root writes the file anyway, so the line is removed (1 failed \| 46 passed). As an unprivileged uid with no capabilities it passes (47/47). | Run (evidence/SD-01) |
| E5 | The write path: `AppConfig.initialize` → `discardRetiredSettings` (`S/src/config/app-config.ts:527–530`) → `delete(key)` (:501–516) → `removeEnvironmentAssignmentFromFile` (`S/src/config/environment-assignment-file.ts:18–24`), which reads the file and then calls `fs.writeFileSync(configFile, …)` on the shared `node:fs` default object. `delete` catches the error and keeps the change in-session only. A `vi.spyOn(fs, "writeFileSync")` in the test reaches this call. The test file already lifts spies in `afterEach` (`vi.restoreAllMocks()`, :75). | Read |
| E6 | **Feasibility measured** (evidence/SD-01, trial diff included). (a) Schema: a partial `vi.mock` of the node-policy module, keeping the module's other exports and making `installsAgentRuntimesByDefault` and `checksAgentRuntimes` return `false` (an ordinary node), gives 5/5. (b) App-config: a module-level probe ("does this process write a `0o400` file?") and, only then, a `writeFileSync` spy that throws `EACCES` for that case's `.env` alone, restored after `initialize`, gives 47/47. Both pass as root here and as an unprivileged uid with no capabilities (`setpriv --reuid=65534 … --inh-caps=-all --bounding-set=-all`), where the probe is off and the real `chmod` decides. The trial edits were reverted. | Run |

## Persisted Data And State Facts

None.

## Supplemental Artifact Inventory

None.

## Assumptions, Unknowns And Risks

- If `removeEnvironmentAssignmentFromFile` later writes through another call (for example the durable temporary-file path), the app-config stand-in would no longer reach it. The case would then fail as root, where the probe is on; the real path still decides on ordinary machines.
- The policy module's other exports (`agentRuntimeInstallMode`, `isTemporaryComputer`) stay real in the schema test. That test does not assert them.

## Requirement Implications

- Two test-only stand-ins; no product decision changes. Not a code defect, so there is nothing to report as a defect.

## Notes For Architecture Design

- Each stand-in sits in its own test file, with a comment naming the machine fact and where the real case is tested.
