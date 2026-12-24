# API/E2E Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code reviewer, `code-review-report.md`, round 1 | SR-003, ARCH-REV-002, IR-001, CRR-001 | N/A | Pass / 94% |

## Revision Entries

### API-REV-001 — Baseline: two-computer validation of pairing over the local network

- Triggering role, report path, and round: code reviewer, `code-review-report.md`, round 1.
- Triggering finding or case IDs: none; CRR-001 passed with CR-001 (Low).
- Related revision IDs: SR-003, ARCH-REV-002, IR-001, CRR-001.
- Why recorded: first completed validation result, on `5998a3e0bd` (source `fb94197a58`).
- Coverage decisions or durable test paths changed: existing coverage still valid; no durable test added, updated or removed.
- Cases: C-01 to C-08 reused from IR-001's checks; C-09, S-00, S-01 and J-01 to J-15 run. J-14 and J-15 were added during execution.
- Commands, environment, fixture, or broader-validation delta: a throwaway VM with network namespaces as computers (`evidence/lab/`); two lab gaps were fixed during the run (tunnels that carried nothing; a test relay without plain HTTP forwarding), and the affected journeys rerun.

#### Prior Failure Resolution

None.

- Canonical artifacts updated: `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`, `api-e2e-test-progress.md`, `follow-ups.md`, `evidence/`.
- Prior result and confidence: N/A
- Current result and confidence: Pass, 94%
- New or remaining failure IDs: none
- Recommended owner: none
- Remaining risks, blocked evidence, or untested scope: the user's own two computers (only he can check); macOS or Windows app builds not driven; Windows and WSL not available.
