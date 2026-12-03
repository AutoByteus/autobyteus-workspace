# API/E2E Test Review Report

Task autobyteus-46 (applications listing). Proportional review of the durable test code that API/E2E added or changed. Round 1 followed the Pass of API-REV-002 (`e389447f84`; code `3c29decadd`). Round 2 follows the Pass of API-REV-003 on the merged state (`8e0ad67c1d`; base merge `e1434a8883`; DR-001 fix `65664eb1c3`) and covers the two durable files the DR-001 fix changed. This report is separate from `code-review-report.md` and its scorecard.

## Review Meta

- Review Round: 2 (test-code review); round 1 was CRR-007
- Trigger: API/E2E round 3 Pass (API-REV-003, merged state) from `/api_e2e_engineer`; round 1: API-REV-002
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-004, SR-006): REQ-001…REQ-016, AC-003…AC-010, AC-013, QR-001…QR-004, DEC-010
- Investigation Notes Reviewed As Context: through the design spec only
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md` (SR-005): spines SP-2…SP-4, the record kinds, persisted-data decision `Directly Usable — No Migration`
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md`
- Architecture Review Revision Record Reviewed As Context: ARCH-REV-004
- Implementation Revision Record Reviewed As Context: IR-001…IR-007
- Original Code Review Report: `code-review-report.md` (CRR-008, Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-009`
- Coverage Investigation: `api-e2e-coverage-investigation.md`
- Execution Coverage Report: `api-e2e-execution-coverage-report.md` (Latest Authoritative Result: Pass)
- API/E2E Revision Record Reviewed As Context: API-REV-001…API-REV-003
- Delivery Revision Record Reviewed As Context (delivery re-entry only): DR-001 (the base merge broke the harness's test-runtime API)
- API/E2E Result: `Pass`
- Final Validation Confidence: 95% (as reported by API/E2E; not rescored here)
- Prior unresolved test-review findings rechecked: none (round 1 had none)
- Project testing guideline(s) applied (from the coverage investigation); conflicts or discrepancies: `TESTING.md` (built-node E2E in a clean environment, one file at a time; browser probe for renderer behavior; rerun by impact). No conflict. TESTING.md's GraphQL row now names the generated-types check that CR-005 showed was missing.
- Supported Product Scenario Basis Confirmed: `Yes` (SCN-001…SCN-009 in the requirements; each case below maps to one)

## Changed Durable Test Scope

The ticket probes under `tickets/in-progress/applications-catalog/probes/`, the evidence folders and the logs are execution evidence, not durable test code. I did not review them as test code.

| Durable Test Path | Change (`Added`/`Updated`/`Removed`) | Related Scenario / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/applications/application-listing-lifecycle.e2e.test.ts` | Added | AC-003…006, AC-008, AC-009, AC-013, QR-001…004, REQ-006/007/014, DEC-010, the persisted-data decision | What the journey does not reach, each case on its own built node (API-46-10…19) | 461 lines, one `describe`, one case per behavior, the header lists every case |
| `autobyteus-server-ts/tests/e2e/applications/helpers/listing-harness.ts` | Added | — | Loopback HTTPS publisher (signed list, package files, hold/hang/unreachable) and the built `Studio` node | Extracted from the journey file (its 176 lines removed there), now shared by three files |
| `autobyteus-server-ts/tests/e2e/applications/application-listing.e2e.test.ts` | Updated | SCN-001…SCN-008 journey | The journey, now on the shared harness | Header points to the lifecycle file. The old note that the owner gate is proved only in unit tests is gone, since API-46-10 proves it on a real node |
| `autobyteus-server-ts/tests/e2e/extensions/extension-signed-catalog.e2e.test.ts` | Added | REQ-012, AC-010 (Extensions unchanged after the shared distribution move) | EXT-01a…g on a built node | Reuses `Publisher`/`Studio` with the catalog's own overrides |
| `autobyteus-web/tests/e2e/application-listing-probe.mjs` | Updated | REQ-001, SCN-001, AC-006 (F-1/CR-004) | Browser probe of Settings → Applications | Round 2 adds BRW-01a-enabled/-click, BRW-05a (reload), BRW-05b (unreachable), BRW-05c (record-only card) |
| `TESTING.md` | Updated | — | Project testing guideline | GraphQL row: `codegen:check` and the architecture test, with the pnpm shim note. New bullet: the signed-list harness and how to bind a desktop window to such a node |

- No durable test file changed: `No`

### Round 2 — durable test changes since round 1

`git log --no-merges --first-parent 4bb0e32f5f..8e0ad67c1d -- . ':!tickets'` shows one ticket commit with test code, `65664eb1c3` (IR-007, DR-001). The other non-ticket changes are delivery's docs (`RELEASE.md`, `application_listing.md`, `custom-application-development.md`), which are not test code. The ticket probes `api-release-emulation.mjs` and `api-second-node.mjs` are execution aids and stay evidence.

| Durable Test Path | Change | Related Scenario / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/applications/helpers/listing-harness.ts` | Updated | all API-46 and EXT-01 cases | Built-node harness | `testRuntimeDatabase(runtimeRoot)` replaces the removed `resolveTestDatabaseLocation`, with no `databaseUrlOverride` and `removeOwnedTestRuntime(runtimeRoot)`. This is the base's own pattern (`test-runtime-bootstrap.mjs` l.149/389). `vaultEntryIds()` reads the node's own database, and the vault assertions pass (IMP-51) |
| `autobyteus-web/tests/e2e/application-listing-probe.mjs` | Updated | REQ-001, SCN-001, AC-006 | Browser probe | No database URL, DB type, log or memory settings, and no pre-migrate, as in the base's `a28445e787` for its 51 probes. The `run` helper it no longer used is gone. The BRW checks are unchanged, and all 13 pass (IMP-53, DEL-19) |

Round-2 check results: all nine checks below still `Pass`. The changes only move the harness to the base's API; no assertion, case, trigger or fixture changed. Isolation improves slightly: each node's database now lives inside its own runtime root, which `removeOwnedTestRuntime` removes whole. MUT-01 shows the cases still catch their mutations through the new harness (M1, M2 → API-46-10; M3 → API-46-13).

## Proportional Test-Code Checks

| Check | Result (`Pass`/`Fail`/`N/A`) | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | Case IDs API-46-10…19 and EXT-01a…g each name the behavior and the AC. The file headers list each case's purpose, boundary and run command. Probe checks carry IDs (BRW-01a-enabled, BRW-05a/b/c) with a message saying what each proves |
| Assertions prove approved requirements instead of incidental implementation details | Pass | They assert observable contract results: GraphQL codes (`APPLICATION_BUSY`, `APPLICATION_ALREADY_INSTALLED`, `APPLICATION_NOT_LISTED`, `NODE_ROUTE_NOT_PERMITTED`), HTTP status (413, 401, 403), unchanged registry and folder after refused calls, kept data rows and vault entries, and the URL after Open. Labelled `toEqual({label, …})` makes a failing loop iteration name itself. One weak spot, not a finding: API-46-14's "invalid manifest" reason is `/./`, so any message passes. The code and the leave-nothing assertions still hold, and the reason text belongs to the existing bundle validation |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | Pass | One harness for three files: `buildFixtureRoot`/`packFixture`/`rawArchive`, `Publisher.publish/publishListing`, `Studio.install/update/view/save/query`. The notes backend extends the existing configuration-probe fixture instead of copying it |
| Test isolation and determinism are appropriate for the exercised boundary | Pass | Each case gets its own node, runtime root and database. `publisher.reset()` runs before each case and nodes stop after each. The busy case holds the download with a promise (`holdDownloads().arrived`), with no sleeps. The hang bound is 10 s plus 15 s of margin. `disposeHarness` kills leftovers and removes owned roots. Every request has a timeout |
| Large files remain coherent and navigable rather than mixing unrelated scenarios | Pass | The lifecycle file (461 lines) stays on one surface, the listing on a node. The journey and the Extensions test are separate files |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | Pass | No `skip`/`only`/`todo`. The journey's duplicated publisher and studio code was moved into the harness, not copied. The stale header note about the owner gate was rewritten. API-46-19 is a persisted-data case the design's transition decision requires, not a compatibility shim |
| Added, updated, and removed coverage agrees with the coverage investigation and execution evidence | Pass | Cases match the report's scenario table (API-46-10…19, EXT-01, BRW-01a/05). The round-2 delta (`c6b8810bc5..2886454cfe`) is web-only, so keeping the server cases is valid under TESTING.md's rerun-by-impact |
| Test callers and fixtures exercise an independently established supported scenario rather than proving one by themselves | Pass | Every case maps to an approved AC or REQ. API-46-19's registry rows match the base version's record shape (`source`, `normalizedSource`, `managedInstallPath`, the `GITHUB_REPOSITORY` kind in `5dd41fbd33`), so it reproduces a real upgrade, not an invented one |
| Each test enters through its scenario's real trigger and follows the real actor's or event's steps, without a setup real use does not produce | Pass | Built node over HTTP and GraphQL. The phone credential comes from a real pairing (`pairPhone`: phone access on, pairing code, exchange). The restart is a real process stop and start. The registry rewrite happens only while the node is stopped, as an upgrade would find it. The probe clicks Open and reloads the window like the owner |

## Findings

None.

## Follow-ups

- Follow-ups this review added: None

## Latest Authoritative Result

- Result: `Pass` (round 2)
- Changed durable test paths reviewed: round 2 covers `listing-harness.ts` and `application-listing-probe.mjs`; round 1 covered the six paths in the first table
- Unresolved finding IDs: None
- Recommended Recipient: `/delivery_engineer`
- Notes: task size Large, architectural risk High (unchanged). Source review CRR-008 is a Pass; API/E2E round 3 (API-REV-003) is a Pass on the merged state; DOC-01 was closed by delivery's docs edit. Open for delivery, from the API/E2E report: the post-OA-002 listing check (`probes/api-post-release-check.mjs --expect-entries 0`); a fresh rerun plan for whatever the base has added since `e1434a8883`; RELEASE.md's sentence "The first release … was run on 2026-12-03", which claims a run that hasn't happened yet; gitleaks is at `/root/.local/bin`, not on PATH.
