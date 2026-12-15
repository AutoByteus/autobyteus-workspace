# API/E2E Coverage Investigation

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results, confidence scores and the broader-validation decision go in the execution coverage report (`api-e2e-execution-coverage-report.md`).

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (Approved SR-001, amended by SR-003: REQ-002 met by the base, AC-003 and DEC-003 withdrawn, AC-004 limited to one file)
- Investigation Notes: `investigation-notes.md` (E1–E5)
- Solution Revision Record: `solution-revision-record.md` (SR-001, SR-002, SR-003)
- Design Spec: `design-spec.md` (SR-003 revision: Intended Change 1 only)
- Supplemental Task Artifacts: `solution-handoff.md`, `evidence/SD-01-stand-in-feasibility.log`
- Design Review Report: `design-review-report.md` (ARCH-REV-001 Pass 10.0/10; ARCH-REV-002 Pass for the SR-003 reduction)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Implementation Handoff: `implementation-handoff.md` (+ `evidence/IMP-*`)
- Implementation Revision Record: `implementation-revision-record.md` (IR-001, IR-002)
- Code Review Report: `code-review-report.md` (CRR-001, Pass 10/10 in all 11 categories, no findings and no Lows; it arrived while I was setting up, review commit `cfc8651b40`, documents only)
- Code Review Revision Record: `code-review-revision-record.md`
- Delivery Revision Record / Relevant Delivery Revision IDs: `N/A — not applicable` (first validation round)
- API/E2E Revision Record (created after the first completed result): `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-001`
- Current Investigation Round: Round 1 of ticket `package-root-and-computer-folder-tests` (Task autobyteus-109 / Task 98 Round 14, urgent)
- Trigger: implementation handoff, direct route (Small / Low), from `/implementation_engineer` (run id `implementation_engineer_81aab3b5e4b34125bf19dda3a3414e5c`), plus the user's standing rule DEC-004 (architecture and code review, both passed)
- Prior Investigation Reviewed: `None` for this ticket. I read the implementation handoff when it arrived, but I wrote the Independent Group Pick below from the diff, `TEST-CATALOG.md` and my own searches, before I read `implementation-coverage-investigation.md`. (Rounds 10 to 13 are the model for the method; their lessons are in my semantic memory.)
- Latest Authoritative Investigation: this file
- Project testing guideline read: `TESTING.md` (rows "Server unit / integration", "Server E2E", "Using the test catalog", "Cheap gates and whole suites", "One run per case per round", "Expand only for a stated reason", Rules 2, 5, 6, 9, "Clean environment elsewhere"); `TEST-CATALOG.md` (groups `agent-packages`, `computers`, `others`); `AGENTS.md`; `DESIGN.md`; no closer `TESTING*.md` in `autobyteus-server-ts/`.
- Commit validated: `cfc8651b40fbb10fe6689d670a84398e370f0b68` (the code review's documents commit on top of `a4656d09bd`, the implementer's and architecture reviewer's documents, and the merge `837f5d521d` of `origin/personal` `21ca4244b7`). `git diff --name-only a4656d09bd cfc8651b40 -- . ':!tickets'` is empty (run at the start; my clone was started at `a4656d09bd` and is moved to `cfc8651b40`, case API-01). The only product commit before the merge is `0db333f960`. Base `origin/personal` `21ca4244b74bd80027eabc3cbb9a5f2fe1b8d019` (re-fetched at the start: still the tip).

## Independent Group Pick

Written before I read `implementation-coverage-investigation.md`, as TESTING.md ("Using the test catalog") requires. Basis: the product diff, `TEST-CATALOG.md`, and my own searches.

- **The changed path (`git diff --name-status 21ca4244b7 HEAD -- . ':!tickets'`):** one file, `autobyteus-server-ts/tests/unit/agent-package-definitions/unreadable-package-root.test.ts` (M, +46 −2). It adds a module-level probe `ignoresPermissions` (does this process read a folder with mode `0o000`?), and, only where it does, a stand-in `denyReads(folder)` that spies on the shared `fs.promises` object (`readdir`, `opendir`, `readFile`, `open` refuse the folder and below; `stat`, `lstat`, `access`, `realpath` refuse below only; all throw `EACCES`). The file's `chmod(mode)` helper still calls the real `fs.chmod`, then installs the spies for `0o000` or restores them for any other mode; `afterEach` restores them. No src file, no helper, no other test, and the file's two cases and nine `expect(` lines are untouched. `computer-folder-refusals.test.ts` (the other file the Task named) is the tip's version: autobyteus-27 already made it machine-independent (SR-003).
- **What the file claims.** REQ-015 / BEH-008: a registered package folder that exists but cannot be read must not break other packages' definitions, admission or startup, and its own definitions keep their last loaded version with a `DEFINITION_SOURCE_UNAVAILABLE` issue naming the folder. As root the two cases failed (`expected [ 'alpha', 'ext' ] to deeply equal [ 'alpha' ]`) because root ignores `chmod 0o000`. After: 2/2 as root through the stand-in, 2/2 as an ordinary user through the real `chmod` with the stand-in inactive.
- **Users by name.** The file imports `createDiskDefinitionServices` from `tests/helpers/agent-package-definitions-test-support.ts` (unchanged); no other file imports the changed file. Other tests that rely on `chmod` or on being an ordinary user (e.g. `config/app-config`, `node-files`) are separate cases and out of this ticket.
- **Groups picked (`node scripts/test-catalog/files.mjs <group>`):** `agent-packages` (folders `tests/unit/agent-package-definitions/`, `tests/integration/agent-package-definitions/`, `tests/unit/agent-packages/`, …: the unit folder holds the changed file and the helper's other consumers), `computers` (`tests/unit/computers/`, whose refusals file the Task named and AC-004 asks to pass; its gated e2e files `tests/e2e/computers/*` are left to me by the implementer), plus `others` (runs on every ticket). Not picked: any other feature group (a test-file change in one folder reaches none).
- **The risks a permission stand-in carries, and how I will check each myself:** (1) it could be installed where permissions work (an ordinary user), hiding the real behavior: record whether `denyReads` runs in each environment (real-permissions, permission-ignoring, real root); (2) it could leak out of the file or out of its case: record whether `fs.promises.readdir` is still a spy after the file's last test, and mutate the restore paths; (3) it could be too narrow, so the case passes only by luck (a reader the stand-in does not cover): mutate which functions refuse (only `readdir`; everything except `readdir`; the folder's own `readdir` let through) and see which cases fail; also list the readers the two cases reach and check none uses a named import or `node:fs`; (4) it could be wrong about POSIX (e.g. refusing `stat` of the folder itself): probe the real kernel answer in an ordinary-user run and compare; (5) the real chmod path must still decide for an ordinary user: run the committed file and the base's file unprivileged (and the whole folder, where the watcher's root-skipped case then runs for real); (6) a process that ignores permissions is not always uid 0: the probe tests the behavior, so run it also as an unprivileged uid that keeps the namespace's capabilities.
- **Environment note (the point of the ticket).** My default sandbox is an unprivileged uid without capabilities, so by itself it never exercises the stand-in. For the permission-ignoring cases I use two ways: `bin/fresh` (uid 65534 inside a user namespace that keeps the namespace's capabilities, so `CAP_DAC_OVERRIDE` makes `chmod 0o000` ineffective on files the uid owns: Round 11's lesson), and, as the closest to the build container, real root (this host shell is uid 0) under `env -i`, a scratch HOME/TMPDIR and a private network namespace. The machine's files are never changed.

