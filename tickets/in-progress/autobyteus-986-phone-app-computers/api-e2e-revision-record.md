# API/E2E Revision Record: autobyteus-986

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `code_reviewer`, `code-review-report.md`, round 1 | SR-004, ARCH-REV-002, CRR-001 | N/A | Fail / 78% |

## Revision Entries

### API-REV-001: first validation of autobyteus-986

- Triggering role, report path, and round: `code_reviewer`; `code-review-report.md` (pass, CRR-001); round 1
- Triggering finding or case IDs: none
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-004,
  ARCH-REV-002, CRR-001, code `0f588502d2` (HEAD `ba01e95da3`)
- Why this baseline or coverage/execution revision was recorded: first completed validation result
- Coverage decisions or durable test paths changed:
  `autobyteus-web/tests/e2e/phone/mobile-applications-986-cases.mjs` (MSP-986-9, -10 added, -7 strengthened);
  `autobyteus-web/tests/e2e/phone/fixtures/application-sdk-0.7.1/` (added)
- Cases added, changed, removed, or rechecked: API-01..API-13 (baseline)
- Commands, environment, fixture, or broader-validation delta: baseline, as in the execution report

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: coverage investigation, execution coverage report, test progress log, `evidence/`
- Prior result and confidence: `N/A`
- Current result and confidence: `Fail`, 78%
- New or remaining failure IDs: API-08 (AC-002, Android: tap with the keyboard open), API-12 (AC-010, Android log)
- Recommended owner: API-08 `Local Fix`, implementation engineer; API-12 `Unclear`
- Remaining risks, blocked evidence, or untested scope: physical phones and a real outside network (user checks);
  Marketing and Job Search pages on a phone (API-13, private repositories); Android soft keyboard in the Computers view
