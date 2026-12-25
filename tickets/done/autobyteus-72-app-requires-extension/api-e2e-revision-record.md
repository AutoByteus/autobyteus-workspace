# API/E2E Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `/code_reviewer` CRR-001 Pass, round 1 | SR-002, ARCH-REV-002, IR-001, CRR-001 | N/A | Pass, 96% |

## Revision Entries

### API-REV-001 — Baseline: required extensions proven on a built node, the desktop, the phone and the real engine

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md`, round 1
- Triggering finding or case IDs: none (review Pass, no findings)
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-002,
  ARCH-REV-002, IR-001, CRR-001
- Why this baseline or coverage/execution revision was recorded: first completed API/E2E result
- Coverage decisions or durable test paths changed: added the server E2E
  `application-required-extensions.e2e.test.ts`, the desktop probe `application-required-extensions-probe.mjs` with its
  script, and the phone case `MSP-72-1`; the 781 import helper passes `requiredExtensions`. Commits `2d57535075`,
  `101533ba23`. Nothing removed.
- Cases added, changed, removed, or rechecked: API-01 to API-17 (API-01 to API-06 reused implementation checks)
- Commands, environment, fixture, or broader-validation delta: real Computer Engine from the published catalog,
  fresh-clone release build, packaged desktop app with a second and an older node

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: coverage investigation, execution coverage report, progress log, evidence,
  `follow-ups.md` (FU-006, FU-007)
- Prior result and confidence (`N/A` for `API-REV-001`): N/A
- Current result and confidence: Pass, 96% (post-repository 87%)
- New or remaining failure IDs: none
- Recommended owner: `/code_reviewer` for proportional test-code review
- Remaining risks, blocked evidence, or untested scope: no real phone; macOS, Windows and arm64 packages and the publish
  steps not run
