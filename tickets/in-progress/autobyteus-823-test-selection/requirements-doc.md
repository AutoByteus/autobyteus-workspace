# Requirements Document — autobyteus-823

## Document Status

- Status: `Approved` (SR-011, by the Solution Designer within the founder's direction, 2026-12-13; see Approval)
- Current solution revision ID: SR-011
- Package identifier: `autobyteus-823-test-selection`
- Request / ticket: Task autobyteus-823, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for the founder. The founder talks to the Solution Designer directly and set the direction this document follows
- Requirements owner: Solution Designer
- Date: 2026-12-13
- Approved by and reference: the Solution Designer, within the founder's direction (DEC-006, DEC-007, DEC-008, DEC-011 and his words of 2026-12-13: "you're the solution engineer why are you asking me … the requirement is already clear"); the founder is told in the conversation (SR-006)
- Exact approved requirements baseline: this document at SR-011 (SR-011 revised after ARCH-REV-006; SR-010 after code review CRR-003 CR-004; SR-009 after ARCH-REV-004; SR-008 after code review CRR-001 CR-001; SR-007 after ARCH-REV-002; SR-006 after ARCH-REV-001)
- Behavior-defining supplements: [testing-md-proposal.md](testing-md-proposal.md) (additions to TESTING.md as it stands on `personal` since `de78c96233`, approved with this baseline); [catalog/](catalog/) (group definitions, assignment, move list and folder lines at `2da2ce0824`)
- Earlier baseline: SR-001 to SR-004 covered the investigation and proposal (options A/B/C, the catalog experiments). Their records stay in [solution-revision-record.md](solution-revision-record.md) and [test-selection-report.md](test-selection-report.md)

## Problem And Desired Outcome

- Problem: testing takes hours per ticket. The API/E2E stage averages 3.6 h over the last 25 tickets, and whole suites cost at least about 1 h of Mac time per ticket ([test-selection-report.md](test-selection-report.md) sections 1–2). On 2026-12-13 TESTING.md on `personal` replaced the once-per-ticket whole suites with a full impact investigation (`de78c96233`, the founder's impact-based testing in autobyteus-820 DEC-010), but it gives the engineers no map of what the tests prove: step 2 asks them to search every layer, and nothing says which tests belong to which feature, so a plan can still miss a test.
- Affected actors: the founder (waits for tickets); the implementation, code review, API/E2E and delivery engineers; the founder's Mac (one heavy run at a time).
- Desired outcome (the founder's words): "if we organize the test in a really, really good way … we can write all the tests in one index file or catalog"; engineers find "what needs to be removed, what needs to be changed, what needs to be added in order to prove that this ticket works and doesn't break other ones", locally, and run only those. The implementation and API/E2E engineers keep the test library organized "as a librarian".
- Observable definition of success: every test sits in one feature group's folders and the catalog says what each group proves and when it is needed; a check keeps that true; TESTING.md's impact investigation and the role skills use the catalog as their map and record the plan in named places; a blind replay of past tickets with the finished catalog finds at least 94% of the tests those tickets had to change.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Operational | Implementation engineer starts a ticket's change | Follows TESTING.md "Choosing the path" with the catalog as its map: picks groups with a reason each, including those the catalog's "Changes that reach other features" names; searches all tests for every removed or renamed name and changed owner; records keep/update/add/replace/remove and the groups not picked in the implementation handoff's Test Impact Plan; lists the groups' files with `pnpm test-catalog:files`; runs the selected tests and `others` | A failure in a planned group belongs to the ticket; a failure the ticket did not cause follows Rule 9 | Changed | TESTING.md "Choosing the path" steps 1–4 since `de78c96233`: search every layer, no map of the tests (TESTING.md:82-110) | Same procedure, with the catalog as the map and a defined record | Supported normal: every ticket |
| UC-002 | Operational | API/E2E engineer validates a ticket | Picks groups on its own and records them in its coverage investigation's Independent Group Pick before reading the handoff's Test Impact Plan; works from the union; plans E2E, probe and phone cases from the union and the acceptance criteria | Same as UC-001 | Changed | Same procedure, own coverage investigation (api-e2e coverage investigation template) | Independent pick, union, defined record | Supported normal |
| UC-003 | Operational | Code reviewer reviews a ticket's source and tests | In the code-review report's Test Plan And Placement check: compares the picked groups with the diff; checks each added, moved or renamed test's folder and name, the catalog entry, and `check:test-catalog` | A test the ticket changed outside the picked groups → a finding: fix the plan and correct the catalog in the ticket | Changed | Reviews tests, not placement or a catalog plan (code-reviewer SKILL.md:291) | Also reviews placement and the plan | Supported normal |
| UC-004 | Operational | Implementation or API/E2E engineer adds, moves or renames a test, or adds a feature | Puts the test in its group's folder with a name that says what it proves; for a new feature, adds a group (entry with title, proves, needed when, folders) in the same ticket; runs `pnpm check:test-catalog` | The check refuses the tree (UC-005) | New | Tests land wherever the author chose; 68 folders mix groups (R12) | Engineers are the librarians; the tree stays organized | Supported normal (DEC-008) |
| UC-005 | Operational | Any engineer runs the cheap gates | `pnpm check:test-catalog` reads the catalog and the tree in seconds and exits 0 | Exit 1 naming each problem: a test file in a folder no line covers; a line whose group is not defined, that names a file or a missing folder, that covers no test, that repeats another line, or that sits inside another line's folder; a group with no line; a catalog it cannot parse. Exit 2 when it cannot read the catalog or list files | New | No such check | Drift is caught before review, including a test an open branch adds in a folder this ticket split | Supported normal |
| UC-006 | Operational | An engineer has picked groups | `pnpm test-catalog:files <group>…` prints the exact test files of those groups, each with its layer key; TESTING.md "Test layers" gives each key's command | An unknown group id → exit 1 naming it | New | Engineers would resolve folders and commands by hand | One command gives the exact set and how to run each file | Supported normal |
| UC-007 | Operational | Any existing suite, probe or gate runs after the reorganization (`test:unit`, `test:integration`, `test:e2e`, `test:nuxt`, `test:electron`, `test:starter`, the web probe scripts, the phone probe, `test:conversation-order`, `test:native-input-history`, `typecheck` gates with their baselines, `test:e2e:real`, `scripts/tests`, the Go tests) | Runs the same tests with the same results as before the moves | — | Refactored | Suites find tests by folder (server `vitest.config.ts:18`, `package.json:25-26`); web scripts and configs name probe and test paths (R14) | Same tests, same results, new paths | Supported normal |
| UC-008 | Operational | A base refresh (this ticket's own, and every later ticket's) brings tests added or changed on `personal` | Before the moves land: the catalog, move list and lines are recomputed on the merged tree and incoming tests assigned. After: `check:test-catalog` refuses an incoming test in a folder no line covers; reruns follow reusing-test-results.md | — | Changed | reusing-test-results.md "After a merge"; the catalog was computed at one base (ARCH-REV-001 AR-003) | The catalog stays true through merges | Supported normal |
| UC-009 | Operational | (no longer this ticket's) Whole suites once per ticket | — | — | Removed upstream | Removed by `de78c96233`; its rule "Expand only for a stated reason" governs whole suites | Kept unchanged | — |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why Not A Use Case | Evidence |
| --- | --- | --- | --- |
| Whole suites in GitHub CI as the safety net | Rejected by the founder (DEC-001) | Slower machines, missing provider keys | Founder 2026-12-13 |
| A scheduled local whole run after merges | Rejected (DEC-005, superseded by DEC-011) | TESTING.md's "Expand only for a stated reason" governs; no scheduled run | R5, R11 |
| Proving completeness by reasoning alone | Unsupported | Stated limits: environment and failures the ticket did not cause sit outside any catalog | Report section 4 |
| Renaming every single-group folder to its group id | Rejected (DEC-010) | About 2,300 more moves; a folder line maps any folder name to its group | R14 |

## Scope Guardrail (Mandatory)

### In Scope

- `TEST-CATALOG.md` at the repository root, built from the catalog proved in SR-002 to SR-004.
- Moving the tests of every folder whose subtree mixes groups one level down into `<folder>/<group>/` (the move list, 1,151 files at `2da2ce0824`), the four library modules under `autobyteus-web/tests/e2e/` moved into its `helpers/` folder (DEC-014), with renames where a name misleads, and every live reference to a moved path.
- `pnpm check:test-catalog` and `pnpm test-catalog:files`, with their own tests.
- One owner of the Studio services object for tests: a typed name list and one throwing fill, used by the E2E helper and every test that builds the object (REQ-007).
- TESTING.md: additions on top of `de78c96233` (the catalog as the map of "Choosing the path" steps 2–3, where each role records it, layer keys, the librarian duty, the cheap gate). Its procedure and whole-suite rule stay as they are.
- The role skills and templates in `autobyteus-agents` (implementation handoff "Test Impact Plan", api-e2e coverage investigation "Independent Group Pick", code-review report "Test Plan And Placement", the three SKILL.md files, the testing-guideline template, `reusing-test-results.md`): plan from a project's test catalog when its testing guideline has one, record it in the named section, and keep the catalog true.
- A final blind replay with the finished catalog.

### Out Of Scope

- Changing what any test asserts (beyond path, import and services-object construction), deleting tests, or merging duplicates.
- Making suites faster (shared test server, parallel runs).
- DESIGN.md and RELEASE.md (RELEASE.md does not mention whole suites; R5).
- Rewriting historical records (`tickets/`, logs, `test-results/`, `frontend-execution-evidence/`) that name old paths.

### Non-Goals

- A guarantee of 100% completeness. The measured target is in REQ-010; what the method can miss stays written in TESTING.md.

### Preserved Behavior Boundary

- Every suite runs the same tests with the same results (UC-007).
- TESTING.md's procedure and rules from `de78c96233`, the cheap gates, the guards, the gated-suite rule, the machine-load rules and `reusing-test-results.md`'s after-merge plan stay.

### Prerequisites

None.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- |
| REQ-001 | `TEST-CATALOG.md` at the repository root holds: how to use it; the "Changes that reach other features" list; and per group its id, title, what it proves, when it is needed, where its code lives, and its folders. `others` is a group that every ticket runs | UC-001–006 | The founder's catalog | R9: 63 groups + `others`, 38 KB; with folders about 65 KB | DEC-006 |
| REQ-002 | Every test file belongs to exactly one group through its folder: a folder line gives a folder whose tests (its own and its sub-folders') are all one group to that group. Lines never nest. A folder whose subtree mixes groups holds no test file of its own. No line names a single file. A test file is a `*.test|spec.{js,ts,mjs,…}` file, a `*.type-test.ts` file, a `*.node-test.mjs` file, a web probe (`.mjs` under `autobyteus-web/tests/e2e/` outside `fixtures/` and `helpers/`), a `test_*.py`, a `*_test.go`, a `*Tests.swift` under `autobyteus-ios/` or a `*Test.kt` under `autobyteus-android/app/src/test/` or `autobyteus-android/app/src/androidTest/`, outside `tickets/` (DEC-015). The definition is checked against a search for test-framework markers (JUnit `@Test`, `XCTestCase`, `node:test`, `unittest`, `func Test…(t *testing.T)`, Vitest), not file names alone (R18) | UC-001, UC-004, UC-005 | One place per test; a misplaced new test is refused, not absorbed (AR-001) | `probes/catalog_folder_lines.py` at `2da2ce0824`: 3,498 files, 1,151 moves, 706 lines, 0 nested, 0 wrongly resolved, 0 folders outside lines with their own tests | DEC-006, DEC-008, DEC-013 |
| REQ-003 | Group ids and new folder names read as the feature (`<name>-runtime` for runtimes); a test file whose name misleads about what it proves is renamed when it moves | UC-004 | Names are how an engineer finds a test | R10 | Founder: "rename some … write perfect … description" |
| REQ-004 | `pnpm check:test-catalog` exits 1 on each problem UC-005 lists and names it, and 2 when it cannot read its inputs; it reads only the catalog and the file list, takes seconds, and is one of TESTING.md's cheap gates | UC-005 | Keeps the organization from drifting | Same rule as the probe, which runs in under a second | DEC-006 condition |
| REQ-005 | `pnpm test-catalog:files <group>…` prints the exact test files of the named groups, each with the layer key whose command runs it. The key is decided by an ordered rule over the path and, where the path does not decide the runner, by the runner itself: the probe that imports a case module, the package script that names a file (DEC-016). TESTING.md "Test layers" owns each key's command | UC-006 | Running a group must not depend on resolving folders or commands by hand | Layer survey (R14) | Design need |
| REQ-006 | The moves change no test behavior. Every relative import, mock path and file-relative path literal in a moved file resolves to the same target as before, and that target exists. Every Vitest and node-test suite runs the same tests with the same results before and after. Every live reference to a moved path (package scripts, configs, `tsconfig` includes, typecheck baselines, architecture tests, release scripts, docs) points to the new path | UC-007 | A reorganization must not lose or break a test | 546 live referencing lines (R14) | Preserved behavior |
| REQ-007 | Every test that builds the Studio API services object builds it through one owner: a service-name list checked against the source type (an added or removed service fails the typecheck) and one throwing fill for services a test does not give. The E2E helper builds through it with its defaults as given services. The dead `runViewChildren` entry goes | UC-001 | Recurring replay misses (R13); two lists today (AR-005) | `tests/helpers/studio-reads.ts`, `tests/e2e/helpers/studio-application-api-services.ts` | R13, AR-005 |
| REQ-008 | TESTING.md gains, without changing `de78c96233`'s procedure or whole-suite rule: the catalog as the map of "Choosing the path" steps 2–3 and where each role records it; the layer keys; what the method can miss; the librarian duty; `check:test-catalog` among the cheap gates ([testing-md-proposal.md](testing-md-proposal.md)) | UC-001–004 | The engineers need the map in the rule they follow | TESTING.md:82-110, 196-236 | Founder direction, DEC-011 |
| REQ-009 | The implementation, API/E2E and code reviewer skills, and their templates, tell the engineer to plan from the project's test catalog when its testing guideline has one, record it in one named section (implementation handoff "Test Impact Plan"; api-e2e coverage investigation "Independent Group Pick", written before reading the handoff's plan; code-review report "Test Plan And Placement"), using the existing validity words, and keep the catalog true; the testing-guideline template has a test catalog section | UC-001–004 | The skills and templates are how every team works | Templates (R14) | DEC-008, AR-004 |
| REQ-010 | A blind replay with the finished `TEST-CATALOG.md` (two independent picks merged, plus the search step) finds at least 94% of the test files the held-out tickets changed or removed, and every expected test of incidents 587, 628, 669 and 673 | UC-001, UC-002 | Proves the method on the finished catalog | R11: 94.4% held-out with two picks on the list catalog | DEC-007 |

## Acceptance Criteria

| AC ID | REQ IDs | Trigger | Observable Expected Outcome | Verification Intent |
| --- | --- | --- | --- | --- |
| AC-001 | REQ-001, 002 | Read `TEST-CATALOG.md` | 65 group sections (SR-008 adds `ios-app`, SR-009 `android-app`), `others` among them, each with title, proves, needed when, code, folders; the cross-cutting list; a short how-to stating the test-file definition and the no-nesting rule | Read; `check:test-catalog` passes |
| AC-002 | REQ-002, 004 | Run `pnpm check:test-catalog` on the finished tree | Exit 0, in under 5 seconds | Command and timing |
| AC-003 | REQ-004 | Run the check's own tests | Each refusal of UC-005 is shown on a small fixture tree: uncovered test, unknown group, file line, missing folder, empty line, repeated line, nested line, group without line, unparsable catalog (exit 1), unreadable input (exit 2) | `node --test scripts/test-catalog/` |
| AC-004 | REQ-005 | `pnpm test-catalog:files <group>` for groups whose files span server unit, integration-suffixed migration tests, E2E, web, electron, probes, phone cases, starter, Python, Go, web `node:test` files, SDK type tests, iOS, and Android unit and device tests | Each file is listed with the key the rule gives, and that key's command, run as TESTING.md gives it, runs the file: Vitest keys by `vitest list --filesOnly`, script keys by the script that names the file, case keys by the command running the module: its case ids appear as run in the probe's results for that command, or the probe's gate for the module is read and the declared arguments satisfy it (an import alone is not a run); the rest by reading the command (API-05's method, over every key). An unknown id exits 1 | Tests + one real run + the per-key comparison |
| AC-005 | REQ-002, 003 | Inspect the tree | No folder's own test files mix groups; new folders and runtime group ids read as features; renames listed in the move record | `check:test-catalog`; review |
| AC-006 | REQ-006 | Run every Vitest and node-test suite before (the recorded base commit) and after (branch) | Per suite the same test files (content equal after applying the move tool's recorded rewrites to the old file), the same test names and the same status per test; failures already on the base stay the same failures. The after-run writes no snapshot and leaves none obsolete (run with `CI=true`; Vitest's JSON snapshot counts `added` and `unchecked` are 0), and every snapshot file moved with its test. Expected differences: the REQ-007 files, compared by test names and results only | Before/after comparison file under `evidence/` |
| AC-012 | REQ-006 | Check every moved `.mjs` probe and phone case | Every relative specifier and file-relative path literal resolves to the same absolute target as before, and the target exists; every static import resolves from the new place (`import.meta.resolve`); uses the tool cannot read are listed and reviewed by hand; the phone probe's duplicate case-ID guard reads every case module the probe imports, in any folder (its spec proves a module in a sub-folder is read); the phone probe and the moved probes of three different groups run | Move-tool report and runs under `evidence/` (narrows AC-006 for probes: DEC-012) |
| AC-007 | REQ-006 | Run the gates that name test paths | Web and server `typecheck` (with baselines), `codegen:check` where relevant, the web probe scripts' paths resolve, `test:e2e:real:preflight`; a search finds no live reference to an old path | Commands + search |
| AC-008 | REQ-007 | Read the construction sites | The E2E helper and every test that builds the object (`org-owned-cached-graphql.integration`, `registered-package-team-update-graphql.integration`, `run-file-changes-api.integration`, `team-communication-api.integration`, `reload-agent-package-definitions`, `personal-settings-write-forms`, `team-run-token-usage-rollup`, `application-run-single-stop.integration`) use the one builder; removing a name from the source type fails the server typecheck; `runViewChildren` is gone; their results are unchanged | Diff, typecheck, runs |
| AC-009 | REQ-008 | Read TESTING.md | `de78c96233`'s steps 1–4 and "Expand only for a stated reason" are unchanged; the catalog sub-section, layer keys, limits, librarian duty and the cheap gate are there | Read and diff |
| AC-010 | REQ-009 | Read the three skills and the three templates | Each names its section, its fields and when it is written; the API/E2E pick is recorded before the handoff's plan is read; no project-specific paths | Read |
| AC-011 | REQ-010 | Rerun the blind replay on the held-out tickets with the finished catalog | ≥ 94% found (two picks + search), 4 of 4 incidents | `probes/catalog_replay.py` and `union_score.py` output saved under `evidence/` |

## UI, Interaction, And Experience Requirements

- Applicable: `No`. `N/A — not applicable` for the Product design fields.

## Quality And Non-Functional Requirements

| Quality ID | Related IDs | Area | Constraint | Verification Intent |
| --- | --- | --- | --- | --- |
| QR-001 | REQ-006 | Machine | Heavy runs one at a time on the Mac, capped workers, server E2E under `env -i` with a temporary HOME | Recorded in the before/after file |
| QR-002 | REQ-004 | Speed | The check runs in seconds and needs no build | AC-002 |
| QR-003 | REQ-006 | Open branches | Moves are `git mv` renames without content edits in the same commit beyond paths, so open branches merge their edits by rename detection | Review of the commits |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `No`. Only repository files move.

## External Contracts And Dependencies

| Dependency | Constraint | Uncertainty |
| --- | --- | --- |
| `autobyteus-agents` repository | The skills change there, in their own branch and pull request | None |
| Model for the replay | claude-sonnet-5-5 through the test vault, as in SR-003 | Run-to-run variance (R11); two picks reduce it |

## Supplemental Artifacts

| Artifact Path | Purpose | Status |
| --- | --- | --- |
| [testing-md-proposal.md](testing-md-proposal.md) | Additions to TESTING.md | Approved with SR-006 |
| [catalog/](catalog/) | Group definitions, assignment, move list, folder lines, replay cases | Input to the build |
| [test-selection-report.md](test-selection-report.md) | Investigation report and results | Final for SR-004 |
| `probes/`, `evidence/` | Replay tools and measurements | Reused for AC-011 |

## Assumptions

| ID | Assumption | Status |
| --- | --- | --- |
| ASM-001 | The replayed tickets represent future tickets | Open; the reviewer's catalog corrections show drift over time |

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Decision Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Which option: A (test map), B (map + whole suites in CI), C (faster suites)? | Changes how every ticket is tested | Report sections 3–5 | Founder rejected B and CI (2026-12-13: "GitHub CI also have much worse machines … CI sometimes don't have the necessary API keys"); direction: the engineers find the full set from the ticket, locally | Founder | Decided |
| DEC-002 | CI pilot | — | — | Dropped with B | Founder | Decided |
| DEC-003 | TESTING.md and skill changes | Project rules are the founder's | — | Superseded by DEC-008 and the founder's direction of 2026-12-13: the build includes them | Founder | Decided |
| DEC-004 | Measure completeness on what basis? | "Complete" must be checkable | Tests changed by past tickets; incident stale tests | Decided | Solution Designer | Decided |
| DEC-005 | Without CI, what catches what a plan misses? | — | — | Superseded by DEC-011: TESTING.md's "Expand only for a stated reason" (`de78c96233`) is the whole-suite rule; no scheduled whole run | Solution Designer | Superseded |
| DEC-006 | Target way of finding the complete set | Sets the direction | R8 | Founder: feature groups, a catalog, `others` that always runs; "Let's go with the perfect way" | Founder | Decided |
| DEC-007 | Build in this ticket? | Scope | — | Founder: "Yeah, let's go for it … you can work on it now"; then: "for this ticket … reorganize, even rename some testing … finally have a catalog … in the testing MD … clearly … how do we … do tests" | Founder | Decided |
| DEC-008 | Who keeps the library organized? | A catalog drifts unless owned | — | Founder: the implementation and API/E2E engineers, as librarians; the code reviewer checks; a check script | Founder | Decided |
| DEC-009 | Move the files now, or keep only the list? | Moves touch open branches | 1,155 moves (SR-006); git follows renames when merging | Now, per DEC-007's later words. Each moved area is one commit; open branches merge their edits by rename detection; a test an open branch adds in a folder this ticket split is refused by the check after its merge (lines never nest, DEC-013) and moved by that ticket's engineer | Solution Designer | Decided |
| DEC-010 | Folder names equal to group ids for every folder? | "Perfect" naming vs churn | Folder lines map any folder to a group | No: folder lines map existing well-named area folders; only mixed folders move. New folders take the group id. Avoids about 2,800 moves with no gain | Solution Designer | Decided |
| DEC-011 (SR-006) | TESTING.md on `personal` changed after DEC-005 (`de78c96233`, impact investigation, "Expand only for a stated reason"). Which rule governs, and how does the catalog fit? | One procedure, one whole-suite rule (ARCH-REV-001 AR-002) | `de78c96233` and autobyteus-820 DEC-010 (the founder: "don't blindly Test everything let's use the impact based testing approach") | His newer rule governs, unchanged. The catalog is its map: steps 2–3 find and record tests through the groups and the search; the record goes in named template sections. Both of his directions agree (impact-based, no blind whole suites; a catalog of feature groups), so this needs no new decision from him; he was told | Solution Designer (within the founder's direction) | Decided |
| DEC-012 (SR-006) | Prove the moved probes by before/after runs, or mechanically? | About 160 probes, many starting servers and builds; running all twice costs hours of Mac time | ARCH-REV-001 AR-007 | Mechanically: each moved file moves exactly one level down, so the move tool rewrites and verifies every relative specifier and file-relative path literal to the same absolute target, checks static imports resolve, and lists anything it cannot read for review; plus runs of the phone probe and three groups' probes. Equality of targets proves paths more directly than a run, which proves only the paths it reaches. AC-006 is narrowed to Vitest and node-test suites; AC-012 covers probes | Solution Designer | Decided |
| DEC-013 (SR-006) | Where do folder lines sit? | Lines on container or split folders absorb new tests unchecked (AR-001) | Probe at `2da2ce0824` | Lines never nest: a folder whose subtree mixes groups keeps no test of its own; its tests move into `<folder>/<group>/`. 1,151 moves (SR-007) instead of 653, every one one level down in its own folder (which also makes path rewriting mechanical) | Solution Designer | Decided |
| DEC-014 (SR-007) | Four library modules under `autobyteus-web/tests/e2e/` (`history-entries.mjs`, `mobile-shell-case-ids.mjs`, `token-statistics-seed.mjs`, `mobile-demo-probe-support.mjs`) match the probe definition but are not probes (ARCH-REV-002 AR-010) | `node <file>` on them proves nothing | Move them, or narrow the definition | Move them into `autobyteus-web/tests/e2e/helpers/`, which the definition already excludes. Narrowing to `*-probe.mjs` would drop real probes with other names (`native-video-node.mjs`). A search of the root `.mjs` files imported by other probes found exactly these four (`probe-node-access.mjs` and `run-socket-ready.mjs` are already in `fixtures/`) | Solution Designer | Decided |
| DEC-015 (SR-008) | Code review CRR-001 CR-001: 45 test files of three kinds fall outside REQ-002's definition, so `check:test-catalog` cannot see them and "every test belongs to one group" is false: 28 iOS `*Tests.swift`, 4 `*.type-test.ts`, 13 `*.node-test.mjs`; ARCH-REV-004 AR-012 found 28 Android `*Test.kt` that CR-001's count also missed | The catalog's promise is completeness; an uncovered test is a test no plan can find | R17, R18 | Widen the definition, not state exclusions: the founder asked for every test in a group. iOS `*Tests.swift` under `autobyteus-ios/` → new group `ios-app` (three folder lines) and layer key `ios` (`xcodebuild … -only-testing:<target>`, macOS + Xcode). `*.type-test.ts` → `app-sdks`, whose lines already cover them; their key is `package:<dir>`, whose `pnpm -C <dir> test` compiles them. `*.node-test.mjs` → `build-release` (its Code already names `autobyteus-web/scripts`; three folder lines) and layer key `node-test` (`node --test <file>`), the first `layerOf` row because the file name decides the runner. Android `*Test.kt` in `autobyteus-android/app/src/{test,androidTest}/` (SR-009) → new group `android-app` (two folder lines) and layer keys `android-unit` (`./gradlew :app:testDebugUnitTest --tests <class>`) and `android-device` (`./gradlew :app:connectedDebugAndroidTest`, emulator or device). A search by framework marker finds no other kind (R18). No line nests; no file moves. That nothing runs the `node-test` files by script stays FU-009 (all 78 tests pass with `node --test`, R17) | Solution Designer | Decided |
| DEC-016 (SR-010) | Code review CRR-003 CR-004 (failure origin of API-REV-001): 18 files get a key whose TESTING.md command does not run them: 13 desktop-probe case modules keyed `web-phone-case`, 4 devkit files run only by `test:engine-config`, the devkit template's test (runs only in a created starter). R19 adds a 19th: the server's release recording tool (`tests/release/`), run only by `migrations:record-released` at release. Cause: the key was decided by the path alone, but a case module's runner is the probe that imports it and a package file's runner is the script that names it | REQ-005's own rationale: running a group must not depend on resolving commands by hand | R19, API-05, API-06 | A key's command must run each file listed under it. The rule reads the path first; where the path does not decide the runner it reads the runner: a case module takes the key of the probe that imports it (directly or through another case module), `web-phone-case` for the phone probe and otherwise `web-probe-case:<probe> <arguments>`, where the arguments are the ones the module declares in a `// test-catalog-run:` line because a probe may run a module only behind a flag (`--settings=all`, `--voice-input`, `--cases <ids>`; ARCH-REV-006 AR-014, SR-011); the check refuses a case module that no probe imports, and a non-phone case module without exactly one such line; a package file named by one of the package's scripts other than `test`, and not by `test`, takes `package-script:<dir>#<script>`; the devkit template's tests take `devkit-template` (`pnpm application-sdk:verify-packed --installed-pnpm-only`); the server release tool takes `server-release-record` (run only at release, RELEASE.md). AC-004 now measures that each key's command runs its files | Solution Designer (within the founder's direction; refines REQ-005 to its stated intent) | Decided |

## Approval

- SR-007 (after ARCH-REV-002; evidence and design detail plus DEC-014, AC-006 and AC-012 sharpened) and SR-006: approved by the Solution Designer within the founder's direction (DEC-006 to DEC-008, DEC-011 and his words of 2026-12-13 quoted above), after ARCH-REV-001. No `Needs user` decision remains. DEC-011 to DEC-013 were told to him with the reasoning. SR-005 was the first approved build baseline.
- SR-008 (after code review CRR-001 CR-001, a Requirement Gap): REQ-002's test-file definition widened, AC-001 and AC-004 updated, DEC-015 added. Approved by the Solution Designer within the same direction (every test in a feature group, DEC-006 and DEC-007); it adds no scope beyond the tests the repository already has and no `Needs user` decision. The founder is told in the conversation.
- SR-009 (after ARCH-REV-004, AR-012 and AR-013): the same decision applied to the 28 Android tests the count missed, AC-001's count updated, DEC-015's key name corrected. Approved by the Solution Designer within the same direction; no new policy and no `Needs user` decision.
- SR-010 (after code review CRR-003 CR-004, a Design Impact): REQ-005 and AC-004 sharpened to their stated intent (a key's command runs the file), DEC-016 added. Approved by the Solution Designer within the same direction; no new scope and no `Needs user` decision. The founder is told in the conversation.
- SR-011 (after ARCH-REV-006 AR-014, a Design Impact): DEC-016 and AC-004 sharpened: a non-phone case module declares the probe arguments that run it, and the proof is a run, not an import. Approved by the Solution Designer within the same direction; no `Needs user` decision. The founder is told in the conversation.
- Recorded as SR-006 to SR-011.

## Traceability

| REQ | UC | AC | Evidence |
| --- | --- | --- | --- |
| REQ-001 | UC-001–006 | AC-001 | R9 |
| REQ-002 | UC-001, 004, 005 | AC-001, 002, 005 | R12, R17, R18, folder-line probe |
| REQ-003 | UC-004 | AC-005 | R10 |
| REQ-004 | UC-005 | AC-002, 003 | — |
| REQ-005 | UC-006 | AC-004 | R17, R19 |
| REQ-006 | UC-007 | AC-006, 007, 012 | R12, R14 |
| REQ-007 | UC-001 | AC-008 | R13 |
| REQ-008 | UC-001–004 | AC-009 | TESTING.md:82-110 (`de78c96233`) |
| REQ-009 | UC-001–004 | AC-010 | Skills |
| REQ-010 | UC-001, 002 | AC-011 | R11 |

## Readiness Check

### Content Ready For Approval

- Every use case listed with evidence: `Yes`
- Scope and non-goals clear: `Yes`
- Requirements and ACs testable and traceable: `Yes`
- Scenario basis recorded, rejected scenarios recorded: `Yes`
- Product design: `N/A`
- Decisions with reasoning: `Yes`
- Content ready for approval: `Yes`

### Approved Basis Ready For Design

- Approval recorded: `Yes` (SR-007)
- Approved package ready for architecture design: `Yes`
