# API/E2E Revision Record — autobyteus-781 iOS release fix (SR-017)

The coverage investigation and the execution coverage report remain authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Implementation engineer, `implementation-handoff.md` IR-001, round 1 (after delivery's release-failure handover for `v1.5.16-beta.5`) | SR-017, IR-001 | N/A | Pass / 96% |

## Revision Entries

### API-REV-001 — Baseline: the release failure reproduced, the suffix-derived smoke exclusions validated from a fresh start

- Trigger: delivery's handover of Release iOS run `48892893115` (the smoke exits 2 on `ApplicationsRealNodeUITests`, the gated class from my 781 API/E2E round); the implementation's IR-001 on the direct Small/Low route
- Related revision IDs: SR-017, DEC-S1, IR-001
- Why recorded: first API/E2E round of the fix
- Coverage decisions or durable test paths changed: none by API/E2E; the fix (`autobyteus-ios/scripts/ios-simulator-smoke.sh`) is itself the durable guard (DEC-S1)
- Cases: API-S0 (the tag, reproduced exit 2), R-S1 (reused IMP-01..04, with light reruns), API-S1 (the job's steps on the fix, exit 0), API-S2 (throwaway `ZzzRealNodeUITests` left out)
- Environment: fresh clones, frozen install, my own simulator, Xcode 26.1.1 (runner 27.2)

#### Prior Failure Resolution

| Prior Case / Failure Reference | Previous Classification | Current Resolution | Case IDs Now Proving It |
| --- | --- | --- | --- |
| Release iOS `48892893115` step "Generate, build, and run implementation checks", exit 2 | release failure of ours (the smoke's name list missed a gated class added by 781 API/E2E) | the smoke derives its real-node exclusions from the `RealNodeUITests` suffix | API-S0 (reproduced), API-S1, API-S2 |

- Artifacts updated: investigation, execution report, progress log, evidence
- Prior result: N/A
- Current result: Pass, 96%
- New or remaining failure IDs: none
- Recommended owner: N/A
- Remaining risks: the runner's Xcode 27.2 run on the next tag
