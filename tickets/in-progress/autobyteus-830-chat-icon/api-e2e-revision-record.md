# API/E2E Revision Record — autobyteus-830

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | implementation engineer, `implementation-handoff.md`, round 1 | SR-001, SR-001a; IR-001, IR-002 | N/A | Pass / 95.7% |
| API-REV-002 | delivery engineer, release run 49203775253, round 2 | SR-001, SR-001a; IR-002 | Pass / 95.7% | Pass / 95.8% (release failure reproduced as Fail, then fixed) |

## Revision Entries

### API-REV-001 — Baseline: the round chat button, plain title bar and one-line hint on real surfaces

- Triggering role, report path, and round: implementation engineer, `implementation-handoff.md`, round 1.
- Triggering finding or case IDs: none.
- Related revision IDs: SR-001, SR-001a, IR-001, IR-002. No review records (direct route).
- Why recorded: first validation result.
- Coverage decisions or durable test paths changed (Lead Radar): `tests/e2e/lead-radar.ui.e2e.test.ts` and
  `lead-radar.phone.e2e.test.ts` updated (`b3ac3bd`); harness baseline fix in `tests/e2e/support/studio-web.ts` and the
  UI suite's set-up and API-36 filter (`afed92f`).
- Cases added: API-01..API-07 (API-01/02 reused from the implementation checks).
- Commands and environment: see the execution report. SDK built from AutoByteus `5a84ce2e6f`; no AutoByteus source or
  test changed.

#### Prior Failure Resolution

None (first round). The failures met inside this round and their causes are in the report's API-04 table.

- Canonical artifacts: `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`,
  `api-e2e-test-progress.md`, `evidence/api-e2e/`.
- Prior result and confidence: `N/A`
- Current result and confidence: `Pass`, 95.7%
- New or remaining failure IDs: none
- Recommended owner: delivery engineer
- Remaining risks or untested scope: Lead Radar 1.2.1 must be built on SDK `^0.4.2` before release; FU-001, FU-002; no
  physical phone or packaged desktop app.

### API-REV-002 — SDK 0.4.2 dry run: two devkit tests tied to the recorded minimum

- Triggering role, report path, and round: delivery engineer, `release-deployment-report.md` and
  `evidence/delivery/sdk-verify-49203775253-failure.txt` (delivery branch), round 2.
- Triggering finding or case IDs: `release-application-sdk.yml` run 49203775253, job "Verify the four packages".
- Related revision IDs: SR-001, IR-002, API-REV-001. No review records (direct route).
- Why recorded: a release failure of ours, reproduced, fixed and given a durable check.
- Coverage decisions or durable test paths changed: two devkit cases use the default installation version; one case
  moved to `tests/minimum-autobyteus-version.test.mjs`; the devkit `test` script runs with the recorded minimum raised
  (`tests/helpers/raised-minimum*.mjs`); `TESTING.md` rule 15. Commits `aff2407224`, `8387649a94`.
- Cases added: API-08..API-12.
- Commands and environment: see the execution report, ENV-5 and ENV-6.

#### Prior Failure Resolution

| Failure | Prior | Now |
| --- | --- | --- |
| API-08: devkit 114/116 on `78c7186c83` | New in this round (`Fail`) | Resolved: API-10, 117/117 on `8387649a94` |

- What round 1 missed: API-01 reused SDK checks run with the old minimum, and no stage ran the suites after the release
  step that rewrites it. The guard removes the dependence, so the order no longer matters for this value.
- Canonical artifacts: as in API-REV-001.
- Prior result and confidence: `Pass`, 95.7%
- Current result and confidence: `Pass`, 95.8% (round 2 scope)
- New or remaining failure IDs: none
- Recommended owner: delivery engineer (dry run on the branch, merge, tag)
- Remaining risks or untested scope: the GitHub `ubuntu-latest` run; FU-004.
