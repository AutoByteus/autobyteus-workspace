# Implementation Coverage Investigation · autobyteus-101 (Task 98 Round 8)

Written before any check ran (TESTING.md "Choosing the path", step 3). Implementation Engineer, 2026-12-14 UTC.
Base `origin/personal` `0de9c32a7c` (the designer's). Re-fetched at the start: the tip is still `0de9c32a7c`. Worktree HEAD `5d5ac99eee` (documents only). K = `autobyteus-application-devkit`.

## 1. What changes (compared with the base)

| Change | Kind |
| --- | --- |
| `K/src/engine/close-within-timeout.ts` (new): lines 1–27 of `K/src/development/development-process-lifetime.ts` verbatim, no imports; exports `ProcessShutdownTimeoutError` and `closeWithinTimeout` | Added |
| `K/src/development/development-process-lifetime.ts`: lines 1–27 removed; one import from `../engine/close-within-timeout.js` | Modified |
| `K/src/engine/autobyteus-engine-controller.ts:4–7`: import path `../development/development-process-lifetime.js` → `./close-within-timeout.js` | Modified (specifier only) |
| `K/tests/autobyteus-engine.test.mjs`: new direct tests of the primitive (AC-003 a–d) | Added test cases |
| Nothing removed or renamed except the two names' old home; no export, command, option, message, signal, default, `package.json` field or script changes | — |

Preserved behavior boundary: 15 000 ms default, error class, `name`, message text, force-kill path in `stopNow`, rethrow of other close errors, timer cleared in `finally`. `waitForDevelopmentShutdown`, `ignoreOutputErrors`, the CLI and the test helpers are not edited.

## 2. Impact trace (entry → shared code → consumers → what the user sees)

| Path | Entry → … → result | Reaches the change at |
| --- | --- | --- |
| P1 engine stop | `host.stop()` (`dev`, `start`, `validate`, `config`) → `AutoByteusEngineController.stopNow` → `closeWithinTimeout(() => this.ended, 'The AutoByteus engine', stopTimeoutMs ?? ENGINE_STOP_TIMEOUT_MS)` → on `ProcessShutdownTimeoutError` log `<message> It was force-stopped.` + SIGKILL; other errors rethrown | `autobyteus-engine-controller.ts:5–7` (import), `:257`, `:263` (use, unchanged) |
| P2 development shutdown | Ctrl-C / SIGTERM / SIGHUP → `waitForDevelopmentShutdown` → `closeWithinTimeout(close, 'Application process', timeoutMs)` → on `ProcessShutdownTimeoutError` print + `process.exit(1)` | `development-process-lifetime.ts:55–56` (use, unchanged; the definitions that stood above them go) |
| P3 structure | devkit folder pair `development ↔ engine` at depths 1–3 | the import edit in the controller |
| P4 build | `tsc -p tsconfig.build.json` emits `dist/engine/close-within-timeout.js` and `dist/development/development-process-lifetime.js` | new file under `src/engine/` |

Other consumers searched (`git grep -n "closeWithinTimeout\|ProcessShutdownTimeoutError\|development-process-lifetime"` over the repository outside `tickets/`): the two names are used in exactly two files (controller, development-process-lifetime). The module path appears in `commands/start.ts:12`, `development/standalone-development-session.ts:17`, `development/studio-development-session.ts:5` and the test helper `tests/helpers/engine-host-parent.mjs:7` (all four import `waitForDevelopmentShutdown`, which stays) and `DESIGN.md:504` (about the development shutdown, still true). No test, fixture, README, doc, template or other package names the two moved names. `K/package.json` `exports` is `.` only and `src/index.ts` exports neither module, so the published surface is unchanged.

## 3. Hit classification (`git grep`, before)

| Hit | Kind | After the change |
| --- | --- | --- |
| `engine/autobyteus-engine-controller.ts:7` `from '../development/development-process-lifetime.js'` | The only engine → development import | `./close-within-timeout.js` |
| `development-process-lifetime.ts:1,8` (definitions), `:55,56` (uses) | Definition and uses | Definitions in `engine/close-within-timeout.ts`; uses stay, import added |
| `commands/start.ts:12`, `standalone-development-session.ts:17`, `studio-development-session.ts:5`, `tests/helpers/engine-host-parent.mjs:7` | `waitForDevelopmentShutdown` importers | Unchanged and true |
| `DESIGN.md:504` | Rule text naming the file for the terminal-write rule | Unchanged and true (DEC: no rule-file edit) |

## 4. Catalog groups (TEST-CATALOG.md) and search hits

| Group | Picked? | Why |
| --- | --- | --- |
| `app-sdks` | Picked (`package:autobyteus-application-devkit`, 10 files; `package-script:…#test:engine-config`, 4 files; the SDK packages; the template and `applications/` tests) | The devkit is its code. Its package `test` is the primary run; `application-sdk:verify` checks the manifests (static) |
| `others` (always) | Picked | `pnpm check:test-catalog` (no test file is added or moved), the module-cycle tool's own checks |
| `app-runtime`, `app-config`, `app-pages`, `app-catalog`, every other server and web group, `ts-*`, `computers` | Not picked | They test the server's, web's or core's application features; none imports the devkit (`autobyteus-server-ts`, `autobyteus-web` and `autobyteus-ts` have no dependency on `@autobyteus/application-devkit`; the devkit only starts the server's engine as an outside process in its own tests) |
| `applications/*` sample apps | Not picked | Their `typecheck`/`test` build nothing from this change; their `validate`/`dev` need the built server and call the devkit CLI over its public bin, whose behavior is unchanged. Nothing under them names the moved module |

