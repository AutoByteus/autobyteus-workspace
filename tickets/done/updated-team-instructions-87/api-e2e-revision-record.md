# API/E2E Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | code reviewer, `code-review-report.md` (CRR-003, Pass), round 1 | SR-001 to SR-007, ARCH-REV-004, IR-003, CRR-003 | N/A | Pass / 96% |

## Revision Entries

### API-REV-001 — Baseline validation of updated instructions and members without a restart

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md`, round 1
- Triggering finding or case IDs: none (no open findings); the two things named as proven only in process (a replaced working writer; the whole-team Stop reaching a removed member)
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-007, ARCH-REV-004, IR-003, CRR-003
- Why this baseline or coverage/execution revision was recorded: first completed API/E2E result
- Coverage decisions or durable test paths changed: added `autobyteus-server-ts/tests/e2e/applications/app-runtime/application-team-member-leaving.e2e.test.ts` (API-06, API-07); updated `autobyteus-server-ts/tests/e2e/applications/app-config/application-configuration.e2e.test.ts` (a 60 s limit for API-20c and API-20d, baseline fix, FU-004). The reviewer's first gap as worded (replace Brief Studio's writer while it drafts) failed its reality check: a user cannot do it (API-05); the outcome is covered with a team of the user's own
- Cases added, changed, removed, or rechecked: API-01 to API-03, API-05 to API-15 (API-04 not used; API-16 is a dropped scenario, never run)
- Commands, environment, fixture, or broader-validation delta: built-server suites under `env -i`; an upgrade journey from data written by the base build; probes for an Org team and a runtime with a process; fresh-start runs of the Linux desktop job, the server image job and the SDK verify job; all gates

#### Prior Failure Resolution

None

- Canonical artifacts and sections updated: coverage investigation, execution coverage report, this record, test progress log, `follow-ups.md` (FU-004 fixed, FU-005 added)
- Prior result and confidence: `N/A`
- Current result and confidence: `Pass`, 96% (post-repository 93%)
- New or remaining failure IDs: none
- Recommended owner: `/code_reviewer` for proportional test-code review
- Remaining risks, blocked evidence, or untested scope: no real model provider was run; the macOS, Windows and Linux ARM64 release jobs were not run; Brief Studio's handling of a former member's file and Socratic Math Teacher's catch-up are proven only in process (IMP-18, IMP-20)
