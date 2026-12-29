# API/E2E Revision Record: autobyteus-996

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `code_reviewer`, `code-review-report.md`, round 1 | SR-004, ARCH-REV-002, IR-001, CRR-001 | N/A | Pass / 96% |

## Revision Entries

### API-REV-001: baseline, real computers on the phone

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md`, CRR-001 Pass, round 1
- Triggering finding or case IDs: none (first validation)
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-004, ARCH-REV-002, IR-001, CRR-001
- Why this baseline or coverage/execution revision was recorded: first completed result
- Coverage decisions or durable test paths changed: added MSP-996-7 (a computer's viewer reopened with no history below it) in `autobyteus-web/tests/e2e/phone/mobile-computers-996-cases.mjs`, named in `mobile-shell-probe.mjs`; commit `44337673cf`
- Cases added, changed, removed, or rechecked: API-01..API-17 (API-01..04 reuse the implementation's checks)
- Commands, environment, fixture, or broader-validation delta: the two checks that need Docker ran for the first time (API-05, API-06); fresh-start build of the SDK release job (API-07); Android emulator against a real node with real computers on an own test engine (API-10..API-17)

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: coverage investigation, execution coverage report, test progress log, `follow-ups.md` (FU-005), `evidence/`
- Prior result and confidence: N/A
- Current result and confidence: Pass, 96% (81% after repository checks alone)
- New or remaining failure IDs: none
- Recommended owner: none
- Remaining risks, blocked evidence, or untested scope: no physical phone or iPhone (only the user can check); agent turns were scripted; CR-001 (Low comment) open
