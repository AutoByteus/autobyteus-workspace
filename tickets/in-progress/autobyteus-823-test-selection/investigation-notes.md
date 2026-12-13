# Investigation Notes — autobyteus-823

## Investigation Meta

- Package identifier: `autobyteus-823-test-selection`
- Request / ticket: Task autobyteus-823 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`: "Testing takes hours per ticket: find how an agent's investigation can pick the COMPLETE set of tests to change, remove, add and run, so only the necessary tests run (investigate and propose)"
- Workspace root: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-823-test-selection`
- Repository mode: `Git`
- Task worktree / branch: the root above, branch `codex/autobyteus-823-test-selection`
- Resolved base remote / branch / revision: `origin/personal` at `631ac539d605f14134c66cd90d0b150687379dfc`
- Finalization target remote / branch: `origin/personal`, only if the founder wants the investigation archived. The ticket changes no product code
- Bootstrap result: worktree created; `pnpm install --frozen-lockfile --offline`; `pnpm -C autobyteus-server-ts prepare:source`
- Bootstrap blocker: None
- Current solution revision ID: SR-009 (R17 after code review CRR-001; R18 after ARCH-REV-004)
- Authorities read (2026-12-13): `references/requirements-engineering.md`, `references/ticket-scope.md`, `references/finding-the-cause.md`, `references/project-documents.md`, `references/handoff.md`, shared `reusing-test-results.md`, `team-config.json`, repository `TESTING.md` (whole), `AGENTS.md`
- Investigation status: Complete for the proposal; the founder's decision is pending

## Initial Request And Clarifications

- Original request: Cut testing time per ticket a lot without bringing back the missed-test bugs. Investigate and propose; the founder decides. Done when the founder has a short plain-language report: where the time goes, 2–3 options with time saved and added risk, and a recommendation.
- Constraints (Task): TESTING.md and the role skills change only with his agreement. No tests deleted during the investigation. One heavy run at a time on his Mac.
- Clarifications received:
  - PM comment, 2026-12-13: the investigation finds the complete set of tests to modify, remove, add and run. 100% cannot be guaranteed by reasoning alone, so measure completeness by replaying past tickets, including the incidents that led to "run everything". Say plainly how close the method gets and what it misses. Keep a safety net that costs no waiting.
  - Founder, in this conversation: (1) average the API/E2E engineer's time over the last 25 tickets, and experiment with an approach that gives both the implementation and API/E2E engineers the complete set, "nothing more, nothing less". His belief: they run everything because they are not sure the plan is complete. (2) Look at how testing went in the last ~25 tickets, and read the work journals of the last five teams.
- Initial ambiguity: whether "complete" can be measured at all. Resolved by replaying the tests each ticket actually changed, and each whole-run failure each ticket caused.

## Source Log

| Date | Type | Exact Source / Command | Why | Finding |
| --- | --- | --- | --- | --- |
| 2026-12-13 | Doc | `TESTING.md` "Cheap gates and whole suites", "Rerun by impact"; 698 `testing-md-proposal.md`; 691 `agent-package-analysis.md` | Where the whole-suite rule came from | The whole suites, once per ticket and chosen by what changed, were adopted after incidents 587, 628, 669 and 673 |
| 2026-12-13 | Data | `probes/suite_durations.py ../../done 100` → `evidence/suite-durations-all.tsv` (1,093 vitest runs ≥100 files) | Whole-suite wall times | Unit ~20 min, E2E ~33, web ~15, integration 3–8 |
| 2026-12-13 | Data | `probes/suite_totals.py` → `evidence/whole-suite-minutes-25.tsv` | Whole-suite minutes per ticket | Mean ≥59 min (lower bound; some tickets kept no logs); 55 red whole runs in 17 of 30 tickets |
| 2026-12-13 | Data | `probes/progress_time.py` over each ticket's `api-e2e-test-progress.md` → `evidence/api-e2e-stage-time.tsv` | API/E2E time | Stage mean 3.6 h, median 3.2, max 10.3; inside runs 2.5 h; whole runs ≥1.0 h |
| 2026-12-13 | Data | `probes/role_time.py` over raw traces → `evidence/role-time.tsv` | Per-role time from traces | Unreliable: turn spans are inflated and Codex runs lack command arguments. Not used for conclusions |
| 2026-12-13 | Code | `autobyteus-server-ts/vitest.config.ts`, `autobyteus-web/vitest.config.mts` | Why the suites are slow | Server: forks, `fileParallelism: false`, one SQLite test database. Web: Nuxt environment per file; setup `tests/setup/localization.ts` imports the message catalogs |
| 2026-12-13 | Command | `probes/select_tests.mjs` (replay tool; usage in its header) with `probes/ticket_base.sh` | Can a map find the complete set? | See Runtime findings R1–R5 |
| 2026-12-13 | Runtime | `probes/coverage_run.sh` with vitest `--coverage.provider=v8 --coverage.reporter=json`; `probes/coverage_compare.py`, `probes/coverage_functions.py` | What each E2E test actually runs | See R6 |
| 2026-12-13 | User | Work journals of the last five teams (below), via `probes/journal_digest.py` | How the teams test and why | See "Stakeholder and user evidence" |

