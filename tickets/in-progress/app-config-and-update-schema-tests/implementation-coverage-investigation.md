# Implementation Coverage Investigation · autobyteus-110 (Task 98 Round 15)

Written before any check ran (TESTING.md "Choosing the path", step 3). Implementation Engineer, 2026-12-15 UTC.
Base `origin/personal` `243af4955b` (the designer's). Re-fetched at the start: the tip is still `243af4955b`. Worktree HEAD `9cb4ac0553` (documents only). S = `autobyteus-server-ts`; SCH = `S/tests/unit/api/graphql/updates/update-notifications-schema.test.ts`; APP = `S/tests/unit/config/app-config.test.ts`.
Classification carried from the design: `task_size` Small, `architectural_risk` Low (DEC-004: also goes to the independent Code Reviewer). The architecture review ARCH-REV-001 passed with one Low finding, AR-001, which I fix in passing (below).

## 1. What changes (compared with the base)

| Change | Kind |
| --- | --- |
| SCH: after the imports, an always-active partial `vi.mock` of `S/src/runtime-management/agent-runtime-installs/agent-runtime-node-policy.js`: `...(await importOriginal<typeof import(…)>())` and four answers of an ordinary node: `installsAgentRuntimesByDefault: () => false`, `checksAgentRuntimes: () => false`, and (AR-001, the reviewer's preferred option) `agentRuntimeInstallMode: () => "user"`, `isTemporaryComputer: () => false`. A comment names the image-marker fact (autobyteus-344), the temporary computer and the desktop's own node, and the tests where image-node defaults are covered. The same module is already partially mocked this way in `S/tests/unit/api/graphql/runtime-management/agent-runtimes-resolver.test.ts:18` | Modified (test) |
| APP: a module-level probe `writesIgnoreMode` ("may this process write a file whose mode forbids it?": a temporary folder, a file, `chmodSync 0o400`, `writeFileSync`; `true` if the write succeeds; the folder is always removed); a helper `refuseWritesWhereModeIsIgnored(file)` returning `null` when the probe is off, else `vi.spyOn(fs, "writeFileSync")` (the shared `node:fs` default object) throwing an `EACCES` error for that exact path and calling the original for every other target; in the read-only case (`APP:446`) the helper is called right after the `chmod` and its result is restored with `mockRestore()` right after `config.initialize()`. The file's `afterEach` (`vi.restoreAllMocks()`, `APP:49` in this base) covers a failing run | Modified (test) |
| Optional helper under `S/tests/helpers/` | Only if a stand-in does not fit its file (not expected) |
| Nothing else: no src file, no `package.json`, docs, `TEST-CATALOG.md` or rule file; no existing `expect` changes | — |

Preserved behavior boundary: every case's intent and assertions unchanged; the node policy, `UpdateAutomationSettingsService`, `AppConfig` and `environment-assignment-file.ts` (src) untouched; where the machine has the fact (an ordinary node; a process that honours `0o400`) the real thing decides.

## 2. Impact trace (test → code under test → the stand-in)

| Path | Entry → … → result | Reaches the change at |
| --- | --- | --- |
| P1 schema, "reads the automation settings (defaults) and stores an interval and a switch; refuses an interval out of range" (SCH:125) | GraphQL query → `updateAutomationSettings` resolver → real `UpdateAutomationSettingsService` singleton (no injected deps) → reads `installsAgentRuntimesByDefault()` for an absent switch (`update-automation-settings-service.ts:81`) and `checksAgentRuntimes()` (`:97`) from the node policy → expects `agentRuntimes: false` / `checksAgentRuntimes: false` | SCH's `vi.mock`; on an image node (marker `/opt/autobyteus/system-level`, here) the real policy answers `true`/`true` by design (autobyteus-344; E1, E2), so the case fails at the base as root **and** as an unprivileged uid |
| P2 schema, `buildGraphqlSchema()` | the schema includes the `agentRuntimeInstallMode` field resolver (`S/src/api/graphql/types/agent-runtimes.ts:180–181`) that reads `agentRuntimeInstallMode()`; SCH does not query it | the mock answers `"user"` too (AR-001): the file then runs as an ordinary node in every answer the module gives |
| P3 app-config, "keeps the retired key inert in-session when its persisted file is read-only" (APP:446) | `chmod 0o400 .env` → `new AppConfig({ appDataDir })` → `initialize()` → `discardRetiredSettings` (`app-config.ts:527–530`) → `delete(key)` (`:501–516`) → `removeEnvironmentAssignmentFromFile` (`environment-assignment-file.ts:18–24`) → `fs.writeFileSync(configFile, …)` → `EACCES` is caught and the change stays in-session; the line stays in the file | APP's probe and `refuseWritesWhereModeIsIgnored`; as root the real write succeeds and the line is removed (E4), so the case fails at the base as root only |
| P4 production | `UpdateAutomationSettingsService` and the node policy keep their own tests with injected facts (`update-automation-settings-service.test.ts:35`; `agent-runtime-node-policy.test.ts`); `AppConfig`'s durable writes at `environment-assignment-file.ts:15` and `:44` (not reached by the stand-in's exact-path spy for other files) | untouched |

## 3. Hit classification (`git grep`, before any edit)

| Hit | Kind | After the change |
| --- | --- | --- |
| `SCH` imports `buildGraphqlSchema`, `UpdateAutomationSettingsService` (real singleton) | The file's use of the policy | `vi.mock` of the policy module for the whole file |
| `S/tests/unit/api/graphql/runtime-management/agent-runtimes-resolver.test.ts:14–20` | Another file that partially mocks the same module (`agentRuntimeInstallMode` only, with a hoisted holder) | Unchanged; the precedent for the form |
| `S/tests/unit/runtime-management/agent-runtime-installs/agent-runtime-node-policy.test.ts`; `S/tests/unit/update-notifications/update-automation-settings-service.test.ts:17–18, 35` | The real policy and the real service rule, with facts injected through `deps` (UC-004) | Unchanged |
| `APP:455` `fsPromises.chmod(envPath, 0o400)`; the only `0o400` user in `S/tests/unit/config` | The one place the file's mode enters the app-config tests | A spy is installed right after it where the probe says modes are ignored |
| `environment-assignment-file.ts:15, 23, 44` `fs.writeFileSync` | Production (the removal writes at `:23`) | Unchanged |
| `src` imports of the policy: `build-studio-server.ts:86`, `agent-runtimes.ts:10`, `prepare-agent-runtime-node-installs.ts:3`, `update-automation-settings-service.ts:5` | Production users | Unchanged |

## 4. Catalog groups (TEST-CATALOG.md) and search hits

| Group | Picked? | Why |
| --- | --- | --- |
| `config` (server `tests/unit/config/`) and `api/graphql/updates` (server `tests/unit/api/graphql/updates/`) | Picked: both whole folders | The two files' groups |
| `update-notifications`, `runtime-management/agent-runtime-installs`, `api/graphql/runtime-management` (server unit) | Picked: the three folders | The real service and policy rule (UC-004) and the sibling test that mocks the same module |
| The whole server unit suite (`pnpm -C autobyteus-server-ts test:unit`) | Picked (AC-004: "equals the base apart from the 2 fixed cases, other known reds by name") | Run twice in the same isolated environment (base code and after the change), compared by case. After Round 14 the base has 3 known reds (`web-generated-graphql-current`, SCH's case, APP's case) plus the `user-file-routes` ETag flake family |
| `others` (always) | Picked | `pnpm check:test-catalog` (no test file added or moved), licensing and hygiene gates, the module-cycle tool (tests are outside its `src` scope: expected unchanged) |
| `ts-*`, web, devkit, other server groups | Not picked | The change is two test files; nothing else imports them |

## 5. Candidate tests and decisions

| Test (file → case) | What it drives and asserts | Decision | Reason |
| --- | --- | --- | --- |
| SCH → "reads the automation settings (defaults) and stores an interval and a switch; refuses an interval out of range" | the renderer's real documents through the real schema; the defaults are an ordinary node's | **Keep** unchanged; 1 fails at the base here (image), expected 5/5 after | The test being fixed; its premise is an ordinary node |
| SCH → the other 4 cases | update-check capability, notification flow | **Keep** unchanged; 4 pass at the base | Preserved behavior |
| APP → "keeps the retired key inert in-session when its persisted file is read-only" | the retired key is inert in-session and the read-only file keeps its line | **Keep** unchanged; 1 fails at the base as root, expected 47/47 after | The test being fixed |
| APP → the other 46 cases | AppConfig reading, writing, durable replacement | **Keep** unchanged | Preserved behavior |
| `update-automation-settings-service.test.ts`, `agent-runtime-node-policy.test.ts`, `agent-runtimes-resolver.test.ts` | the image-node defaults, the real rule, the install-mode field | **Keep**; run unchanged | UC-004 |
| new cases for the stand-ins | — | **Not added** | The stand-ins are proven by mutations and probes recorded as evidence, as in Rounds 12–14; no new `expect` and no test count change |

No test is removed or replaced.

## 6. Gaps and findings from the map

1. **Two machine facts, both stood in by the tests:** the image marker (SCH; not root-related: it also fails as an unprivileged uid) and root's ignoring of `0o400` (APP). Where the machine has the fact (an ordinary node; a process that honours modes) the real thing decides (UC-003).
2. **Mutations (AC-001, AC-002):** (M1) SCH's `vi.mock` removed → the case fails again here; (M2) SCH's mock answering `true`/`true` (the opposite) → the case fails (the stand-in is what answers); (M3) APP's helper call removed → the case fails again as root; (M4) APP's helper refusing every path instead of the exact one (expected to break the case or the run: recorded as observed, not assumed); (M5) APP's helper never installed but the probe forced off → same as M3. A mutant that drops `agentRuntimeInstallMode`/`isTemporaryComputer` from SCH's mock passes (the case does not read them): AR-001 is about what the file stands in, not what it asserts, so the comment says exactly the four answers.
3. **"Inactive/true where the machine has the fact" (AC-003):** (a) APP and SCH as an unprivileged uid with no capabilities (`setpriv --reuid=65534 --regid=65534 --clear-groups --inh-caps=-all --bounding-set=-all`, in a network namespace with no interface up; Round 14's technique): APP's probe says modes are honoured (the helper returns `null`: recorded by a recording edit), APP 47/47, SCH 5/5 with the mock; the base's SCH still fails there (image) and the base's APP passes there; (b) an ordinary node (no image marker): a private mount namespace in which `/opt/autobyteus/system-level` is hidden by an empty tmpfs (Round 13's overmount technique; the machine's folder is untouched): the real policy answers `false`/`false`, the base's SCH passes 5/5 and the changed SCH passes 5/5; the policy and service tests pass there too.
4. **The unit suite is not green on the base here** (3 known reds plus the ETag flake family). The comparison reads the console logs' `FAIL` lines by case, as in Rounds 12–14. It takes ≈ 19 minutes per run; I run it in the background and do not touch the test tree while it runs (mutations, probes and the non-root runs happen before the second run).
5. **Line numbers:** the design names `afterEach :75`; in this base the file's `afterEach` with `vi.restoreAllMocks()` is at `APP:49` and the case at `APP:446`. The behavior is the same.
6. Typechecks: TESTING.md:206 "Both typechecks, whatever the change touches". Baselines (after Round 14): server 848 test-file errors in 275 files, web 85 in 35, production 0 in both. The new test code must add no error (typed `importOriginal`, typed spy).
7. No gated live-provider or real-network test reads this code. Nothing needs the test vault. Nothing runs against a user node (8000/8001) or real data: every run is in a private network namespace with synthetic data. No machine file (`/opt/autobyteus/system-level`, `/.dockerenv`, `/usr/bin`, …) is moved, renamed or written.

## 7. Planned checks (private loopback-only namespace, scratch HOME, `env -i`)

| Planned ID | What | Proves |
| --- | --- | --- |
| IMP-01 | Machine and code inventory: uid, the image marker, the policy's readers and importers, `0o400` users, the write path | UC-001/UC-002 triggers, E1–E5 |
| IMP-02 | `pnpm check:module-cycles --ticket` at the base | AC-004 baseline |
| IMP-03 | Server typecheck at the base (also runs `prepare:source`) | AC-004 baseline |
| IMP-04 | SCH and APP at the base as root (1 failed each) and as an unprivileged uid (SCH 1 failed, APP 47/47) | AC-001, AC-002 base; E1, E4 |
| IMP-05 | `pnpm test:unit` at the base (console log; excerpt kept) | AC-004 baseline |
| IMP-06 | Commit the change; SCH 5/5 and APP 47/47 as root; the three neighbour test files | AC-001, AC-002, UC-004 |
| IMP-07 | Mutations M1–M4 | AC-001, AC-002 |
| IMP-08 | Probes: APP's probe and the helper as root and as the unprivileged uid; SCH's mock answers | AC-002, AC-003 |
| IMP-09 | The ordinary-node view (marker hidden in a private mount namespace): base and changed SCH, the policy and service tests | AC-003 (ordinary node), UC-004 |
| IMP-10 | Non-root run (no capabilities): both files after, both files at the base | AC-003 |
| IMP-11 | The five folders after (`tests/unit/config`, `…/api/graphql/updates`, `…/update-notifications`, `…/runtime-management/agent-runtime-installs`, `…/api/graphql/runtime-management`) | AC-004 |
| IMP-12 | `pnpm test:unit` after; compared by case with IMP-05 (2 fixed expected, no new red outside the flake family) | AC-004 |
| IMP-13 | `pnpm check:module-cycles --ticket` after: counts identical | AC-004 |
| IMP-14 | Server and web typechecks after | TESTING.md:206 |
| IMP-15 | `pnpm check:test-catalog`, licensing, artifact hygiene | gates |
| IMP-16 | Scope oracle: the diff against the base is the two test files with the expected shape; every pre-existing `expect(` line and case unchanged; no src, docs, manifest or rule-file change | AC-004 |
| IMP-17 | Secret gate `bash scripts/check_secrets.sh <base>..HEAD` | hygiene |

If `origin/personal` moves during the round (it did three times in Round 14), I merge the tip before the handoff and rerun only where the two sides meet (reusing-test-results.md); a conflict in a file the design changes is routed to `/solution_designer` as a Design Impact.

Not planned and not run: the gated e2e of the same code, web tests, release, publish, version or tag. Delivery re-fetches `origin/personal` before the merge (Task 110, DEC-005).
