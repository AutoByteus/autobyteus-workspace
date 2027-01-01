# API/E2E Revision Record · autobyteus-162 `application-folder-reinstall`

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | code reviewer, [code-review-report.md](code-review-report.md), round 1 | SR-003, ARCH-REV-002, IR-002, CRR-002 | N/A | Pass / 95% |

## Revision Entries

### API-REV-001 — baseline validation of folder reinstall, reload refusal and removal

- Triggering role, report path, and round: code reviewer, `code-review-report.md` (`CRR-002` Pass), round 1
- Triggering finding or case IDs: none
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: `SR-003`, `ARCH-REV-002`, `IR-002`, `CRR-002`
- Why this baseline was recorded: first completed API/E2E result, on `df63240059`
- Coverage decisions or durable test paths changed: none; no durable coverage added
- Cases added, changed, removed, or rechecked: baseline `REU-01`–`04`, `REPO-01`–`04`, `API-01`–`06`, `API-09`, `BRW-01`, `REL-01`, all `Pass`. `API-07` and `API-08` dropped at the reality check
- Commands, environment, fixture, or broader-validation delta: see the execution report

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: coverage investigation, execution coverage report, progress log, `follow-ups.md` (FU-004, FU-005)
- Prior result and confidence: `N/A`
- Current result and confidence: `Pass`, 95%
- New or remaining failure IDs: none
- Recommended owner: delivery engineer
- Remaining risks, blocked evidence, or untested scope: Linux only; the release job's clean-image smoke step needs Docker; the merged state with `origin/personal` `02fd3a1d79` (one conflict, and a call to a method this branch replaced) is not validated