The exact file list is `pnpm test-catalog:files app-sdks`; the devkit's own `test` script lists the ten files it runs, `tests/autobyteus-engine.test.mjs` among them.

## 5. Candidate tests and decisions

| Test (file → case) | What it drives and asserts | Decision | Reason |
| --- | --- | --- | --- |
| `K/tests/autobyteus-engine.test.mjs` → "an engine that never finishes closing is force-killed after the stop timeout" (:229) | Real engine stop, 400 ms budget, message `did not close within 400ms. It was force-stopped.`, SIGKILL | **Keep** unchanged | Proves P1 end to end through the moved import |
| same file → "the runner gives up on a host that never closes after its own 10 s budget…" (:242) | The runner's own budget (the runner does not use this module); controller's 15 s default stays unreached | **Keep** | Passing-through |
| same file → Ctrl-C (:272), terminal close (:291, :315), SIGTERM (:359), killed devkit (:373), `a write error … does not end the close` (:336) | `waitForDevelopmentShutdown` through `tests/helpers/engine-host-parent.mjs` and the real pty | **Keep** | P2 end to end; the import added to `development-process-lifetime.ts` is exercised by every one |
| `K/tests/autobyteus-cli-engine.test.mjs` (:306 area) | The 15 000 ms default through the CLI | **Keep** | Default budget through the CLI |
| `K/tests/application-devkit.test.mjs`, `application-release.test.mjs`, `application-typecheck.test.mjs`, `autobyteus-installation.test.mjs`, `application-config-engine.test.mjs`, `application-config-format.test.mjs`, `hidden-line-editor.test.mjs`, `minimum-autobyteus-version.test.mjs` | The rest of the `test` script | **Keep** (run as part of the script) | The script is the gate (AC-003) |
| `K/tests/autobyteus-engine.test.mjs` → **new** cases for `closeWithinTimeout` (AC-003 a–d) | (a) in-time close resolves and no timer remains pending; (b) a close that never finishes rejects with `ProcessShutdownTimeoutError`, `name`, message `<label> did not close within <ms>ms.`; (c) another close error rejects with the same object, not wrapped, and the timer is cleared; (d) omitted `timeoutMs` is 15 000 (mock timers: pending at 14 999, rejected at 15 000, message `…15000ms.`) | **Add** | E7: these four are not pinned directly. The file is script-listed (DEC-003), so no catalog or script change |
| `K/tests/application-config-*.test.mjs` under `test:engine-config` (needs the built server) | `config` against the real engine | **Not run** | Builds the server and starts a real engine; the only moved code is the stop budget, which the five force-stop/shutdown cases in `autobyteus-engine.test.mjs` already drive through a fake engine. No user node or real data is touched either way |
| Tests that name the moved names or the new path | none exist | — | — |

No test is removed or replaced.

## 6. Gaps and findings from the map

