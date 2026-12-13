# Code Review Report: autobyteus-823

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-007)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (R13–R16 rows; searched for the test-file definition)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-007)
- Design Spec Reviewed As Context: `design-spec.md` (SR-007), in full
- Supplemental Task Artifacts Reviewed As Context: `testing-md-proposal.md`; `catalog/move-list.tsv` (0 renames); `evidence/IMP-08-compare.txt`, `IMP-07`, `IMP-09`, `IMP-15`, `IMP-16/summary.txt`
- Relevant Solution Revision IDs: SR-007
- Design Review Report Reviewed As Context: `design-review-report.md` (ARCH-REV-003)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-003
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: 1
- Review Scope: `Full Review`
- Review Scope Evidence (round >1): N/A
- Trigger: implementation handoff IR-001 (Large / High)
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Coverage Investigation / Execution Coverage / API/E2E records (failure-origin entry point): N/A
- Delivery Revision Record Reviewed: N/A
- Failing Case IDs / Commands / Evidence: N/A

Reviewed commits: superrepo `0c5c22e231..c699a1095a` (branch `codex/autobyteus-823-test-selection`, read with `git show`/`git diff` at the commit; the only uncommitted tracked change is another role's edit of `follow-ups.md`); autobyteus-agents `6a37f81` on `se-test-catalog-plan` (from `a94b134`).

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: confirmed (1,155 moves across every test layer, a web build config change, a shared server test helper, TESTING.md, three role skills). No correction.

## Review Scope

- Changed implementation and behavior reviewed: `TEST-CATALOG.md`; `scripts/test-catalog/` (catalog, check, files and their tests); root `package.json`; the 7 move commits (rename list, 0 remaining live references to the 1,156 old paths); `25eb2dfc7b`; `autobyteus-web/nuxt.config.ts` (`90b66d0672`); the case-ID guard (`7e083a99f9`); the services owner (`f10556beeb`); TESTING.md (`2779ee958b`, `cdccb32188`); the 8 files of autobyteus-agents `6a37f81`.
- Files / areas reviewed: every non-rename change in the diff (7 added, 1 deleted, 74 modified outside `tickets/`), the renames by area and by name, and the referring files (configs, scripts, baselines, docs).
- Explicit exclusions: the ticket-folder probes and evidence (one-time tools, not repository code); the group assignment itself (approved supplemental input, `catalog/`, reviewed in ARCH-REV-003); FU-001/002/006/007/008 base failures.

## Use Cases And Behavior Basis

- Approved requirements basis understood: Yes. A root `TEST-CATALOG.md` that places every test file in one feature group by folder lines that never nest; a check and a files command; every suite runs the same tests after the moves; one owner for the Studio services object; TESTING.md and the role templates use the catalog as the plan's map.
- Design spec's use cases and production paths verified against the implementation: Yes, DS-001 to DS-006.
- Design review report and round confirmed: ARCH-REV-003 Pass.
- Behavior-basis status: `Confirmed` for UC-001–UC-008, with one requirement-level gap in the approved test-file definition (CR-001).
- Changed or newly discovered behavior: none.
- Remaining material ambiguity: CR-001 (which test kinds the catalog covers).

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Evidence |
| --- | --- | --- | --- |
| UC-001 | Confirmed | TESTING.md "Using the test catalog" (TESTING.md:134-163); implementation SKILL.md rule and handoff template "Test Impact Plan" (agents `6a37f81`) | CR-001: the map omits 45 test files |
| UC-002 | Confirmed | api-e2e SKILL.md rule; coverage template "Independent Group Pick" before "Existing Durable Coverage Inventory"; union table | — |
| UC-003 | Confirmed | code-reviewer SKILL.md rule (implementation and test-code review); three category-11 rows in the report template | — |
| UC-004 | Confirmed | TESTING.md "Keeping the catalog true"; SKILL rules; TEST-CATALOG.md "How to use" | — |
| UC-005 | Confirmed | `check.mjs:12-33` → `parseCatalog` (`catalog.mjs:51-102`) → `listTestFiles` (`:23-26`) → `resolve` (`:109-139`) → exit 0/1/2. Re-run here: `3500 test files in 63 groups, 707 folder lines; OK` in 0.63 s; `node --test`: 21 pass, 0 fail | — |
| UC-006 | Confirmed | `files.mjs:13-51` → `layerOf` (`catalog.mjs:145-164`), the design's 14 rows in order; unknown id / no id / parse problem → 1; unreadable → 2 | — |
| UC-007 | Confirmed | IMP-08: every suite `files N -> N; tests N -> N`, equal statuses, `added 0 unchecked 0`; the two differences read (a clock in an `it.each` name; FU-003's base flake). `git grep -F -f <old paths>` (full and package-relative) outside `tickets/`, logs and evidence folders: 0 files | — |
| UC-008 | Confirmed | IMP-01 refresh equality; the check refuses an uncovered test (catalog.test.mjs:55, commands.test.mjs:64) | — |
| UC-009 | Removed upstream | unchanged | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Entry Surface | Shape | Forward Path / Lifecycle | Expected Outcome | Independent Evidence | Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-001, UC-006, REQ-001/002 | Operational | Implementation engineer | Plan a ticket's tests from the catalog | TEST-CATALOG.md, `pnpm test-catalog:files` | Normal | Pick groups → files command lists the groups' test files → run them | Every test of the touched feature is listed | Requirements "Observable definition of success"; TEST-CATALOG.md:3 "Every test of this repository belongs to one group" | Supported Normal Scenario | Use |
| S-2 | UC-005, REQ-002/004 | Operational | Any engineer | Keep the library organized | `pnpm check:test-catalog` | Normal | Check lists test files by `isTestFile`, resolves each to its line | A misplaced test is refused | REQ-004, AC-002/003 | Supported Normal Scenario | Use |
| S-3 | UC-007, REQ-006 | Operational | Suite command | Same tests, same results after the moves | package scripts | Normal | IMP-08 | Equal | AC-006 | Supported Normal Scenario | Use |
| S-4 | REQ-007, AC-008 | Contract | Engineer adding or removing a Studio service | One services owner; the dead `runViewChildren` entry goes | server tests | Normal | — | `runViewChildren` gone | AC-008 | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | The approved test-file definition leaves out 45 real test files: 28 iOS XCTest files (`autobyteus-ios/**/*Tests.swift`), 4 SDK type tests (`autobyteus-application-{backend,frontend}-sdk/tests/*.type-test.ts`, run by each package's `test` through `tsc -p tsconfig.type-tests*.json`), 13 web script tests (`autobyteus-web/scripts/{electron-e2e,electron-launch,isolated-app}/__tests__/*.node-test.mjs`). The catalog and TESTING.md say every test belongs to a group | S-1, S-2 | An engineer changes the iOS app, an SDK's types or the Electron launch / isolated-app scripts | `test-catalog:files` never lists these files; the check never places or refuses them; TEST-CATALOG.md:3 and TESTING.md:136 state a coverage that does not hold | `isTestFile` (`catalog.mjs:14-20`) applied to `git ls-files` outside `tickets/`: 45 test files fail it; TEST-CATALOG.md:18-20 definition; no decision about these kinds in requirements, investigation or design | Promote | Requirement Gap | The definition is approved text (REQ-002, Contract 1 Terminology); implementation followed it. The Solution Designer decides: widen the definition (and give each kind a group and a layer key), or state the excluded kinds and where they run, and correct the two "every test" sentences |
| C-2 | `runViewChildren` is still passed in the container's own unit test | S-4 | REQ-007 "The dead `runViewChildren` entry goes"; AC-008 "`runViewChildren` is gone" | A reader sees a service the container no longer has; AC-008 does not hold | `tests/unit/api/graphql/app-pages/studio-application-api-services.test.ts:34`; the source type has no such name (`git grep runViewChildren -- autobyteus-server-ts/src`: 0); FU-004 recorded it as a follow-up | Promote | This ticket | One-line deletion in a file this ticket already moves; the requirement names it without exception. The design keeps the test *direct* (not through the builder), which is about construction, not about the dead key. FU-004 is withdrawn into this finding |
| C-3 | The Nuxt `ignore` comment names a spec that does not exist | Engineering contract (comments describe the code) | — | The reason for a build-config rule points a reader at a missing file | `autobyteus-web/nuxt.config.ts:279` names `__tests__/compaction/CompactionCard.spec.ts`; the file is `components/progress/__tests__/compaction/CompactionActivityItem.spec.ts` (`git ls-files`) | Promote | This ticket | Correct the file name |
| C-4 | The Nuxt `ignore` widening (`**/__tests__/**`) is outside the design's file list | Design Change Scope | — | Production-visible effect: `tokenUsageAnalyticsTestFixtures.ts` is no longer a (never-used) component; no app source sits in a `__tests__` folder (`git ls-files 'autobyteus-web/**/__tests__/**'` non-test files: fixtures, doubles and node tests only) | Handoff Known Risks; IMP-08 web-nuxt equal; IMP-17 web typecheck baseline equal | Reject | — | Deviation recorded with a reason that holds: the same file already ignored `layouts/__tests__/**` for the same reason, and the librarian rule keeps producing group-named spec folders |
| C-5 | Folders equal to their parent (`tests/e2e/projects/projects/`, `memory/memory/`, `workspaces/workspaces/`, `agent-definitions/agent-definitions/`, `unit/remote-collaboration/remote-collaboration/`) and secret tests under `secret-management/node-access/` | REQ-003, DEC-010 | — | Reads awkwardly; no misplacement (`node-access` is "Node access and secrets") | `catalog/move-list.tsv`; TEST-CATALOG.md:804-815 | Reject | — | DEC-010: new folders take the group id; approved assignment. A preference, not a problem |
| C-6 | No file was renamed although REQ-003 allows renames of misleading names | REQ-003 | — | — | `catalog/move-list.tsv`: 0 rows with a different basename | Reject | — | The approved move list names no rename; the implementation follows it |
| C-7 | The 13 `.node-test.mjs` web script tests are run by no package script or workflow | — | — | Pre-existing on the base | `git grep node-test` outside `tickets/`: 0 hits; web `package.json` scripts | Promote | Follow-up (FU-009) | Older than this ticket and outside its scope; it bears on CR-001's decision (a layer key needs a command) |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness of each use case's changed path | 1 | Fail | UC-005/006 traced above and re-run; UC-007 by IMP-08 and the old-path search; but the approved definition misses 45 test files that S-1/S-2 rely on (CR-001) | CR-001 to the Solution Designer |
| Implementation matches approved behavior-defining supplemental artifacts | 1 | Fail | TESTING.md equals `testing-md-proposal.md` (additions only; `de78c96233` steps 1–4 and "Expand only" unchanged). Move list followed exactly. AC-008's "`runViewChildren` is gone" does not hold (CR-002) | CR-002 |
| Data contract followed (Contract 1 catalog format, Contract 2 plan record) | 2 | Pass | Parser reads exactly the Contract 1 fields; invariants enforced as listed (one test per refusal, `catalog.test.mjs:55-113`); the three template sections carry Contract 2's fields and validity words | — |
| Persisted-data transition | 2 | N/A | `Not Affected` | — |
| Reusable owned structures | 2 | Pass | One services name list and one fill (`studio-services.ts:10-39`); the E2E helper's copies removed | — |
| Shared-structure tightness | 2 | Pass | `GivenStudioServices` is the partial of the source type; no second shape | — |
| Data-flow spine preserved | 3 | Pass | DS-002 `check.mjs → catalog.mjs`; DS-003 `files.mjs → catalog.mjs → layerOf`; DS-006 inside `resolve`; DS-004 suites unchanged | — |
| Off-spine concern clarity | 3 | Pass | Move tool, generator and comparison stay in the ticket folder | — |
| Task design health assessment preserved | 4 | Pass | Folders now hold one group each (check OK); services list and fill have one owner (IMP-07) | — |
| Ownership boundary preservation (Principle 10) | 4 | Pass | Group of a file, test-file definition and layer key only in `catalog.mjs`; commands own output and exit codes only | — |
| Existing capability reuse | 4 | Pass | Follows `scripts/module-cycles/` pattern; extends the services owner rather than adding one | — |
| Repeated coordination ownership | 4 | Pass | Both commands share `resolve`; neither re-parses | — |
| No unjustified duplication | 4 | Pass | 6 hand-built Proxies and the E2E fill removed; the phone spec's `imported` regex beside `caseModulesOf` is a test oracle, not production logic | — |
| Empty indirection check | 4 | Pass | `withStudioServices` adds the registration lifetime; `studioServicesWith` adds the fill | — |
| Authoritative Boundary Rule | 4 | Pass | Tests build through `studio-services.ts` or the E2E helper that uses it; the container test stays direct by design | — |
| Dependency graph check | 5 | Pass | `scripts/test-catalog/*` import only `node:*` and `./catalog.mjs` (import lines read); `tests/e2e/helpers → tests/helpers → src/api/graphql/studio-application-api-services.ts`, as Dependency Rules allow; `tests/helpers` imports nothing from `tests/e2e/helpers`. `pnpm check:module-cycles --ticket` at 2779ee958b: no new reciprocal pair (IMP-14; no code changed after it) | — |
| Visible dependencies (Principle 13) | 5 | Pass | `resolve(lines, files, statPath)` and `layerOf(path, hasPackageJson)` take their file-system questions as arguments; no new lookup | — |
| Interface clarity | 6 | Pass | Interfaces as in the design's Interface Boundary Mapping | — |
| Separation of concerns / file responsibility | 7 | Pass | One concern per file (Final File Responsibility Mapping) | — |
| File placement | 7 | Pass | `scripts/test-catalog/` under `others`; `tests/helpers/studio-services.ts` | — |
| Flat-vs-over-split | 7 | Pass | — | — |
| Naming quality (Principle 9) | 8 | Fail (Low) | Names read well (`studio-services` replaces the misleading `studio-reads`); one comment names a missing file (CR-003) | CR-003 |
| Patch-on-patch complexity control | 9 | Pass | — | — |
| Test scenarios and assertions | 11 | Pass | Each refusal has its own case; commands tested on a temporary repository; the phone spec proves a module in another folder is read | — |
| Test fixtures/helpers reusable | 11 | Pass | — | — |
| No stale or compatibility-only tests | 11 | Pass | The old phone-spec case was replaced, not kept beside the new one | — |
| Test Plan And Placement: tests changed outside the union of picked groups | 11 | Pass | `None`: the plan picks all 63 groups for a whole-library reorganization, with its reason | — |
| Test Plan And Placement: added, moved or renamed tests in their group's folder, names right | 11 | Pass | `catalog.test.mjs`, `commands.test.mjs` under `scripts/test-catalog/` (`others`); 1,155 moves follow `move-list.tsv` to the folder of their group; 0 renames (as listed); the case-ID spec under `tests/e2e/__tests__/phone/` | — |
| Test Plan And Placement: catalog entries and the check | 11 | Pass | New line `scripts/test-catalog/` under `others` (TEST-CATALOG.md:1155); `check:test-catalog` exit 0 (re-run, 0.63 s) | — |
| API/E2E readiness | 11 | Fail | Blocked by CR-001 (the coverage definition API/E2E will plan from) and CR-002 | After the fixes |

## Source File Size And Structure Audit

Counting method: non-empty lines (`grep -cv '^\s*$'`) of `git show <commit>:<path>`.

| Source File | Before (0c5c22e231) | After (c699a1095a) | `>500` | `>220` Delta | SoC | Placement | Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `scripts/test-catalog/catalog.mjs` | — | 155 | Pass | Pass | Pass | Pass | — | — (the handoff's "196 effective" is a counting slip) |
| `scripts/test-catalog/check.mjs` | — | 35 | Pass | Pass | Pass | Pass | — | — |
| `scripts/test-catalog/files.mjs` | — | 53 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-web/nuxt.config.ts` | 262 | 264 | Pass | Pass | Pass | Pass | — | — |

Test helpers and probes are not held to the limits (`studio-services.ts` 49; E2E helper 89 → 43; `mobile-shell-case-ids.mjs` 28).

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | No alias scripts, symlinks or re-export of `studio-reads.ts` |
| No legacy old-behavior retention in changed scope | Pass | 0 live references to old paths |
| Dead code removed in the touched files and modules | Fail | CR-002 |

## Dead / Obsolete / Legacy Items Requiring Removal

| Item / Path | Type | Evidence | Why It Must Be Removed | Required Action |
| --- | --- | --- | --- | --- |
| `runViewChildren: { subject: "run-view-children" }` in `autobyteus-server-ts/tests/unit/api/graphql/app-pages/studio-application-api-services.test.ts:34` | DeadCode | Not in `StudioApplicationApiServices`; 0 hits in `src` | REQ-007 / AC-008 | Delete the entry (CR-002) |

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: TESTING.md and TEST-CATALOG.md are this ticket's documents. Both say every test belongs to a group (TESTING.md:136, TEST-CATALOG.md:3); CR-001's decision changes one or both. Path mentions in docs were rewritten (0 old paths left).
- Files or areas likely affected: TEST-CATALOG.md "How to use" (definition), TESTING.md "Using the test catalog" and the layer-key table, the role templates only if the definition moves there.

## Additional Material Premise Validation

None.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 7 | CR-001 (High, Requirement Gap) |
| 2 | Data Contract And Data-Model Tightness | 10 | — |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | — |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | — |
| 5 | Dependency Graph And Direction | 10 | — |
| 6 | API / Interface / Query / Command Clarity | 10 | — |
| 7 | Separation Of Concerns And File Placement | 10 | — |
| 8 | Naming Quality And Local Readability | 9.5 | CR-003 (Low) |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 10 | Cleanup Completeness | 8 | CR-002 (Medium) |
| 11 | Tests And API/E2E Readiness | 10 | — |

- Overall: 9.5 / 10 (average). Pass bar not met: categories 1 and 10.

## Findings

### CR-001 — High, category 1 — Requirement Gap (Solution Designer)

- Protects: REQ-002 ("Every test file belongs to exactly one group"), UC-001, UC-005, UC-006; the founder's outcome "all the tests in one index file"; candidate C-1.
- Problem: the approved test-file definition (REQ-002; design Contract 1 Terminology; `catalog.mjs:14-20`; TEST-CATALOG.md:18-20) leaves out 45 test files the repository runs or keeps:
  - 28 iOS XCTest files, `autobyteus-ios/**/*Tests.swift` (TESTING.md "Test layers" row "iOS wrapper": core unit tests and simulator smoke);
  - 4 SDK type tests, `autobyteus-application-backend-sdk/tests/{declared,untyped}-definition.type-test.ts` and `autobyteus-application-frontend-sdk/tests/{application-startup,typed-backend-calls}.type-test.ts`, which each package's `test` script compiles (`tsc -p tsconfig.type-tests*.json`);
  - 13 web script tests, `autobyteus-web/scripts/{electron-e2e,electron-launch,isolated-app}/__tests__/*.node-test.mjs` (`node:test`).

  An engineer who changes the iOS app, an SDK's typed surface or the Electron launch / isolated-app scripts gets no test from `test-catalog:files`, and `check:test-catalog` never places or refuses such a file. Yet TEST-CATALOG.md:3 says "Every test of this repository belongs to one group below" and TESTING.md:136 "Every test belongs to one group of the test catalog". No requirement, investigation row or design decision records these kinds as excluded (the definition was widened at SR-006 for Python and Go only).
- Evidence: `isTestFile` over `git ls-files` outside `tickets/` with a test-name pattern: 45 real test files rejected (plus 3 non-tests correctly rejected: `computer-container-spec.ts`, `test-vault/live-provider-test.ts`, a `tickets/done` file under `autobyteus-ts`).
- Required action (Solution Designer's decision): either widen the definition (for example `*.node-test.mjs`, `*.type-test.ts`, `autobyteus-ios/**/*Tests.swift`), assign the files to groups and give each kind a layer key and command; or keep it and state in TEST-CATALOG.md and TESTING.md which test kinds the catalog does not cover and where they run, so the two "every test" sentences are true. Either is small next to the ticket; the choice changes approved requirement text, so it is not an implementation Local Fix.
- Classification: `Requirement Gap`, owner Solution Designer.

### CR-002 — Medium, category 10 — Local Fix (implementation)

- Protects: REQ-007 ("The dead `runViewChildren` entry goes"), AC-008 ("`runViewChildren` is gone"); candidate C-2.
- Problem: `autobyteus-server-ts/tests/unit/api/graphql/app-pages/studio-application-api-services.test.ts:34` still passes `runViewChildren`, a service `StudioApplicationApiServices` does not have. The handoff moved it to FU-004 because the design keeps this test direct; that ruling is about how the test builds the object, not about the dead key, which REQ-007 removes without exception. The file is already moved by this ticket.
- Required action: delete the line; run the file. FU-004 is withdrawn into this finding (marked in `follow-ups.md`).
- Classification: `Local Fix`, owner implementation.

### CR-003 — Low, category 8 — Local Fix (implementation)

- Protects: the engineering contract that a config rule's comment states its real reason; candidate C-3.
- Problem: `autobyteus-web/nuxt.config.ts:279` names `__tests__/compaction/CompactionCard.spec.ts`; no such file exists. The spec that broke the scan is `components/progress/__tests__/compaction/CompactionActivityItem.spec.ts` (the handoff's Known Risks names it correctly).
- Required action: correct the file name in the comment.
- Classification: `Local Fix`, owner implementation.

## Follow-ups

- Follow-ups this review added: FU-009 (no script or workflow runs the 13 web `*.node-test.mjs` tests; pre-existing).
- FU-004 withdrawn: it is this ticket's work (CR-002).

## Classification

- `Requirement Gap` (CR-001) for the Solution Designer; `Local Fix` (CR-002, CR-003) for implementation, to be done in the same next implementation round.

## Recommended Recipient

- `/solution_designer` (Requirement Gap rule). CR-002 and CR-003 ride along for the next implementation round, so implementation is not sent a round that the requirement decision may reopen.

## Residual Risks

- The live suites' moved files are proven by resolution and skip counts only, because the live preflight fails on the base (FU-008). API/E2E should run a live case once FU-008 is repaired, or record why not.
- The three browser probes that fail on the base (FU-006) cannot signal a regression in their own groups.
- `release:test --ref <branch>` (DESIGN.md rule 12, build-only release run) is delivery's and has not run.
- `follow-ups.md` (uncommitted edit by another role) has `||` in the Sent cells of FU-001, FU-002 and FU-008, which adds an empty column to those rows.

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.5/10; category 1: 7 (CR-001); category 8: 9.5 (CR-003); category 10: 8 (CR-002); all others 10.
- Failure Origin: N/A
- Recommended Recipient: `/solution_designer`
- Notes: everything else holds up well: the moves are exact (0 old paths left, IMP-08 equal per suite), the catalog tool is small and fully tested, and the services owner is a clean single owner checked by the type system.
