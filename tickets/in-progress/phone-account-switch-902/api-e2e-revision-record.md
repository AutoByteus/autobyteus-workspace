# API/E2E Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `/code_reviewer`, `code-review-report.md`, round 1 | SR-011, IR-001, CRR-001 | N/A | **Fail** / 79% |
| API-REV-002 | The user's question about the failing sequence | CRR-001 | Fail / 79% | **Pass** / 92% |

## Revision Entries

### API-REV-001 — Baseline: the phone can re-send its switch and undo the computer's later choice

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md` (CRR-001, Pass), round 1
- Triggering finding or case IDs: —
- Related revision IDs: SR-011, IR-001, CRR-001
- Why recorded: first completed validation result
- Coverage decisions or durable test paths changed: added `tests/e2e/fixtures/network-loss-relay.mjs`; added MSP-902-11…16 to `tests/e2e/phone/mobile-accounts-902-cases.mjs` (commits `a25fcacdf6`, `ca3b71cf80`)
- Cases added: API-01…API-13
- Commands, environment, fixture, or broader-validation delta: baseline; `TESTING.md` rules added (`ee67fc98ae`)

#### Prior Failure Resolution

None.

- Canonical artifacts: `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`, `api-e2e-test-progress.md`, `follow-ups.md` (FU-902-06, 07), `evidence/api-e2e/`
- Prior result and confidence: `N/A`
- Current result and confidence: **Fail**, 79%
- New or remaining failure IDs: `API-F-001` (case API-13 / MSP-902-16; `AC-007`, `REQ-002`)
- Recommended owner: preliminary `Design Impact`, Solution Designer
- Remaining risks, blocked evidence, or untested scope: iOS behavior for a re-sent switch unknown (simulator); no physical phone; two real accounts not switched (`K-5`)

### API-REV-002 — The failing sequence is not real use; result changed to Pass

- Triggering role: the user, 2026-12-22, on the reported failure: "Why would I even do that? Am I fast enough to do that?"
- Triggering finding or case IDs: API-F-001 (API-13 / MSP-902-16)
- Why recorded: the failure rested on a sequence I constructed (switch forced slow, second switch on the computer within a minute)
- Coverage decisions or durable test paths changed: MSP-902-16 removed (revert of `ca3b71cf80`); the `TESTING.md` rule keeps the fact and drops the check
- Cases added, changed, removed, or rechecked: none rerun; the test files equal `a25fcacdf6`, on which MSP-902-1…15 passed

#### Prior Failure Resolution

| Prior Case / Failure Reference | Previous Classification | Current Resolution | Case IDs Now Proving It |
| --- | --- | --- | --- |
| API-F-001 | Design Impact (preliminary) | Out of scope, follow-up `FU-902-08` | AC-007: API-07, MSP-902-7 |

- Prior result and confidence: Fail, 79%
- Current result and confidence: **Pass**, 92%
- Recommended owner: —
- Remaining risks: no physical phone; real accounts not switched (`K-5`); `FU-902-08`
