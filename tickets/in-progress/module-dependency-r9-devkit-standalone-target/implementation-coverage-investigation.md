# Implementation Coverage Investigation · autobyteus-103 (Task 98 Round 9)

Written before any check ran (TESTING.md "Choosing the path", step 3). Implementation Engineer, 2026-12-14 UTC.
Base `origin/personal` `2bd95c6998` (the designer's). Re-fetched at the start: the tip is still `2bd95c6998`. Worktree HEAD `082e25e9ee` (documents only). K = `autobyteus-application-devkit`.

## 1. What changes (compared with the base)

| Change | Kind |
| --- | --- |
| `K/src/standalone/standalone-application-target.ts`: the type import of `ApplicationDevelopmentProjectState` (line 2) is removed; `input.state` is typed with a type owned by this file that lists only `manifest: Readonly<{ id: string }>` and `outputPackageRoot: string` | Modified (type only) |
| `K/tests/application-devkit.test.mjs`: direct tests of `resolveStandaloneApplicationTarget` (AC-003 a–e) | Added test cases |
| Nothing removed or renamed; callers `commands/start.ts:34`, `commands/config.ts:100`, `development/standalone-development-session.ts:61` unchanged; no export, command, flag, message, path, `package.json` field or script changes | — |

Preserved behavior boundary: same `packageRoot`, `appDataDir` and `localApplicationId` for `start` and `dev`, same overrides and relative-path resolution, same refusal message, frozen result. The emitted JavaScript of the module must not change at all (a type import and a type annotation are erased); the check below compares the built `dist` JavaScript before and after.

## 2. Impact trace (entry → shared code → consumers → what the user sees)

| Path | Entry → … → result | Reaches the change at |
| --- | --- | --- |
| P1 `autobyteus-app start` | `runStartCommand` → `resolveApplicationDevelopmentProjectState(projectRoot)` → `resolveStandaloneApplicationTarget({ projectRoot, state, mode: 'start', packageRoot, dataDir })` → `validateApplicationPackage`, engine host | `start.ts:34` (passes the full state; assignable to the narrower type) |
| P2 `autobyteus-app config` / `config --dev` | `runConfigCommand` → state → resolver (`mode` by `--dev`) → `openConfigureEngine(installation, target)` | `config.ts:100` |
| P3 `autobyteus-app dev` | standalone development session, per rebuild: state → `resolveStandaloneApplicationTarget({ projectRoot, state, mode: 'dev' })` → `packApplicationProjectAtomically`, `startEngineHost` | `standalone-development-session.ts:61` |
| P4 structure | devkit folder pair `development ↔ standalone` at depths 1–3 | the removed type import |
| P5 build | `tsc -p tsconfig.build.json` type-checks the three callers against the narrower input, then emits `dist/standalone/standalone-application-target.js` and its `.d.ts` | the callers' assignability |

Other consumers searched (`git grep -n "resolveStandaloneApplicationTarget\|standalone-application-target\|StandaloneApplicationTarget\|ApplicationDevelopmentProjectState"` outside `tickets/`): the resolver is imported only by the three callers above; `StandaloneApplicationTarget` (the output type) is named only in the resolver's own file (the callers use the inferred type of `target`); the type `ApplicationDevelopmentProjectState` is named only in `development/application-development-project-state.ts` (its definition and the function that returns it) and in the resolver (lines 2 and 20), while `start.ts:8`, `config.ts:3`, `standalone-development-session.ts:9` and `studio-development-session.ts:2` import the function `resolveApplicationDevelopmentProjectState` that builds it. The module stays where it is (the design's DEC-002). No test, fixture, doc, template or other package names the resolver's module path. `K/package.json` `exports` is `.` only and `src/index.ts` exports neither the resolver nor development's project state, so the published surface is unchanged. `GLOSSARY.md:545` and `K/README.md:72` describe the start data dir, which does not change.

## 3. Hit classification (`git grep`, before)

| Hit | Kind | After the change |
| --- | --- | --- |
| `standalone/standalone-application-target.ts:2` `import type { ApplicationDevelopmentProjectState } from '../development/…'` | The only standalone → development import (type only) | Removed |
| `standalone/standalone-application-target.ts:20` `state: ApplicationDevelopmentProjectState;` | The input type | The file's own narrow type |
| `start.ts:34`, `config.ts:100`, `standalone-development-session.ts:61` | Callers passing the full state | Unchanged; the build shows they still type-check |

## 4. Catalog groups (TEST-CATALOG.md) and search hits

