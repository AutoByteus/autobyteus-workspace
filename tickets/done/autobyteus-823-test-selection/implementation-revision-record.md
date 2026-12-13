# Implementation Revision Record

The current code and `implementation-handoff.md` remain authoritative. This record locates each implementation round.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture reviewer, `design-review-report.md`, ARCH-REV-003 Pass | N/A | `Initial Baseline` | SR-007, ARCH-REV-003 | Implemented; ready for code review |
| IR-002 | Architecture reviewer, `design-review-report.md`, ARCH-REV-005 Pass (after code review CRR-001 Fail) | CR-001 (via DEC-015), CR-002, CR-003; AR-012, AR-013 | `Rework` | SR-008, SR-009, ARCH-REV-005, CRR-001 | Implemented; ready for code review |
| IR-003 | Architecture reviewer, `design-review-report.md`, ARCH-REV-007 Pass (after API/E2E API-REV-001 Fail and code review CRR-003 Fail) | CR-004 (via DEC-016; AR-014), CR-005, CR-006, CR-007; F-1, F-2 | `Rework` | SR-010, SR-011, ARCH-REV-007, CRR-003, API-REV-001 | Implemented; ready for code review |

## Revision Entries

### IR-001 — Test catalog, organized test library, services owner, plan sections

- Triggering role, report path, and round: architecture reviewer, `tickets/in-progress/autobyteus-823-test-selection/design-review-report.md`, ARCH-REV-003 (Pass, 10/10).
- Triggering finding IDs: N/A
- Classification: `Initial Baseline`
- Prior authoritative result: N/A
- Current authoritative result: implemented on `codex/autobyteus-823-test-selection` (base 0c5c22e231, the refreshed `personal`) and on autobyteus-agents `se-test-catalog-plan` (6a37f81); ready for code review.
- Related solution revision IDs: SR-007
- Related architecture-review revision IDs: ARCH-REV-003
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this baseline is recorded: the initial implementation of the reviewed design (Change/Refactor Sequence steps 1–12).
- Approved behavior or requirement IDs affected: REQ-001–010; AC-001–012; UC-001–008.
- Implementation delta: see `implementation-handoff.md` "Key Files Or Areas"; commits db1ef75bf8 (ticket package as received), 2d7718b48f (catalog and commands), 90eb089d38, 459e4babbb, 5a339b7669, 0378a4581a, cec271bf18, 8ecb7aee89, 3f98840a1f (the seven area moves), 25eb2dfc7b (two references the tool could not read), 90b66d0672 (Nuxt ignores every `__tests__` folder), 7e083a99f9 (phone case-ID guard), f10556beeb (services owner), 2779ee958b and cdccb32188 (TESTING.md); then the ticket documents and evidence; autobyteus-agents 6a37f81.
- Changed files or areas: `TEST-CATALOG.md`, `scripts/test-catalog/`, root `package.json`; 1,155 moved test files and 1 snapshot; 67 referring files; `autobyteus-web/nuxt.config.ts`; the phone probe's case-ID guard; `autobyteus-server-ts/tests/helpers/studio-services.ts` and its 9 users; `TESTING.md`; three skills, four templates and one shared reference in autobyteus-agents.
- Local validation and result: `implementation-handoff.md` Checks Run (IMP-01 … IMP-18): the after-run equals the base (IMP-08); the gates that fail (live preflight, fresh-clone server typecheck, three browser probes) fail identically on the base (FU-006–008).
- Next recipient or routing: code reviewer (Large / High).
- Remaining limitations or risks: `implementation-handoff.md` "Known Risks".

### IR-002 — Every test the repository has in a group (DEC-015), CR-002, CR-003

- Triggering role, report path, and round: architecture reviewer, `design-review-report.md`, ARCH-REV-005 (Pass, 10/10) of SR-009; code reviewer, `code-review-report.md`, CRR-001 (Fail) for CR-002 and CR-003.
- Triggering finding IDs: CR-001 (Requirement Gap, resolved upstream by DEC-015 at SR-008/SR-009), CR-002, CR-003; ARCH-REV-004 AR-012 (Android) and AR-013 (key name), applied at SR-009.
- Classification: `Rework` (the SR-009 delta and two implementation-owned Local Fixes).
- Prior authoritative result: IR-001, CRR-001 Fail: 45 test files of three kinds (73 with Android) were outside the test-file definition; a dead `runViewChildren` entry; a nuxt.config comment naming a spec that does not exist.
- Current authoritative result: `check:test-catalog` covers 3,573 test files in 65 groups, 715 lines, OK; the 18-row `layerOf` gives each new kind a key with a real command; CR-002 and CR-003 fixed. Ready for code review.
- Related solution revision IDs: SR-008, SR-009
- Related architecture-review revision IDs: ARCH-REV-005
- Related code-review revision IDs: CRR-001
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this round is recorded: the design's "SR-008 delta" (DEC-015) and the Local Fixes held for the same round.
- Approved behavior or requirement IDs affected: REQ-002 (definition), AC-001 (65 groups), AC-002, AC-004 (new kinds and keys).
- Implementation delta: `3fddd7a65a` the SR-008/SR-009 package as received; `a2f80c7c35` `scripts/test-catalog/catalog.mjs` (`isTestFile` + `*.type-test.ts`, `*.node-test.mjs`, `autobyteus-ios/…Tests.swift`, `autobyteus-android/app/src/{test,androidTest}/…Test.kt`; `layerOf` rows 1 `node-test`, 15 `android-unit`, 16 `android-device`, 17 `ios`), `catalog.test.mjs` (a case per new kind and row, the helpers `StubNodeProtocol.swift`, `TinyHttpServer.kt`, `RangeFileServer.kt` refused), `TEST-CATALOG.md` (definition paragraph; `ios-app` with 3 lines and `android-app` with 2 after `phone`; `build-release` + 3 lines); `386f2a62a9` TESTING.md layer keys; `b9c54ce83d` CR-002 (`studio-application-api-services.test.ts` without `runViewChildren`) and CR-003 (`nuxt.config.ts` comment names `components/progress/__tests__/compaction/CompactionActivityItem.spec.ts`).
- Changed files or areas: `scripts/test-catalog/catalog.mjs`, `catalog.test.mjs`, `TEST-CATALOG.md`, `TESTING.md`, one server unit test, `autobyteus-web/nuxt.config.ts` (comment). No file moves.
- Local validation and result: `implementation-handoff.md` IMP-19: catalog tests 21/21, and the new cases fail on the previous `catalog.mjs`; the check OK in 0.84 s; the listing gives `ios`, `android-unit`, `android-device`, `node-test` and the type tests' `package:` keys; the 13 `node-test` files pass with their key's command (78 tests); the CR-002 test 15/15; server typecheck at its baseline; no held-out replay ticket changes a test of the new kinds.
- Next recipient or routing: code reviewer (Large / High).
- Remaining limitations or risks: no iOS or Android run (out of scope); FU-009 (no script runs the `node-test` files); the base moved to `959831e764` (release version and notes only) and is not merged.

