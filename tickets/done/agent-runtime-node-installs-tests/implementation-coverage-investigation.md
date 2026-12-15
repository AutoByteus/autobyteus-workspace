# Implementation Coverage Investigation · autobyteus-108 (Task 98 Round 13)

Written before any check ran (TESTING.md "Choosing the path", step 3). Implementation Engineer, 2026-12-15 UTC.
Base `origin/personal` `e6a31694c9` (the designer's). Re-fetched at the start: the tip is still `e6a31694c9`. Worktree HEAD `d4024fdc7e` (documents only). S = `autobyteus-server-ts`; F = `S/tests/unit/runtime-management/agent-runtime-installs`.

## 1. What changes (compared with the base)

| Change | Kind |
| --- | --- |
| `F/node-installs-fixtures.ts`, in `harness()`: an empty test-owned folder `systemBin = path.join(root, "system-bin")` (created next to `imageBin`, with a doc comment saying it stands in for the machine's `/usr/bin` and `/bin`), and `startPath: [imageBin, systemBin].join(path.delimiter)` instead of `[imageBin, "/usr/bin", "/bin"]` | Modified (test support) |
| Nothing else: no test case, no src file, no `package.json`, docs, `TEST-CATALOG.md` or rule file | — |

Preserved behavior boundary: every case's intent and assertions unchanged; `AgentRuntimeNodeInstalls` and `findCommandOnPath` (src) untouched; the fixtures' other user `node-installs-files.test.ts` (imports only `fakeNodeTarball` and `script`) unchanged in result.

## 2. Impact trace (test → harness → store → lookup)

| Path | Entry → … → result | Reaches the change at |
| --- | --- | --- |
| P1 the harness opens the store | `harness()` → `new AgentRuntimeNodeInstalls({ startPath, … })` → `open()` (`agent-runtime-node-installs.ts:96`) → `findCommandOnPath(command, startPath, binDir)` for each catalog command (`codex`, `claude`, `agy`, `grok`, `dsh`) → the first executable regular file on a folder of `startPath` becomes an image copy | `node-installs-fixtures.ts:78` (the `startPath`) |
| P2 the cases read the state | `harness().state()` reads `<root>/data/agent-runtimes/state.json`; the cases assert the exact state and the shims' versions | the image copies the store found: today `codex 0.177.3` and `grok 1.0.106` that no case created (E1, E2) |
| P3 the real lookup's own tests | `node-installs-files.test.ts` "finds an image copy on the start PATH, never the store's own bin": `findCommandOnPath` over several folders, the store's `bin` excluded, relative folders and non-executable files skipped; the gated container e2e `tests/e2e/runtime/runtime-management/agent-runtime-node-installs-container.e2e.test.ts` (`RUN_NODE_INSTALLS_CONTAINER_E2E=1`); `agent-runtime-node-policy.test.ts:51–55` (production PATH order, `/usr/bin`/`/bin` are values it compares, not folders searched) | untouched |
| P4 production | `prepare-agent-runtime-node-installs.ts:18–32` sets `startPath` from `process.env.PATH` | untouched |

Other consumers searched (`git grep`, before any edit): importers of `node-installs-fixtures.js`: `agent-runtime-node-installs.test.ts:8` (`harness`, `versionProgram`) and `node-installs-files.test.ts:16` (`fakeNodeTarball`, `script`); `startPath` in S src: `agent-runtime-node-installs.ts:32,96` and `prepare-agent-runtime-node-installs.ts:18–32`; in S tests the only code that sets it is the harness (`node-installs-fixtures.ts:78`); `tests/unit/runtime-management/agent-runtimes/fake-node-installer.ts` mentions node installs but no `startPath`. This machine: `/bin` is a symlink to `usr/bin` (`lrwxrwxrwx … /bin -> usr/bin`), and `/usr/bin` holds `codex`, `claude` and `grok` (symlinks into `/usr/lib/node_modules/…`); `dsh` and `agy` are absent.

## 3. Hit classification (`git grep`, before)

| Hit | Kind | After the change |
| --- | --- | --- |
| `F/node-installs-fixtures.ts:78` `startPath: [imageBin, "/usr/bin", "/bin"]` | The one place the machine's folders enter the tests (AC-001 target) | `[imageBin, systemBin]`, both under the test's temporary root |
| `F/agent-runtime-node-policy.test.ts:10,51,55` `process.env.PATH` and the strings `/usr/bin`, `/bin` | Values compared in the production PATH-order test; nothing is searched | Unchanged (Out of Scope) |
| `F/node-installs-files.test.ts:~85–96` `findCommandOnPath(...)` | The real lookup's own test (UC-003) | Unchanged |
| `S/src/runtime-management/agent-runtime-installs/*.ts` `startPath` | Production | Unchanged |

## 4. Catalog groups (TEST-CATALOG.md) and search hits

| Group | Picked? | Why |
| --- | --- | --- |
| `runtime-management` (server `tests/unit/runtime-management/`, with the gated e2e under `tests/e2e/runtime/runtime-management/`) | Picked: the three files of F | The file's own group; the fixtures' two users and the policy test |
| The whole server unit suite (`pnpm -C autobyteus-server-ts test:unit`) | Picked (AC-004: "results equal the base's apart from the 14 fixed cases, other known reds recorded by name") | Run twice in the same isolated environment: at the base code and after the change; compared by case. Round 12's base run is the reference list of known reds (21 cases in 7 files after the NAS-08 fix, 14 of them these) |
| `others` (always) | Picked | `pnpm check:test-catalog` (no test file added or moved), licensing and hygiene gates, the module-cycle tool (tests are outside its `src` scope: expected unchanged) |
| `ts-*`, web, devkit, other server groups | Not picked | The change is one test-support file; nothing else imports it |

## 5. Candidate tests and decisions

| Test (file → case) | What it drives and asserts | Decision | Reason |
| --- | --- | --- | --- |
| `agent-runtime-node-installs.test.ts` → all 26 cases (start, update, use previous, install a missing runtime, …) | the store over the harness | **Keep** unchanged; 14 fail at the base here, expected 26/26 after | They are the tests being fixed; their assertions need exactly the copies the case created |
| `node-installs-files.test.ts` → 12 cases incl. `findCommandOnPath` | files, shims, the real lookup | **Keep**; run unchanged (12/12 at the base and after) | UC-003, DEC-003: the multi-folder lookup is pinned here |
| `agent-runtime-node-policy.test.ts` → 3 cases | production PATH order | **Keep**; run unchanged | Out of scope |
| gated `agent-runtime-node-installs-container.e2e.test.ts` | a real image node with its real image copies | **Not run** | Gated, needs a built image node; API/E2E's |
| new case for the real lookup | — | **Not added** | DEC-003: `findCommandOnPath`'s own tests cover it; a scratch mutation of `findCommandOnPath` (only the first folder looked at) must fail `node-installs-files.test.ts` (IMP-06, evidence for AC-003) |

No test is removed or replaced. The change is one stand-in folder in the harness.

## 6. Gaps and findings from the map

1. **The cause is the harness's PATH, not the cases.** The same 26 cases pass on a machine whose `/usr/bin` has no agent runtime (the designer's SD-01 shows 26/26 with the stand-in). Both methods for AC-002 are possible without touching the machine: (a) a probe that records the `startPath` every `AgentRuntimeNodeInstalls` receives while the file runs and shows every folder is under the test's temporary root (`/tmp/node-installs-*`), and none is `/usr/bin` or `/bin`; (b) the strong one: run the file in a private mount namespace in which `/usr/bin` (so also `/bin`) has no `codex`, `claude`, `agy`, `grok`, `dsh`, for the base's file and the changed one (both should pass 26/26: the base's file passes on a runtime-less machine, and the change is equivalent to that machine). I do not move, rename or remove the machine's runtimes.
2. **Mutations for AC-001:** (M1) the base's PATH `[imageBin, "/usr/bin", "/bin"]` → the same 14 cases fail again; (M2) `[imageBin, "/usr/bin"]` and (M3) `[imageBin, "/bin"]` → same (the two folders are the same directory here, `/bin -> usr/bin`); (M4) `[imageBin]` alone → 26/26 (control: the empty second folder is only the PATH's multi-folder shape, DEC-002).
3. **The unit suite is not green on the base here** (Round 12: 21 known-red cases in 7 files plus a flaky ETag family). The comparison reads the console logs' `FAIL` lines by case, as in Round 12. It takes ≈ 19 minutes per run in the isolated container; I run it in the background and do not touch the test tree while it runs (mutations and probes run before the second run).
4. Typechecks: TESTING.md:206 "Both typechecks, whatever the change touches". Baselines (after Round 11/12): server 848 test-file errors in 275 files, web 85 in 35, production 0 in both.
5. No gated live-provider or real-network test reads this code. Nothing needs the test vault. Nothing runs against a user node (8000/8001) or real data: every run is in a private loopback-only namespace with synthetic data.

## 7. Planned checks (private loopback-only namespace, scratch HOME, `env -i`)

| Planned ID | What | Proves |
| --- | --- | --- |
| IMP-01 | Machine and code inventory: the runtimes in `/usr/bin` and `/bin`, `/bin -> usr/bin`, the catalog commands, the users of the fixtures and `startPath` | UC-001 trigger, E1–E3 |
| IMP-02 | `pnpm check:module-cycles --ticket` at the base | AC-004 baseline |
| IMP-03 | Server typecheck at the base (it also runs `prepare:source`); then F's three files at the base: the target file 14 failed / 12 passed (26), `node-installs-files` 12/12, policy 3/3 | AC-001 base; AC-003 base |
| IMP-04 | `pnpm test:unit` at the base (console log; excerpt kept) | AC-004 baseline |
| IMP-05 | Commit the change; the target file in this container: 26/26; `node-installs-files` 12/12; policy 3/3 | AC-001, AC-003 |
| IMP-06 | Mutations M1–M4 of the harness PATH (against the target file), and a scratch mutation of `findCommandOnPath` in src (first folder only) against `node-installs-files.test.ts`, each restored with `git checkout --` | AC-001, AC-003 (the real lookup stays tested) |
| IMP-07 | Probe: the harness `startPath` of every call, all under the test's temporary root | AC-002 (method a) |
| IMP-08 | Runtime-less `/usr/bin` view (private mount namespace): the base's file and the changed file, both 26/26 | AC-002 (method b) |
| IMP-09 | The two other files unchanged (`git diff`) and passing | AC-003 |
| IMP-10 | `tests/unit/runtime-management/` whole folder after | AC-004 |
| IMP-11 | `pnpm test:unit` after; compared by case with IMP-04 | AC-004 |
| IMP-12 | `pnpm check:module-cycles --ticket` after: counts identical | AC-004 |
| IMP-13 | Server and web typechecks after | TESTING.md:206 |
| IMP-14 | `pnpm check:test-catalog`, licensing, artifact hygiene | gates |
| IMP-15 | Scope oracle: the diff against the base is the one fixtures file with exactly the expected added/removed lines; no src, case, docs, manifest or rule-file change | AC-004 |
| IMP-16 | Secret gate `bash scripts/check_secrets.sh <base>..HEAD` | hygiene |

Not planned and not run: the gated container e2e (API/E2E's), `check:module-cycles --strict` on the integrated merge (delivery's), web tests, release, publish, version or tag.

## 8. Execution notes (added after the checks; the sections above were written before any check)

1. **Reproduced on the base, fixed by the empty test-owned folder.** The machine holds `codex`, `claude` and `grok` in `/usr/bin` (and, as `/bin -> usr/bin`, in `/bin`). The three files at the base: `Test Files  1 failed | 2 passed (3)`, `Tests  14 failed | 37 passed (51)` (the target file 14 failed, 12 passed; the failures show the store's state holding `codex` and `grok` that no case created). After the change: `Tests  51 passed (51)`, and the target file alone `Tests  26 passed (26)` (`IMP-03b`, `IMP-05`).
2. **Mutations (`IMP-06`).** Putting the base's PATH back (`[imageBin, "/usr/bin", "/bin"]`, M1) fails exactly 14 cases again; `[imageBin, "/usr/bin"]` (M2) and `[imageBin, "/bin"]` (M3) fail the same 14 (the two folders are one directory here); `[imageBin]` alone (M4) passes 26 of 26: the empty second folder only keeps the PATH's multi-folder shape (DEC-002). A scratch mutation of the real lookup in src (`findCommandOnPath` reads only the first PATH folder, M5) fails `node-installs-files.test.ts` "finds an image copy on the start PATH, never the store's own bin" (11 of 12 pass): the lookup stays tested by its own case (AC-003, DEC-003). Every mutated file was restored with `git checkout --` (tree clean).
3. **AC-002 by both methods.** (a) The probe (`IMP-07`) recorded the `startPath` of all 35 `AgentRuntimeNodeInstalls` the target file builds, over 28 temporary roots: every folder is `<root>/image-bin` or `<root>/system-bin`, 0 folders outside the call's own temporary root, none is `/usr/bin` or `/bin`; the positive control with the base's PATH recorded 70 such folders. (b) The strong method (`IMP-08`): a private mount namespace replaces `/usr/bin` (so also `/bin`) with a view of 1171 of its 1174 entries (no `codex`, `claude`, `agy`, `grok`, `dsh`); the machine's own folders are untouched (listed before and after). There the changed file passes 26 of 26 and so does the base's PATH (M1): the base's file is fine on a machine without the runtimes, and the change reproduces that machine.
4. **The unit suite before and after, by case (`IMP-11`).** Before (code = base) `Test Files  8 failed | 1246 passed | 5 skipped (1259)`, `Tests  22 failed | 10833 passed | 15 skipped (10870)`; after `6 failed | 1248 passed`, `10 failed | 10845 passed`. All 14 of the target file's base failures are fixed. The base run also had `application-framework-boundaries` "keeps the complete current TS/JS/Vue tree…" red with `Test timed out in 5000ms` (a load flake: 1.7 s alone, three of three runs pass, `IMP-04b`; passed in the after run; FU-001). In both runs the known reds of Round 12 remain by name: `web-generated-graphql-current` (corepack cannot download pnpm 10.28.1 offline), `unreadable-package-root` (2), `update-notifications-schema`, `computer-folder-refusals`, `app-config` and one `user-file-routes` case. Three `user-file-routes` ETag cases (F9, F13, F15) failed after and not before: the file's known flake (autobyteus-55 FU-009; 3 to 5 cases per run, a different set each time, `evidence` of Round 12 `IMP-11b`); nothing in this change touches that file.
5. **Both console logs are 1.6 MB each:** the ticket keeps an excerpt of each (the failing cases, failing files, the summary) and the compare log; the full logs stay in my scratch folder, which I remove at the end. The runs' vitest `--outputFile.json` option has no effect through `pnpm test:unit --` (Round 12's finding), so the comparison reads the console logs, with the identical command on both sides.
6. **Setup slips, kept honest.** The first run of `IMP-03b` gave `No test files found` (I passed the package prefix to vitest, which runs inside the package): rerun with package-relative paths; that log was replaced. The comparison script and the helper scripts were checked before use.
7. **No deviation from the design.** The change is the designed one: `systemBin` created next to `imageBin` with the design's doc comment, and the one `startPath` line. No src change, no case change.
