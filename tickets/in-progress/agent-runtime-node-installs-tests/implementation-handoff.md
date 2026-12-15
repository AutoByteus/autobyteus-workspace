# Implementation Handoff · autobyteus-108 (Task 98 Round 13) · agent-runtime-node-installs-tests

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: Architecture review ARCH-REV-001 passed 10.0/10 in all 8 applicable categories with no findings (design SR-002, `task_size` Small, `architectural_risk` Low, reviewed under the user's standing rule DEC-004). `get_handoff_rules`: Small/Low is the direct API/E2E route; DEC-004 adds an independent code review before merge, so this handoff goes to `/api_e2e_engineer` and `/code_reviewer`.
- Requirements doc: /home/autobyteus/workspace/.codex/worktrees/agent-runtime-node-installs-tests/tickets/in-progress/agent-runtime-node-installs-tests/requirements-doc.md
- Investigation notes: /home/autobyteus/workspace/.codex/worktrees/agent-runtime-node-installs-tests/tickets/in-progress/agent-runtime-node-installs-tests/investigation-notes.md
- Solution revision record: /home/autobyteus/workspace/.codex/worktrees/agent-runtime-node-installs-tests/tickets/in-progress/agent-runtime-node-installs-tests/solution-revision-record.md
- Design spec (required on every route): /home/autobyteus/workspace/.codex/worktrees/agent-runtime-node-installs-tests/tickets/in-progress/agent-runtime-node-installs-tests/design-spec.md
- Supplemental task artifacts: None (the designer's feasibility run `evidence/SD-01-harness-path-feasibility.log` is its evidence E5)
- Design review report: /home/autobyteus/workspace/.codex/worktrees/agent-runtime-node-installs-tests/tickets/in-progress/agent-runtime-node-installs-tests/design-review-report.md
- Architecture review revision record: /home/autobyteus/workspace/.codex/worktrees/agent-runtime-node-installs-tests/tickets/in-progress/agent-runtime-node-installs-tests/architecture-review-revision-record.md
- Triggering rework report, revision record, or evidence, when applicable: N/A (initial implementation)
- Implementation coverage investigation (written before any check): /home/autobyteus/workspace/.codex/worktrees/agent-runtime-node-installs-tests/tickets/in-progress/agent-runtime-node-installs-tests/implementation-coverage-investigation.md (§8 execution notes added after)
- Follow-ups: /home/autobyteus/workspace/.codex/worktrees/agent-runtime-node-installs-tests/tickets/in-progress/agent-runtime-node-installs-tests/follow-ups.md (FU-001: a non-urgent timing flake of another file)

## Current Implementation Summary

14 of the 26 cases in `autobyteus-server-ts/tests/unit/runtime-management/agent-runtime-installs/agent-runtime-node-installs.test.ts` failed on the base in every AutoByteus image (including the build container). Cause: the harness in `node-installs-fixtures.ts` gave the store `startPath: [imageBin, "/usr/bin", "/bin"]`, and `AgentRuntimeNodeInstalls.open()` records every agent runtime found on that PATH as an image copy (`findCommandOnPath`); the machine's own `codex` and `grok` (and `claude`) in `/usr/bin` and `/bin` entered the state of cases that never created them. The harness now creates an empty test-owned folder `systemBin = <root>/system-bin` next to `imageBin` (with a comment that it stands in for the machine's `/usr/bin` and `/bin`) and passes `startPath: [imageBin, systemBin]`. Nothing else changes: no case, no src file, no other test. In this container the target file passes 26 of 26 (the base: 14 failed, 12 passed); putting the base's PATH back fails the same 14 cases again; the file also passes 26 of 26 where `/usr/bin` and `/bin` have no agent runtime for the process; the real lookup keeps its own test (`node-installs-files.test.ts`, whose case fails when `findCommandOnPath` reads only the first folder).

- Implementation cycle: `Initial`
- Implementation revision record: /home/autobyteus/workspace/.codex/worktrees/agent-runtime-node-installs-tests/tickets/in-progress/agent-runtime-node-installs-tests/implementation-revision-record.md
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: `SR-001`, `SR-002`
- Related architecture-review revision IDs: `ARCH-REV-001`
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: `N/A`
- Worktree: /home/autobyteus/workspace/.codex/worktrees/agent-runtime-node-installs-tests; branch `codex/agent-runtime-node-installs-tests`; base `origin/personal` `e6a31694c9` (re-fetched at the end: the tip is still the base; `git merge-base HEAD origin/personal` = `e6a31694c9`). Commits since the base: `4cdb091ce5`, `d4024fdc7e` (designer, reviewer), `4a97949460` (coverage investigation), `a73084b7e9` (the harness change: the only commit that changes a product file), `265601a3bc` (evidence logs, scripts, FU-001, coverage notes), then the commit that adds this handoff, the revision record and the secret-gate log (the head commit named in the handoff message).

## Routing Classification (Mandatory)

- Task size (`Small`/`Medium`/`Large`): Small
- Architecture risk (`Low`/`High`): Low
- Design classification section / evidence reference: `design-spec.md` "Task Size And Architectural Risk (Mandatory)"; `design-review-report.md` (Pass); `evidence/SD-01-harness-path-feasibility.log`
- Classification confirmed or changed: Confirmed
- Evidence and rationale for confirmation or change: one test-support file changes by 4 added lines and 1 removed; no src, build, gate or data change; the module cycle check is unchanged (tests are outside its `src` scope: IMP-12); both typechecks stay at baseline with 0 production errors (IMP-13); the full server unit suite differs from the base only by the 14 fixed cases, one timing flake that passed this time, and three flaky `user-file-routes` ETag cases (IMP-11).
- Selected route (`Direct API/E2E`/`Code Review`/`Solution Designer`): Direct API/E2E (`/api_e2e_engineer`), plus an independent code review (`/code_reviewer`) by the user's standing rule DEC-004
- Lightweight implementation self-review completed for the direct route: Yes (the stand-in is at the one place the machine fact enters, the harness's start PATH; the empty second folder keeps the PATH's multi-folder shape; no case changed, no skip, no new case duplicating `findCommandOnPath`'s own test; nothing dead)
- New design impact or escalation trigger: None

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Changed (test): the unit suite in an AutoByteus image / build container; all 26 cases pass | `node-installs-fixtures.ts` `harness()` → `new AgentRuntimeNodeInstalls({ startPath })` → `open()` (`agent-runtime-node-installs.ts:96`) → `findCommandOnPath` over `image-bin`, `system-bin` (both under the test's temporary root) | Done. The machine has `codex`, `claude`, `grok` in `/usr/bin` and `/bin`; the three files at the base `14 failed \| 37 passed (51)` (IMP-03b), after `51 passed` and the target alone `26 passed` (IMP-05); the base's PATH put back fails the same 14 (IMP-06 M1–M3); the whole unit suite: the 14 fixed (IMP-11) |
| UC-002 | Preserved (test): a machine without agent runtimes on its system folders | the same file where `/usr/bin` and `/bin` hold none | Done. A probe: every folder given to the store is `<root>/image-bin` or `<root>/system-bin`, 0 outside the test's temporary root (IMP-07); a private mount namespace without the five runtimes: 26 of 26 for the changed file and for the base's PATH (IMP-08) |
| UC-003 | Preserved (test): the real image-copy lookup | `node-installs-files.test.ts:87` ("finds an image copy on the start PATH, never the store's own bin"); the gated container e2e; `agent-runtime-node-policy.test.ts` | Unchanged and passing (`0 changed file(s)`, 12 of 12 and 13 of 13, IMP-09); a scratch mutation of `findCommandOnPath` fails that case (IMP-06 M5) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes` (IMP-15: the diff outside `tickets/` is exactly the fixtures file, 4 lines added and 1 removed; no src, case, docs, manifest or rule file)

## Key Files Or Areas

- `autobyteus-server-ts/tests/unit/runtime-management/agent-runtime-installs/node-installs-fixtures.ts` (+4 −1), in `harness()`: after `fs.mkdirSync(imageBin)`, a doc comment (stands in for the machine's `/usr/bin` and `/bin`: empty, so no agent runtime of the machine is found), `const systemBin = path.join(root, "system-bin")`, `fs.mkdirSync(systemBin)`; and `startPath: [imageBin, systemBin].join(path.delimiter)` in place of `[imageBin, "/usr/bin", "/bin"]`. Nothing else in the file changes (IMP-15 asserts the exact added and removed lines).

Review focus: the one `startPath` line and the new folder; that no case file changed; the mutation set (IMP-06) and the two ways AC-002 was shown (IMP-07, IMP-08); the unit-suite comparison (IMP-11).

## Important Assumptions

- The second folder stays on the PATH, empty, so the harness keeps the multi-folder shape of a real PATH (DEC-002); the control M4 (`[imageBin]` alone) passes too, so nothing depends on the folder's existence.
- `agent-runtime-node-policy.test.ts` keeps its `/usr/bin` and `/bin` strings: they are values it compares, not folders searched (design: Out Of Scope).

## Known Risks

1. **The server unit suite is not green on the base here.** After this change 7 cases in 6 files still fail, identically before and after (IMP-11: `## failing in both (the known-red list at the base): 7`): `web-generated-graphql-current` (corepack cannot download pnpm 10.28.1 in the offline isolated run), `unreadable-package-root` (2), `update-notifications-schema`, `computer-folder-refusals`, `app-config` and one `user-file-routes` case. They were recorded last round (Round 12 FU-001) and split by the Project Task Manager into autobyteus-109…112; I did not add them again.
2. **Flakes seen in the full-suite runs, not caused by this change.** `user-file-routes` ETag cases (F9, F13, F15) failed after and not before: the file's known flake (autobyteus-55 FU-009; 3 to 5 cases per run alone, a different set each time). `application-framework-boundaries` "keeps the complete current TS/JS/Vue tree…" timed out at 5 s once in the base run (1.7 s alone; passed 3 of 3 alone and in the after run): recorded as `follow-ups.md` FU-001 (not urgent), not sent as urgent.
3. **A future case in `node-installs-files.test.ts` or another file that imports `harness()`** inherits the empty `system-bin`; a case that needs a runtime on the PATH puts it in `image-bin` through `images` (as the existing cases do).
4. Untracked build output (`autobyteus-application-backend-sdk/dist/`, `autobyteus-application-sdk-contracts/dist/`) appears after the server typecheck; never stage it (`git add` by path).
5. Not run here: the gated container e2e `tests/e2e/runtime/runtime-management/agent-runtime-node-installs-container.e2e.test.ts` (`RUN_NODE_INSTALLS_CONTAINER_E2E=1`, a real image node; API/E2E's) and `check:module-cycles --strict` on the integrated merge (delivery's).

## Task Design Health Assessment Implementation Check

- Reviewed change posture: stand in the machine fact at the harness's boundary (root cause: a test harness read the machine's PATH folders)
- Reviewed root-cause classification: a test harness reads the machine's installed agent runtimes through the start PATH
- Reviewed refactor decision (`Refactor Needed Now`/`No Refactor Needed`/`Deferred`): No Refactor Needed (a test-owned folder in the harness)
- Implementation matched the reviewed assessment (`Yes`/`No`): Yes
- If challenged, routed as `Design Impact` (`Yes`/`No`/`N/A`): N/A
- Evidence / notes: the code path matched the design (E1–E5 re-checked by IMP-01, IMP-03b and the mutations). The rejected alternatives (hiding or renaming the machine's runtimes; changing `AgentRuntimeNodeInstalls`) were not revisited: the strong AC-002 run uses a private mount namespace so the machine's folders stay untouched.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched file removed (Core Principle 17): `Yes` (nothing dead found; the removed literal PATH folders are gone from the file)
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight (no one-for-all base or overlapping parallel shapes introduced): `Yes` (no structure added)
- Canonical shared design guidance was reapplied during implementation, and file-level design weaknesses were routed upstream when needed: `Yes`
- Deviations from a design principle decided during implementation, each with the principle and why the reason holds for this case: `None`
- Changed source implementation files stayed within proactive size-pressure guardrails: `Yes` (no source file changed; the fixtures file is test support)
- Notes: the comment text is the design's.

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected` (test-only)
- Design-spec decision reference: `design-spec.md` "Persisted Data / State Transition Decision" (None)
- Implementation follows the approved decision without an unapproved migration or version-specific runtime fallback: `Yes`
- Direct-use evidence or discard/rebuild result, when applicable: Not Applicable
- Migration implementation and focused checks, only when `Migration Required`: Not Applicable
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- Linux aarch64 container with `codex`, `claude` and `grok` in `/usr/bin` (`/bin -> usr/bin`), Node v22.23.5, pnpm 10.28.2. Every check ran under `env -i` with a scratch HOME and TMPDIR in a private loopback-only network namespace (`unshare --user --map-root-user --net`); the runtime-less run adds a private mount namespace (`--mount`) in which `/usr/bin` is replaced by a view without the five runtimes (`evidence/IMP-scripts/view-usr-bin.sh`). The Prisma engines were copied into the scratch HOME so `prepare:source` (run by the server typecheck) works offline. Synthetic data only; no user node, no real data, no port 8000 or 8001, no real provider call; the test vault was not needed. I did not move, rename, delete or write any file of the machine's `/usr/bin`, `/bin`, `/usr/lib` or anywhere outside the worktree and my scratch folder.
- The worktree was already installed; no install was run. The scripts behind the logs are in `evidence/IMP-scripts/`.

## Checks Run

Environment string for the rows (E): Linux aarch64 container with the machine's `codex`, `claude`, `grok` on `/usr/bin` and `/bin`, Node v22.23.5, pnpm 10.28.2, `env -i` with a scratch HOME and TMPDIR in a private loopback-only network namespace (`unshare --user --map-root-user --net`); synthetic data only; no user node, no real data, no port 8000 or 8001, no real provider.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result (`Pass`/`Fail`) | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `bash evidence/IMP-scripts/imp-inventory.sh`: `ls` of `/bin` and `/usr/bin`, the catalog's commands, the five runtimes on the system folders, the users of `startPath` and of the fixtures, the lookup's own case | `4a97949460` (documents only; the code is the base `e6a31694c9`) | E | `node-installs-fixtures.ts:78`; `src/runtime-management/agent-runtime-installs/agent-runtime-node-installs.ts:96` | UC-001 trigger, E1–E4 | Pass | `IMP-01-inventory-before.log` | `lrwxrwxrwx 1 root root    7 Apr 22  2024 /bin -> usr/bin`; `lrwxrwxrwx 1 root root 46 Dec 12 10:34 /usr/bin/codex -> ../lib/node_modules/@openai/codex/bin/codex.js`; `autobyteus-server-ts/tests/unit/runtime-management/agent-runtime-installs/node-installs-fixtures.ts:78:    startPath: [imageBin, "/usr/bin", "/bin"].join(path.delimiter),` |
| IMP-02 | `pnpm check:module-cycles --ticket` at the base | `4a97949460` (code = base) | E | the repository import graph (17 scopes) | AC-004 baseline | Pass | `IMP-02-cycles-before.log` | `autobyteus-server-ts/src: files 2378; depth 1 83/672/76; depth 2 306/1943/113; depth 3 397/2484/133`; `result: no new reciprocal folder pair (exit 0)` |
| IMP-03a | `pnpm -C autobyteus-server-ts typecheck` (runs `prepare:source` first; TESTING.md:206) | `4a97949460` (code = base) | E | `autobyteus-server-ts` src and tests, the shared packages | AC-004 baseline | Pass | `IMP-03-server-typecheck-before.log` | `[typecheck] production errors: 0; test-file errors: 848 in 275 files (baseline 848 in 275 files)` |
| IMP-03b | `vitest run` on the target file, `node-installs-files.test.ts` and `agent-runtime-node-policy.test.ts` at the base | `4a97949460` (code = base) | E | the three files as they were | AC-001 base (14 fail), AC-003 base | Pass (reproduces the 14 known failures) | `IMP-03-files-at-base.log` | `Test Files  1 failed \| 2 passed (3)`; `Tests  14 failed \| 37 passed (51)`; `expected { codex: { active: { …(2) } }, …(2) } to deeply equal { claude: { active: { …(2) } } }` |
| IMP-04 | `pnpm -C autobyteus-server-ts test:unit` at the base code (console log; 1.6 MB, kept as an excerpt: failing cases, failing files, summary) | `4a97949460` (code = base) | E | the whole server unit suite (1259 files, 10870 tests) | AC-004 baseline (the known-red list) | Pass (22 known failures) | `IMP-04-unit-suite-before.excerpt.log` | `Test Files  8 failed \| 1246 passed \| 5 skipped (1259)`; `Tests  22 failed \| 10833 passed \| 15 skipped (10870)` |
| IMP-04b | `bash evidence/IMP-scripts/imp-flaky-afb.sh`: `application-framework-boundaries.test.ts` alone, three runs (it timed out at 5 s once in IMP-04) | `a73084b7e9` | E | `tests/architecture/others/application-framework-boundaries.test.ts` | AC-004 (explains the one extra red case at the base; FU-001) | Pass (a load flake: 26 of 26 alone, 3 of 3) | `IMP-04b-afb-timeout-alone.log` | `✓ keeps the complete current TS/JS/Vue tree inside AFB-001 through AFB-005 1711ms`; `Tests  26 passed (26)` |
| IMP-05a | the same three files after the change | `a73084b7e9` | E | `node-installs-fixtures.ts` through the target file and its two neighbours | AC-001, AC-003, UC-001 | Pass | `IMP-05-files-after.log` | `Test Files  3 passed (3)`; `Tests  51 passed (51)` |
| IMP-05b | the target file alone after the change | `a73084b7e9` | E | `agent-runtime-node-installs.test.ts` | AC-001 | Pass | `IMP-05b-target-file-alone.log` | `Test Files  1 passed (1)`; `Tests  26 passed (26)` |
| IMP-06 | `python3 evidence/IMP-scripts/imp-mutations.py`: the harness's start PATH mutated (M1 the base's, M2 `/usr/bin` only, M3 `/bin` only, M4 `image-bin` alone) against the target file; M5 a scratch mutation of `findCommandOnPath` in src (first PATH folder only) against `node-installs-files.test.ts`; each file restored by `git checkout --` | `a73084b7e9` | E | the harness's `startPath` line; `src/runtime-management/agent-runtime-installs/runtime-shim.ts:41` as mutated | AC-001 (the stand-in is what fixes it), AC-003 (the lookup keeps its own test) | Pass | `IMP-06-mutations.log` | `## control (unmutated target file): exit 0; passed 26 of 26; failed: []`; `## M1 the base's start PATH: image-bin, /usr/bin, /bin: exit 1; passed 12 of 26`; `## M4 image-bin alone (control: the empty second folder is only the PATH's shape): exit 0; passed 26 of 26`; `## M1 fails 14 cases (the base's 14); M2 and M3 fail the same set: True; M4 fails 0`; `## M5 findCommandOnPath reads only the first PATH folder (src, scratch): exit 1; passed 11 of 12`; `failed: shims (C-4) finds an image copy on the start PATH, never the store's own bin`; `## mutants not caught: none` |
| IMP-07 | `python3 evidence/IMP-scripts/imp-probe.py`: a recording wrapper around the `startPath` the harness hands to every `AgentRuntimeNodeInstalls`, then a positive control around the base's PATH; file restored | `a73084b7e9` | E | the harness's `startPath` | AC-002 (method a), UC-002 | Pass | `IMP-07-startpath-probe.log` | `AgentRuntimeNodeInstalls built 35 time(s) over 28 distinct temporary root(s); the folders it was given, by count:`; `35  <root>/system-bin`; `folders outside the harness call's temporary root, or /usr/bin or /bin: 0`; `folders outside the harness call's temporary root, or /usr/bin or /bin: 70` |
| IMP-08 | `bash evidence/IMP-scripts/imp-runtime-less-view.sh`: the target file in a private mount namespace where `/usr/bin` (and so `/bin`) has no `codex`, `claude`, `agy`, `grok`, `dsh` (`view-usr-bin.sh`), A with the change, B with the base's PATH put back | `a73084b7e9` | E plus a private mount namespace; the machine's own folders untouched | the target file, both versions | AC-002 (method b), UC-002 | Pass | `IMP-08-runtime-less-view.log` | `absent: /usr/bin/codex`; `absent: /bin/grok`; `/usr/bin entries: 1171`; `## A: the changed file, runtime-less /usr/bin`; `## B: the base's PATH put back, runtime-less /usr/bin`; `Tests  26 passed (26)`; `## restored: tree clean` |
| IMP-09 | `bash evidence/IMP-scripts/imp-other-files.sh`: the other two files against the base, the lookup's own case, and each run | `a73084b7e9` | E | `node-installs-files.test.ts`, `agent-runtime-node-policy.test.ts` | AC-003, UC-003 | Pass | `IMP-09-other-files.log` | `## node-installs-files.test.ts against the base: 0 changed file(s) (0 = unchanged)`; `## agent-runtime-node-policy.test.ts against the base: 0 changed file(s) (0 = unchanged)`; `Tests  12 passed (12)`; `Tests  13 passed (13)` |
| IMP-10 | `pnpm -C autobyteus-server-ts exec vitest run tests/unit/runtime-management --no-watch` | `a73084b7e9` | E | the whole `runtime-management` unit folder (the group's server unit tests) | AC-004 | Pass | `IMP-10-runtime-management-folder.log` | `Test Files  42 passed (42)`; `Tests  413 passed (413)` |
| IMP-11a | `pnpm -C autobyteus-server-ts test:unit` after the change (console log, kept as an excerpt), then `python3 evidence/IMP-scripts/imp-unit-compare.py` (by case, against IMP-04) | `a73084b7e9` | E | the whole server unit suite | AC-004 (results equal the base's apart from the 14 fixed cases, with the other known reds recorded by name) | Pass (the 14 fixed; 7 known reds unchanged; flakes named) | `IMP-11-unit-suite-after.excerpt.log`, `IMP-11-unit-suite-compare.log` | `Tests  10 failed \| 10845 passed \| 15 skipped (10870)`; `## the target file's failing cases at the base: 14 \| of them fixed: 14`; `## failing in both (the known-red list at the base): 7`; `## result: all of the target file's base failures fixed: True \| newly failing cases: 3`; `tests/unit/runtime-management/agent-runtime-installs/agent-runtime-node-installs.test.ts ('❯', 26) -> ('✓', 26)`; `tests/architecture/others/application-framework-boundaries.test.ts ('❯', 26) -> ('✓', 26)` |
| IMP-12 | `pnpm check:module-cycles --ticket` after, and the text after `counts` compared with IMP-02 | `a73084b7e9` | E | the repository import graph (17 scopes) | AC-004 (tests are outside the checker's `src` scope) | Pass | `IMP-12-cycles-after.log`, `IMP-12-counts-before-after.log` | `counts, totals, new pairs and result identical before and after: yes`; `new reciprocal folder pairs: 0`; `review: no finding` |
| IMP-13a | `pnpm -C autobyteus-server-ts typecheck` after (TESTING.md:206) | `a73084b7e9` | E | `autobyteus-server-ts` src and tests | AC-004 (the harness change adds no error) | Pass | `IMP-13-server-typecheck.log` | `[typecheck] production errors: 0; test-file errors: 848 in 275 files (baseline 848 in 275 files)`; `[typecheck] PASS` |
| IMP-13b | `pnpm -C autobyteus-web typecheck` after (TESTING.md:206: it compiles the server's source and test fixtures through its cross-package tests) | `a73084b7e9` | E | `autobyteus-web` and the cross-package tests | AC-004 | Pass | `IMP-13-web-typecheck.log` | `[typecheck] production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)`; `[typecheck] PASS` |
| IMP-14a | `pnpm check:test-catalog` | `a73084b7e9` | E | `TEST-CATALOG.md` and the test folders | gates (no test file added or moved) | Pass | `IMP-14-test-catalog.log` | `check:test-catalog: 3614 test files in 65 groups, 718 folder lines; OK` |
| IMP-14b | `python3 scripts/check_licensing.py` | `a73084b7e9` | E | tracked files | gates | Pass | `IMP-14-licensing.log` | `Licensing is consistent.` |
| IMP-14c | `python3 scripts/check_repository_artifact_hygiene.py` | `a73084b7e9` | E | tracked files and paths | gates | Pass | `IMP-14-artifact-hygiene.log` | `Repository artifact hygiene check passed.` |
| IMP-15 | `bash evidence/IMP-scripts/imp-scope-oracle.sh`: the diff against the base is exactly the fixtures file and exactly the expected added and removed lines; no src, case, docs, manifest or rule-file change; `origin/personal` still the base | `a73084b7e9` | E | the whole diff against `e6a31694c9` | AC-004, Scope Guardrail | Pass | `IMP-15-scope-oracle.log` | `PASS  the diff outside tickets/ is exactly the fixtures file`; `PASS  no path under autobyteus-server-ts/src changed`; `PASS  numstat is 4 added, 1 removed`; `PASS  the added lines are exactly the comment, the two systemBin lines and the new startPath line`; `RESULT all checks pass` |
| IMP-16 | `bash scripts/check_secrets.sh e6a31694c9..HEAD`, run after the evidence commit `265601a3bc` (it scanned the five commits up to there; the later commit adds only this handoff, the revision record and this log) | `265601a3bc` | E | the branch commits | gates | Pass | `IMP-16-secret-gate.log` | `secret gate: scanning 5 commit(s) in e6a31694c9..HEAD`; `secret gate: PASS (no secrets found)` |

- Base merged this round: `No` (`origin/personal` is still `e6a31694c9`, the base; nothing was merged into the branch). Delivery re-fetches before the merge (DEC-005, Task 108) and decides what to rerun.
- Reuse: IMP-04b to IMP-15 ran at `a73084b7e9`, the only commit that changes a product file; the later commits add only ticket documents and evidence. IMP-01 to IMP-04 ran at `4a97949460` with the code of the base. IMP-03b's first run (package-prefixed file paths, `No test files found`) was replaced by the corrected run. IMP-04b's first version (names cut by my filter, 3 of 3 passing) was replaced by the run that shows the case's duration.
- Not run, and why (left to API/E2E, gated, or delivery): the gated container e2e `tests/e2e/runtime/runtime-management/agent-runtime-node-installs-container.e2e.test.ts` (`RUN_NODE_INSTALLS_CONTAINER_E2E=1`, a real image node); `check:module-cycles --strict` on the integrated merge (delivery's); web tests; release, publish, version or tag (not part of this ticket).

## Frontend Rendered-Result Check (When Applicable)

Not Applicable: no rendered frontend or user interaction changes (server unit-test support).

## Downstream Coverage Hints / Suggested Scenarios

- To see the runtime-less machine yourself: copy `evidence/IMP-scripts/view-usr-bin.sh` and run it under `unshare --user --map-root-user --net --mount -- sh -c '<path>/view-usr-bin.sh pnpm -C autobyteus-server-ts exec vitest run tests/unit/runtime-management/agent-runtime-installs/agent-runtime-node-installs.test.ts --no-watch'` from the worktree; the machine's own `/usr/bin` is not changed. A laptop without the agent runtimes needs nothing special.
- The full server unit suite has a known-red list and a flake family (`user-file-routes` ETag cases; the whole-tree scan case of `application-framework-boundaries` under load): compare against `evidence/IMP-11-unit-suite-compare.log` rather than expecting a green suite.
- Edge worth a look: the gated container e2e is the only test that runs the real image-copy lookup on a real image node; it is unchanged and was not run here.

## API / E2E / Executable Coverage Investigation And Execution Still Required

Yes (the direct route): `/api_e2e_engineer` owns the independent coverage investigation, any durable test it adds, and the executable validation; an independent code review (`/code_reviewer`) follows the user's standing rule DEC-004. Delivery re-fetches `origin/personal` before the merge, runs `pnpm check:module-cycles` strictly on the integrated result, and tells the Project Task Manager the merge commit (Task 108: so that autobyteus-16 can be updated); no release, publish, version or tag.