Journals read (`~/.autobyteus/server-data/memory/agent_teams/software_engineering_team_<id>/<role>/work_journal/`):

| Team | Tickets | Roles read |
| --- | --- | --- |
| …25eb8c1c | 808 (also 770) | implementation, API/E2E |
| …acdb6948 | 789 API/E2E, 816 implementation | both |
| …892dba6d | 778, 820 | both |
| …ad3cbb04 | 781 | both |
| …2fac9d10 | 774 | both |

The digests were built with `journal_digest.py` into a scratch folder and deleted
afterwards; the quotes below cite the journal timestamps.

## Runtime, Probe, Or Reproduction Findings

| ID | Method / Command | Scenario | Observation | Established | Evidence |
| --- | --- | --- | --- | --- | --- |
| R1 | `select_tests.mjs <repo> <tree> --diff <base> <tip> --source-only --expect …` | The four incidents | 587: 5/5 stale tests selected; 628: 4/4 contract tests; 669: 1/1; 673: 2/2, from the source change alone | Measured | `evidence/selection-replay-recent-tickets.txt` and the session log |
| R2 | Same, `--expect` = each failure the whole run caught | Whole-run failures of 770, 774, 778, 789, 808 | Every failure the ticket caused was selected (778 host-delegation fixture and `buildIconBundle.spec.ts`; 808 computer-manager and node-access boundaries; 774 architecture inventory and six application E2E files; 789 integration segment admission and migration v5; 770 registry-tail migration). Missed: the text check `tests/architecture/tracked-imports.test.ts`, now an always-run rule; and failures not caused by the ticket (file watcher under load, 778 E2E teardown, phone MSP-28 and MSP-83-5) | Measured | `evidence/selection-replay-recent-tickets.txt` |
| R3 | `--expect-touched <base> <tip>`, base tree, 25 tickets | Tests each ticket actually modified or deleted (1,078 files) | Runtime imports only: 92.7%. All imports: 96.1%. All imports + built-server rule (E2E only) + architecture always: **98.3%** | Measured | `evidence/touched-tests-replay.txt`, `…-all-imports.txt`, `…-rules.txt` |
| R4 | Misses of R3 | — | conversation-order `test-support`; Electron `externalLinkIpc.spec`; `voice-input-extension.integration`; a devkit `.mjs`; 810's application tests importing `frontend-src` `.js`; `node-route-permissions` (tests extended for coverage); listing-harness E2E (`Studio.start`); `agent-package-folder-watcher`; a ticket evidence file | Measured | `evidence/touched-tests-replay-rules.txt` |
| R5 | Selected share per suite, 25 tickets | Cost of the import map | Median selected: server unit ~60%, integration ~83%, server E2E ~97%, web 100% (setup file reaches the catalogs). Suite-minutes 1,800 → 1,218 (−32%). Web-only tickets: 1–7 min. Hub files (for example autobyteus-ts `base-tool.ts`) reach ~670 unit tests | Measured | `evidence/selection-replay-recent-tickets.txt` |
| R6 | 11 in-process server E2E files, each run alone with coverage under `env -i`; load 33–36 at start | What each test runs | 9 ran (2 needed the Brief Studio package from `test:integration:prepare`; environment, excluded). Each loads ~1,960 source files and runs functions in 859–1,217. 853 files are run by all 9 (start-up). Per changed file: by load 97% of tests, by executed function 46% (median 22%); outside the start-up core 8% (median 0%). Per changed function: 20% on average; 2,746 executed functions are run by exactly one test | Measured | `evidence/coverage-pilot/` (`runs.tsv`, `coverage-compare.txt`, `coverage-functions.txt`, `run-*.log`) |
| R7 | `vitest.config.*` and suite durations | Suite overheads | Web: Nuxt environment setup ~1,340 s summed against 94 s of tests. Server unit: import 327 s + tests 349 s, one file at a time. Server E2E: import 420–559 s; 195 of 348 files are gated and skipped but still loaded | Measured | `evidence/suite-durations-all.tsv` |

