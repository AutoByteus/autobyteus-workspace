# API/E2E Revision Record: Computers (autobyteus-739)

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `/code_reviewer`, `code-review-report.md` CRR-001 Pass; API/E2E round 1 | IR-001, CRR-001, SR-009, DEC-012 | N/A | Pass / 95% |

## Revision Entries

### API-REV-001 — Baseline: whole suites green; the real screen route, idle, limit, skill and packaged app proven live

- Triggering role, report path, and round: `/code_reviewer`, `tickets/in-progress/computers-739/code-review-report.md`, round 1.
- Triggering finding or case IDs: none (first validation).
- Related revision IDs: implementation IR-001 (code `e180c02607`); code review CRR-001; solution SR-009; evidence decision DEC-012 (CMP-01's Codex turn).
- Why recorded: the first completed API/E2E result.
- Coverage decisions or durable test paths changed: added `autobyteus-server-ts/tests/e2e/computers/computer-desktop-live.e2e.test.ts` (gated, DSK-01..07).
- Cases:
  - API-R00 reuses IMP-01..IMP-15.
  - New: API-R01, R01b, R03..R09, API-L01..L08, the diagnostic API-E01.
  - API-L09 is accepted risk (DEC-012).
- Commands, environment, fixture, or broader-validation delta:
  - The in-process host mocks the plain image to the local base and the idle time to 2 min (TESTING.md § Computers).
  - The packaged app is the fresh-start build, run as an isolated instance with a short `--data-root`.
  - The whole E2E suite was rerun after the app restart interrupted it.

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`, `api-e2e-test-progress.md`; `follow-ups.md` (FU-739-06).
- Prior result and confidence: N/A
- Current result and confidence: **Pass, 95%**.
- New or remaining failure IDs: none.
- Recommended owner: `/code_reviewer`, for proportional test-code review.
- Remaining risks, blocked evidence, or untested scope:
  - The release gate (DEC-008): plain computers on the published base after step 11.
  - Delivery's `pnpm release:test` for the gate-list change.
  - AC-003's Codex inference (DEC-012).
