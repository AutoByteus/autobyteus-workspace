# API/E2E Coverage Investigation — autobyteus-622 (`claude-monitor-tool`)

## Basis

- Requirements: `requirements-doc.md` (SR-001: REQ-001..006, AC-001..006, DEC-001, DEC-002).
- Design: `design-spec.md`.
- Implementation: IR-001 (`fdcb4ab620`; documents `395fb1d2fa`). Direct route, Small / Low.
- The change: Claude sessions offer `Monitor` and `TaskStop`. Everything else (registry, lifecycle, approval) is unchanged.
- Real boundary: the Claude CLI behind the session AutoByteus builds, the agent stream, and the background-task registry. The implementer's live e2e covers it for MON-01 and MON-02.

## Gaps in the implementer's coverage

- AC-002 alternate (auto-execute off: approval first, as for Bash, REQ-005): not run. The live harness always auto-executes.
- The web view, a Team or Org member, and BTS-04: not run.

## Planned cases

| Case | Covers | Surface | Kind |
| --- | --- | --- | --- |
| V-01 | AC-001, AC-006 | Claude unit tests; server typecheck | Existing |
| V-02 | AC-002, AC-003, AC-004 (running count) | live `claude-monitor-tool.e2e.test.ts` MON-01, MON-02 on both CLIs | Existing (new in this ticket) |
| V-03 | AC-002 alternate, REQ-005 | MON-03: auto-execute off; the harness gains `autoExecuteTools` | Durable (added) |
| V-04 | before | MON-01 with Monitor and TaskStop removed from the list (temporary) | Mutation |
| V-05 | AC-006, preserved | live `claude-agent-background-task.e2e.test.ts` | Existing |
| V-06 | web view, Team/Org | analysis: no new frame, kind or UI path; one options builder for every session | Reasoned |
