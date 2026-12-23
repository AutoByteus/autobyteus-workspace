# API/E2E Revision Record: autobyteus-49

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Implementation engineer / implementation-handoff.md / 1 | SR-004, ARCH-REV-002, IR-001 | N/A | Pass / 95% |

## Revision Entries

### API-REV-001 — Baseline: real runs on both hosts and on the desktop's runtime

- Triggering role, report path, and round: implementation engineer, `implementation-handoff.md`, round 1
- Triggering finding or case IDs: none
- Related revision IDs: SR-004, ARCH-REV-001, ARCH-REV-002, IR-001
- Why this baseline was recorded: first API/E2E result
- Coverage decisions or durable test paths changed: none; the implementation's real-worker test stays the durable guard
- Cases: C-01..C-04 reused from the implementation; C-05, C-06, API-01..API-07 run
- Commands, environment, fixture, or broader-validation delta: `evidence/API-probe-message-channel.mjs` (rerun script for Studio, standalone and Electron's Node)

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: investigation, execution coverage report, progress log, follow-ups (FU-003..005)
- Prior result and confidence: `N/A`
- Current result and confidence: `Pass`, 95%
- New or remaining failure IDs: none
- Recommended owner: delivery
- Remaining risks, blocked evidence, or untested scope: macOS, Windows and the packaged desktop app not run; FU-003 reasoned, not observed
