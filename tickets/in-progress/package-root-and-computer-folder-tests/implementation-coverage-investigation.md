# Implementation Coverage Investigation · autobyteus-109 (Task 98 Round 14)

Written before any check ran (TESTING.md "Choosing the path", step 3). Implementation Engineer, 2026-12-15 UTC.
Base `origin/personal` `6e92767800` (the designer's). Re-fetched at the start: the tip is still `6e92767800`. Worktree HEAD `02cb4b31ae` (documents only). S = `autobyteus-server-ts`; U = `S/tests/unit/agent-package-definitions/unreadable-package-root.test.ts`; R = `S/tests/unit/computers/computer-folder-refusals.test.ts`.
Classification carried from the design: `task_size` Small, `architectural_risk` Low (DEC-004: also goes to the independent Code Reviewer).

## 1. What changes (compared with the base)

| Change | Kind |
| --- | --- |
| U: a module-level probe "does this process read a folder with no permissions?" (a temporary folder, `chmod 0o000`, `readdirSync`; restored and removed). Only where it does (root), the file's existing `chmod(mode)` helper, which keeps calling the real `fs.chmod`, also calls `denyReads(folder)` for `0o000`: spies on the shared `fs.promises` object make `readdir`, `opendir`, `readFile`, `open` of the folder or anything below, and `stat`, `lstat`, `access`, `realpath` of anything below it, fail with `EACCES`. Any other mode restores the spies; `afterEach` restores them as well. A doc comment says the stand-in works through `fs.promises` | Modified (test) |
| R: a `vi.hoisted` holder and `vi.mock("node:fs/promises", …)` that returns the real module with `realpath` and `stat` wrapped (on the named exports and on `default`): where `existsSync("/System")` is false and the path is `/System` or below, `stat` reads a test-owned stand-in folder and `realpath` answers the given path after checking the stand-in exists; everything else is the real function. The stand-in folder is made in `beforeEach` as `path.join(root, "system-stand-in")`, a sibling of `home`, `vault` and `appData`, never an ancestor of them (mapping to `root` itself would read as `containsHome`) | Modified (test) |
| Optional helper under `S/tests/helpers/` | Only if a stand-in does not fit its file (not expected) |
| Nothing else: no src file, no `package.json`, docs, `TEST-CATALOG.md` or rule file; no existing `expect` changes | — |

Preserved behavior boundary: every case's intent and assertions unchanged; `computer-folder-refusals.ts` and the package-definition readers (src) untouched; where the machine has the fact (an unprivileged user's permission denial; macOS's real `/System`; `/dev` everywhere) the real thing decides.

## 2. Impact trace (test → code under test → the stand-in)

| Path | Entry → … → result | Reaches the change at |
| --- | --- | --- |
| P1 unreadable root, case 1 "does not block population" | `createDiskDefinitionServices` (real file providers + real `agent-package-definitions` + admission) over a data folder and one external root; `chmod(0o000)` of `external/agents`; the services read the root through `definition-files.ts` (`fs.readdir`, `fs.readFile`), `definition-avatar-file.ts` (`fs.readdir`, `fs.lstat`, `handle.readFile`), `agent-package-layout.ts` and `agent-package-folder-watcher.ts` (`fsPromises.readdir`/`stat`), `agent-package-definition-reloader.ts` (`fs.stat`) — all through `node:fs/promises`' shared `promises` object | U `chmod(0o000)` → `denyReads`; as root the real chmod does not stop the reads, so `ext` is listed and `["alpha","ext"]` ≠ `["alpha"]` (E1) |
| P2 unreadable root, case 2 "keeps the last loaded version… then recovers" | the same, then `markPackageFolderChanged`, `chmod(0o755)`, reload | U `chmod(0o755)` → restore the spies; the load issue must clear |
| P3 refusals, `/System` case (the case at R:66–74) | `checkShareable("/System", places{platform:"darwin"})` → `realpath` then `stat(real).isDirectory()` (a failure is `notAFolder`) → … → `NEVER_LISTED.darwin` `within(real, "/System")` → `system` | R's mocked `realpath`/`stat`; on Linux there is no `/System`, so the base answers `notAFolder` (E3) |
| P4 refusals, the other 6 cases (home, credentials, appData, `/dev`, relative path, …) | the real functions | The mock passes every other path through to the real functions; `/dev` stays real (it exists everywhere) |
| P5 production | `computer-folder-refusals.ts` imports `{ readdir, realpath, stat }` by name from `node:fs/promises` (so R needs a module mock, not a spy); the package-definition readers use `node:fs/promises` default | untouched |

Not wired (stated in U's comment): the folder watcher's `node:fs` watch functions and the skill catalog's sync organisation index read through `node:fs`, not `fs.promises`. The helper does not stand in for them and U's two cases do not depend on them (the reviewer checked this).

## 3. Hit classification (`git grep`, before any edit)

| Hit | Kind | After the change |
| --- | --- | --- |
| `U:54,62` `await chmod(0o000)` and `chmod(0o755)` (the helper at U:29 calls `fs.chmod`) | The two places the mode changes | `chmod` also (de)activates the stand-in |
| `R:68` `expect(await reasonOf("/System")).toBe("system")` | The one base-red assertion | Unchanged; the mock makes it hold on Linux |
| `S/tests/e2e/computers/computer-engine-shared-kept-live.e2e.test.ts:308,314` `/System/Volumes/Data…`, `/System/Library` | A gated e2e of the same refusals | Unchanged (API/E2E's; macOS-only facts) |
| `S/tests/unit/agent-package-definitions/agent-package-folder-watcher.test.ts:304` and `S/tests/integration/agent-package-definitions/package-auto-refresh.integration.test.ts:355` use `it.skipIf(RUNS_AS_ROOT)` for their own `chmod 0o000` cases | Other root-aware tests with the skip convention | Unchanged (Out of Scope; the design chose a stand-in for U so the two cases run as root too) |
| Other `chmod(…, 0o000)` users (`node-file-reader.test.ts:64`, `project-task-local-context-files.test.ts:155`, `agent-run-empty-never-started-removal.test.ts:148`, app-data-migrations tests, e2e files) | Other tests, not in this ticket | Unchanged |
| `S/src/computers/computer-folder-refusals.ts` imports: `computer-inputs.ts:1`, `shared-folders.ts:8`; tests: R only | Production users | Unchanged |

## 4. Catalog groups (TEST-CATALOG.md) and search hits

| Group | Picked? | Why |
| --- | --- | --- |
| `agent-package-definitions` (server `tests/unit/agent-package-definitions/`) | Picked: the whole folder | U's group; the watcher and reloader tests next to it |
| `computers` (server `tests/unit/computers/`) | Picked: the whole folder | R's group |
| The whole server unit suite (`pnpm -C autobyteus-server-ts test:unit`) | Picked (AC-004: "equals the base apart from the 3 fixed cases, other known reds by name") | Run twice in the same isolated environment (base code and after the change), compared by case. After Round 13 the base has 7 known red cases in 6 files plus a flaky ETag family; three of them (U ×2, R ×1) are this ticket's |
| `others` (always) | Picked | `pnpm check:test-catalog` (no test file added or moved), licensing and hygiene gates, the module-cycle tool (tests are outside its `src` scope: expected unchanged) |
| `ts-*`, web, devkit, other server groups | Not picked | The change is two test files; nothing else imports them |

## 5. Candidate tests and decisions

| Test (file → case) | What it drives and asserts | Decision | Reason |
| --- | --- | --- | --- |
| U → "does not block population: other packages, admission and Teams stay available" | the unreadable folder's package is skipped; `["alpha"]`, admission scan resolves, Team `crew` available | **Keep** unchanged; 2 fail at the base here (root), expected 2/2 after | They are the tests being fixed |
| U → "keeps the folder's definitions at their last loaded version with an issue naming it, then recovers" | `DEFINITION_SOURCE_UNAVAILABLE` issue, then recovery after `chmod(0o755)` | **Keep** unchanged | Same; its recovery step proves the restore path |
| R → "refuses the operating system's folders and, on macOS, hidden top-level folders; a missing path or a file is not a folder" (R:66) | `/dev` and `/System` → `system`, file/missing/relative/42 → `notAFolder` | **Keep** unchanged; fails at the base here, expected 7/7 after | The test being fixed |
| R → the other 6 cases (accepts a folder in the home; refuses the home and credentials; refuses a credential copy; gives each refusal a sentence; `isWithin`; `canBeWritable`) | the real functions | **Keep** unchanged; 6 pass at the base | Preserved behavior |
| `agent-package-folder-watcher.test.ts`, `package-auto-refresh.integration.test.ts` unreadable cases | skipped as root (their own convention) | **Keep** unchanged | Out of scope |
| new cases for the stand-ins | — | **Not added** | The stand-ins are proven by mutations and probes recorded as evidence (IMP-06, IMP-07), as in Rounds 12–13; no new `expect` and no test count change |

No test is removed or replaced.

## 6. Gaps and findings from the map

1. **Two causes, both in the machine, not the code:** root reads a `0o000` folder (E1), and a Linux machine has no `/System` (E3). Both are stood in by test-owned fakes; where the machine has the fact (an unprivileged user; macOS) the stand-ins are inactive and the real thing decides (UC-003, REQ-003).
2. **Mutations (AC-001, AC-003):** (M1) U's `denyReads` call removed (the stand-in off) → both cases fail again here; (M2) U's restore removed (the `0o755` step does not restore the spies) → case 2 fails at "then recovers" (the stand-in follows the mode); (M3) R's mapping removed → the `/System` case fails again with `notAFolder`; (M4) R's mapping made unconditional (ignoring the `existsSync("/System")` gate) with a test-owned `/System` present → still the stand-in answers, so the gate is what keeps the real `/System` deciding: shown by the probe in 6.3.
3. **"Inactive where the machine has the fact" (AC-002, AC-003):** (a) U as a non-root uid (`setpriv`/`su` in the private namespace, if that uid can read the worktree and write the scratch temp folders; if no non-root run is possible here I ask `/solution_designer` for an evidence decision and do not skip), with the probe's answer ("permissions work") and the spy state recorded; (b) R in a private mount namespace where `/System` is a test-owned folder (the same technique as Round 12's `hide-marker.sh`: a private tmpfs root with the machine's top-level folders bound in plus an extra `/System`; nothing on the machine changes), with a recording probe that shows the mapped path was never used and the real `/System` answered; positive control: the same probe in a namespace without `/System` shows the mapping used.
4. **The unit suite is not green on the base here** (7 known-red cases in 6 files plus a flaky ETag family; Round 13's list). The comparison reads the console logs' `FAIL` lines by case, as in Rounds 12–13. It takes ≈ 19 minutes per run in the isolated container; I run it in the background and do not touch the test tree while it runs (mutations and probes run before the second run).
5. Typechecks: TESTING.md:206 "Both typechecks, whatever the change touches". Baselines (after Round 13): server 848 test-file errors in 275 files, web 85 in 35, production 0 in both. The new test code must not add errors (it uses `vi.hoisted`/`vi.mock`/`vi.spyOn`, typed).
6. No gated live-provider or real-network test reads this code. Nothing needs the test vault. Nothing runs against a user node (8000/8001) or real data: every run is in a private loopback-only namespace with synthetic data. No machine file (`/.dockerenv`, `/usr/bin`, `/bin`, `/System`-like) is moved, renamed or written.

## 7. Planned checks (private loopback-only namespace, scratch HOME, `env -i`)

| Planned ID | What | Proves |
| --- | --- | --- |
| IMP-01 | Machine and code inventory: uid, no `/System`, the `fs.promises` readers of the package-definition src, the `NEVER_LISTED` darwin list, other `0o000` users, `setpriv`/`su` available | UC-001/UC-002 triggers, E1–E4 |
| IMP-02 | `pnpm check:module-cycles --ticket` at the base | AC-004 baseline |
| IMP-03 | Server typecheck at the base (it also runs `prepare:source`; `pnpm prepare:shared` first for U) | AC-004 baseline, Prisma client for vitest |
| IMP-04 | U and R at the base: U 2 failed (`["alpha","ext"]`), R 1 failed | AC-001, AC-003 base |
| IMP-05 | `pnpm test:unit` at the base (console log; excerpt kept) | AC-004 baseline |
| IMP-06 | Commit the change; U 2/2 and R 7/7 here (root, Linux); mutations M1–M3 each restored with `git checkout --` | AC-001, AC-003 |
| IMP-07 | Probes: (a) U as a non-root uid: probe "permissions work", spies inactive, 2/2 (real chmod path); (b) R with a test-owned `/System` in a private mount namespace: mapping unused, real folder decides; control without it | AC-002, AC-003 |
| IMP-08 | The pre-existing `expect`s unchanged: `git diff` of both files shows no removed or altered `expect` | AC-004 |
| IMP-09 | `tests/unit/agent-package-definitions` and `tests/unit/computers` whole folders after | AC-004 |
| IMP-10 | `pnpm test:unit` after; compared by case with IMP-05 (3 fixed expected, no new red) | AC-004 |
| IMP-11 | `pnpm check:module-cycles --ticket` after: counts identical | AC-004 |
| IMP-12 | Server and web typechecks after | TESTING.md:206 |
| IMP-13 | `pnpm check:test-catalog`, licensing, artifact hygiene | gates |
| IMP-14 | Scope oracle: the diff against the base is the two test files (+ optional helper) with the expected shape; no src, docs, manifest or rule-file change | AC-004 |
| IMP-15 | Secret gate `bash scripts/check_secrets.sh <base>..HEAD` | hygiene |

Not planned and not run: the gated e2e of the same refusals, web tests, release, publish, version or tag. Delivery re-fetches `origin/personal` before the merge (Task 109, DEC-005).
