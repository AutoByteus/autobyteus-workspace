# API/E2E Test Review Report — application-sdk-npm-publishing (autobyteus-45)

## Review Meta

- Review Round: 1 (test-code review), after API/E2E round 2
- Trigger: API/E2E `API-REV-002` Pass; the API/E2E engineer asked me to confirm the durable check for CR-005/CR-006
- Requirements Doc Reviewed As Context: `requirements-doc.md` (AC-001, AC-002, AC-009, AC-010, QR-003)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (unchanged)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-006)
- Design Spec Reviewed As Context: `design-spec.md` at SR-006
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md` (FU-001..FU-005), `TESTING.md` (commit `75b9d7b317`)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md` (ARCH-REV-004)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md` (IR-003)
- Original Code Review Report: `code-review-report.md` (CRR-004, Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-005`
- Coverage Investigation: `api-e2e-coverage-investigation.md` (Round 2 Plan)
- Execution Coverage Report: `api-e2e-execution-coverage-report.md` (API-REV-002)
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md` (API-REV-002)
- Delivery Revision Record Reviewed As Context (delivery re-entry only): N/A
- API/E2E Result: Pass
- Final Validation Confidence: 93% (the gap is AC-011, DEC-006 and API-23, which this environment cannot close)
- Prior unresolved test-review findings rechecked: none existed
- Project testing guideline(s) applied (from the coverage investigation); conflicts or discrepancies:
  - Guideline applied: `TESTING.md` as updated in `75b9d7b317`, covering the SDK layer row, the Fresh-start SDK `verify` bullet and rule 12.
  - Its new text matches the repository: verify-packed runs pnpm 10, 11 and the latest, `--installed-pnpm-only` exists, and the starter needs `--no-open` without Chrome or Edge.
  - No conflicts.
- Supported Product Scenario Basis Confirmed: `Yes` (SCN-001a, SCN-001b; CRR-003/CRR-004)

## Changed Durable Test Scope

| Durable Test Path | Change (`Added`/`Updated`/`Removed`) | Related Scenario / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| — | — | — | — | `git diff --stat accb11f6c3 HEAD -- . ':!tickets'` lists only `TESTING.md`. API/E2E changed no test code |

- No durable test file changed: `Yes`
- Review result when no durable test file changed: `Not Applicable`

## The Requested Confirmation: Durable Coverage For CR-005, CR-006 And QR-003

The durable check is implementation's test code, reviewed in CRR-004:
- `scripts/application-sdk/verify-packed-packages.mjs`: its pnpm legs, `checkStarterFiles` and the required devkit tarball entries;
- two devkit tests in `application-devkit.test.mjs`.

API/E2E's choice to add no second check is sound:
- **It enters through the real trigger.** It creates the starter from the packed devkit tarball in empty folders outside the repository, installs it with npm and with pnpm 10.28.2, 11 and the latest, then runs `pack` and `validate --target package`. It does not add an approval file to the starter. The tools folder pre-approves esbuild, but that folder stands for `pnpm dlx`. API-20 r2 shows the literal `dlx create` passing on today's default pnpm 12.25.1 (CRR-004 C-20).
- **It fails when either fix is removed.** Implementation's IMP-28 mutations (M1..M3) and API/E2E's independent API-M1 runs on a fresh clone each make it fail:
  - with the workspace file deleted: exit 1, "the tarball has no package/templates/basic/pnpm-workspace.yaml";
  - with the `.gitignore` name restored: exit 1;
  - with the static checks off: the pnpm 11 install leg alone fails with `ERR_PNPM_IGNORED_BUILDS`.
  So the check holds at two layers: the static file assertion and the real install.
- **It runs where a release is decided.** The `verify` job runs it on every SDK run and before `publish`. API-19 (run 46960679223) shows corepack pnpm 11.29.0 and 12.25.1 running on the GitHub runner, which closes CRR-004's residual C-24. API-01 r2 shows the same job passing from a fresh clone.
- **QR-003 is unchanged.** The stop-rule durable tests (CLI wedge, pseudo-terminal close, EPIPE, and the server Team-scope test) were reviewed in CRR-002. API-02b reruns them in the devkit suite (72/72).

## Proportional Test-Code Checks

| Check | Result (`Pass`/`Fail`/`N/A`) | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | N/A | No test code changed this round. The durable check was judged in CRR-004 |
| Assertions prove approved requirements instead of incidental implementation details | N/A | (CRR-004: the starter's files, the install on every line, and `validate`) |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | N/A | — |
| Test isolation and determinism are appropriate for the exercised boundary | N/A | The `latest` leg is non-deterministic by intent (CRR-004 C-21) |
| Large files remain coherent and navigable rather than mixing unrelated scenarios | N/A | — |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | N/A | No second check was added beside verify-packed |
| Added, updated, and removed coverage agrees with the coverage investigation and execution evidence | Pass | The Round 2 Plan names verify-packed as the durable check. API-M1, API-01 r2 and API-19 agree |
| Test callers and fixtures exercise an independently established supported scenario rather than proving one by themselves | Pass | SCN-001a/b came from API-10/API-20 failures on real `create` and `install` |
| Each test enters through its scenario's real trigger and follows the real actor's or event's steps, without a setup real use does not produce | Pass | The starter comes from the packed tarball with no added file. The `dlx` stand-in is backed by API-20 r2 |

## Findings

None.

## Follow-ups

- Follow-ups this review added: None.
- FU-005, added by API/E2E: the devkit tests leave the un-ignored `.tmp-tests/` folder. I checked it against ticket scope. The base's `application-devkit.test.mjs` already creates and leaves the same folder; the new CLI-engine test only adds a subfolder to it. It affects the developer's working tree, not an acceptance criterion. Accepted as a non-urgent follow-up.

## Latest Authoritative Result

- Result: `Not Applicable` (no durable test file changed). The durable check that API/E2E relied on is confirmed adequate for CR-005, CR-006 and QR-003.
- Changed durable test paths reviewed: none
- Unresolved finding IDs: none
- Recommended Recipient: `delivery_engineer`
- Notes: The package is ready for delivery. Open items for delivery and the user:
  - AC-011, the registry run after the first publish;
  - the publish job itself;
  - DEC-006 (macOS and Windows);
  - API-23 (live Codex on terminal close: Not Tested, because the test vault has no OpenAI key);
  - FU-003, FU-004 and FU-005.
