# Implementation Handoff: autobyteus-823

Ticket folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-823-test-selection/tickets/in-progress/autobyteus-823-test-selection/` (paths below are relative to it unless they start at the repository root).

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: Large / High → independent architecture review (ARCH-REV-003 Pass, 10/10) → implementation (IR-001) → code review CRR-001 (Fail: CR-001 Requirement Gap, CR-002, CR-003) → Solution Designer SR-008/SR-009 → architecture review ARCH-REV-005 (Pass, 10/10) → implementation (IR-002) → code review CRR-002 (Pass) → API/E2E API-REV-001 (Fail: F-1, F-2) → code review CRR-003 (Fail: CR-004 Design Impact; CR-005, CR-006, CR-007 Local Fixes) → Solution Designer SR-010 → ARCH-REV-006 (Fail: AR-014) → SR-011 → ARCH-REV-007 (Pass, 10/10) → implementation (IR-003) → code review.
- Requirements doc: `requirements-doc.md` (REQ-001–010, AC-001–012, UC-001–009; AC-004 and DEC-016 at SR-010/SR-011)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md` (SR-011)
- Design spec (required on every route): `design-spec.md` (SR-011; this round: "SR-010 delta" and the 20-row `layerOf` table)
- Supplemental task artifacts: `testing-md-proposal.md`; `catalog/` (`move-list.tsv`, `helper-moves.tsv`, `folder-lines.tsv`, `assignment.tsv`, generators); `probes/` (replay and comparison tools); `test-selection-report.md`
- Design review report: `design-review-report.md` (ARCH-REV-007)
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report, revision record, or evidence, when applicable: `code-review-report.md` (CRR-003: CR-004 resolved upstream by DEC-016; CR-005, CR-006, CR-007 Local Fixes); `api-e2e-execution-coverage-report.md` (API-REV-001: API-04, API-05, API-07, API-08); `handoff-sr-010.md` (SR-010, SR-011). Earlier: CRR-001 and `handoff-sr-008.md` (IR-002).

## Current Implementation Summary

The repository now has `TEST-CATALOG.md` (65 groups, 715 folder lines, 3,573 test files since IR-002) and two commands, `pnpm check:test-catalog` and `pnpm test-catalog:files <ids>`. The 1,155 test files (and one snapshot) that sat in mixed folders moved into their groups' folders in seven area commits, with every path rewritten by a one-time move tool that verified each rewrite. The Studio API services object is built through one owner, `tests/helpers/studio-services.ts`. TESTING.md has the catalog additions, and the three skills and their templates (autobyteus-agents) have the Test Impact Plan, the Independent Group Pick, and Test Plan And Placement.

IR-003 (DEC-016): every file's layer key now names a command that runs it. `layerOf(path, runners)` reads the runner where the path does not decide it: a case module takes the probe that imports it (`web-phone-case`, or `web-probe-case:<probe> <arguments>` from the module's one `// test-catalog-run:` line), and a package file that only a non-`test` script names takes `package-script:<dir>#<script>`; the release recording tool and the devkit template's test get their own keys. `check:test-catalog` refuses a case module that no probe imports and a desktop case module without exactly one run line. Over all 46 keys, 0 of 3,573 files are listed under a command that does not run them (IMP-21).

- Implementation cycle: `Rework` (IR-003: the SR-010/SR-011 delta and CR-005, CR-006, CR-007)
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-003`
- Related solution revision IDs: SR-007 (IR-001), SR-008 and SR-009 (IR-002), SR-010 and SR-011 (IR-003)
- Related architecture-review revision IDs: ARCH-REV-003, ARCH-REV-005, ARCH-REV-007
- Related code-review revision IDs: CRR-001, CRR-002 (Pass), CRR-003
- Related API/E2E revision IDs: API-REV-001
- Related delivery revision IDs: N/A
- Triggering finding IDs: IR-003: CR-004 (via SR-010/SR-011, DEC-016; ARCH-REV-006 AR-014 at SR-011), CR-005, CR-006, CR-007; API-REV-001 F-1 (the key rule), F-2 (the `Code:` paths). IR-002: CR-001 (via DEC-015), CR-002, CR-003; AR-012, AR-013

Branches and commits:

- Superrepo worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-823-test-selection`, branch `codex/autobyteus-823-test-selection`, base `0c5c22e231` (`origin/personal` after the step 1 refresh):
  - `db1ef75bf8` the ticket package as received (committed unchanged before any change);
  - `2d7718b48f` `TEST-CATALOG.md`, `scripts/test-catalog/`, root scripts;
  - `90eb089d38` r01 server unit, architecture and journal; `459e4babbb` r02 server integration; `5a339b7669` r03 server E2E; `0378a4581a` r04 web stores, composables, utils, services, types; `cec271bf18` r05 web components, pages, demo; `8ecb7aee89` r06 web `tests/`, probes, phone cases, build-script tests and the 4 helper modules; `3f98840a1f` r07 Electron and autobyteus-ts;
  - `25eb2dfc7b` two references the move tool could not read (a path built from segments, a relative header path);
  - `90b66d0672` Nuxt ignores every `__tests__` folder (see Known Risks);
  - `7e083a99f9` the phone probe's case-ID guard reads case modules in any folder;
  - `f10556beeb` the services owner (REQ-007);
  - `2779ee958b` TESTING.md additions (`docs(testing)`);
  - `cdccb32188` TESTING.md: the Linux installer's layer key runs on Linux (`docs(testing)`);
  - `c699a1095a` IR-001 handoff, probes and evidence; `3598dd15a9` code review CRR-001; `3fddd7a65a` the SR-008/SR-009 package as received;
  - IR-002: `a2f80c7c35` the widened test-file definition, `layerOf` rows `node-test`, `android-unit`, `android-device`, `ios`, their tests, and `TEST-CATALOG.md` (`ios-app`, `android-app`, three `build-release` lines); `386f2a62a9` TESTING.md layer keys (`docs(testing)`); `b9c54ce83d` CR-002 and CR-003;
  - the IR-002 handoff, probe and evidence (`ec3b3cf68b`); then the reviews and the SR-010/SR-011 package, committed as received at `1e83e051c8`;
  - IR-003: `2ccbc00848` `layerOf(path, runners)`, `runnersIn`, the check's case-module refusals, CR-006, their tests and the 13 run lines; `8720c31f0d` CR-005 (`TEST-CATALOG.md` `Code:` paths) and CR-007 (comment paths in 25 server E2E files); `292600ae1f` TESTING.md layer keys (`docs(testing)`);
  - the last commit on the branch: this handoff, the revision record, the IR-003 probes and evidence.
