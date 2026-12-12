# API/E2E Revision Record — autobyteus-810

The latest [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md) and
[api-e2e-execution-coverage-report.md](api-e2e-execution-coverage-report.md) are authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code Reviewer, code-review-report CRR-002 Pass, round 1 | SR-007, ARCH-REV-003, IR-002, CRR-002 | N/A | Pass / 96% |
| API-REV-002 | Code Reviewer, code-review-report CRR-004 Pass, round 2 | SR-008, ARCH-REV-004, IR-003, CRR-004 | Pass / 96% | Pass / 96% |
| API-REV-003 | Delivery Engineer, release-deployment-report / delivery-revision-record DR-001, round 3 | DR-001 | Pass / 96% | Fail (API-10) |
| API-REV-004 | Code Reviewer, code-review-report CRR-007 Pass of IR-004, round 4 | CRR-006, CR-003, IR-004, CRR-007 | Fail (API-10) | Pass / 96% |

## Revision Entries

### API-REV-001 — Baseline: fresh-start release jobs, packed starter, real `dev` on the built desktop, file install and the three examples in an isolated instance

- Triggering role, report path, and round: `/code_reviewer`, [code-review-report.md](code-review-report.md) CRR-002 Pass, round 1.
- Triggering finding or case IDs: the review's residual risks — IMP-08 blocked (`test:engine-config`), server application
  E2E not run, R-007/AC-004 under Electron, AC-011 through a running AutoByteus, verify-packed on the final tree, Step 0
  after the 789 rebase.
