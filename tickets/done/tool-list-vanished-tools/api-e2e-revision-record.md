# API/E2E Revision Record — autobyteus-741 (tool-list-vanished-tools)

The current truth is `api-e2e-coverage-investigation.md` and `api-e2e-execution-coverage-report.md`; this record is the history.

## Revision Index

| Revision ID | Round | Trigger | Commit Validated | Result | Confidence | Next Recipient |
| --- | --- | --- | --- | --- | --- | --- |
| API-REV-001 | 1 | `/code_reviewer` handoff after CRR-001 Pass | `9c8d6e9062` (source `690eaaed10`) plus test commits `be3af4b688`, `9e4c3d09f5`, `6d3de2c0be` | Pass | 95% overall; no category below 93% | `/software_engineering_team/code_reviewer` (proportional test-code review) |

## Revision Entries

### API-REV-001 — Round 1: Pass

- Upstream basis: SR-003, ARCH-REV-002/003, IR-001, CRR-001; BEH-001…BEH-005, REQ-001…REQ-008, AC-001…AC-009, DS-006, AR-001 a/b/c, AR-002, AR-003.
- Reused implementation checks: IMP-01…IMP-11 (API-01…API-07). The code is unchanged since `690eaaed10`.
- Run this round:
  - API-08: typecheck and architecture with the new suite;
  - CMR-01…CMR-05 (scripted AGY, built server, real restart, real stdio MCP server held or failing at start);
  - CMR-01-CLAUDE and CMR-01-CODEX (live);
  - CMR-BASE: the new suite is red on the base with the founder's notice `No longer available: cmr_echo.`;
  - G-01…G-06: gated restart, MCP and tool suites;
  - LTU-CODEX, LTU-CLAUDE, LTU-NATIVE: live definition-change suites.
- Durable coverage added: `autobyteus-server-ts/tests/e2e/restart-resume/configured-mcp-tools-after-restart.e2e.test.ts`.
- Non-product failures on the way, each with its cause:
  - the corepack download under a temp `HOME` (G-02 attempt 1);
  - gpt-6.1-terra skipping a Codex code-mode lookup because the prompt offered a way out (test prompt fixed in `6d3de2c0be`; `evidence/CMR-01-CODEX-diagnosis.md`);
  - a Codex model-refresh network timeout (rerun passed).
- Findings: None. Follow-ups added: None.
- Residual risks: RSK-001, FU-003 (as designed); live model variance on Codex code mode.
