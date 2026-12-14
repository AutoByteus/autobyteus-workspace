# API/E2E Revision Record — autobyteus-830

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | implementation engineer, `implementation-handoff.md`, round 1 | SR-001, SR-001a; IR-001, IR-002 | N/A | Pass / 95.7% |
| API-REV-002 | delivery engineer, release run 49203775253, round 2 | SR-001, SR-001a; IR-002 | Pass / 95.7% | Pass / 95.8% (release failure reproduced as Fail, then fixed) |
| API-REV-003 | delivery engineer, phone e2e on the 1.2.1 release file, round 3 | SR-001, SR-001a; IR-002 | Pass / 95.8% | Pass / 95.9% (failure reproduced as Fail, then fixed) |
| API-REV-004 | implementation engineer, `implementation-handoff.md`, round 4 (no own top row) | SR-005..SR-008; IR-003 | Pass / 95.9% | Pass / 95.7% |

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

### API-REV-003 — the phone e2e depended on when the chat panel connects

- Triggering role, report path, and round: delivery engineer,
  `evidence/delivery/lead-radar-e2e-attempt-1-phone-failure.txt` (delivery branch), round 3.
- Triggering finding or case IDs: PHONE-789-01 on the 1.2.1 release file (DEC-006, before tagging).
- Related revision IDs: SR-001, IR-002, API-REV-001, API-REV-002. No review records (direct route).
- Why recorded: a release check of ours failed; reproduced, fixed, and made deterministic.
- Coverage decisions or durable test paths changed (Lead Radar `3725266`): PHONE-789-01 holds the search's last reply until
  the panel is live, asserts the unseen-reply dot, and asserts the idle button once the replies were read.
- Cases added: API-13, API-14.
- Commands and environment: see the execution report, ENV-7.

#### Prior Failure Resolution

| Failure | Prior | Now |
| --- | --- | --- |
| API-13: PHONE-789-01 "…, new reply" after the search | New in this round (`Fail`) | Resolved: API-14, 3 of 3 |

- What round 1 missed: API-05 passed once on a state that depends on timing. The same cause was found in the UI suite in
  that round (`API-04-03`) and not applied to the phone suite.
- Canonical artifacts: as in API-REV-001.
- Prior result and confidence: `Pass`, 95.8%
- Current result and confidence: `Pass`, 95.9% (round 3 scope)
- New or remaining failure IDs: none
- Recommended owner: delivery engineer (tag and publish Lead Radar 1.2.1)
- Remaining risks or untested scope: no physical phone; FU-002, FU-005.

### API-REV-004 — no own top row: Lead Radar 1.2.2 and Proofline 0.3.1

- Triggering role, report path, and round: implementation engineer, `implementation-handoff.md`, round 4 (the ticket's
  second product round).
- Triggering finding or case IDs: none (new scope: REQ-007, REQ-008, AC-008, AC-009).
- Related revision IDs: SR-005..SR-008, IR-003, API-REV-001..003. No review records (direct route).
- Why recorded: completed validation of the new product round.
- Coverage decisions or durable test paths changed (Lead Radar `93fdd25`): PHONE-789-01 waits for where "Show" leaves the
  lead; UI-789-01 asserts that position on the desktop too. No Proofline test changed.
- Cases added: API-15..API-22.
- Commands and environment: see the execution report, ENV-8..ENV-10.

#### Prior Failure Resolution

No open failure from earlier rounds. Found in this round, in test code only: the delivered PHONE-789-01 could read the
lead's position before the smooth scroll started (`expected 2259 to be 16` with a 3 s late scroll; API-17). Fixed in
`93fdd25`. The product behaved as required.

- Canonical artifacts: as in API-REV-001.
- Prior result and confidence: `Pass`, 95.9%
- Current result and confidence: `Pass`, 95.7% (round 4 scope)
- New or remaining failure IDs: none
- Recommended owner: delivery engineer (release only on the founder's word, DEC-007)
- Remaining risks or untested scope: no physical phone, iOS or packaged desktop app (its 3 s Esc note over the headline is
  shown by emulation only); hosted CI and the linux-x64 release job unrun; AC-010 delivery's.
