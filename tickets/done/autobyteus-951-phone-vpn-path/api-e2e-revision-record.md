# API/E2E Revision Record — autobyteus-951

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code Reviewer / `code-review-report.md` / round 1 | SR-007, ARCH-REV-003, IR-002, CRR-002 | N/A | `Pass` / 95% |
| API-REV-002 | Code Reviewer / `code-review-report.md` / round 3 | SR-007, ARCH-REV-003, IR-003, CRR-004 | `Pass` / 95% | `Pass` / 95% |
| API-REV-003 | Delivery Engineer / release run 51891634812 | SR-007, IR-003, CRR-004 | `Pass` / 95% | `Pass` / 95% (release fix) |

## Revision Entries

### API-REV-001 — baseline validation of the phone path over AutoByteus VPN

- Triggering role, report path, and round: Code Reviewer, `code-review-report.md` (CRR-002, Pass), round 1
- Triggering finding or case IDs: none (first validation)
- Related revision IDs: SR-007, ARCH-REV-003, IR-002, CRR-002
- Why recorded: first completed API/E2E result
- Coverage decisions or durable test paths changed: none; implementation's tests are still valid and no stale test was found
- Cases: API-01–06 (reused IMP checks), API-10–12 (released state, upgrade), API-20–32 (journeys on real nodes, program,
  WireGuard app and phone apps), API-40 (first-time user)
- Commands, environment, fixture, or broader-validation delta: joined journeys through `probes/api-e2e/`

#### Prior Failure Resolution

None

- Canonical artifacts: `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`,
  `api-e2e-test-progress.md`, `evidence/API-*`
- Prior result and confidence: N/A
- Current result and confidence: `Pass`, 95%
- New or remaining failure IDs: none
- Recommended owner: N/A
- Remaining risks or untested scope: no real phone, no iPhone on a VPN, no network from outside; release pins and catalog are
  placeholders until release; AC-011 is the user's, AC-012 Delivery's. Follow-ups FU-004 and FU-005 added.

### API-REV-002 — the merged tree at contract version 9

- Triggering role, report path, and round: Code Reviewer, `code-review-report.md` (CRR-004, Pass), round 3
- Triggering finding or case IDs: none of mine. The base had published its own contract version 8, so this ticket's part
  became version 9 and both bases were merged (CR-951-03, a review finding, resolved by IR-003)
- Related revision IDs: SR-007, ARCH-REV-003, IR-003, CRR-004
- Why recorded: a validation result on the merged tree
- Coverage decisions or durable test paths changed: none
- Cases: rerun API-10, 11, 12, 20; API-01–06 now rest on IMP-01, IMP-05/07/08, IMP-12, IMP-13; API-21–32 and API-40 stand
  from round 1 (the code they exercise is unchanged by the merge)
- Commands, environment, fixture, or broader-validation delta: the "before" node is now the newest release
  `v1.5.21-beta.13` with its released phone app (was the merge-base with app 1.5.20); API-12 adds a node restart after the
  update; same harness (`probes/api-e2e/`), new scratch folder, AVD and ports

#### Prior Failure Resolution

None (no API/E2E failure was open)

- Canonical artifacts: `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`,
  `api-e2e-test-progress.md`, `evidence/API-*-r2-*`
- Prior result and confidence: `Pass`, 95%
- Current result and confidence: `Pass`, 95%
- New or remaining failure IDs: none
- Recommended owner: N/A
- Remaining risks or untested scope: unchanged from API-REV-001

### API-REV-003 — the extension release failed at its Test step; fixed in test code, version 1.1.1

- Triggering role, report path, and round: Delivery Engineer, message of 2026-12-26 with the logs of run 51891634812
  (both attempts); `release-deployment-report.md`
- Triggering finding or case IDs: `private-network-autobyteus-v1.1.0` not published; `not ok 4` on `dbd64c6a`
- Related revision IDs: SR-007, IR-003, CRR-004
- Why recorded: a release failure reproduced and fixed
- Coverage decisions or durable test paths changed: `tests/private-network-autobyteus.test.mjs` (updated), extensions
  `TESTING.md`; `extension.json` version 1.1.1
- Cases: API-50 (reproduced, `Fail` on `dbd64c6a`), API-51 and API-52 (`Pass` on `d2067fe`), API-53 (other tests also fail
  on main before the ticket)
- Commands, environment, fixture, or broader-validation delta: `npm test` and the Pack command of the release workflow,
  fresh clones, Node 22.24.0, throwaway Ubuntu VM

#### Prior Failure Resolution

None of mine was open. The release failure is new: the suite had run only on Node 22.23.1, which does not show it.

- Canonical artifacts: `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`,
  `api-e2e-test-progress.md`, `evidence/API-5*`, `probes/api-e2e/release-*.mjs`, `follow-ups.md`
- Prior result and confidence: `Pass`, 95%
- Current result and confidence: `Pass`, 95%
- New or remaining failure IDs: none in scope; FU-007 and FU-008 are older failures outside it
- Recommended owner: N/A
- Remaining risks or untested scope: the Publish step; an x64 runner; FU-007, FU-008 can fail the job now and then

