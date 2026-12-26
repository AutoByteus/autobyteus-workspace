# API/E2E Revision Record — autobyteus-935

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | implementation_engineer, implementation-handoff.md, round 1 | SR-001, IR-001 | N/A | Pass / 96% |

## Revision Entries

### API-REV-001 — repeated runs on Linux and macOS, and the real stop under the package's own code

- Triggering role, report path, and round: implementation_engineer, `implementation-handoff.md`, round 1 (direct route)
- Triggering finding or case IDs: N/A
- Related revision IDs: SR-001, IR-001
- Why recorded: first completed API/E2E result
- Coverage decisions or durable test paths changed: none added, updated or removed; the changed tests are `Still Valid`
- Cases: API-R1 to R7 (reused implementation checks), API-01 to API-12
- Commands, environment: Lima VM (Ubuntu 24.04 arm64) and macOS 26.7.5, Node 22.24.0, go1.27.4;
  `probes/api-series.sh`, `api-lanes.sh`, `api-cancel-survivors.py`, `jitter.mjs`, `implementation-checks.sh`,
  `implementation-two-runs.sh`

#### Prior Failure Resolution

None.

- Canonical artifacts updated: coverage investigation, execution coverage report, progress log, follow-ups (FU-002, FU-003)
- Prior result and confidence: N/A
- Current result and confidence: Pass, 96%
- New or remaining failure IDs: none
- Recommended owner: N/A
- Remaining risks, blocked evidence, or untested scope: the ts repository's CI (Windows above all) starts at delivery's
  push; Linux x86_64 not run; `limactl` scripted, no real Lima