- Related revision IDs: SR-007 (design), ARCH-REV-003, IR-002, CRR-002.
- Why recorded: first completed API/E2E result.
- Coverage decisions or durable test paths changed: none; `TESTING.md` text updated (verify-packed installs pnpm 11/latest
  with npm, not corepack; the in-repository apps' `typecheck`/`test` and the build order from a fresh clone).
- Cases: API-R01..R07 reused; API-01..API-08 run (API-04b added for the three gated standalone-host E2E files; API-06a added beside API-06 for the build, `pack --source-maps` and
  `release` checks on the same probe app); API-09 `Not Tested` (789 not merged).
- Commands, environment, fixture, or broader-validation delta: fresh clone of `b3dd5ccecd`; scripted runtime CLI as `agy`
  (API-03) and `codex` (API-08); isolated instance started with `cli.mjs` directly.

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: the investigation (all), the report (all), [follow-ups.md](follow-ups.md)
  (FU-006, FU-007, FU-008), `TESTING.md`.
- Prior result and confidence: N/A
- Current result and confidence: `Pass`, 96% overall, no category below 95%
- New or remaining failure IDs: none in scope. Out of scope and pre-existing: devkit engine-config test 31 (FU-006).
- Recommended owner: —
- Remaining risks, blocked evidence, or untested scope: API-09 (Step 0 after the autobyteus-789 rebase) for the merging
  stage; AC-006 and AC-012 are delivery's; desktop source maps proven on macOS arm64 only.

### API-REV-002 — AC-013 (FU-006 fix, D-10) on macOS and Linux

- Triggering role, report path, and round: `/code_reviewer`, [code-review-report.md](code-review-report.md) CRR-004 Pass (its "Round 3"), API/E2E round 2.
- Triggering finding or case IDs: FU-006 (API-03's test 31), brought into the ticket by SR-008 as REQ-015 / AC-013; the review left Linux to API/E2E.
- Related revision IDs: SR-008, ARCH-REV-004, IR-003, CRR-004.
- Why recorded: a completed round 2 result.
- Coverage decisions or durable test paths changed: none by API/E2E; the implementation's `e0dd1a4823` changed
  `autobyteus-application-devkit/tests/application-config-terminal.test.mjs` (reviewed in CRR-004).
- Cases: API-R08 added (reuses IMP-16/17/18, macOS arm64); API-03L added (Linux arm64 container). API-03's 32/33 superseded.
  All other round-1 cases stand: `e0dd1a4823` touches no file they exercise.
- Commands, environment, fixture, or broader-validation delta: ENV-5, a throwaway Docker container `node:22-bookworm`
  (linux/arm64), depth-1 fetch from the repository mounted read-only, scripted `agy`.

#### Prior Failure Resolution

| Prior Case / Failure Reference | Previous Classification | Current Resolution | Case IDs Now Proving It |
| --- | --- | --- | --- |
| API-03 test 31 (`OSError: [Errno 5]` after the command exited) | out of scope, pre-existing on base, FU-006 (urgent) | fixed in this ticket by D-10 (SR-008) | API-R08 (macOS: 33/33, alone 3/3, guard), API-03L (Linux: 33/33, alone 3/3) |

- Canonical artifacts and sections updated: investigation (meta, Round 2 Delta, Planned Cases), report (Round,
  Routing, Environments, Cases, AC-013, scorecard, cleanup, result), the progress log.
- Prior result and confidence: `Pass`, 96%
- Current result and confidence: `Pass`, 96%
- New or remaining failure IDs: none.
- Recommended owner: —
- Remaining risks, blocked evidence, or untested scope: unchanged from API-REV-001 (API-09 Step 0 after the 789 rebase;
  AC-006 and AC-012 are delivery's). The old-write guard is proven on macOS only, where the failure occurred.

### API-REV-003 — Release pre-build licensing check fails on the AC-008 fixture

- Triggering role, report path, and round: `/delivery_engineer`, [release-deployment-report.md](release-deployment-report.md)
  "Escalation / Reroute" and [delivery-revision-record.md](delivery-revision-record.md) DR-001; API/E2E round 3.
- Triggering finding or case IDs: `python3 scripts/check_licensing.py` exit 1 at the branch tip `0f47bbb266`; API-10.
- Related revision IDs: DR-001.
- Why recorded: a completed round 3 result (`Fail`).
- Coverage decisions or durable test paths changed: no test file; `TESTING.md` gains the licensing and hygiene checks in
  the cheap gates and the "read the whole workflow" rule in the fresh-start build.
- Cases: API-10 added (fresh clones of the tip and the base). Rounds 1–2 cases unchanged (commits since `7c80f49322`
  change documents and `RELEASE.md` only).
- Commands, environment, fixture, or broader-validation delta: depth-1 fetches of `0f47bbb266` and `a8d348cd22`; the
  two scripts under `env -i`.

#### Prior Failure Resolution

None (API-10 is new; FU-006's resolution is in API-REV-002).

- Canonical artifacts and sections updated: investigation (meta, Round 3 Delta, Planned Cases), report (Round, Cases
  API-10, AC proof, Durable Coverage Changed, Preliminary Classification, result), progress log, `TESTING.md`.
- Prior result and confidence: `Pass`, 96%
- Current result and confidence: `Fail` (API-10); confidence not rescored: the failure is one bounded manifest defect.
- New or remaining failure IDs: API-10.
- Recommended owner: implementation engineer (`Local Fix`), after the code reviewer's failure-origin review.
- Remaining risks, blocked evidence, or untested scope: the release path stays blocked until the fix; then API/E2E reruns
  API-10, the devkit `test`, and `scripts/tests/test_check_licensing.py` if the script changes.

### API-REV-004 — API-10 rerun on the fixed commit (CR-003)

- Triggering role, report path, and round: `/code_reviewer`, [code-review-report.md](code-review-report.md) CRR-007 Pass; API/E2E round 4.
- Triggering finding or case IDs: CR-003 (from CRR-006 of API-10), fixed by `df3d9a19ff`.
- Related revision IDs: CRR-006, IR-004, CRR-007.
- Why recorded: a completed round 4 result.
- Coverage decisions or durable test paths changed: none by API/E2E; the implementation added two cases to
  `scripts/tests/test_check_licensing.py` (reviewed in CRR-007).
- Cases: API-10 rerun on a fresh clone of `f5827dd1cb`; API-R09 added (reuses IMP-19, IMP-20 on `df3d9a19ff`).
- Commands, environment, fixture, or broader-validation delta: depth-1 fetch of the tip; the two checks and the licensing
  unittest under `env -i`; the fixture-unchanged diff in the worktree.

#### Prior Failure Resolution

| Prior Case / Failure Reference | Previous Classification | Current Resolution | Case IDs Now Proving It |
| --- | --- | --- | --- |
| API-10 round 3: `check_licensing.py` exit 1 on the starter-0.2.0 fixture `package.json` | Local Fix, implementation (CR-003) | fixed by `df3d9a19ff`: the fixture's folder in `MANIFEST_EXCLUDES`; the fixture unchanged | API-10 (round 4), API-R09 |

- Canonical artifacts and sections updated: investigation (meta), report (Round, Cases, AC proof, result), progress log.
- Prior result and confidence: `Fail` (API-10)
- Current result and confidence: `Pass`, 96%
- New or remaining failure IDs: none.
- Recommended owner: —
- Remaining risks, blocked evidence, or untested scope: unchanged from API-REV-002 (API-09 Step 0 after the 789 rebase;
  AC-006 and AC-012 are delivery's; desktop source maps proven on macOS arm64 only).
