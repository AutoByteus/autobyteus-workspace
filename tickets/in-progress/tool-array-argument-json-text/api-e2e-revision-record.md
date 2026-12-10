# API/E2E Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Implementation Engineer, `implementation-handoff.md` (IR-001), round 1, direct route (`Small` / `Low`) | SR-001, SR-002 (SR-003 committed during the round; not validated here); IR-001; ARCH-REV `N/A`, CRR `N/A`, DR `N/A` | N/A | Pass for IR-001 against SR-002, 94.6% (default 95% target not met by 0.4 point; no category below 90%; every critical criterion directly proven); not forwarded to delivery because SR-003 revises the implementation |

## Revision Entries

### API-REV-001 — Baseline validation of JSON text for list/object arguments and the plain refusal message

- Triggering role, report path, and round: Implementation Engineer; `/home/autobyteus/workspace/.codex/worktrees/tool-array-argument-json-text/tickets/in-progress/tool-array-argument-json-text/implementation-handoff.md`; round 1
- Triggering finding or case IDs: none (first validation); the handoff asked for the whole server E2E suite and an independent coverage investigation of AC-001..AC-006
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-001, SR-002, IR-001
- Why this baseline or coverage/execution revision was recorded: first API/E2E round of the ticket
- Coverage decisions or durable test paths changed: `send-message-json-text-reference-files-built-server.e2e.test.ts` updated (AJT-E2E-003 asserts the stream event and the persisted trace; AJT-E2E-004 added for a real array); no test removed (the stale-assertion search found none); the real-MCP-server probe stays temporary
- Cases added, changed, removed, or rechecked: API-01..API-05 reused from IMP-01..IMP-10 (commit `99b5d5457e`, nothing but `tickets/` changed since); API-06 (real-tool sweep), API-07 (real MCP server), API-08 (built-server stream/trace/real array), API-09 (whole server E2E), API-10 (stale-assertion search), API-11 (built description), API-12 (server typecheck) run this round
- Commands, environment, fixture, or broader-validation delta: dist rebuilt from the code; `env -i` with a temporary `HOME`; broader validation `Not Required` (the built server already runs the changed boundary)

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`, `api-e2e-test-progress.md`, `follow-ups.md` (FU-007..FU-011), `evidence/API-06..API-12`
- Prior result and confidence: `N/A`
- Current result and confidence: `Pass`, 94.6%
- New or remaining failure IDs: none in scope. Out of scope and recorded: FU-007 (12 tools run their own parser first; scope decision), FU-008 (pre-existing MCP schema-builder crash), FU-009..FU-011 (urgent: three E2E files red for machine causes), FU-002..FU-006 (implementation's, base-red)
- Recommended owner: Solution Designer (already acted: SR-003 folds FU-007's tools in, application tools to FU-012); the next API/E2E round (API-REV-002) validates the Implementation Engineer's IR-002 by the rerun plan at the end of the execution report
- Remaining risks, blocked evidence, or untested scope: the model is scripted; a live model's choice to write text for a list is not exercised; the machine is a root container (three unrelated E2E files red); team and Org member runs not driven (same runtime path); the tool card was not rendered (no web change)