| R8 | `probes/group_replay.py`, `probes/group_replay_feature.py` over the replayed tickets (766 test files modified or deleted; 770 has an empty diff) | The founder's idea: tests organized in groups, picked by group | Today's folders: 80.3% of the changed tests lie in the group of the code the ticket changed. Feature-level groups (first word of the area, migrations as one feature, application packages as one): **91.4%**, while selecting a median of 28% of test files (mean 29%). The rest cut across groups: whole-server E2E in `tests/e2e/runtime` (12), the architecture check (8, always run), the node-access route permission table (6), startup E2E in projects and migrations | Measured (mechanical grouping, not LLM reasoning) | `evidence/group-replay.txt`, `evidence/group-replay-feature.txt` |

| R9 | `catalog/test_catalog.py`, `catalog/build_catalog.py` → `catalog/assignment.tsv`, `catalog/test-catalog.md` | The catalog (DEC-006, DEC-007) | 3,456 test files in 63 feature groups plus `others`; 0 unassigned; the catalog text is 38 KB (~9,500 tokens) with a "Changes that reach other features" list drawn from TESTING.md's rules and the misses | Built | `catalog/` |
| R10 | `probes/review_groups.py` (a model reviews each group's member list) | Librarian review | 175 files flagged; 154 corrections accepted (`catalog/reviewed-overrides.tsv`), 21 rejected (runtime adapter tests stay in their runtime group; `evidence/librarian-review/rejected.tsv`) | Measured | `evidence/librarian-review/` |
| R11 | `probes/catalog_replay.py` with `probes/pick_groups.mjs` (claude-sonnet-5-5 through the test vault); the model sees only the catalog and the ticket's requirements and design, with every line naming a test removed | Blind historical test: 24 tickets + incidents 587, 628, 669, 673 (tuning), 17 older tickets (held out) | Round 1: 90.8%, incidents 3 of 4. Round 2: 93.4%, 4 of 4; added tests 99%; median 28% of test files. Held out (round 2 catalog): 92.4%, added 98.9%, median 23%. Round 3 (final catalog): tuning 94.4%, added 100%, 4 of 4 incidents; held out 85.8%, of which one ticket's answer did not parse (harness now retries) and one pick dropped two groups. Union of two independent picks (the two engineers who plan): **tuning 94.6% at median 29%; held out 94.4% at median 25%** | Measured | `evidence/catalog-round{1,2,3}*.txt`, `evidence/catalog-holdout.txt`, `probes/union_score.py` |
| R12 | `catalog/move_list.py` | The reorganization | 637 test folders: 569 hold one group; 68 mixed. 653 files (19%) move, mostly out of six catch-all folders (`stores/__tests__`, `tests/e2e` probes, `tests/e2e/runtime`, `utils/__tests__`, `composables/__tests__`, `unit/api/rest`) | Measured | `catalog/move-list.tsv` |
| R13 | Diffs of the recurring misses | Why some tests break for every ticket | `org-owned-cached-graphql`, `reload-agent-package-definitions`, `run-file-changes-api` hand-build the whole Studio services object, so every ticket that adds or removes a service edits them (774, 732, applications-catalog). 774's other misses pin the removed Applications switch | Read | `evidence/catalog-round3.txt` |
| R14 | `probes/catalog_folder_lines.py . catalog/assignment.tsv catalog/move-list.tsv`; `git grep -F -f <moved subpaths>`; suite configs | The build's contract and what moving breaks (architecture phase, SR-005) | First move list: 2 target-name collisions, 2 folders still mixed (server homes were taken as the first path segment). After fixing `move_list.py`: 3,456 files, 834 folders, 0 mixed, 571 folder lines (longest-prefix), 0 wrongly resolved, ≤ 20 lines per group. Of 653 moved files: 546 relative imports, 36 relative `vi.mock`, 148 `__dirname`/`import.meta.url` (98 `.mjs`). Live references outside historical records: web `package.json` 88, typecheck baselines 32 + 7, `nuxt.config.ts:254-258`, `tsconfig.cross-package-tests.json:18-22`, an architecture test, release smoke scripts, `run-live-e2e.mjs:44`, docs. Suites discover tests recursively by layer folder (server `vitest.config.ts:18`, `electron/vitest.config.ts:12`); the phone probe imports its `*-cases.mjs` by relative path | Probe run; read | `catalog/folder-lines.tsv`, design-spec.md |
| R15 | Fetch `origin/personal`; `git show de78c96233 -- TESTING.md`; `git show 442ea9cd0f`; worktree fast-forwarded to `2da2ce0824`; `build_catalog.py`, `move_list.py` (no-nesting rule), `catalog_folder_lines.py` rerun; template sections read in autobyteus-agents; services construction sites (`git grep configureStudioApplicationApiServices\|studio-reads`) | SR-006 after ARCH-REV-001 | (1) TESTING.md on `personal` replaced the whole-suite rule on 2026-12-13 with a four-step impact investigation and "Expand only for a stated reason" (`de78c96233`, cherry-picked from autobyteus-820 after the founder's DEC-010 there: "don't blindly Test everything let's use the impact based testing approach"). (2) At `2da2ce0824`: 3,502 test files (10 JS added on `personal`, 36 Python/Go now in the definition), 0 unassigned; no-nesting rule: 1,155 moves from 69 folders, 706 lines, 0 nested, 0 wrong, 0 stranded, 0 clashes; moved files: 1,004 relative imports, 60 relative `vi.mock`, 214 file-relative path uses (shapes listed in design-spec R14 row). (3) Live references: 256 files, 546 lines. (4) Services object: two name lists and two fills (`tests/helpers/studio-reads.ts:3-15`, `tests/e2e/helpers/studio-application-api-services.ts:28-98`), `runViewChildren` not in the source type, 6 hand-built sites + 2 `studio-reads` users. (5) Templates: implementation handoff Checks Run :95-105; api-e2e inventory :99-113 with validity words; code-review structural checks :149 | Read, probe | design-spec.md, `catalog/` |
| R16 | `git ls-files '*__snapshots__*'` against the move list; read `autobyteus-web/tests/e2e/mobile-shell-case-ids.mjs:16-17`, `mobile-shell-probe.mjs:356`, `tests/e2e/__tests__/mobile-shell-case-ids.spec.ts:27-30`; root `.mjs` files under web `tests/e2e/` imported by other probes; `git grep` for pattern-based test path use in guards and scripts | SR-007 after ARCH-REV-002 | 1 of 2 snapshot files belongs to a moved test. The phone probe's duplicate-ID guard reads only `./x-cases.mjs` imports. 4 root modules are libraries (`history-entries`, `mobile-shell-case-ids`, `token-statistics-seed`, `mobile-demo-probe-support`); `probe-node-access` and `run-socket-ready` are already in `fixtures/`. Guards (`guard-localization-boundary.mjs:54`, `localizationLiteralAudit.mjs:13`, `mobile-build-checks.mjs:47`, web `typecheck.mjs:40-41`, `check-declared-imports.mjs:45`) match `__tests__`, `tests/` or suffixes, which still match one level down; `readdir` uses in tests read runtime data folders. Recomputed: 3,498 test files, 1,151 moves, 706 lines, 0 nested, 0 wrong, 0 stranded | Read, probe | design-spec.md R16 row, `catalog/helper-moves.tsv` |
| R17 | On `3598dd15a9` (after implementation): `git ls-files` for `autobyteus-ios/**/*Tests.swift`, `*.type-test.ts`, `*.node-test.mjs`, each resolved against `TEST-CATALOG.md`'s 707 folder lines; `autobyteus-application-{backend,frontend}-sdk/package.json` `test` scripts and `tsconfig.type-tests*.json`; `autobyteus-ios/README.md:28-48` and `.github/workflows/release-ios.yml:204`; `env -i PATH HOME=<temp> TMPDIR=<temp> node --test --test-timeout=60000` on the 13 `node-test` files | SR-008 after code review CRR-001 CR-001 | 45 files: 28 iOS in `AutoByteusMobileAppHostedTests/` (1), `AutoByteusMobileCoreTests/` (14, plus 7 in `Media/`, which also holds 2 helper `.swift` files) and `AutoByteusMobileUITests/` (6); 4 SDK type tests, already under the `app-sdks` lines `autobyteus-application-{backend,frontend}-sdk/tests/`; 13 web `node-test` files in `autobyteus-web/scripts/{electron-e2e,electron-launch,isolated-app}/__tests__/`. None of the 6 uncovered folders has a line above or below it, so 6 new lines nest nothing and no file moves. Each SDK package's `pnpm -C <dir> test` compiles its type tests with `tsc -p tsconfig.type-tests*.json` (frontend `include`, backend `files`). The iOS targets run with `xcodebuild -project autobyteus-ios/AutoByteusMobile.xcodeproj -scheme AutoByteusMobile -destination 'platform=iOS Simulator,name=…' -only-testing:<target> test` after the README's build steps. The `node-test` files are pure unit tests with injected dependencies: 78 tests pass in 0.55 s; no package script or workflow runs them (FU-009) | Read, run | DEC-015, design-spec.md SR-008 rows |
| R18 | On `3598dd15a9`, after ARCH-REV-004 AR-012: every tracked file outside `tickets/` and outside the current definition, searched for test-framework markers (JUnit `@Test`, `XCTestCase`, `from 'node:test'`, `unittest`, `func Test…(t *testing.T)`, `from 'vitest'`, `def test_`, `@test` (bats), `Describe` (Pester)); each hit read; `autobyteus-android/README.md:100-118`; `.github/workflows/*.yml` for Android test tasks; the widened definition resolved against `TEST-CATALOG.md` plus the 8 new lines | SR-009 | The definition by file name had missed Android: 28 `*Test.kt` (19 JVM unit tests in `app/src/test/`, 9 instrumented in `app/src/androidTest/`); `RangeFileServer.kt` and `TinyHttpServer.kt` there are helpers. Commands: `./gradlew :app:testDebugUnitTest` (README:107) and `:app:connectedDebugAndroidTest` on an emulator or device (README:115); no workflow runs either. No `package.json` in `autobyteus-android`. Every other marker hit is not a test: the 13 `node-test`, 28 iOS files (already decided, SR-008), and Vitest helpers, fakes and fixtures that import `vi` (two lines matching `it(`/`describe(` are type declarations: `test-support/test-vault/live-provider-test.ts:29`, `tests/e2e/helpers/probe-timeout-evidence.ts:14`). Totals: 3,573 test files, 715 lines (707 + 8), 0 problems from `resolve`. Lesson: find test kinds by framework marker, not by file-name pattern (R17's count, like CR-001's, started from names) | Search, read, resolve | DEC-015, design-spec.md "SR-008 delta" |

- Failed approaches, recorded so they are not repeated:
  - Raw `NODE_V8_COVERAGE` under vitest gives thousands of entries with empty URLs. Files cannot be attributed.
  - A coverage provider installed outside the repository is not found: vitest resolves `@vitest/coverage-v8` from its own install. The pilot linked a scratch install into the worktree's vitest folder for the runs only, then removed the link. The lockfile was not changed.
- Temporary diagnostics: none in product code. Scratch folders (`/private/tmp/ab823-*`, `/tmp/autobyteus-823-*`) were deleted by exact name.
- Reproduction for implementation: `probes/select_tests.mjs` is the working prototype of the map.

## Stakeholder And User Evidence

| Source | Need or problem | Evidence |
| --- | --- | --- |
| Founder, 820 API/E2E journal 09:03:14 | "do we really need to test all of the things? … if only 100 tests are really influenced … what's the point of testing the other 19,000?" | Engineer's answer: targeted 30–50 min against full 2.5–3.5 h; "the reason I'm currently assigned full suites is that our repository's `TESTING.md` explicitly mandates them." Founder: "don't blindly test everything, let's use the impact based testing approach" |
| Founder, 774 implementation journal 09:09:44 | Whole suites or only the influenced tests? | Engineer: the whole server suites, because TESTING.md says so; offered to narrow integration |
| Founder, 816 implementation journal 14:31:57 | "Are you running every unit test … again?" | Engineer: not required by the rule, chosen because "a test anywhere in the server could still expect the old behaviour". This is the uncertainty the founder described |
| Founder, 808 API/E2E journal 16:12:46 | "how much testing do we still need to do, we've been doing so much testing" | Remaining: about 1 h, or 2–2.5 h with the desktop build. "Most of the repeated SKL runs were spent fixing my own new test" |
| Founder, 774 API/E2E journal 11:31:29 | "How much time … for the whole server test" | 45–55 min under load; 153 files run, 195 skipped; result 1,714 s |
| 751 API/E2E journal (read earlier) | Where 4 h went | Whole web ~20 min; desktop build ~50 (not needed); whole phone probe ~60 (not needed); fixing other tickets' probes ~25; real-stack ~60; another ticket's voice-input test ~20. "About 45 minutes would have given the same confidence" |
| 778 API/E2E journal | What the whole runs found | Whole web found a real product defect (missing phone icon, `buildIconBundle.spec.ts`); the map selects it (R2). Whole unit: one stale fixture. Whole E2E: teardown ENOTEMPTY (environment). Phone: MSP-83-5 (harness), MSP-28 (already failing) |
| 781, 789 API/E2E journals | Heavy surfaces | Whole phone probe and fresh-clone SDK and desktop jobs run on every ticket that touches the web; stale phone cases found by running the whole probe |

## External Contracts, Standards, And Dependencies

| Dependency | Constraint | Evidence | Risk |
| --- | --- | --- | --- |
| GitHub Actions | The repository is public; standard GitHub-hosted runners are free for public repositories | Repository visibility; GitHub billing terms | No suite has ever run in CI here (only release and two Windows workflows exist). Linux behaviour unproven |
| vitest 4.1.12 coverage | `@vitest/coverage-v8` must be installed beside vitest; JSON reporter gives per-file function and statement counts | R6 | Coverage does not see child processes (built server, Electron, phone) |
| Nuxt auto-imports | Components and composables are used without imports; `.nuxt/imports.d.ts` and `components.d.ts` list them exactly | `LeftSidebarStrip.vue` uses `useLocalization()` without an import | The prototype approximates them; a generated map should read the `.d.ts` files |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Resolution / Owner |
| --- | --- | --- | --- |
| U-1 | Unknown | Whether the four whole suites pass on Linux runners | CI pilot (option B, step 2) |
| U-2 | Unknown | The coverage sample is 9 of 153 non-gated E2E files; the shares may move with the full set | Full coverage run in CI (option B, step 3) |
| R-1 | Risk | The map misses tests reached through non-import paths (section 4 of the report) | The CI whole suites before merge; plus rules for named files and folders |
| R-2 | Risk | Selection by executed function misses a change to top-level code (run at load) | Rule: a change outside any function selects every test that loads the file |
| A-1 | Assumption | Time estimates of the options scale from the measured suite times and the 25-ticket API/E2E figures | Re-measure after adoption |

## Requirement Implications

- The completeness the founder asked for is measurable: 98.3% of tests changed or removed, and 100% of the ticket-caused whole-run failures, in replay.
- "Nothing more" is not reached by imports alone for the server (97% of E2E selected). It needs runtime coverage, measured at about 20% per changed function.
- Tests to add come from acceptance criteria, not from any map.
- The founder's idea in the Task, a natural-language document of all tests, was weighed against the generated map. The map gives the same answer without going stale, and it shows indirect reach (one shared file reaches ~670 unit tests, R5). It can print a one-line purpose beside each selected test.
- The largest time savings are not in selection alone: heavy surfaces run when not reached, repairs of failures the ticket did not cause, repeat whole runs, and suite overheads.
- Every option changes TESTING.md or the skills, so the choice is the founder's (`Needs user`).

## Notes For Architecture Design

Superseded at SR-005: the design is [design-spec.md](design-spec.md) (folder-line catalog, `scripts/test-catalog/`, moves, TESTING.md and skills), built on R9–R14. The notes below are the SR-001 plan, kept as history.

Deferred until the founder chooses. The design for the chosen option should settle:
- where the map script lives, its inputs (diff, tree) and its output (a test list per suite, with the reason each test was selected);
- the rules file (always-run tests, named-file rules, built-server and launcher rules, Nuxt auto-imports read from `.nuxt/*.d.ts`);
- for B: the CI workflow, the Linux pilot, and how the coverage map is produced and refreshed;
- how TESTING.md and the role skills read after the change (the founder's wording).
