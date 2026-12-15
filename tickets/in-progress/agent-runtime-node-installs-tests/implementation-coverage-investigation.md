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
