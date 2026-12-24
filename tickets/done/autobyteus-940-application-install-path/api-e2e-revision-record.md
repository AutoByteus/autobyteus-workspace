# API/E2E Revision Record — autobyteus-940 Install an application by one absolute path

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code reviewer, `code-review-report.md`, round 1 | SR-004, ARCH-REV-002, IR-001, CRR-001 | N/A | Pass, 95% |

## Revision Entries

### API-REV-001 — Baseline: install by path on the packaged desktop app and a Linux container node

- Triggering role, report path, and round: code reviewer, `code-review-report.md` (source review passed), round 1.
- Triggering finding or case IDs: CR-001, CR-002 (Low); AC-005, AC-008 and UC-007 not yet tested.
- Related revision IDs: SR-004, ARCH-REV-002, IR-001, CRR-001.
- Why recorded: first completed validation result.
- Coverage decisions or durable test paths changed: `autobyteus-server-ts/tests/e2e/applications/helpers/listing-harness.ts`
  (unused `headers` parameter of `installPath` removed, CR-002); the three texts of CR-001 corrected; one `TESTING.md`
  rule added (`41eedc860a`): a container test never starts the user's stopped Docker Desktop.
- Cases: REU-01 to REU-05 (reused implementation checks), API-01 to API-04, DUR-01, E2E-01 to E2E-09.
- Commands, environment, fixture, or broader-validation delta: isolated desktop app and server image both built from
  `9327c18eec`; the node on a test-owned Docker engine; packages made with the published devkit 0.6.0.

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: coverage investigation, execution coverage report, this record, `follow-ups.md`.
- Prior result and confidence: N/A
- Current result and confidence: Pass, 95% (82% after repository checks)
- New or remaining failure IDs: none
- Recommended owner: code reviewer (proportional test-code review of the changed helper), then delivery
- Remaining risks, blocked evidence, or untested scope: AC-009 is delivery's; Windows and Linux desktop apps not run; an
  older desktop app against an updated node still offers the removed upload (read from code, not run); FU-001, FU-002.
