# API/E2E Revision Record: autobyteus-878

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `/code_reviewer`, `code-review-report.md`, round 1 | SR-005, ARCH-REV-004, CRR-001, DEC-006, DEC-007 | N/A | `Pass`, 95.3% |
| API-REV-002 | `/code_reviewer`, `code-review-report.md`, round 2 (IR-002) | SR-008, IR-002, CRR-003, DEC-008, DEC-009 | `Pass`, 95.3% | `Pass`, 95.3% |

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

### API-REV-002 — the mirror's new address

- Triggering role, report path, and round: code review Pass of IR-002 (CRR-003), `code-review-report.md`
- Triggering finding or case IDs: none; DEC-008 moved the mirror to `https://www.niuzhirui.tech/`
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-007, SR-008, IR-002, CRR-002, CRR-003, DR-001, DR-002
- Why this entry was recorded: a completed result after a change of the website's default address and the server's site file
- Coverage decisions or durable test paths changed: none by API/E2E. The implementation changed one assertion in the website's `download-mirror.test.ts`; still valid
- Cases added: REU-05 (IMP-14), WEB-01, CHN-02, CHN-03, SCAN-02. Replaced: CHN-01 by CHN-02, REU-02 by WEB-01, REU-04 by REU-05. All others stand on their recorded commits (reasons in the investigation's Round 2 table and the report's Notes)
- Commands, environment, fixture, or broader-validation delta: a private engine on this Mac instead of Docker Desktop; an internal network with no way out, so that the new name, which leads to the real server, is my own web server. New: the guide's switched-off and removed states with the name still answering. WIN-02 not rerun

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`, `api-e2e-test-progress.md`, `evidence/` (`CHN-02`, `CHN-03`, `SCAN-02`, `WEB-01`)
- Prior result and confidence: `Pass`, 95.3%
- Current result and confidence: `Pass`, 95.3%
- New or remaining failure IDs: none
- Recommended owner: `/code_reviewer`, then delivery
- Remaining risks, blocked evidence, or untested scope: real-server checks (delivery, DEC-006); speed at a home connection in China (ASM-001); sleep and a user's Windows PC (FU-878-03, before the app's release); an installed app of the merged tree not run; macOS targets not built on GitHub (BLD-02). No new follow-up
