# API/E2E Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | code_reviewer / `code-review-report.md` CRR-002 / round 1 | SR-002…SR-009, ARCH-REV-003…007, IR-001, IR-002, CRR-002 | N/A | Fail / 50% |

## Revision Entries

### API-REV-001 — Baseline: server run control proven, Agent activity request empty (AF-001)

- Triggering role, report path, and round: code reviewer, `code-review-report.md` (CRR-002 pass), round 1
- Triggering finding or case IDs: AF-001 (ARC-03)
- Related revision IDs: SR-002…SR-009, ARCH-REV-003…007, IR-001, IR-002, CRR-002
- Why this baseline was recorded: first API/E2E result
- Coverage decisions or durable test paths changed: added `autobyteus-server-ts/tests/e2e/applications/application-run-control.e2e.test.ts`; added the opt-in `job` option to `tests/fixtures/application-configuration/build-package.mjs` (+ `.d.mts`)
- Cases added, changed, removed, or rechecked: API-01 reused; API-10/11/13 (ARC-01…06) run; AF-001 probe on this build and base
- Commands, environment, fixture, or broader-validation delta: built server under `env -i`, scripted AGY CLI; broader validation not reached

#### Prior Failure Resolution

None

- Canonical artifacts and sections updated: coverage investigation (Ambiguities, Decision), execution report, progress log
- Prior result and confidence: N/A
- Current result and confidence: Fail / 50%
- New or remaining failure IDs: AF-001
- Recommended owner: Solution Designer (Design Impact, preliminary)
- Remaining risks, blocked evidence, or untested scope: API-02, F-01, F-02, API-03, API-12, API-20, API-21, API-30…34, API-40 not run this round
