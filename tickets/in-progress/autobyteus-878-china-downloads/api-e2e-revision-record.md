# API/E2E Revision Record: autobyteus-878

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `/code_reviewer`, `code-review-report.md`, round 1 | SR-005, ARCH-REV-004, CRR-001, DEC-006, DEC-007 | N/A | `Pass`, 95.3% |

## Revision Entries

### API-REV-001 — first validation of the China downloads

- Triggering role, report path, and round: code review Pass (CRR-001), `code-review-report.md`, round 1
- Triggering finding or case IDs: none
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-005, ARCH-REV-004, CRR-001
- Why this baseline was recorded: first completed result
- Coverage decisions or durable test paths changed: none. The tests the implementation added are still valid; no stale test found
- Cases: REU-01 to 04, BLD-01, BLD-02, SCAN-01, WIN-01, CHN-01, WIN-02, PROBE-01
- Commands, environment, fixture, or broader-validation delta: the Windows checks ran on GitHub's `windows-2025` runner (DEC-007); the throwaway branch and its runs are deleted

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`, `api-e2e-test-progress.md`, `evidence/` (`BLD-01`, `CHN-01`, `SCAN-01`, `WIN-01`, `WIN-02`), `follow-ups.md` (FU-878-04)
- Prior result and confidence: N/A
- Current result and confidence: `Pass`, 95.3%
- New or remaining failure IDs: none
- Recommended owner: `/code_reviewer`, then delivery
- Remaining risks, blocked evidence, or untested scope: real-server checks (delivery, DEC-006); speed at a home connection in China (ASM-001); sleep and a user's Windows PC (FU-878-03, before the app's release); macOS targets not built on GitHub (BLD-02); slow first PowerShell call on the runner (FU-878-04, adds to autobyteus-927's FU-009; not this change)
