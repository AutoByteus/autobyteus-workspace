# API/E2E Revision Record — autobyteus-810

The latest [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md) and
[api-e2e-execution-coverage-report.md](api-e2e-execution-coverage-report.md) are authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code Reviewer, code-review-report CRR-002 Pass, round 1 | SR-007, ARCH-REV-003, IR-002, CRR-002 | N/A | Pass / 96% |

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
