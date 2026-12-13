# Code Review Report: autobyteus-823

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-007)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (R13–R16 rows; searched for the test-file definition)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-007)
- Design Spec Reviewed As Context: `design-spec.md` (SR-007), in full
- Supplemental Task Artifacts Reviewed As Context: `testing-md-proposal.md`; `catalog/move-list.tsv` (0 renames); `evidence/IMP-08-compare.txt`, `IMP-07`, `IMP-09`, `IMP-15`, `IMP-16/summary.txt`
- Relevant Solution Revision IDs: SR-007, SR-008, SR-009
- Design Review Report Reviewed As Context: `design-review-report.md` (ARCH-REV-003)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-003, ARCH-REV-005
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` (IR-002: Test Impact Plan "IR-002 plan", IMP-19); `handoff-sr-008.md` (SR-008/SR-009, DEC-015)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001, IR-002
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-003` (failure-origin; the source-review content below is CRR-002's)
- Current Review Round: 2
- Review Scope: `Targeted Delta Review`
- Review Scope Evidence (round >1): the IR-002 code range `3fddd7a65a..b9c54ce83d` touches only the files of the CRR-001 findings: `scripts/test-catalog/catalog.mjs` and its test, `TEST-CATALOG.md` and `TESTING.md` (CR-001), the container unit test (CR-002), the `nuxt.config.ts` comment (CR-003). No move, services, guard or template file changed. Because CR-001 widens a gate, the review re-ran the gate over the whole tree (every newly counted file listed and placed) and a test-framework marker search over every tracked file
- Trigger: implementation handoff IR-002 (SR-009 delta passed at ARCH-REV-005, plus CR-002 and CR-003)
- Prior Review Round Reviewed: round 1 (CRR-001)
- Latest Authoritative Round: 2
- Coverage Investigation / Execution Coverage / API/E2E records (failure-origin entry point): N/A
- Delivery Revision Record Reviewed: N/A
- Failing Case IDs / Commands / Evidence: N/A

## Failure-Origin Review (CRR-003, latest result)

- Review Entry Point: `API/E2E Failure-Origin Review`
- Trigger: API-REV-001 `Fail` (`api-e2e-execution-coverage-report.md`, `api-e2e-revision-record.md`, committed in `b5733333c7`); validated commit `ebd6b9df3a`, base `0c5c22e231`. The round is complete (no run still going); no durable test changed, so there is no test-code review.
- Coverage Investigation Reviewed: `api-e2e-coverage-investigation.md`
- Execution Coverage Report Reviewed: `api-e2e-execution-coverage-report.md`
- Failing Case IDs: API-05 and API-06 (REQ-005, UC-006, AC-004); API-08 (REQ-001, AC-001); observations O-1 (API-07 J6) and O-2 (API-04)
- Failure Evidence Paths: `evidence/api-e2e/API-05-layer-key-command-selection.txt`, `API-06-phone-case-key-silent-pass.txt`, `API-08-catalog-code-locations.txt`, `API-04-old-path-references.txt`, `API-07-librarian-journeys.txt`
- Scenario basis: S-1 (an engineer runs a picked group's files with the command TESTING.md gives each layer key). Supported normal scenario: REQ-005 "TESTING.md "Test layers" owns each key's command", UC-006 "how to run each file".

### What the reviewer verified

- **F-1, phone-case key.** At `ebd6b9df3a`, `layerOf` gives `web-phone-case` to 51 `autobyteus-web/tests/e2e/**/*-cases.mjs` files; the phone probe imports 38 of them (`caseModulesOf(mobile-shell-probe.mjs)`). The 13 others are case modules of desktop probes, for example `skills/skill-improvement-removal-cases.mjs`, imported by its desktop probe, not the phone probe. Their key's command, `test:e2e:mobile-shell --cases=<ids>`, runs nothing of them, and with another ID in the list it passes silently (API-06: `--cases=MSP-01,SIR-001` → exit 0, only MSP-01 ran). The silent skip of an unknown ID is older than this ticket; sending these files to that command is new.
- **F-1, package key.** `pnpm -C autobyteus-application-devkit test` runs 9 of the 13 devkit files listed under its key; the 4 `application-config-{command,export,lock-wait,terminal}.test.mjs` run only through `test:engine-config` (`autobyteus-application-devkit/package.json`). `autobyteus-application-devkit/templates/basic` is a template (`"name": "__PACKAGE_NAME__"`, no install of its own); `pnpm -C <dir> test` there fails with `vitest: command not found`.
- Both follow the design's layer-rule rows 8 and 18 exactly (`design-spec.md`, layer-key table), and TESTING.md's proposal copies those commands. The rule keys a file by its path alone, while the runner of a case module is decided by the probe that imports it, and a package's runner by which of its scripts names the file.
- **F-2.** 8 `Code:` locations in TEST-CATALOG.md do not exist (7 paths; `applications,` is prose). They come from the design-phase `catalog/test_catalog.py` (`code_areas`), which generated the first TEST-CATALOG.md; the code is at `src/services/run-file-changes/`, `src/services/terminal-streaming/`, `src/services/server-settings-service.ts`, `src/services/media-storage-service.ts`, `src/application-backend-api-gateway/` and others (API-08).
- **O-1.** `listTestFiles` lists `git ls-files --cached --others`, so a test deleted with plain `rm` is still counted while its (now empty) folder still exists on disk: the check says OK, and fails only after the deletion is committed (API-07 J6). Deleting a test is TESTING.md step 3's "remove", a supported normal librarian action (UC-004).
- **O-2.** 29 relative paths in comments of 25 moved server E2E files (`../helpers/agy-live-model.ts` and similar) point to nothing since the moves (API-04). The move tool rewrote specifiers and path literals, not comment text.

### Origin and classification

| ID | Origin | Classification | Owner |
| --- | --- | --- | --- |
| CR-004 (F-1) | The approved design's layer rule (rows 8 and 18) and the TESTING.md commands it supplies; implemented as written | `Design Impact` | Solution Designer |
| CR-005 (F-2) | The generated `Code:` fields, copied from the design-phase draft into this ticket's TEST-CATALOG.md | `Local Fix` | Implementation |
| CR-006 (O-1) | `listTestFiles` counts deleted, unstaged files (`catalog.mjs`, `listTestFiles`) | `Local Fix` | Implementation |
| CR-007 (O-2) | Stale comment paths the moves left in files this ticket moved and rewrote | `Local Fix` | Implementation |

- O-3 (merges of open branches) is for delivery and the merging engineer, not a defect of this change; the check reports the incoming uncovered tests as designed (UC-008). The broken relative import a merge can leave is caught by that suite's own run.
- **Review gap (mine).** CR-004 was detectable in source review: in CRR-001 I counted 51 `web-phone-case` files without comparing them with the probe's imports, which `caseModulesOf` gives directly; I saw `package:autobyteus-application-devkit/templates/basic` and set it aside as "the design's rule"; and I did not read the devkit's scripts against its listed files. In CRR-002 I checked that `layerOf` matched the design's table, not that each key's command runs its files. CR-005 to CR-007 were also visible in source review (the `Code:` fields, `--cached`, the comment text) and were not caught. The scores of CRR-001/CRR-002 for category 1 (and 2 for CR-005) were too high.

### Findings added this round

- **CR-004 — High, category 1 — Design Impact.** 18 files get a layer key whose documented command does not run them: 13 desktop-probe case modules keyed `web-phone-case`, 4 devkit `application-config-*.test.mjs` and the template's test under `package:`. An engineer who follows `test-catalog:files` runs nothing for them, and for the case modules can get a silent Pass. Required: the Solution Designer revises the rule, for example key a case module by the probe that imports it (or `web-probe` with that probe's command), give a package file the script that names it (or a per-file command), and decide how the template's test runs; then TESTING.md's rows and `layerOf` follow, with a test per changed row. The repair is small.
- **CR-005 — Low, category 2 — Local Fix.** Correct the 7 missing `Code:` paths (API-08 lists each with its real location).
- **CR-006 — Low, category 1 — Local Fix.** Count only test files that exist on disk (or list with `git ls-files --deleted` subtracted), so a plain `rm` is seen before it is staged; add a case to `commands.test.mjs`.
- **CR-007 — Low, category 10 — Local Fix.** Rewrite the 29 stale comment paths in the 25 files API-04 lists.

### Recommended recipient

`/solution_designer` (Design Impact rule). CR-005 to CR-007 ride along for the same implementation round, as in CRR-001.

Reviewed commits: round 2 reads superrepo `3fddd7a65a..b9c54ce83d` (code) and `ec3b3cf68b` (handoff and evidence) with `git show`/`git diff` at the commit; the working tree has no tracked change. Round 1 read `0c5c22e231..c699a1095a` and autobyteus-agents `6a37f81`; neither changed since, so its results carry forward.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: confirmed. The SR-008/SR-009 delta is small; the ticket as a whole stays Large / High.

## Review Scope

- Round 2 (delta): DEC-015 in `catalog.mjs` (`isTestFile` gains `*.type-test.ts`, `*.node-test.mjs`, iOS `*Tests.swift`, Android `*Test.kt`; `layerOf` gains row 1 `node-test` and rows 15–17 `android-unit`, `android-device`, `ios`), its tests, `TEST-CATALOG.md` (definition paragraph, groups `ios-app` and `android-app`, three `build-release` lines), `TESTING.md` (four layer-key rows, `package:` row note), CR-002, CR-003.
- Round 1 (carried): the 1,155 moves and their references, the services owner, the phone case-ID guard, the Nuxt ignore, TESTING.md's catalog sections, the three role templates in autobyteus-agents.
- Explicit exclusions: the ticket-folder probes and evidence; the group assignment of moved files (approved input); no iOS or Android build or run (out of this ticket's scope, as the handoff says); FU-001/002/006/007/008/009.

## Use Cases And Behavior Basis

- Approved requirements basis understood: Yes, at SR-009 (REQ-002 widened by DEC-015; AC-001 65 groups; AC-004 new kinds).
- Design spec's use cases and production paths verified against the implementation: Yes; the "SR-008 delta" and the 18-row `layerOf` table.
- Design review report and round confirmed: ARCH-REV-005 Pass.
- Behavior-basis status: `Confirmed`.
- Changed or newly discovered behavior: none.
- Remaining material ambiguity: none.

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Evidence |
| --- | --- | --- | --- |
| UC-001 | Confirmed | TESTING.md "Using the test catalog"; implementation template "Test Impact Plan" (round 1). The map now covers every test kind: a marker search (`XCTestCase`, `@Test`, `node:test`, `import unittest`, Go `func Test…(t *testing.T)`, `@org.junit.Test`) over all tracked files outside `tickets/` finds 130 files, all accepted by `isTestFile` | — |
| UC-002 | Confirmed | Round 1, unchanged | — |
| UC-003 | Confirmed | Round 1, unchanged | — |
| UC-004 | Confirmed | Round 1, unchanged | — |
| UC-005 | Confirmed | Re-run at HEAD: `3573 test files in 65 groups, 715 folder lines; OK`; `node --test scripts/test-catalog/*.test.mjs` 21 pass, 0 fail | — |
| UC-006 | Confirmed | `files.mjs ios-app android-app` → `ios (28)`; `android-device (9)`, `android-unit (19)`. `app-sdks` lists the 4 type tests under their SDK's `package:` key; `build-release` lists `node-test (13)`. Rows in `layerOf` match the design's table in order (node-test first; android-unit, android-device, ios before the package walk) | — |
| UC-007 | Confirmed | Round 1 (IMP-08), unchanged: no moved file or suite config changed in IR-002 | — |
| UC-008 | Confirmed | Round 1, unchanged | — |
| UC-009 | Removed upstream | unchanged | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Entry Surface | Shape | Forward Path / Lifecycle | Expected Outcome | Independent Evidence | Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-001, UC-006, REQ-001/002 | Operational | Implementation engineer | Plan a ticket's tests from the catalog | TEST-CATALOG.md, `pnpm test-catalog:files` | Normal | Pick groups → files command lists the groups' test files → run them | Every test of the touched feature is listed | REQ-002 at SR-009; TEST-CATALOG.md:3 | Supported Normal Scenario | Use |
| S-2 | UC-005, REQ-002/004 | Operational | Any engineer | Keep the library organized | `pnpm check:test-catalog` | Normal | Check lists test files by `isTestFile`, resolves each to its line | A misplaced test is refused | REQ-004, AC-002/003 | Supported Normal Scenario | Use |
| S-3 | UC-007, REQ-006 | Operational | Suite command | Same tests, same results after the moves | package scripts | Normal | IMP-08 | Equal | AC-006 | Supported Normal Scenario | Use |
| S-4 | REQ-007, AC-008 | Contract | Engineer adding or removing a Studio service | One services owner; the dead `runViewChildren` entry goes | server tests | Normal | — | `runViewChildren` gone | AC-008 | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | Test kinds outside the definition (round 1: 45 files; ARCH-REV-004 AR-012 found 28 Android `*Test.kt` my count missed) | S-1, S-2 | — | — | DEC-015 applied (`catalog.mjs:15-25`); marker search: 0 marker files outside the definition; total 3,573 = 3,500 + 28 Swift + 28 Kotlin + 4 type tests + 13 node tests | Resolved | — | CR-001 resolved |
| C-2 | `runViewChildren` in the container unit test | S-4 | — | — | Line removed (`b9c54ce83d`); `git grep runViewChildren` outside `tickets/`: 0 hits | Resolved | — | CR-002 resolved |
| C-3 | Nuxt comment named a missing spec | Comment contract | — | — | `nuxt.config.ts:279-280` now names `components/progress/__tests__/compaction/CompactionActivityItem.spec.ts`, which exists | Resolved | — | CR-003 resolved |
| C-8 | The widened gate newly counts helpers in native test folders (gate widening) | S-2 | A helper named like a test in `autobyteus-ios/` or `autobyteus-android/app/src/{test,androidTest}/` | It would be listed and run as a test | Every `.swift`/`.kt` file with "test" in its path that `isTestFile` rejects: `RangeFileServer.kt`, `TinyHttpServer.kt`, `StubNodeProtocol.swift`, `TinyHTTPListener.swift` (helpers, correctly rejected); every accepted one holds `XCTestCase` or `@Test` | Reject | — | Nothing wrongly counted; the three named helpers have cases in `catalog.test.mjs` |
| C-9 | The `ios` and `android-*` commands are not run in this ticket | S-1 | — | A wrong command would mislead an engineer | The `ios` command matches `autobyteus-ios/README.md:42-46` and `release-ios.yml:198-209` (`-scheme`, `-only-testing:<target>`); the Android commands match `autobyteus-android/README.md:108,115` and the test files' own headers | Reject | — | Taken from the project's own documented commands; running native builds is outside the ticket (handoff) |
| C-5, C-6, C-7 | (round 1) folder names, no renames, FU-009 | — | — | — | — | Reject / Reject / Follow-up | — | Carried from CRR-001 |
| C-4 | (round 1) the Nuxt ignore widening | — | — | — | — | Reject | — | Carried from CRR-001 |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness of each use case's changed path | 1 | Pass | UC-005/006 re-run at HEAD with the new kinds; the definition agrees with the marker search; UC-007 carried from CRR-001 | — |
| Implementation matches approved behavior-defining supplemental artifacts | 1 | Pass | TESTING.md layer rows equal `testing-md-proposal.md` section 2 at SR-009; DEC-015's groups and lines are in TEST-CATALOG.md (`ios-app`, `android-app`, three `build-release` lines); AC-008 now holds | — |
| Data contract followed | 2 | Pass | Contract 1 definition paragraph (TEST-CATALOG.md:19-23) equals `isTestFile`; new groups have every field | — |
| Persisted-data transition | 2 | N/A | `Not Affected` | — |
| Reusable owned structures / tightness | 2 | Pass | carried from CRR-001 | — |
| Data-flow spine preserved | 3 | Pass | Definition and layer key still decided only in `catalog.mjs`; commands unchanged | — |
| Off-spine concern clarity | 3 | Pass | carried | — |
| Design health, ownership, reuse, coordination, duplication, empty indirection, Authoritative Boundary Rule | 4 | Pass | No new owner; TESTING.md owns the new keys' commands, `layerOf` the keys (design overlap verdict kept) | — |
| Dependency graph check | 5 | Pass | No import changed in IR-002 (`catalog.mjs` imports unchanged: `node:child_process`, `node:fs`, `node:path`) | — |
| Visible dependencies | 5 | Pass | carried | — |
| Interface clarity | 6 | Pass | `isTestFile`/`layerOf` signatures unchanged | — |
| Separation of concerns, placement, layout | 7 | Pass | `catalog.mjs` 166 non-empty lines | — |
| Naming quality | 8 | Pass | Group ids `ios-app`, `android-app` and keys read as the feature (REQ-003); CR-003 resolved | — |
| Patch-on-patch complexity control | 9 | Pass | Two new regex alternatives and four ordered rows, no special cases | — |
| Test scenarios and assertions | 11 | Pass | A case per new kind and row, negative cases for helpers and out-of-place names; IMP-19 shows the new cases fail on the previous `catalog.mjs` | — |
| Test fixtures/helpers reusable | 11 | Pass | carried | — |
| No stale or compatibility-only tests | 11 | Pass | — | — |
| Test Plan And Placement: tests changed outside the union of picked groups | 11 | Pass | `None`. IR-002 plan: `others` (the catalog tests) and the container test's group; the 73 newly counted files are placed, not changed | — |
| Test Plan And Placement: added, moved or renamed tests | 11 | Pass | No test file added, moved or renamed in IR-002; round 1 carried | — |
| Test Plan And Placement: catalog entries and the check | 11 | Pass | New groups `ios-app` (3 lines), `android-app` (2 lines); `build-release` +3 lines; check exit 0 at HEAD | — |
| API/E2E readiness | 11 | Pass | — | — |

## Source File Size And Structure Audit

Counting method: non-empty lines (`grep -cv '^\s*$'`) of `git show <commit>:<path>`.

| Source File | Before (0c5c22e231) | After (ec3b3cf68b) | `>500` | `>220` Delta | SoC | Placement | Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `scripts/test-catalog/catalog.mjs` | — | 166 | Pass | Pass | Pass | Pass | — | — |
| `scripts/test-catalog/check.mjs` | — | 35 | Pass | Pass | Pass | Pass | — | — |
| `scripts/test-catalog/files.mjs` | — | 53 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-web/nuxt.config.ts` | 262 | 265 | Pass | Pass | Pass | Pass | — | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | — |
| No legacy old-behavior retention in changed scope | Pass | — |
| Dead code removed in the touched files and modules | Pass | CR-002 resolved |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes`, done in the ticket: TEST-CATALOG.md and TESTING.md now state the widened definition and the four new keys; their "every test" sentences now hold (marker search above).
- Files or areas likely affected for delivery's doc sync: none beyond these.

## Additional Material Premise Validation

None.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 | — (CR-001 resolved) |
| 2 | Data Contract And Data-Model Tightness | 10 | — |
| 3 | Data-Flow Spine Clarity And Preservation | 10 (carried from CRR-001) | — |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 (carried from CRR-001) | — |
| 5 | Dependency Graph And Direction | 10 (carried from CRR-001) | — |
| 6 | API / Interface / Query / Command Clarity | 10 (carried from CRR-001) | — |
| 7 | Separation Of Concerns And File Placement | 10 | — |
| 8 | Naming Quality And Local Readability | 10 | — (CR-003 resolved) |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 (carried from CRR-001) | — |
| 10 | Cleanup Completeness | 10 | — (CR-002 resolved) |
| 11 | Tests And API/E2E Readiness | 10 | — |

- Overall: 10 / 10. Pass bar met in every category.

## Findings

None open. CR-001, CR-002 and CR-003 are resolved (see `code-review-revision-record.md`, CRR-002).

## Follow-ups

- Follow-ups this review added: None. FU-009 (from CRR-001) stays: no script runs the 13 `node-test` files.

## Classification

- N/A (Pass).

## Recommended Recipient

- `/api_e2e_engineer` (implementation review pass); then `/implementation_engineer`, informational.

## Residual Risks

- No iOS or Android test runs in this ticket; the catalog only places those files and names their documented commands.
- The live suites' moved files are proven by resolution and skip counts only; the live preflight fails on the base (FU-008, Task autobyteus-829).
- The three browser probes that fail on the base (FU-006) cannot signal a regression in their own groups.
- `release:test --ref <branch>` (DESIGN.md rule 12) is delivery's and has not run.
- IMP-19 ran on `3fddd7a65a` plus the working tree; the reviewer re-ran the check, the catalog tests and the listings at HEAD `ec3b3cf68b` with the same results.
- `origin/personal` moved to `959831e764` (release version and notes only); not merged. After the merge, `check:test-catalog` is the rerun (design step 13).

## Latest Authoritative Result

- Review Decision: `Fail` (API/E2E failure-origin review, CRR-003)
- Review Entry Point: `API/E2E Failure-Origin Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: no scorecard for a failure-origin round. CRR-002's 10/10 no longer stands: CR-004 (High, category 1) and CR-005 to CR-007 (Low) are open.
- Failure Origin: CR-004 `Design Impact` (design layer-rule rows 8 and 18); CR-005 to CR-007 `Local Fix` (implementation)
- Recommended Recipient: `/solution_designer`
- Notes: CR-004 was detectable in source review and I missed it (see the Failure-Origin Review section).