- autobyteus-agents `/Users/normy/autobyteus_org/autobyteus-agents`, branch `se-test-catalog-plan` from `main` a94b134: `6a37f81`.

## Routing Classification (Mandatory)

- Task size (`Small`/`Medium`/`Large`): `Large`
- Architecture risk (`Low`/`High`): `High`
- Design classification section / evidence reference: `design-spec.md` "Task Size And Architectural Risk (Mandatory)" (lines 41–60)
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale for confirmation or change: 1,155 moves across every test layer, 67 referring files, a web build config change, a server test helper used by 9 files, TESTING.md and three role skills. The blast radius is the whole test library, as the design said.
- Selected route (`Direct API/E2E`/`Code Review`/`Solution Designer`): `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`. One implementation decision outside the listed files is recorded under Known Risks (the Nuxt ignore); it follows the design's intent (tests sit in group folders) and an existing rule in the same file.

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Implementation plans tests from the catalog; records the Test Impact Plan | `TESTING.md` "Using the test catalog"; autobyteus-agents implementation SKILL rule and `implementation-handoff-template.md` "Test Impact Plan" | Done; this handoff uses it |
| UC-002 | API/E2E picks independently first, then works from the union | api-e2e SKILL rule; `api-e2e-coverage-investigation-template.md` "Independent Group Pick" before the inventory | Done |
| UC-003 | Code review: Test Plan And Placement | code-reviewer SKILL (implementation and test-code review); `code-review-report-template.md` three category-11 rows | Done |
| UC-004 | Librarian places tests and adds groups | `TESTING.md` "Keeping the catalog true"; SKILL rules; `TEST-CATALOG.md` "How to use" | Done |
| UC-005 | `pnpm check:test-catalog`: exit 0 / 1 naming each problem / 2 | `scripts/test-catalog/check.mjs` over `catalog.mjs` | Exit 0 on the finished tree in 1.7 s (IMP-09); each refusal tested (IMP-09). IR-002: every test the repository has, iOS, Android, `node:test` and type tests included: 3,573 files, OK (IMP-19). IR-003: refuses a case module no probe imports and a desktop case module without exactly one run line (`caseModuleProblems`); a file deleted from disk but not from the index is not counted (CR-006); OK in 2 s (IMP-22, IMP-23) |
| UC-006 | `pnpm test-catalog:files <ids>` with layer keys | `scripts/test-catalog/files.mjs`; `layerOf` in `catalog.mjs` (18 rows since IR-002); TESTING.md layer-key table | IMP-10; IR-002 keys `node-test`, `android-unit`, `android-device`, `ios` and the type tests' `package:` key: IMP-19. IR-003: `layerOf(path, runners)` (20 rows) and `runnersIn`; every key's command runs every file under it (IMP-21); listings of the groups with new keys (IMP-23) |
| UC-007 | Every suite, probe and gate runs as before after the moves | 7 move commits; references and baselines; `nuxt.config.ts`; case-ID guard | IMP-06, IMP-08, IMP-11, IMP-13, IMP-15, IMP-16 |
| UC-008 | Base refresh before the moves; after them the check refuses misplaced incoming tests | Step 1 refresh (IMP-01); the check is a cheap gate | Done |
| UC-009 | Removed upstream | — | Unchanged |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- `TEST-CATALOG.md`: generated by `catalog/generate_test_catalog_md.py` from `catalog/folder-lines.tsv` (63 groups, 707 lines including `scripts/test-catalog/` under `others`), then edited by hand at IR-002 (the definition paragraph; groups `ios-app` after `phone` and `android-app` after it; `build-release` + `autobyteus-web/scripts/{electron-e2e,electron-launch,isolated-app}/__tests__/`): 65 groups, 715 lines.
- `scripts/test-catalog/catalog.mjs` (parse, resolve, `layerOf`, test-file definition; IR-002: `isTestFile` takes `*.type-test.ts`, `*.node-test.mjs`, `autobyteus-ios/**/*Tests.swift`, `autobyteus-android/app/src/{test,androidTest}/**/*Test.kt`; `layerOf` rows 1, 15, 16, 17), `check.mjs`, `files.mjs`, `catalog.test.mjs`, `commands.test.mjs`; root `package.json` scripts `check:test-catalog`, `test-catalog:files`.
- Moves: `catalog/move-list.tsv` (1,151) and `catalog/helper-moves.tsv` (4 library modules into `autobyteus-web/tests/e2e/helpers/`), one snapshot (`collaboration-prompt-sections.test.ts.snap`). Logs, reports and review lists: `evidence/IMP-06-moves/<run>-{log,review}.tsv`, `<run>-report.txt`, `<run>-manual-log.tsv`.
- Referring files changed by the tool and by hand: typecheck baselines (server and web, re-sorted), `autobyteus-web/package.json`, `nuxt.config.ts` excludes, `tsconfig.cross-package-tests.json`, `scripts/release_smoke.py` and its test, `scripts/check-declared-imports.mjs`, `scripts/check_repository_artifact_hygiene.py`, `test-support/live-e2e/run-live-e2e.mjs`, docs, file headers.
- `autobyteus-web/nuxt.config.ts`: `ignore` now `**/__tests__/**` (was `layouts/__tests__/**`).
- `autobyteus-web/tests/e2e/helpers/mobile-shell-case-ids.mjs` (`caseModulesOf` returns relative specifiers), `tests/e2e/phone/mobile-shell-probe.mjs` (resolves them), `tests/e2e/__tests__/phone/mobile-shell-case-ids.spec.ts` (new case: a module in another folder; the guard lists every imported case module).
- IR-003: `scripts/test-catalog/catalog.mjs` `runnersIn(root, files)` (`probeOf` through static, dynamic and case-to-case imports; `runArgsOf` from the run line; `scriptsOf`; `hasPackageJson`; `packageJsonIn` removed), `scriptNames`, `layerOf(path, runners)` rows 3 `server-release-record`, 9 (`caseModuleKey`), 19 `devkit-template`, 20 (`packageKey`); `listTestFiles` keeps only files on disk. `check.mjs` `caseModuleProblems`; `files.mjs` builds the runners. The 13 desktop case modules each gained one `// test-catalog-run:` line (values in `IMP-21`).
- `autobyteus-server-ts/tests/helpers/studio-services.ts` (new; `studio-reads.ts` removed); `tests/e2e/helpers/studio-application-api-services.ts`; the 8 tests REQ-007 names.
- `TESTING.md`: "Using the test catalog", "Keeping the catalog true", the layer-key table, the cheap gate.
- autobyteus-agents: implementation-engineer `SKILL.md` and `implementation-handoff-template.md`; api-e2e-engineer `SKILL.md`, `api-e2e-coverage-investigation-template.md`, `testing-guideline-template.md`; code-reviewer `SKILL.md`, `code-review-report-template.md`; `shared/reusing-test-results.md`.
- Ticket probes added: `probes/suite_runs.sh`, `apply_moves.mjs`, `move_areas.sh`, `manual_edit.py`, `manual_edits.sh`, `reference_sweep.py`, `compare_runs.py`, `pattern_use_search.sh`, `resolve_mjs_imports.mjs`, `script_paths.py`, `final_replay.sh`, `phone_guard_proof.sh`, `moved_probes.sh`, `fresh_clone_typecheck.sh`, `live_preflight.sh`; `catalog/generate_test_catalog_md.py`; `catalog_replay.py` gained `--catalog`.

