# API/E2E Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `implementation_engineer` / `implementation-handoff.md` / round 1 | IR-001, SR-001, SR-002 | N/A | `Pass` / 95.0% |

## Revision Entries

### API-REV-001 — baseline: five build-only release runs on the hosted Mac

- Triggering role, report path, and round: `implementation_engineer`, `implementation-handoff.md`, round 1
- Triggering finding or case IDs: none (first validation)
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-001, SR-002, IR-001
- Why this baseline was recorded: AC-001, AC-002 on the runner and QR-001 were left to API/E2E
- Coverage decisions or durable test paths changed: none; no durable test added, updated or removed
- Cases added, changed, removed, or rechecked: API-01 to API-13 (API-06 to API-12 reuse IMP-01 and IMP-03 to IMP-08)
- Commands, environment, fixture, or broader-validation delta: broader validation by `release-ios.yml` started by hand without upload; runs sequenced around the release `v1.5.21-beta.16`

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: coverage investigation, execution coverage report, test progress log
- Prior result and confidence: N/A
- Current result and confidence: `Pass`, 95.0%
- New or remaining failure IDs: none
- Recommended owner: delivery
- Remaining risks, blocked evidence, or untested scope: the second UI run has not yet happened on GitHub's Mac; the publish jobs, `VoiceAudioInputTests` on the runner and the UI classes `build-ios` leaves out were not run
