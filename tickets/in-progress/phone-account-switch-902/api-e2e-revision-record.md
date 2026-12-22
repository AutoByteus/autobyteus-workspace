# API/E2E Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `/code_reviewer`, `code-review-report.md`, round 1 | SR-011, IR-001, CRR-001 | N/A | **Fail** / 79% |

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
