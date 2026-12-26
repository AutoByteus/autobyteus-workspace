# API/E2E Revision Record: autobyteus-965 Team tools

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `code_reviewer`, `code-review-report.md`, round 1 | SR-003, IR-001, CRR-001 | N/A | Pass, 96% |

## Revision Entries

### API-REV-001: first validation of Team tools

- Triggering role, report path, and round: source review passed (`code-review-report.md`, CRR-001), round 1.
- Triggering finding or case IDs: the five untested situations named in the review handoff (each real runtime with an
  MCP tool, a real package update, an application-owned Team, reopen after a restart, the fresh-start build).
- Related revision IDs: SR-003, IR-001, CRR-001.
- Why this baseline was recorded: first completed result.
- Coverage decisions or durable test paths changed (under `autobyteus-server-ts/tests/e2e/`):
  added `agent-team-definitions/team-tools-in-runs.e2e.test.ts`,
  `agent-team-definitions/application-team-tools.e2e.test.ts`,
  `runtime/teams/team-tools-real-runtimes.e2e.test.ts`, `helpers/scripted-team-model.ts`; extended
  `personal-settings/package-personal-settings.e2e.test.ts`; updated
  `agent-definitions/agent-definitions/json-file-persistence-contract.e2e.test.ts`.
- Cases added: GATE-01, BLD-01, REPO-01 to 03, REUSE-01, REUSE-02, TT-01 to 09, PK-01, PK-02, APP-01 to 04,
  PRB-01, PRB-02, RT-01 to 06, J-01.
- Commands, environment, fixture, or broader-validation delta: see the execution report, "Tested Builds And
  Environments".

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md`,
  `api-e2e-execution-coverage-report.md`, `api-e2e-test-progress.md`, `follow-ups.md` (FU-004 to FU-007), `evidence/`.
- Prior result and confidence: `N/A`.
- Current result and confidence: `Pass`, 96%.
- New or remaining failure IDs: none.
- Recommended owner: code reviewer, for the proportional test-code review.
- Remaining risks, blocked evidence, or untested scope: scripted models and macOS only; a delegated Team on another
  node was not run (it uses that node's own definition, DEC-004).
