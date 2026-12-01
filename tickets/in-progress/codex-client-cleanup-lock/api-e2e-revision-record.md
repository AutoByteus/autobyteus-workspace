# API/E2E Revision Record — codex-client-cleanup-lock (autobyteus-43)

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code Reviewer, `code-review-report.md` CRR-002, round 1 | SR-003, ARCH-REV-003, IR-002, CRR-002 | N/A | `Pass` / 95% |

## Revision Entries

### API-REV-001 — Baseline: real Codex crashes under two runs in one folder recover; the new live suite catches the incident on base

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md` (CRR-002 Pass), round 1.
- Triggering finding or case IDs: none (baseline).
- Related revision IDs: SR-003, ARCH-REV-003, IR-002, CRR-002.
- Why this baseline was recorded: first API/E2E result.
- Coverage decisions or durable test paths changed: added `autobyteus-server-ts/tests/e2e/runtime/codex-app-server-lost-process-live.e2e.test.ts` (LP-01 execve form, LP-02 wrapper form, LP-03 input in flight).
- Cases added, changed, removed, or rechecked: AE-01..AE-07 run; AE-05 and AE-06 added during execution (see the report's Round).
- Commands, environment, fixture, or broader-validation delta: built server rebuilt at `7d4e6d0af1`; throwaway `CODEX_HOME`; base modules transpiled into a `dist` copy for AE-06.

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`, `api-e2e-test-progress.md`, `evidence/api-e2e/`.
- Prior result and confidence: N/A
- Current result and confidence: `Pass` / 95%.
- New or remaining failure IDs: None.
- Recommended owner: `/code_reviewer` (test-code review).
- Remaining risks, blocked evidence, or untested scope:
  - RSK-002 (Windows stop, logic-tested only).
  - RSK-003 (detached session on a dev server).
  - Four of the five log events are unit-only, because real Codex does not produce them.