### IR-003 — Each key names a command that runs its files (DEC-016), CR-005, CR-006, CR-007

- Triggering role, report path, and round: architecture reviewer, `design-review-report.md`, ARCH-REV-007 (Pass, 10/10) of SR-011; code reviewer, `code-review-report.md`, CRR-003 (Fail) for CR-005 to CR-007; API/E2E, `api-e2e-execution-coverage-report.md`, API-REV-001 (Fail: F-1 from API-05/API-06, F-2 from API-08).
- Triggering finding IDs: CR-004 (Design Impact, resolved upstream by DEC-016 at SR-010; ARCH-REV-006 AR-014 at SR-011), CR-005, CR-006, CR-007.
- Classification: `Rework` (the SR-010/SR-011 delta and three implementation-owned Local Fixes).
- Prior authoritative result: IR-002, CRR-002 Pass; then API-REV-001 found 13 desktop case modules, 4 devkit files, the devkit template's test and the release recording tool under keys whose command does not run them, and 7 `Code:` paths that do not exist; CRR-003 added that a plain `rm` left a deleted file counted (CR-006) and 29 comment paths broken by the moves (CR-007).
- Current authoritative result: `layerOf(path, runners)` with 20 rows; `runnersIn`; the check refuses an orphaned case module and a desktop case module without exactly one run line; the 13 modules declare theirs. Over 46 keys, 0 of 3,573 files are listed under a command that does not run them. CR-005 to CR-007 fixed. Ready for code review.
- Related solution revision IDs: SR-010, SR-011
- Related architecture-review revision IDs: ARCH-REV-006 (Fail, AR-014), ARCH-REV-007
- Related code-review revision IDs: CRR-002 (Pass), CRR-003
- Related API/E2E revision IDs: API-REV-001
- Related delivery revision IDs: N/A
- Why this round is recorded: the design's "SR-010 delta" (DEC-016, with SR-011's run declaration) and the Local Fixes held for the same round.
- Approved behavior or requirement IDs affected: REQ-005, AC-004 (a key's command runs every file under it), AC-002 (the check's new refusals; CR-006), REQ-001 (`Code:` paths, CR-005); UC-005, UC-006.
- Implementation delta: `1e83e051c8` the SR-010/SR-011 package as received; `2ccbc00848` `scripts/test-catalog/catalog.mjs` (`runnersIn`, `caseImportsOf`, `runLinesOf`, `scriptNames`, `PHONE_PROBE`; `layerOf` rows 3, 9, 19, 20; `listTestFiles` keeps files on disk; `packageJsonIn` removed), `check.mjs` (`caseModuleProblems`), `files.mjs`, `catalog.test.mjs`, `commands.test.mjs`, a `// test-catalog-run:` line in each of the 13 desktop case modules; `8720c31f0d` `TEST-CATALOG.md` `Code:` paths of `user-files`, `terminal`, `app-runtime`, `app-config`, `settings` (CR-005) and 29 comment paths in 25 server E2E files (CR-007); `292600ae1f` TESTING.md layer keys (`docs(testing)`).
- Changed files or areas: `scripts/test-catalog/`, 13 files under `autobyteus-web/tests/e2e/`, 25 under `autobyteus-server-ts/tests/e2e/`, `TEST-CATALOG.md`, `TESTING.md`. No file moves; no product file.
- Local validation and result: `implementation-handoff.md` IMP-20 to IMP-23: the per-key proof, 0 files not run, every key checked; the new tests fail on the IR-002 sources and on each single reversion, 27/27 on the IR-003 sources; the check OK in 2 s; the server typecheck 0 errors; the 13 modules parse and gained only their run line.
- Next recipient or routing: code reviewer (Large / High).
- Remaining limitations or risks: the gated desktop modules were read, not run; the run lines are kept true by their authors (the check enforces presence only); the base moved to `fba99dbaf6` without test-file changes and is not merged; untracked `dist/` folders from another stage are left in place.