1. **Four behaviors of the primitive are unpinned** (E7): pass-through of other close errors, the cleared timer, `name`, and the primitive's own 15 000 ms default. The new block fixes that. To show "run against the base's module" (AC-003), I make the tests-only commit first, importing the module at its old path (`../dist/development/development-process-lifetime.js`), run it green, then move the module and change that one import line. The two runs are the base-parity and the after proof. To show the block can fail, mutations of the moved text (kept out of the product diff, reverted) are recorded.
2. **The timer test must not depend on timing.** With a real `timeoutMs` of 60 s the case compares `process.getActiveResourcesInfo()` `Timeout` counts before and after, so a leaked timer shows at once and a passing case finishes in milliseconds. The default case uses `node:test` mock timers, so it never waits 15 s.
3. A missing or wrong import fails the devkit build (`tsc`) and every test that loads `dist/engine/autobyteus-engine-controller.js` or `dist/development/development-process-lifetime.js`. All run in the `test` script, which builds first.
4. `K/dist` and the workspace dependencies' `dist` are untracked build output: the `test` script's `pnpm --filter "@autobyteus/application-devkit..." run build` creates them; they are never committed (`git add` by path).
5. Server and web typechecks run although neither changes: TESTING.md:206, "Both typechecks, whatever the change touches" (both read beyond their package). The two are 85-in-35 (web) and 848-in-275 (server) test-file errors on the base; production 0.
6. `pnpm application-sdk:verify-packed` needs the npm registry (pnpm 11 and latest installed with npm): it cannot run in the loopback-only namespace. The change adds one file under `dist/engine/` (inside the package's `files: ["dist"]`) and changes no manifest field, so the packed layout is the same. `pnpm application-sdk:verify` (static manifest and version check) runs instead.
7. No gated live-provider test reads this code. Nothing needs the test vault.

## 7. Planned checks (private loopback-only namespace, scratch HOME)

| Planned ID | What | Proves |
| --- | --- | --- |
| IMP-01 | Before-state: `git grep` inventory (engine → development edge, definitions, uses, importers) | AC-001 (before) |
| IMP-02 | Before-state: `pnpm check:module-cycles --ticket` at the base (devkit 12/29/2; totals 94/229/263) | AC-002 baseline |
| IMP-03 | Before-state: devkit `test` script at the base | AC-003 baseline |
| IMP-04 | New tests (commit 1) against the module at its old path, 4 new cases | AC-003 base parity |
| IMP-05 | After: inventory, the moved lines compared verbatim with the base's lines 1–27 (`sed -n 1,27p` of the base blob against the new file, `cmp`), the new module has no import, each name defined once | AC-001 |
| IMP-06 | After: new cases alone, then the devkit `test` script | AC-003 |
| IMP-07 | After: `pnpm check:module-cycles --ticket`: `development ↔ engine` removed at D1–D3, 0 new, 12/28/1, totals 93/228/262 | AC-002, compare with `evidence/SD-01` |
| IMP-08 | Mutations of the moved text and of the new tests' subject: (1) drop `clearTimeout`, (2) wrap the other error, (3) wrong default, (4) rename `name` | the new cases can fail |
| IMP-09 | Devkit build; `pnpm -C autobyteus-web typecheck` and `pnpm -C autobyteus-server-ts typecheck` | AC-004 |
| IMP-10 | `application-sdk:verify`, `check:test-catalog`, licensing, hygiene | repo gates |
| IMP-11 | Scope oracle (exactly the planned paths, verbatim move, `package.json` untouched), secret gate | Scope, safety |

Not planned: a fresh-clone start (DESIGN.md rule 12 is not triggered: no tsconfig, script, codegen or cross-package import change; the reviewer's instruction), `release:test`, `application-sdk:verify-packed` (needs the registry), `test:engine-config` (needs the built server; not changed), server, core and web tests (no change), server E2E, any publish, version or tag.

## 8. Execution notes (added after the checks ran; the decisions above were made before)

- **Check IDs differ from §7's plan:** the plan's IMP-08 (mutations) ran as IMP-08, its IMP-09 as IMP-09a (devkit build), IMP-09b and IMP-09c (web, server typecheck), its IMP-10 as IMP-10a–d and its IMP-11 as IMP-11a (scope oracle) and IMP-11b (secret gate). IMP-03 to IMP-07 were split into the lettered rows the handoff lists. The handoff's Checks Run table is the authority.
- **Base parity (AC-003) used two commits, as planned:** `bf1eb1a396` adds the four cases against the module at its old path (`../dist/development/development-process-lifetime.js`) and passes (IMP-04, 4 of 4); `36959d699f` moves the module and repoints that one import to `../dist/engine/close-within-timeout.js`; the same four cases pass again (IMP-06b). The file's only change between the two runs is that import.
- **Six mutations, not four:** IMP-08 mutated the moved text six ways (timer never cleared, other error wrapped, default budget 10 000 ms, error name not set, message wording changed, plain `Error` instead of the typed error). Each was killed by its named case(s) and reverted; the tree stayed clean.
- **Setup slips, both mine, no product effect:** (1) IMP-09b/c first ran without the Prisma engines staged in the scratch HOME (`prisma generate` tried `binaries.prisma.sh` and failed offline); I staged them as in the earlier rounds and reran. The first attempts' logs are kept as `IMP-09b-…-attempt1-no-prisma-engines.log` and `IMP-09c-…-attempt1-no-prisma-engines.log`. (2) IMP-07's first run exited 2 because the devkit tests had left `autobyteus-application-devkit/.tmp-tests/` untracked (log kept as `IMP-07a-cycles-refused-by-tmp-tests.log`): I removed the folder and reran (IMP-07 exit 0). That behavior is pre-existing and already recorded in earlier tickets; it is `follow-ups.md` FU-001 (not urgent).
- **Not run, as planned:** fresh-clone start (rule 12 not triggered), `release:test`, `application-sdk:verify-packed` (needs the npm registry), `test:engine-config` (needs the built server; not changed), server, core and web tests, server E2E, any publish, version or tag.
