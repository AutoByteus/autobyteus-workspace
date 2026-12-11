# API/E2E Revision Record — autobyteus-770

The latest coverage investigation (`api-e2e-coverage-investigation.md`) and execution report (`api-e2e-execution-coverage-report.md`) are authoritative; this file keeps the history.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `/code_reviewer`, `code-review-report.md` CRR-002 Pass, round 1 | SR-007, ARCH-REV-003, IR-002, CRR-002; DEC-012 | N/A | Fail / 80% |

## Revision Entries

### API-REV-001 — `Baseline: the Computer Engine on a real VM; Off/Remove during a start fail`

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md` (CRR-002, score 9.95), round 1.
- Triggering finding or case IDs:
  - CRR-002 F-4, which planned AC-007's Update case (CEL-07).
  - CRR-002 C-4, held as `Unclear` (the CEL-10 probe).
  - The live suites reworked to the Computer Engine.
- Related revision IDs: SR-007, ARCH-REV-003, IR-002, CRR-002; evidence decision DEC-012.
- Why this baseline was recorded: the first completed validation of T-1.
- Coverage decisions or durable test paths changed:
  - Added `computer-engine-live.e2e.test.ts` (CEL-01…09, CEL-11) and `remove-docker-desktop-computers-live.e2e.test.ts` (RDC-01…03).
  - Added the helpers `helpers/test-engine.ts` and `helpers/test-engine-host.mjs`.
  - Reworked from Docker Desktop to the test engine: `computer-live`, `computer-desktop-live`, `application-computers-live`, `sandboxes-migration-live` and `plain-computer-live`.
  - Fixed the scripted evaluator fixture `agy-failure-cli.mjs` (its tool-call timeout was ignored).
- Cases added, changed, removed, or rechecked:
  - Added during execution: CEL-11, PROBE-VM60, PROBE-TOOL60/60b.
  - CEL-10 ran as a temporary probe and was removed from the suite.
  - SBM-01 was renamed MIG-01.
- Commands, environment, fixture, or broader-validation delta:
  - Under DEC-012: test-owned built nodes under `env -i`, the real package from a test-signed catalog, and the pinned files from P-3's folder.
  - A shared test engine at `/private/tmp/ab770e` for the 739/752 suites, plus the node image `ab770/autobyteus-server:t1`.
  - One VM at a time.

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: the coverage investigation (Planned Cases, environment, Not Tested, Ambiguities); the execution report (all sections); `follow-ups.md` (FU-770-05, FU-770-06).
- Prior result and confidence: N/A
- Current result and confidence: `Fail`, 80% (post-repository 70%)
- New or remaining failure IDs:
  - F-1 (CEL-11, AC-007): Off during a computer's start leaves its record.
  - F-2 (CEL-10 probe, C-4, AC-007): Remove during the engine's start fails and leaves the VM running.
- Recommended owner: F-1 `Local Fix`, implementation engineer; F-2 `Unclear`, for the code reviewer's failure-origin review.
- Remaining risks, blocked evidence, or untested scope:
  - AC-001 on a clean macOS account: only the user can check it.
  - AC-010 (Linux) belongs to T-2.
  - FU-770-07 (R-B; first recorded as FU-770-05, an ID the Solution Designer had already used, renumbered in round 2): the first computer takes about 2 minutes.
  - FU-770-06 (urgent, sent): the SDK verify job fails with pnpm 12, independent of this change.
  - The durable test changes wait for test-code review with the passing round.
