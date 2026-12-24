# API/E2E Revision Record — autobyteus-945

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | code reviewer, `code-review-report.md`, round 1 | `IR-005`, `IR-006`, `CRR-004`, `CRR-005`, `SR-012` | N/A | Fail / 82% |

## Revision Entries

### API-REV-001 — first validation: real server, macOS node, phone and launcher

- Triggering role, report path, and round: code reviewer, `code-review-report.md`, round 1
- Triggering finding or case IDs: `CRR-004` pass; `CRR-005` pass of the Windows addition, added during the round
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: `SR-012`,
  `IR-005`, `IR-006`, `CRR-004`, `CRR-005`
- Why this baseline or coverage/execution revision was recorded: first completed result
- Coverage decisions or durable test paths changed: no durable test changed; repository results reused (API-01,
  03–07); everything else run on real nodes
- Cases added, changed, removed, or rechecked: API-01–32 (no API-09); added during the run: API-26–32
- Commands, environment, fixture, or broader-validation delta: own Linux and macOS VMs, isolated apps, emulator; all
  deleted after the round

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: coverage investigation, execution coverage report, progress log,
  `follow-ups.md`, `evidence/API-*`
- Prior result and confidence: `N/A`
- Current result and confidence: `Fail`, 82%
- New or remaining failure IDs: API-24, API-29, API-31
- Recommended owner: implementation engineer (API-29, API-31); Solution Designer (API-24, API-32), after
  failure-origin review
- Remaining risks, blocked evidence, or untested scope: AC-007 and the user's phone; AC-013; a real Windows PC;
  signed macOS build; real router and domain provider