| Group | Picked? | Why |
| --- | --- | --- |
| `app-sdks` | Picked (`package:autobyteus-application-devkit`, 10 files; `package-script:…#test:engine-config`, 4 files) | The devkit is its code. Its package `test` is the primary run; `test:engine-config` is AC-003's second part (the resolver's CLI cases) |
| `others` (always) | Picked | `pnpm check:test-catalog` (no test file is added or moved), the module-cycle tool's own checks |
| Every server, web and core group, `app-runtime`, `app-config`, `app-pages`, `app-catalog`, `computers`, the sample applications under `applications/` | Not picked | None imports `@autobyteus/application-devkit` or reads the resolver; the devkit starts the server's engine only as an outside process in its own tests |

The exact file lists come from `pnpm test-catalog:files app-sdks`; the devkit's `test` script lists the ten files it runs, `tests/application-devkit.test.mjs` among them.

## 5. Candidate tests and decisions

| Test (file → case) | What it drives and asserts | Decision | Reason |
| --- | --- | --- | --- |
| `K/tests/application-config-command.test.mjs` (under `test:engine-config`; :144 start default data dir, :148 and :268 `--package-root`, :188 the `--dev` refusal, :258 dev's package, :290 `--data-dir`) | `autobyteus-app config` through the built CLI against the built server | **Keep**; run as AC-003's second part if it can run in the isolated namespace, else record why not | The only existing coverage of the resolver (E6); it is not in the `test` script |
| `K/tests/application-devkit.test.mjs` and the nine other files of the `test` script | The CLI, pack, validate, watcher, Studio client, config load, starter | **Keep** (run as the script) | The script is the gate (AC-003); a build error from a caller's assignability fails every one of them |
| `K/tests/autobyteus-engine.test.mjs`, `autobyteus-cli-engine.test.mjs` | Engine start/stop and `dev`/`start` with explicit `--package-root`/`--data-dir` | **Keep** | They reach the resolver with overrides through `start` and `dev` (E6) |
| `K/tests/application-devkit.test.mjs` → **new** resolver cases (AC-003 a–e) | Plain-object state `{ manifest: { id }, outputPackageRoot }` into the built resolver: (a) `start` defaults, (b) `start` overrides made absolute (a relative one against the working directory), (c) `dev` paths and id, (d) `dev` with `packageRoot` only and with `dataDir` only refuse with the exact message, (e) both results frozen | **Add** | E6: start's default `packageRoot`, dev's data dir, `dev` with `dataDir` only, `localApplicationId` in both modes, relative overrides and the frozen result are not pinned directly, and none of it is in the `test` script. Passing a plain object also shows the narrowed input |
| Tests that name the resolver's module path | none exist | — | — |

No test is removed or replaced.

## 6. Gaps and findings from the map

1. **The resolver has no direct test in the `test` script** (E6). The new cases fix that. The module does not move this round (only its type changes), so "run against the base's module" is the same import path twice: commit 1 adds the cases and they pass against the unchanged module; commit 2 changes the type and they pass again. A mutation run (kept out of the product diff, reverted) shows each case can fail.
2. **Type-only means the JavaScript must not change.** `tsc` emits `dist/**/*.js`; I build the base and the changed tree and compare the hashes of every emitted `.js` file (expected identical), and show the module's `.d.ts` differs only in the input type. That proves "no behavior change" more directly than any test.
3. **Callers are not edited, so the build is the proof of assignability** (AC-001): `tsc` fails if `ApplicationDevelopmentProjectState` is no longer assignable to the narrow input. A deliberate probe (a throwaway edit renaming a field in the narrow type, reverted) confirms the build would notice a drift; it stays out of the product diff.
4. **`.tmp-tests/` (autobyteus-49, FU-001 of Round 8 / earlier tickets):** the devkit tests leave `autobyteus-application-devkit/.tmp-tests/` untracked, and `check:module-cycles --ticket` then exits 2. The cycle check runs before any devkit test, and I remove the folder after every test run.
5. **`test:engine-config` builds the server (`pnpm -C ../autobyteus-server-ts build`), then the devkit, then starts a real built engine** from this worktree against its own temporary data dir under `.tmp-tests/`. In the loopback-only namespace with a scratch HOME it cannot reach the user's node or its port 8001. I try to run it at the base and after; if something outside the code stops it (a network need, a missing tool), the reason is recorded rather than guessed. The server's build products (`autobyteus-server-ts/dist` and the like) are untracked and never committed.
6. Server and web typechecks run although neither changes: TESTING.md:206, "Both typechecks, whatever the change touches". Baselines: web 85 test-file errors in 35 files, server 848 in 275, production 0 in both.
7. `pnpm application-sdk:verify-packed` needs the npm registry and cannot run in the loopback-only namespace; the change adds no file and edits no manifest, so the packed layout is the same. `pnpm application-sdk:verify` (static) runs.
8. No gated live-provider test reads this code. Nothing needs the test vault.

## 7. Planned checks (private loopback-only namespace, scratch HOME with the Prisma engines staged)

| Planned ID | What | Proves |
| --- | --- | --- |
| IMP-01 | Before-state `git grep` inventory (standalone → development edge, the resolver's users, the type's users) | AC-001 (before) |
| IMP-02 | Before-state `pnpm check:module-cycles --ticket` (before any devkit test): devkit 12/28/1, totals 93/228/262 | AC-002 baseline |
| IMP-03 | Before-state: devkit build, then a hash manifest of every emitted `dist/**/*.js` and the module's `.d.ts`; devkit `test` script; `test:engine-config` | AC-003 baseline, the emit baseline |
| IMP-04 | New cases (commit 1) against the unchanged module | AC-003 base parity |
| IMP-05 | After: inventory, the source diff (one import removed, the type narrowed, nothing else), emitted-JavaScript comparison, `.d.ts` diff | AC-001, the type-only claim |
| IMP-06 | After: the new cases alone, devkit `test`, `test:engine-config` | AC-003 |
| IMP-07 | After: `pnpm check:module-cycles --ticket` before the tests: 12/27/0, totals 92/227/261, `development ↔ standalone` gone at D1–D3, 0 new, equal to `evidence/SD-01` | AC-002 |
| IMP-08 | Mutations of the resolver (start default data dir, start default package root, dev data dir, the refusal's `dataDir` half, the refusal message, the freeze per mode, the `path.resolve` of an override, the id) each killed by its named case; plus the drift probe of the narrow type | the new cases can fail; the build notices drift |
| IMP-09 | Devkit build, `pnpm -C autobyteus-web typecheck`, `pnpm -C autobyteus-server-ts typecheck` | AC-004 |
| IMP-10 | `application-sdk:verify`, `check:test-catalog`, licensing, hygiene | repo gates |
| IMP-11 | Scope oracle (exactly the two planned paths; `src` diff only the one file; `package.json` untouched), secret gate | Scope, safety |

Not planned: a fresh-clone start (DESIGN.md rule 12 is not triggered: no tsconfig, script, codegen or cross-package import change; the reviewer's instruction), `release:test`, `application-sdk:verify-packed` (needs the registry), the devkit's engine commands against an extracted released AutoByteus (TESTING.md Rule 13), server, core and web tests, server E2E, any publish, version or tag.

## 8. Execution notes (added after the checks ran; the decisions above were made before)

- **Check IDs differ slightly from §7's plan:** the plan's IMP-03 ran as IMP-03a (build and emit hash at the base), IMP-03b (devkit `test`) and IMP-03c (`test:engine-config`); IMP-05 as IMP-05a (inventory), IMP-05b (build), IMP-05c (emit hash) and IMP-05d (emit comparison); IMP-06 as IMP-06a (new cases), IMP-06b (devkit `test`) and IMP-06c (`test:engine-config`); the plan's IMP-09 to IMP-11 as IMP-09a–c, IMP-10a–d and IMP-11a–b. The handoff's Checks Run table is the authority.
- **Base parity (AC-003):** the module does not move this round, so the same import path serves both runs. Commit `6d6ad36c94` adds the five cases and they pass against the unchanged module (IMP-04, 5 of 5); commit `094187f893` changes the input type and they pass again (IMP-06a, 5 of 5, and inside IMP-06b).
- **`test:engine-config` ran** in the loopback-only namespace at the base and after: 33 of 33 both times (≈ 4.4 min each, including the server build). So AC-003's second part is shown, not excused.
- **`.tmp-tests/` (autobyteus-49):** the cycle checks ran before any devkit test, and I removed `autobyteus-application-devkit/.tmp-tests/` after every devkit test run, so the check was never refused. Nothing new for `follow-ups.md`: the behavior is already a recorded follow-up.
- **Emit proof (gap 2):** the built `dist` before and after has 100 files (50 `.js`, 50 `.d.ts`); every hash is identical except the resolver's own `.d.ts` (IMP-05d).
- **Mutations (gap 1, 3):** eleven mutations of the resolver, each killed by its named case, and two drifts of the narrow type (a renamed field, a changed id type) each break the devkit build in `start.ts`, `config.ts` and `standalone-development-session.ts` (IMP-08).
- **Setup:** the Prisma engines were staged in the scratch HOME before the typechecks (the earlier round's slip), so both typechecks passed on the first run.
- **Not run, as planned:** fresh-clone start (rule 12 not triggered), `release:test`, `application-sdk:verify-packed` (needs the npm registry), the devkit's engine commands against an extracted released AutoByteus, server, core and web tests, server E2E, any publish, version or tag.
