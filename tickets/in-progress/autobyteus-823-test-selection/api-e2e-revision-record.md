# API/E2E Revision Record: autobyteus-823

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code reviewer, `code-review-report.md`, round 1 | SR-009, ARCH-REV-005, IR-002, CRR-002 | N/A | Fail / 88% |

## Revision Entries

### API-REV-001 — Baseline: the reorganization holds; 18 files have a key whose command does not run them

- Triggering role, report path, and round: code reviewer, `code-review-report.md` (CRR-002 Pass), round 1.
- Triggering finding or case IDs: none (first round).
- Related revision IDs: SR-007, SR-008, SR-009; ARCH-REV-005; IR-001, IR-002; CRR-001, CRR-002.
- Why recorded: first completed API/E2E result.
- Coverage decisions or durable test paths changed: none. One durable case is planned after the repair of F-1 (key pinned to command).
- Cases: API-00 to API-23.
- Commands, environment, broader validation: own clone at `ebd6b9df3a`; fresh-start mac arm64 build; live phone and desktop probe runs; librarian journeys; trial merges of four unmerged branches. IMP-07, 08, 12, 16, 17, 18 reused.

#### Prior Failure Resolution

None.

- Canonical artifacts: `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`, `api-e2e-test-progress.md`, `evidence/api-e2e/`, `follow-ups.md` (FU-010).
- Prior result and confidence: `N/A`
- Current result and confidence: `Fail`, 88%
- New failure IDs: F-1 (API-05, API-06; REQ-005, UC-006), F-2 (API-08; REQ-001)
- Recommended owner: Solution Designer for F-1 (`Design Impact`, preliminary); implementation engineer for F-2 (`Local Fix`)
- Remaining risks and untested scope: live provider suites (FU-008); iOS, Android and Linux Go test runs; `release:test` (delivery).
- Cleanup: scratch folder `/private/tmp/api823.vk9A3Q` deleted after the evidence was copied; no process left running.