### Union After Reading The Implementer's Plan

`implementation-coverage-investigation.md` (IMP-01..IMP-18) was read after the pick above was saved. Its plan matches my pick on the group (`agent-package-definitions` folder, the `computers` folder, the whole unit suite by case, the cheap gates, both typechecks, the secret gate) and adds the non-root run and the old-base comparison. What I add, and what I rerun myself:

| Item | From | Decision |
| --- | --- | --- |
| mutants M1 (no install), M2 (never restored), M3 (the folder's own `readdir` let through) | implementer | **not reused**: I write my own set (API-07): the same three plus the `afterEach` restore removed, `readdir` only, everything except `readdir`, the folder itself over-refused (`stat` of the folder), the wrong error code, the probe inverted, the probe forced false (the base's behavior) and forced true (stand-in while permissions work) |
| the non-root run "emulated with `setpriv`" (uid 65534, no interface up) | implementer, left to me | **rerun by me** as an ordinary user in my own sandbox (uid 65534, capabilities dropped, loopback-only namespace): the committed file, the base's file, the two folders (API-06, API-09) |
| the root runs (`unshare --user --map-root-user`) | implementer | **rerun by me** as REAL root (uid 0, full capabilities, as in the build container: API-06, API-07, API-08) and as a uid that keeps its namespace's capabilities (`bin/fresh`), since the probe tests the behavior and not the uid |
| "inactive where permissions work" (probe `ignoresPermissions=false`, 0 `denyReads`) | implementer | rerun with my own recording, in all three environments; plus an end-of-file recording that no spy is left (API-08) |
| fidelity of the stand-in to POSIX | none | **new, mine**: the same table of `fs.promises` calls on a `0o000` folder and a child, once with the real kernel refusals (ordinary user) and once with the stand-in (root); the differences are named (API-08c) |
| the whole unit suite before/after at the old base | implementer | **not reused**: my sandboxes differ (root is real here; the base moved). I run the whole suite once at HEAD as real root (where the two cases failed) and once as an ordinary user, and rerun every failing file at the base (the tip's file) in the same environment (API-11) |
| the gated e2e of the refusals (left to me) | implementer | check whether it can run safely (API-12) |
| `agent-packages`, `computers` catalog layers, `others` group, strict cycles on HEAD | me | API-10, API-13, API-14 |

Nothing from the implementation handoff is planned as `Reused`: every implementer result is rerun first-hand at the validated commit in a fresh clone.

## Current Requirement And Design Basis

- Requirements (Approved SR-001, amended by SR-003): REQ-001 the unreadable-folder test decides by a probe whether this process can read a folder with no permissions; only then, while the folder is "unreadable", reads of it through `fs.promises` fail with `EACCES` as POSIX `0o000` would (listing/opening the folder or anything below; stat/lstat/access/realpath of anything below) and are restored when it becomes readable again; otherwise the real `chmod` decides. REQ-002 met by the base (no change by this ticket). REQ-003 no src change, every existing assertion unchanged, the real cases still run where the machine has the fact. AC-001 (as root here: 2/2; base 2 failed; removing the stand-in fails both again), AC-002 (as an unprivileged user: 2/2 with the stand-in inactive, the probe says permissions work), AC-004 (SR-003: the diff against the integrated base lists only `unreadable-package-root.test.ts` plus ticket records; 0 src; every pre-existing `expect` unchanged; `tests/unit/agent-package-definitions` and `tests/unit/computers` pass; the unit suite equals the base apart from that file's 2 cases, other known reds by name; 0 new cycle pairs). AC-003 dropped.
- Design (SR-002, revised by SR-003; ARCH-REV-001 Pass 10.0/10, ARCH-REV-002 Pass): Intended Change 1 only. DEC-002 (probe-gated EACCES stand-in on `fs.promises`; the real chmod decides wherever permissions work), DEC-004 (architecture and code review; CRR-001 Pass 10/10), DEC-005 (delivery re-fetches `origin/personal` before the merge, finalizes, tells the Project Task Manager the merge commit (Task 109); no release, publish, version or tag).
- Persisted data: `Not Affected` (test-only). Compatibility: none introduced.

## Supported Scenarios And Real Usage

| UC | Status | Real trigger and actor | What I run | Notes |
| --- | --- | --- | --- | --- |
| UC-001 | Changed (test) | a role runs the server unit suite as root (the build container, an AutoByteus image) | the file at the base (the tip's version) and at HEAD as real root; the folders; the whole unit suite | root reads a `0o000` folder, so the base fails 2 cases |
| UC-002 | `Dropped` by SR-003 | `/System` on Linux | nothing: the tip's refusals file passes (10/10) and is run as part of AC-004 | covered by autobyteus-27's change |
| UC-003 | Preserved (test) | a role or developer runs the suite as an ordinary user (or on macOS) | the file with the stand-in inactive (the probe says permissions work), the base's file, the folders, the whole suite; mutants that force the stand-in on | macOS itself is not available |

Real-use scenarios added from the investigation: a permission-ignoring process that is not uid 0 (`CAP_DAC_OVERRIDE` kept in a user namespace; also a Windows machine, where `chmod 0o000` does not restrict): the probe tests the behavior, so run it through `bin/fresh` (UC-001). Not tested because contrived: a test that reads the folder through `node:fs` sync calls under root (the stand-in does not wire them and no case needs them: the handoff names this as an edge).

## Changed Behavior Summary

The product's behavior is unchanged (no src file). What changes is one test file: where the process ignores permissions, its helper installs `EACCES` spies on `fs.promises` while the folder is "unreadable". Expected: as root, base 2 failed → HEAD 2/2; as an ordinary user, base 2/2 → HEAD 2/2 with no spy installed; no other file's result changes.

## Changed Surface And Boundary Classification

| Surface | Changed? | Evidence plan |
| --- | --- | --- |
| domain/backend logic, API/transport, persisted data, authentication/session, worker/queue, distributed coordination, external integration | No | no src change (API-03) |
| a server unit-test file (the boundary between the test and the process's permission model) | Yes | API-06..API-11 |
| frontend, browser, web-equivalent renderer, desktop shell, process lifecycle | No | none; web typecheck only, as TESTING.md requires |

## Project Execution Discovery

- Read: `TESTING.md` (above), `TEST-CATALOG.md` (groups `agent-packages`, `computers`, `others`; "Changes that reach other features"), `autobyteus-server-ts/package.json` (`test:unit` = `vitest run tests/unit tests/app-data-migrations tests/architecture tests/agent-work-journal --exclude "**/*.integration.test.ts"`), `autobyteus-server-ts/vitest.config.ts` (`pool: "forks"`, `fileParallelism: false`, per-file isolation, environment isolation setup), `AGENTS.md` (no keys needed or used).
- Commands (from the fresh clone, `env -i`, loopback-only or no-interface namespace): `pnpm install --frozen-lockfile`; `pnpm check:module-cycles --ticket` (needs `git update-ref refs/remotes/origin/personal <base>`; reads committed trees only); `pnpm check:test-catalog`; `python3 scripts/check_licensing.py`; `python3 scripts/check_repository_artifact_hygiene.py`; both typechecks (the server one runs `prepare:source`; the target file needs the shared contracts built); `pnpm -C autobyteus-server-ts exec vitest run <path> --no-watch`; `pnpm -C autobyteus-server-ts test:unit`.
- Environments: ENV-1 the unprivileged sandbox of Rounds 11 to 13 (`bin/fresh2`: uid 65534, capabilities dropped, loopback-only namespace, `env -i`, disposable HOME with offline caches); ENV-2 `bin/fresh` (the same uid keeping the namespace's capabilities: permission-ignoring without being uid 0); ENV-3 real root (`bin/real-root`: uid 0, all capabilities, `env -i`, the same scratch HOME, `unshare --net` with no interface up, files given back to uid 65534 afterwards by `bin/own-back`). Nothing on the machine is moved, renamed or written.
- No testing-guideline conflict: TESTING.md exists; none created. No user node (never 8000/8001), no real data, no provider key, test vault unused.

## Persisted Data Transition Coverage Basis (When Applicable)

`Not Affected` (test-only): no case beyond API-03's no-storage-path check.

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / Acceptance Criteria / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `tests/unit/agent-package-definitions/unreadable-package-root.test.ts`, 2 cases (does not block population; keeps last loaded version, issue naming the folder, then recovers) | REQ-015 / BEH-008: an unreadable registered package folder isolates; its definitions keep the last version with `DEFINITION_SOURCE_UNAVAILABLE`; recovery after `0o755` | UC-001, UC-003, AC-001, AC-002 | `Still Valid` (assertions unchanged; now deterministic as root and as an ordinary user) | API-06, API-07, API-08 | none |
| the rest of `tests/unit/agent-package-definitions/` (10 files; the watcher's and the integration's own `chmod 0o000` cases skip as root) | package definition store, reloader, watcher | AC-004 | `Still Valid`, not touched | API-09, API-10 | none |
| `tests/unit/computers/` incl. `computer-folder-refusals.test.ts` (the tip's version) | the refusal rules; `/dev` real, `/System` real only on macOS, the macOS never-list on simulated folders | REQ-002 (met by base), AC-004 | `Still Valid`, not touched | API-09, API-10 | none |
| `tests/e2e/computers/*` gated live e2e | the engine on real hosts | out of reach | `Still Valid`, not runnable here | API-12 | `Not Tested` |

## Planned Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-01 | AC-004 scope | repository state | `Existing Test` | `probes/state.sh` in the fresh clone: HEAD `cfc8651b40`, base present, product diff 1 path +46 −2, src 0, the refusals file identical to the tip's | proves what is validated |
| API-02 | AC-004 | install | `Existing Test` | `pnpm install --frozen-lockfile` alone | the release job's install order |
| API-03 | AC-004, REQ-003 | static inventory | `Temporary Probe` | my own oracle: the diff and its exact removed/added lines, 0 src, the multiset of `expect(` lines and the case titles equal to the tip's, the readers the two cases reach (named imports? `node:fs` sync?), the helper unchanged, machine facts (uid, capabilities, the probe answer) | my own oracle |
| API-04 | AC-004 | module graph and gates | `Existing Test` | `pnpm check:module-cycles --ticket` first, then `check:test-catalog`, licensing, hygiene; control: the same counts at the tip | cheap gates |
| API-05 | AC-004 | typechecks | `Existing Test` | server and web typecheck | baselines 848 in 275 and 85 in 35 |
| API-06 | AC-001, AC-002, UC-001, UC-003 | the file as the tip has it and at HEAD in three environments | `Existing Test` | ENV-3 real root, ENV-2 namespace caps, ENV-1 unprivileged: base 2 failed (root) → 2/2; unprivileged 2/2 both | AC-001, AC-002 |
| API-07 | AC-001, REQ-001 | mutants of the stand-in, each reverted | `Temporary Probe` | `probes/mutations.sh` as real root: M1..M10 | the stand-in is what fixes the cases; its limits |
| API-08 | AC-002, REQ-001 | activation, leak and fidelity recordings | `Temporary Probe` | (a) activation per environment, (b) no spy left after the file, (c) stand-in vs the real kernel for a table of calls | inactive where permissions work; restored; POSIX-faithful |
| API-09 | AC-004, UC-003 | folders `tests/unit/agent-package-definitions` and `tests/unit/computers` in the three environments | `Existing Test` | vitest on both folders in ENV-3, ENV-2, ENV-1 | AC-004; the watcher's root-skipped case runs for real unprivileged |
| API-10 | AC-004, passing through | catalog groups `agent-packages` and `computers` server-unit layers | `Existing Test` | `probes/group-layer.sh` | AC-004 |
| API-11 | AC-004 | the whole server unit suite | `Existing Test` | `pnpm -C autobyteus-server-ts test:unit` at HEAD as real root and as an ordinary user, then every failing file at the base in the same environment, flakes characterized | equal to the base apart from the file's 2 cases |
| API-12 | passing through | the gated e2e of the refusals | `Existing Test` | read its gate; run if it can run safely | `Not Tested` if not |
| API-13 | `others` | the rest of the always-run group | `Existing Test` | scripts-node, `package:autobyteus-ts`, server-integration, web-nuxt, harness suites, the corepack control | always-run |
| API-14 | AC-004 | strict module-cycle check and final state | `Temporary Probe` | strict check on HEAD (`origin/personal` is an ancestor); tracked changes 0; product diff 1 path | |
| API-15 | secrets | repository | `Existing Test` | `gitleaks dir` on the ticket folder; `scripts/check_secrets.sh 21ca4244b7..HEAD` | |
| API-16 | cleanliness | the sandbox | `Temporary Probe` | scripts archived, `/tmp/api109r14` removed, `/proc` and mount scan | Rule 5 |

## Durable Coverage To Add

None planned. The change is a stand-in inside one test file. If the checks show a gap, I record it as a follow-up row (a new test after an independent code review would reopen it, DEC-004).

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| macOS (real `/System`, macOS root) | no macOS here; the tip's `darwin` guard and simulated exclusions carry it | none for this change | `No` | none |
| the gated live e2e of the computers (`tests/e2e/computers/*`) | gated; needs real hosts, a built engine and the network | none: unchanged files that do not import this test | `No` | none (API-12 records the gate) |
| Windows (where `chmod 0o000` does not restrict) | one OS family | the probe tests the behavior, so the stand-in would be installed | `No` | none |
| `pnpm check:module-cycles` strict on the merge delivery makes | the merge does not exist yet; I run strict on HEAD (the base is the tip) | tests are outside the tool's `src` scope | `No` | delivery runs it on its own merge |
| the user's own running node and data, `/home/autobyteus/server-packages` | never touched (Rule 2) | none | `No` | none |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| `agent-package-folder-watcher.test.ts:149` and `package-auto-refresh.integration.test.ts:77` skip their `chmod 0o000` cases by `process.getuid?.() === 0`; a non-zero uid with `CAP_DAC_OVERRIDE` does not skip them and the watcher case fails there | `Follow-up` (`FU-001`, not urgent; not a requirement or design gap) | `evidence/API-09c-folders-namespace-caps.log` (302 passed, 1 failed), `API-09d-watcher-case-at-tip-namespace-caps.log` (the same case fails on the tip; file identical at the tip and HEAD), `API-09a`/`API-09b` (root: skipped; ordinary user: runs and passes) | Solution Designer (sends the follow-up) |
| For the file's two cases only the `readdir` refusal of the folder is load-bearing: M5 (only `readdir` refused) and M6b (`readdir` and `opendir`) survive; the rest of the stand-in (`opendir`, `readFile`, `open`, `stat`, `lstat`, `access`, `realpath`) is POSIX fidelity that the cases never reach | `Observation`, no reroute (SR-001/SR-002 chose the fuller stand-in and ARCH-REV-001/002 and CRR-001 accepted it) | `evidence/API-07a-mutants-real-root.log`, `API-08-recording-real-root.log` (1 and 2 refused `readdir` calls, no other refusal), `API-08c-fidelity-table.log` | none |
| The stand-in covers `fs.promises` reads only: sync `node:fs` readers (the watcher's `fs.watch`/`existsSync`, `agent-packages/*`'s `existsSync`/`readdirSync`), streams and writes are not stood in | `Observation`, no reroute: none of those is reached by the two cases, and a case that reaches one as root would fail visibly | `evidence/API-08c-fidelity-table.log` (10 not-wired calls), `API-03-inventory-scope.log` | none |
| macOS, Windows and any other OS: the real chmod decides there (stand-in inactive); no such machine here | `Not Tested` (UC-003 on macOS), not a criterion | Not Tested table | none |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `No`
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: `N/A`
- Notes: the plan was complete before any case ran; order and results are in the progress log and the execution report. Cases added during the run (not new scope): API-04b, API-06b, API-07b/c, API-09d, API-10c/d, API-11d to API-11g, API-12b, each with its reason in the report's Round section.
