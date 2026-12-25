# API/E2E Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | implementation_engineer, `implementation-handoff.md`, round 1 | SR-002, IR-001 | N/A | `Pass`, 95% |

## Revision Entries

### API-REV-001 — Baseline: the Tailscale address is used only while the computer has it

- Triggering role, report path, and round: implementation_engineer, `implementation-handoff.md`, round 1 (direct route)
- Triggering finding or case IDs: none (first validation)
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-002, IR-001
- Why this baseline or coverage/execution revision was recorded: first completed validation result
- Coverage decisions or durable test paths changed: `scripts/tests/test_public_docker_launcher_published_address.py` extended (`5870c875c9`)
- Cases added, changed, removed, or rechecked: API-01 to API-15; API-14 and API-15 joined the plan during the round; API-06 gained a base-launcher control
- Commands, environment, fixture, or broader-validation delta: broader validation on this Mac, in a throwaway Linux VM with a real Tailscale client, and under a temporary PowerShell 7

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`, `api-e2e-test-progress.md`, `follow-ups.md` (FU-004, FU-005), `evidence/API-*`
- Prior result and confidence: `N/A`
- Current result and confidence: `Pass`, 95%
- New or remaining failure IDs: none in scope
- Recommended owner: none
- Remaining risks, blocked evidence, or untested scope: Windows with a real Tailscale switched off; Docker Desktop for Windows' refusal text; macOS with a real Tailscale on; Windows PowerShell 5.1 (FU-003, older than this ticket)