## Important Assumptions

- The move list, helper moves and folder lines at 0c5c22e231 equal the reviewed ones (IMP-01), so the reviewed assignment holds without librarian picks for incoming tests.
- The baseline's non-zero suites fail for reasons outside this ticket, and identically after the change (IMP-08 compares them): FU-001–003.

## Known Risks

- **Nuxt `ignore` widened to `**/__tests__/**` (90b66d0672).** Not in the design's file list, found by the first web test run after the moves: `@nuxt/test-utils` lifts Nuxt's default ignore of spec files, so under test every spec in a `components/**/__tests__/` folder was registered as a component (736 in `.nuxt/components.d.ts`). A spec named after its group folder (`components/progress/__tests__/compaction/CompactionActivityItem.spec.ts`; 7 such files) makes Nuxt's component name scan (`resolveComponentNameSegments`) leave holes in the name array, and the whole web suite failed at startup (`TypeError: Cannot read properties of undefined (reading 'toLowerCase')` in `scule` `kebabCase`). The same file already ignored `layouts/__tests__/**` because tests are not app source; the rule now covers every `__tests__` folder. Effects checked: web typecheck unchanged (85 test-file errors in 35 files, the baseline); production builds already ignore spec files, so the only production-visible change is that `components/settings/token-usage/analytics/__tests__/tokenUsageAnalyticsTestFixtures.ts` is no longer registered as a (never-used) component. The full web suite's equality is in IMP-08. The librarian rule (name a test after what it proves, in its group's folder) will keep producing such names, so a narrower fix (renaming 7 files) would not hold.
- **Paths the move tool cannot read.** The tool rewrites relative specifiers and file-relative path literals; it does not follow a folder derived into another constant or a path built from separate segments. The reference sweep's file-name checks found two (25eb2dfc7b) and the case-ID spec; its list of bare file names in code is read by hand (IMP-06 sweep output: the rest are prose in docs). Any other such use would fail its own test in IMP-08.
- **Former `studio-reads` users and the inert fills (design residual risk).** `team-run-token-usage-rollup` and `application-run-single-stop.integration` moved from an inert `{}` fill to the throwing fill, as did `run-file-changes-api.integration` (all `{}`) and the `{}` delegation services of the two definition GraphQL tests. Their results: IMP-08 (and the focused run before it, all 8 passed).
- **`tests/release` gets layer key `server-unit`** (design residual risk): resolved at IR-003; its key is `server-release-record`, whose command (`migrations:record-released`) runs it (IMP-21).
- **Gates that fail on the base, identically on the branch** (each run on both, not fixed here): the live preflight (FU-008, urgent), the fresh-clone server typecheck (FU-007), three web browser probes (FU-006), and the base failures of the after-run (FU-001, FU-002). The live suites' moved files were therefore proven by resolution and skip counts, not by a live run.
- **`origin/personal` moved during the round** to `f711865e43` (one commit, ticket documents of autobyteus-820 only: `git diff --stat HEAD...origin/personal` touches `tickets/` alone). Not merged; nothing to rerun for it. Design step 13 applies at the next merge: `check:test-catalog`.
- **IR-002 base check:** `origin/personal` is now `959831e764` (3 commits ahead of the branch's base): outside `tickets/` it changes only `.github/release-notes/release-notes.md` and the version in `autobyteus-web/package.json` (the 1.5.16 release), and adds no test file. Not merged in this round; delivery's merge runs `check:test-catalog` (design step 13).
- **A run line is kept true by the module's author (SR-011).** The check enforces one `// test-catalog-run:` line per desktop case module, not its effect. The 13 values were read from each probe's parser and the module's ids (IMP-21 prints each module's ids, its key and the probe lines read); no gated desktop module was run here (each needs the desktop app stack; the 13 gates were read, as the design allows).
- **Untracked `dist/` folders in the worktree, not mine:** `applications/brief-studio/dist`, `autobyteus-application-{backend-sdk,devkit,frontend-sdk,sdk-contracts}/dist`, created at 10:02 and 12:45 today, before this round's runs (built by another stage's checks). Left in place and kept out of the commits.
- **IR-003 base check:** `origin/personal` is `fba99dbaf6` (the autobyteus-98 merge and the 1.5.16 release). Outside `tickets/` it changes 7 files (`agent-turn-runner.ts`, `non-tool-record-lines.ts`, three docs, release notes, the web version) and adds, moves or deletes no test file, so the catalog and the keys are unaffected. Not merged in this round; delivery's merge runs `check:test-catalog` (design step 13).
- **The new keys' commands were not run for iOS and Android** (design: not in this ticket): `ios`, `android-unit` and `android-device` name the commands of `autobyteus-ios/README.md` and `autobyteus-android/README.md` (lines 108, 115); the catalog only places the files. The 13 `node-test` files pass with their key's command (IMP-19); no package script runs them yet (FU-009).

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Refactor` (the library) plus `Behavior Change` (where test plans are recorded)
- Reviewed root-cause classification: `File Placement Or Responsibility Drift` and `Duplicated Policy Or Coordination`
- Reviewed refactor decision (`Refactor Needed Now`/`No Refactor Needed`/`Deferred`): `Refactor Needed Now`
- Implementation matched the reviewed assessment (`Yes`/`No`): `Yes`
- If challenged, routed as `Design Impact` (`Yes`/`No`/`N/A`): `N/A`
- Evidence / notes: the folders now hold one group each (`check:test-catalog` OK); the services name list and fill have one owner (IMP-07).

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None` (no old paths kept, no re-export shims for moved helpers).
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 17): `Yes` (`runViewChildren` and the per-test throwing Proxies at the 8 sites; `studio-reads.ts`; the E2E helper's own list and fill).
- Dead code found elsewhere, added to `follow-ups.md`: FU-004 (`runViewChildren` in the container's own unit test; withdrawn into CR-002 and removed at IR-002, `b9c54ce83d`), FU-005 (a web script naming a deleted probe). `follow-ups.md` also holds the base failures found by the checks: FU-001, FU-002 and FU-008 (urgent), FU-003, FU-006, FU-007.
- Shared structures remain tight (no one-for-all base or overlapping parallel shapes introduced): `Yes`
- Canonical shared design guidance was reapplied during implementation, and file-level design weaknesses were routed upstream when needed: `Yes`
- Deviations from a design principle decided during implementation, each with the principle and why the reason holds for this case: `None`
- Changed source implementation files stayed within proactive size-pressure guardrails: `Yes` (`catalog.mjs` 257 effective lines at IR-003, was 196; `check.mjs` 50, `files.mjs` 53; the other changes are tests, configs and docs).
- Notes: the move tool and its helpers are one-time ticket probes, not repository code.

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected`
- Design-spec decision reference: "Persisted Data / State Transition Decision"
- Implementation follows the approved decision without an unapproved migration or version-specific runtime fallback: `Yes`
- Direct-use evidence or discard/rebuild result, when applicable: N/A
- Migration implementation and focused checks, only when `Migration Required`: N/A
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- macOS (Darwin 25.5), node v22.23.1, pnpm 10.28.2, Python 3, Go. The machine was shared and loaded (load average 8–45 during the runs; each row records it); one heavy run at a time, web `--maxWorkers=2`.
- Suites run under `env -i` with a temporary HOME (`probes/suite_runs.sh`), because the agent shell leaks `AUTOBYTEUS_*`, `DB_NAME`, `ENABLE_*` and `APP_ENV`. pnpm needs `COREPACK_HOME` passed through.
- `autobyteus-message-gateway` has its own lockfile and was not installed in this worktree; `pnpm install --frozen-lockfile --offline` there (untracked `node_modules` only) before its baseline row.
- The baseline's first `server-typecheck` row exited 1 for an environment reason: the frontend SDK `dist` was not built yet when it ran (`TS2307 Cannot find module '@autobyteus/application-frontend-sdk'` in `applications/brief-studio`); `test:integration:prepare` built it later in the same run. The base was re-run before any change (second row, exit 0, 848 in 275 = baseline). `compare_runs.py` reads the last row per suite.
- The Linux installer's Go tests are Linux-only (`_linux.go`); on macOS `go test ./...` fails to build those packages, identically before and after (exit 1 both; the 29 tests that build pass both: IMP-08). TESTING.md's layer-key row now says to run it on Linux (cdccb32188).
- The application restarted (an update) during the after-run, after the SDK contracts suite; the last three suites (scripts-node, scripts-python, web-linux-install) were run alone with `suite_runs.sh <suite…>` into the same folder. `IMP-08-after/runs.tsv` shows each suite once.
- The base probe runs (IMP-16) and base gates (IMP-17, IMP-18) used a detached checkout of 0c5c22e231 at `/tmp/ab823-base-wt` (`pnpm install --frozen-lockfile`, `nuxi prepare`; the SDK contracts package built for the second diagram run) and fresh clones at `/tmp/ab823-fresh{,-base}`; all removed afterwards.

## Test Impact Plan

This ticket moves tests rather than changing product behavior, so its plan is the design's whole-library comparison, recorded here in the new section's shape.

Picked groups: all 63. The moves touch every group's tests, and REQ-006 requires every suite to run the same tests with the same results.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| all 63 (`others` included) | The change moves test files of every group and rewrites their paths | Test-library reorganization (TESTING.md "Expand only for a stated reason": the impact spans every suite) |

Unaffected areas: none. Product source is unchanged except `nuxt.config.ts`'s ignore list.

Search: names the change removes or renames, and owners it changes.

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| 1,155 old test paths | `probes/reference_sweep.py` (root and package forms; file names under a wrong folder; bare file names in code) | 0 remaining references (IMP-06) |
| `studio-reads`, `runViewChildren`, `configureStudioApplicationApiServices` construction | `git grep -n "configureStudioApplicationApiServices\|studio-reads\|runViewChildren" -- autobyteus-server-ts/tests` | The E2E helper, 8 tests, the container's own unit test (kept direct; its `runViewChildren` removed at IR-002, CR-002: 0 files left, IMP-19) |
| `caseModulesOf` | `git grep -n caseModulesOf` | The probe and its spec |
| Pattern-based test path uses (design step 4) | `probes/pattern_use_search.sh` | IMP-04: guards still match one level down; `caseModulesOf` and its spec need the change; one snapshot moves |

Coverage decisions:

| Test Path Or Case | Group | Decision (`Still Valid`/`Needs Update`/`Replace`/`Stale / Remove`/`Add`) | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| Every moved test | its group | `Still Valid` (moved, paths rewritten) | AC-006, AC-012 | Same tests, same results (IMP-08) |
| `tests/e2e/__tests__/phone/mobile-shell-case-ids.spec.ts` | `phone` | `Needs Update` + `Add` one case | AC-012 | The guard reads case modules in other folders |
| The 8 REQ-007 tests and the E2E helper | their groups | `Needs Update` | AC-008 | Build the services object through the owner |
| `scripts/test-catalog/catalog.test.mjs`, `commands.test.mjs` | `others` | `Add` | AC-003, AC-004 | The new commands |
| `scripts/tests/test_release_smoke.py` | `build-release` | `Needs Update` (paths in a log fixture) | AC-007 | Names moved E2E suites |

- Selected to run: IMP-03 (before), IMP-08 (after), IMP-07, IMP-09 … IMP-16.

**IR-002 plan** (the SR-009 delta, CR-002, CR-003). Picked groups:

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `others` | `scripts/test-catalog/` changes (`isTestFile`, `layerOf`) | — |
| `ios-app`, `android-app` (new) | Their files are placed; no file of theirs changes | — |
| `build-release` | Gains the three `autobyteus-web/scripts/*/__tests__/` lines (13 `node-test` files) | — |
| `app-sdks` | Its 4 type tests become test files; its lines already cover them | — |
| `app-pages` | CR-002 edits `tests/unit/api/graphql/app-pages/studio-application-api-services.test.ts` | — |

Unaffected: every other group. No test file moves; `nuxt.config.ts` changes a comment only (CR-003).

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `scripts/test-catalog/catalog.test.mjs` "isTestFile" | `others` | `Needs Update` (cases added) | AC-001, AC-002 | Each new kind, both Android source sets, and the three helpers that are not tests |
| `scripts/test-catalog/catalog.test.mjs` "layerOf" | `others` | `Needs Update` (cases added) | AC-004 | One case per new row (`node-test` twice: under `scripts/` and under server `tests/`) and the type tests' `package:` key |
| `studio-application-api-services.test.ts` | `app-pages` | `Needs Update` | CR-002 | Dead `runViewChildren` entry removed |

- Selected to run: IMP-19 (catalog tests on the new and the previous `catalog.mjs`, the check, the listing, the 13 `node-test` files, the CR-002 test, the server typecheck).

**IR-003 plan** (the SR-010/SR-011 delta, CR-005, CR-006, CR-007). Picked groups:

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `others` | `scripts/test-catalog/` changes (`layerOf`, `runnersIn`, the check, `listTestFiles`) | — |
| `settings`, `projects`, `collaboration`, `run-settings`, `run-history`, `skills`, `mcp-and-tool-lists`, `workspaces` (the groups of the 13 desktop case modules) | One comment line added to each module; their keys change | — |
| `migrations`, `app-sdks` | The release recording tool's, the devkit template's and the 4 `test:engine-config` files' keys change | — |
| `antigravity-runtime` (11), `autobyteus-runtime` (2), `collaboration` (3), `agent-runs`, `agent-tools`, `claude-runtime`, `computers`, `memory`, `runtime-management`, `runtime-switch`, `token-usage`, `work-journal` (1 each): the 25 server E2E files | CR-007 edits comments only | — |
| `user-files`, `terminal`, `app-runtime`, `app-config`, `settings` | CR-005 edits their `Code:` text only; no file of theirs | — |

Unaffected: every other group. No test file moves; no product file changes.

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `catalog.test.mjs` "layerOf" | `others` | `Needs Update` | AC-004 | Takes `runners`; `tests/release/…` is `server-release-record`; adds `devkit-template` |
| `catalog.test.mjs` row 9, row 20, `scriptNames`, `runnersIn` on a temporary tree | `others` | `Add` | AC-004, DEC-016 | Phone, desktop with arguments, `(none)`, through a case module, undeclared, orphan; `test` names the file, another script does, none does; static, `../` and dynamic imports, run lines |
| `commands.test.mjs` files listing; the CR-006 case; both refusals; the phone module needing no line | `others` | `Needs Update` + `Add` | AC-002, AC-004, CR-006 | The listing shows `web-probe-case:…`; a plain `rm`; the check's exit 1 messages |

- Selected to run: IMP-21 (the AC-004 proof over every key), IMP-22 (the new tests against the previous sources and two reversions), IMP-23 (the case modules' syntax, the server typecheck for CR-007, the check, the tests, the listings); IMP-20 (CR-007's tool).

## Checks Run

Evidence files are under `evidence/`. Each text file starts with a header (command, commit, date, load).

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result (`Pass`/`Fail`) | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | Step 1 refresh: fast-forward to `origin/personal`; rerun `build_catalog.py`, `move_list.py`, `catalog_folder_lines.py` into a scratch folder; compare with `catalog/` | 0c5c22e231 | macOS | Catalog inputs | UC-008 | Pass | `IMP-01-refresh-equal.txt` | `assignment.tsv: EQUAL`, `move-list.tsv: EQUAL`, `folder-lines.tsv: EQUAL` |
| IMP-03 | Baseline: `probes/suite_runs.sh . evidence/IMP-03-before` (20 suites under `env -i`, JSON / junit / `-v` / go JSON per suite); then `server-typecheck` and `message-gateway` rerun on the base | 0c5c22e231 | macOS, `env -i`, temp HOME | Every Vitest, node-test, Python and Go suite; both typechecks | AC-006 | Pass (recorded; base failures listed) | `IMP-03-before/runs.tsv`, `<suite>.log`, `<suite>.json` … | `runs.tsv`: last row per suite; base failures: server-e2e 1 (FU-002), web-electron 1 (FU-003), native-input-history load error (FU-001), web-linux-install Linux-only build |
| IMP-04 | `probes/pattern_use_search.sh` (design step 4) | 0c5c22e231 | macOS | Guards, scripts, configs reading test paths by pattern | AC-007, AC-012 | Pass | `IMP-04-pattern-use-search.txt` | Sections 1–5; read in "Step 4 search result" below |
| IMP-05 | `pnpm check:test-catalog` before the moves; `node --test scripts/test-catalog/*.test.mjs` | 2d7718b48f (staged) | macOS, node 22 | The check on the pre-move tree | AC-002, design step 2 | Pass | `IMP-05-pre-move-catalog-check.txt` | `uncovered test files: 1155`, `missing folders: 365`, `other problems: 0`, `refused files equal to move sources: YES` |
| IMP-06 | `probes/move_areas.sh .` (7 runs: `apply_moves.mjs` + `manual_edits.sh` + commit); `manual_edit.py` for r08; `probes/reference_sweep.py .` | 90eb089d38 … 3f98840a1f, 25eb2dfc7b | macOS | Every moved file's rewrites, references, hand edits | AC-005, AC-006, AC-007, AC-012 | Pass | `IMP-06-moves/<run>-report.txt`, `-log.tsv`, `-review.tsv`, `-manual-log.tsv`; `IMP-06-reference-sweep.txt` | Each report: `failed checks 0; unresolved before the move 0`; sweep: `0 hit(s)`, `0 file name(s) under a wrong folder` |
| IMP-07 | `pnpm exec tsc -p tsconfig.tests.json --noEmit` with the source type unchanged, then with a service removed, then with one added (each reverted) | f10556beeb (uncommitted step 6 at the time) | macOS, tsc 5.9.3 | `tests/helpers/studio-services.ts` name list | AC-008, REQ-007 | Pass | `IMP-07-services-name-list-typecheck.txt` | `studio-services.ts errors: 0`; `TS2353 … 'applicationAgentActivity' does not exist`; `TS2741 Property 'addedProbeService' is missing`; `reverted: source unchanged` |
| IMP-08 | After-run: `AFTER=1 probes/suite_runs.sh . evidence/IMP-08-after` (`CI=true`), then `python3 -I probes/compare_runs.py . 0c5c22e231 HEAD evidence/IMP-03-before evidence/IMP-08-after evidence/IMP-06-moves --expected <the 8 REQ-007 tests, the case-ID spec, the phone probe> --added-junit scripts-node=evidence/IMP-08-added-scripts-node.junit.xml` | 2779ee958b (suites to the SDK contracts), cdccb32188 (last three; TESTING.md only between them) | macOS, `env -i`, temp HOME, `CI=true`, load 9–29 | Every suite; content of every test file against the base plus logged edits; snapshots | AC-006, AC-008, UC-007 | Pass | `IMP-08-after/runs.tsv`, `<suite>.log/.json/.junit.xml`; `IMP-08-compare.txt` | `test files after: 3500; content byte-equal 2441; equal after the logged edits 1047; new 2`; every suite `files N -> N; tests N -> N`, equal statuses (web-nuxt 7165 -> 7166: the case-ID spec's new case); `added 0 unchecked 0` on every Vitest suite; the moved snapshot `byte-equal`; the 2 differences read at the end: timestamped `it.each` names in an unchanged file, and FU-003's base flake passing |
| IMP-09 | `time pnpm check:test-catalog`; `node --test --test-reporter=spec scripts/test-catalog/*.test.mjs` | 2779ee958b | macOS, node 22, load 27 | `scripts/test-catalog/` | AC-002, AC-003, UC-005 | Pass | `IMP-09-catalog-check-and-tests.txt` | `3500 test files in 63 groups, 707 folder lines; OK`, `real 1.70`; `pass 21`, `fail 0`; one test per refusal |
| IMP-10 | `pnpm test-catalog:files build-release phone desktop-shell migrations`; an unknown id; no id | 2779ee958b | macOS | `files.mjs`, `layerOf` | AC-004, UC-006 | Pass | `IMP-10-test-catalog-files.txt` | keys server-unit, server-integration (`.integration.test.ts` migration tests), server-e2e, server-starter, web-nuxt, web-electron, web-probe, web-phone-case, scripts-python, scripts-node, web-linux-install; `unknown group id(s): no-such-group`, `exit 1` |
| IMP-11 | `node --experimental-import-meta-resolve probes/resolve_mjs_imports.mjs .` | 2779ee958b | macOS, node 22.23.1 | Every moved `.mjs` (probes, cases, helpers) | AC-012 | Pass | `IMP-11-mjs-import-resolve.txt` | `159 moved .mjs files; 1317 … imports … 0 failure(s)`; 1 browser path listed |
| IMP-12 | `probes/final_replay.sh . evidence/IMP-12-final-replay` (two picks by claude-sonnet-5-5 through the test vault on `TEST-CATALOG.md`; union; search) | 2d7718b48f (catalog) | macOS, test vault | `TEST-CATALOG.md` as the planning map | AC-011, REQ-010 | Pass | `IMP-12-final-replay/report.txt`, `a/`, `b/`, `union/` | `UNION changed/removed 186/197 = 94.4%`; search `finds 2 of the catalog's 11 misses` (188/197 = 95.4%); incidents `UNION … 12/12 = 100.0%` |
| IMP-13 | `python3 -I probes/script_paths.py .` | 2779ee958b | macOS | File paths in the root, web, server and autobyteus-ts package scripts | AC-007 | Pass | `IMP-13-package-script-paths.txt` | `143 file paths … 4 missing`, each read: 3 probe false positives, 1 base-broken script (FU-005) |
| IMP-14 | `python3 scripts/check_licensing.py`; `python3 scripts/check_repository_artifact_hygiene.py`; `pnpm check:module-cycles --ticket` | 2779ee958b | macOS | Cheap gates | AC-007 | Pass | `IMP-14-cheap-gates.txt` | `Licensing is consistent.`; `hygiene check passed`; `no new reciprocal folder pair (exit 0)` |
| IMP-15 | `probes/phone_guard_proof.sh . evidence/IMP-15-phone-guard-proof.txt`: give `orgs/desktop-org-composer-cases.mjs` the probe's own ID `MSP-01`, run the phone probe, restore; then read the unchanged files | cdccb32188 | macOS, `env -i`, temp HOME | Phone probe case-ID guard over case modules in other folders | AC-012, design step 8 | Pass | `IMP-15-phone-guard-proof.txt` | `duplicate case IDs MSP-01 (mobile-shell-probe.mjs, desktop-org-composer-cases.mjs)`, `exit 1 after 1 s`, `output dir created: no`, `restored: module unchanged`, `39 files read; duplicates: []` |
| IMP-16 | `probes/moved_probes.sh <worktree> <dir> notice-row-presentation agent-team-detail diagram-zoom-viewer` on the branch and on a base checkout; `CASES=MSP-01,MSP-102,MSP-103,MSP-684-1 … mobile-shell` (with `build:mobile-web`), then `--cases=MSP-685-1` | cdccb32188; base 0c5c22e231 | macOS, `env -i`, temp HOME, system Chrome | Moved probes of three groups (conversation-view, teams, user-files) and the phone probe with case modules in `phone/`, `agent-runs/`, `orgs/`, `conversation-view/` | AC-012, design step 8 | Pass (the same results as the base) | `IMP-16-moved-probes/summary.txt` and the folders it names | summary table: `Same? Yes` on each probe; `mobile-shell probe: Pass` with `MSP-01 Pass`, `MSP-102 Pass`, `MSP-103 Pass`, `MSP-684-1 Pass`; `phone-685/run.log`: `MSP-685-1 Pass` |
| IMP-17 | `probes/fresh_clone_typecheck.sh . <commit> <clone> <file>` (clone `--no-local`, `pnpm install --frozen-lockfile` alone, web and server typecheck) on the branch and on the base | cdccb32188; base 0c5c22e231 | macOS, `env -i`, temp HOME | DESIGN.md rule 12: the changed `tsconfig`/`nuxt.config.ts`/baselines on a clean tree | design step 9 | Pass (web); server fails identically on the base (FU-007) | `IMP-17-fresh-clone-typecheck.txt` (+ `.install.log`, `.web-typecheck.log`, `.server-typecheck.log`), `IMP-17-fresh-clone-typecheck-base.txt` | web: `test-file errors: 85 in 35 files (baseline 85 in 35 files)`, `[typecheck] PASS`; server both: `production errors: 1` (`TS2307 … '@autobyteus/application-frontend-sdk'`), `test-file errors: 848 in 275 files (baseline 848 in 275 files)` |
| IMP-18 | `probes/live_preflight.sh <worktree> <file>`: `pnpm test-vault status`, `pnpm test:e2e:real:preflight`, with `AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault`, on the branch and on the base | cdccb32188; base 0c5c22e231 | macOS, `env -i`, temp HOME, test vault | The live harness on the moved `tests/e2e/secret-management/node-access/real-e2e-provider-capabilities.e2e.test.ts` | design step 9 | Fail on both, identically (FU-008) | `IMP-18-live-preflight.txt(.full.log)`, `IMP-18-live-preflight-base.txt(.full.log)` | both: `Tests  16 failed (16)`, `Error: TEST_GRAPHQL_REQUEST_FAILED`; the branch run finds the test at its new path |

| IMP-19 | `probes/sr009_checks.sh . evidence/IMP-19-sr009-catalog-and-local-fixes.txt`: catalog tests; the same `catalog.test.mjs` against `c699a1095a:scripts/test-catalog/catalog.mjs`; `time pnpm check:test-catalog`; `pnpm test-catalog:files ios-app android-app build-release` and `app-sdks`; `node --test` on the 13 `*.node-test.mjs`; the Studio services container's unit test; server typecheck | `b9c54ce83d` (tree equal; the script ran on the uncommitted tree of the same content before the three IR-002 commits) | macOS, `env -i`, temp HOME, load 3.5 | `isTestFile`, `layerOf`, `TEST-CATALOG.md`, the `node-test` key's command, CR-002 | AC-001, AC-002, AC-004, CR-001 (DEC-015), CR-002 | Pass | `IMP-19-sr009-catalog-and-local-fixes.txt` | `# pass 21`, `# fail 0`; previous `catalog.mjs`: `not ok 1 - isTestFile` (`expected: true`, `actual: false`) and `not ok 14 - layerOf` (`expected: 'node-test'`, `actual: 'web-nuxt'`); `3573 test files in 65 groups, 715 folder lines; OK`, `real 0.84`; `ios (28)`, `android-device (9)`, `android-unit (19)`, `node-test (13)`; the 4 type tests under `package:autobyteus-application-{backend,frontend}-sdk`; `# tests 78`, `# pass 78`; `15 passed (15)`; `test-file errors: 848 in 275 files (baseline 848 in 275 files)`, `[typecheck] PASS`; `runViewChildren left in the server: 0 file(s)`; section 7: `0` on each of the 17 held-out tickets |

- Base merged this round: `No` (the step 1 refresh was a fast-forward to 0c5c22e231 before any change; IMP-01). IR-002 and IR-003: `No` (see Known Risks, "IR-002 base check" and "IR-003 base check").
- IR-002 reruns, and why only these: the changes reach the catalog tool and its catalog (IMP-19 reruns IMP-09/IMP-10's checks), one server unit test file and a comment. Not rerun: the suites of IMP-03/IMP-08 (no test file, product file or config value changed; the server typecheck covers the edited test file), the probes and gates IMP-11 … IMP-18 (nothing they read changed; the `nuxt.config.ts` edit is a comment), the final replay IMP-12 (none of its 17 held-out tickets changes a test file of the new kinds, so their expected test lists stay the same: IMP-19 section 7, `0 holdout-…` on every row).
- Not run, and why:
  - the gated live suites (`RUN_*`): the preflight fails on the base (FU-008);
  - `pnpm release:test --ref <branch>`: delivery's, before the merge (design step 9);
  - the phone probe's other cases and the other moved probes: their modules resolve (IMP-11) and the guard reads every case module (IMP-15); five cases across four folders ran (IMP-16);
  - `codegen:check`: no GraphQL document or schema changes.
- IR-003 reruns, and why only these: the changes reach the catalog tool, `TEST-CATALOG.md` text, one comment line in each of 13 case modules and comment text in 25 server E2E files. IMP-21 to IMP-23 cover them. Not rerun: the suites of IMP-03/IMP-08 and the typecheck of the web (no executable line of a test, product file or config changed: IMP-23 shows the case modules' only added lines are run lines and the server files' changed lines are comments; the server typecheck ran anyway, 0 errors); the probes IMP-11, IMP-15, IMP-16 (a comment line changes no import or case; `node --check` passes on the 13); the replay IMP-12 (the catalog's groups and lines are unchanged; only keys and `Code:` text changed); the gated desktop modules under their run arguments (read, not run: see Known Risks).
| IMP-20 | `python3 -I probes/fix_comment_paths.py <repo>` (dry run), then `--apply`: the API-04 list of relative paths in comments, mapped through the rename map `0c5c22e231..c699a1095a`, each target checked to exist and to occur once on its line | 8720c31f0d (run on the uncommitted tree of the same content) | macOS | Comments of the 25 moved server E2E files | CR-007, API-04 | Pass | `IMP-20-cr007-comment-paths.txt` | `references 29; files 25; problems 0`; `applied to 25 file(s)`; diff `29+/29-`; the note on `agy-capsule-tool-registry.e2e.test.ts:122` |
| IMP-21 | `probes/key_command_proof.sh <repo> <file>` (`key_command_proof.mjs` under `env -i`, temporary HOME): per key, `vitest list --filesOnly` with the key's selection; each `package:`/`package-script:` file named, globbed, selected by its vitest or compiled by its `tsc`; per-file, glob, `unittest` load, `go list`, Gradle source set, `project.yml` target and template reads; each case module's ids against its run arguments and its probe's gate | 2ccbc00848 … 292600ae1f (run on the uncommitted tree of the same content, on 1e83e051c8) | macOS, `env -i`, temp HOME, load 55 | `layerOf`, `runnersIn`, the run lines, every key's command | AC-004, REQ-005, DEC-016 | Pass | `IMP-21-ac004-per-key-proof.txt` | summary table: `not run` 0 on every row; `keys 46; files 3573; files checked 3573; not run 0`; `keys without a check: none`; `selected-but-keyed-elsewhere 0` on each Vitest key; each case module's `ids …; --cases names exactly them: true` and its `gate:` line |
| IMP-22 | `probes/mutation_ir003.sh <repo>`: the IR-003 tests against `ec3b3cf68b`'s `catalog.mjs`/`check.mjs`/`files.mjs`; against the IR-003 sources (control); with CR-006 reverted; with the case-module refusals removed | as IMP-21 | macOS, node 22 | The new test cases | AC-002, AC-004, CR-006 | Pass (each mutation fails its cases) | `IMP-22-ir003-mutation.txt` | A: `not ok` on `catalog.test.mjs` (load: the new exports), the plain-`rm` case, both refusal cases and the listing; B: `# pass 27`, `# fail 0`; C: `not ok 20 … (a plain rm)`; D: `not ok 21`, `not ok 22` |
| IMP-23 | `probes/ir003_reach_checks.sh <repo>`: `node --check` on the 13 modules; their added lines; CR-007's changed lines; `pnpm -C autobyteus-server-ts typecheck`; `pnpm check:test-catalog`; catalog tests; `pnpm test-catalog:files` for 8 groups (key headers) | as IMP-21 | macOS, load 55 | The case modules, the server test files, the check and the listing | AC-002, AC-004, CR-005, CR-007 | Pass | `IMP-23-ir003-reach-checks.txt` | `modules 13; failed 0`; `added 13; deleted 0`; `added lines other than a run line: 0`; `changed lines not led by a comment marker: 2` (the note at the end); typecheck `exit 0`, `error lines 0`; `3573 test files in 65 groups, 715 folder lines; OK`; `# pass 27`; the new keys under `settings`, `projects`, `collaboration`, `run-settings`, `app-sdks` |

- Evidence over 1 MB in `IMP-03-before/` and `IMP-08-after/` is gzipped (`<file>.gz`); `compare_runs.py` reads either form.

### Step 4 search result (design step 4, IMP-04)

- Specifier parsers in the architecture tests parse product source, not test paths.
- `caseModulesOf` (`mobile-shell-case-ids.mjs`) and its spec read only `./x-cases.mjs` imports: changed (7e083a99f9).
- One snapshot (`collaboration-prompt-sections.test.ts.snap`) belongs to a moved test and moved with it; the parity tests use inline snapshots.
- `readdir` uses read runtime data or walk recursively.
- Guards matching `__tests__`, `tests/` or the probe folder (`guard-localization-boundary.mjs:54`, `localizationLiteralAudit.mjs:13`, `mobile-build-checks.mjs:47`, `prepare-server.mjs:275`, web `typecheck.mjs:40-43`, `check-declared-imports.mjs:45`) still match one level down.
- Text references in root files naming package-relative paths (`release_smoke.py`, its test, `check-declared-imports.mjs`, `run-live-e2e.mjs`, docs) were fixed by hand and logged (`IMP-06-moves/*-manual-log.tsv`).
- Found later, not by the search (the move tool's limits; see Known Risks): Nuxt's component scan of spec files under test; a path built from segments; a relative header path.

## Frontend Rendered-Result Check (When Applicable)

`Not Applicable`: no rendered UI changes. The web change is test placement and Nuxt's source scan ignore list; the moved browser probes and the phone probe are run as checks (IMP-15, IMP-16), not as UI review.

## Downstream Coverage Hints / Suggested Scenarios

- Read `evidence/IMP-08-compare.txt` first: per suite, the same files, names and statuses, and the content check of every test file against the base plus logged edits.
- Use the catalog on this ticket: the Independent Group Pick is "all groups" for the same reason as the Test Impact Plan.
- IR-003: rerun API-05's comparison with your own tool against IMP-21; API-07 J6 (a plain `rm`) and API-08 (the `Code:` paths) against CR-006 and CR-005. A gated desktop module can be run under its key's command (`node <probe> <arguments>` from the repository root, e.g. `--cases RXM-001,RXM-002,RXM-003` of `delegated-launch-defaults-probe.mjs`); none was run here.
- The fresh-clone web typecheck passed (IMP-17); the build-only `release:test` is delivery's.
- Before relying on the browser probes or the live preflight as signals, read FU-006 and FU-008: they fail on the base.
- `release:test --ref <branch>` is left to delivery (design step 9).

## API / E2E / Executable Coverage Investigation And Execution Still Required

- The gated live suites (`RUN_*`) were not run by the after-run's default configuration; their files moved and their paths resolve (IMP-06, IMP-08 skipped counts equal). The live preflight fails on the base (FU-008, urgent), so a live run waits for its repair.
- The phone probe's full case set and the other moved probes beyond the three groups run here.
