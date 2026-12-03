# API/E2E Coverage Investigation — agy-background-gate-701

## Investigation Meta

- Requirements Doc: `tickets/in-progress/agy-background-gate-701/requirements-doc.md` (SR-003; REQ-001..007, AC-001..009)
- Investigation Notes: `tickets/in-progress/agy-background-gate-701/investigation-notes.md`
- Solution Revision Record: `tickets/in-progress/agy-background-gate-701/solution-revision-record.md` (SR-001..SR-003, DEC-005)
- Design Spec: `tickets/in-progress/agy-background-gate-701/design-spec.md` (SR-003)
- Design Review Report / Architecture Review Revision Record: `N/A — not applicable` (direct route, Small/Low)
- Implementation Handoff: `tickets/in-progress/agy-background-gate-701/implementation-handoff.md` (IR-002)
- Implementation Revision Record: `tickets/in-progress/agy-background-gate-701/implementation-revision-record.md`
- Code Review Report / Revision Record: `N/A — not applicable`
- API/E2E Revision Record: `tickets/in-progress/agy-background-gate-701/api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-001`
- Current Investigation Round: 1
- Trigger: implementation handoff IR-002
- Prior Investigation Reviewed: None
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

- The two live gates make a real delegated copy of a catalog agent: a standalone Claude delegator delegates once to a catalog worker on AGY or on Claude.
- They read the copy from the run tree, its own stream and `/ws/run-status`, and assert the original idle-shutdown background-task criteria unchanged.
- Each gate must be shown red on base, green on the change, and red under mutations M1 and M2 (the revised M2, SR-003).
- The ticket records a verdict on the rule.
- No product change.

## Changed Behavior Summary

| Boundary | Change | Coverage consequence |
| --- | --- | --- |
| `tests/e2e/helpers/delegated-copy-live-gate.ts` (new) | test | it decides what the gates see; review AC-001's checks (one row, delegator, runtime) |
| the two gates (rewritten) | test | review that the assertions match base (REQ-003); run each live |
| `typecheck-baseline.json` 969 → 967 | test config | reuse IMP-01 |
| product | none (`git diff 81e5c8139f 1c4038b0e0 -- autobyteus-server-ts/src` empty) | — |

## Review Findings Before Execution

- **REQ-003, the assertions:** I diffed every `expect(` and every timing constant against `81e5c8139f`. Both gates keep the same assertions, windows and constants (`GRACE_MS` 60 000, `QUIET_MS` 75 000, `SHUTDOWN_WINDOW` −2 s/+15 s, `DAEMON_SECONDS` 180, `BACKGROUND_SLEEP_SECONDS` 90, `GRACE_TOLERANCE_MS`). Only the event names follow the current product: the copy's task view (`status`, `summary`) instead of the frame payload, and the report as `kind: "report"` instead of `TEAM_COMMUNICATION_MESSAGE`. The base Claude gate's `created.success` and `coordinatorRunId` checks move into the helper, which throws on any of them.
- **AC-001:** the helper throws unless the run tree has exactly one `taskExecutions` row, its `delegatorAgentRunId` is the delegator's run, and its `launch.runtimeKind` is the gate's runtime (`delegated-copy-live-gate.ts:134-146`).
- **REQ-007, the headers:** both document the purpose, the command, the cost, the gate variables and the files written outside temp. Both still say "started at a 1-minute load of 20 or less", while DEC-005 sets the bound for these runs at 40. That is stricter and harmless, but inconsistent; it is noted for delivery's docs sync, not a blocking finding.
- **QR-002:** a credential-pattern scan of `evidence/` (`sk-ant-`, `sk-…`, `Bearer`, `ya29.`, `refresh_token`, `access_token`) finds nothing.

## Project Execution Discovery

- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/agy-background-gate-701`, branch `codex/agy-background-gate-701`, HEAD `266683dce2`, code commit `1c4038b0e0`, base `81e5c8139f`.
- `TESTING.md` rules: `env -i` with an allowlist; keys from the test vault; Claude in api-key mode with a throwaway `CLAUDE_CONFIG_DIR`; AGY on the host login (it adds conversations to the user's agy history, which REQ-005 accepts). DEC-005: one live run at a time, each started at a 1-minute load of 40 or less, with no wait loop.
- `agy` 1.5.22 lists `gemini-4-neon-medium`.
- Build inputs: none changed, so no fresh-start build is needed.

## Reuse Decisions (reusing-test-results.md)

Since `1c4038b0e0`, only `tickets/` files changed (`git diff --name-only 1c4038b0e0 HEAD`).

| Check | Decision | Why |
| --- | --- | --- |
| IMP-01 typecheck | Reused | ran on `1c4038b0e0`; header and look-for are clear |
| IMP-02 Claude base red, 688's AGY base red | Reused | base is unchanged; the logs show the refusal or timeout |
| IMP-09/IMP-10 (M1), IMP-12 (revised M2) | Reused | the gates are unchanged since; the diffs are in evidence; the reds name the violated criterion |
| IMP-06 AGY green, IMP-08 Claude green | Rerun | One green run of a timed live gate does not show the gate is repeatable, and a gate's worth is that it fails only when the rule breaks. A second independent green on my checkout settles that. |

## Planned Cases

| Case ID | Criteria | Kind | Steps |
| --- | --- | --- | --- |
| API-01 | AC-001, AC-004, AC-005 | Live E2E | the Claude gate, with `DELEGATED_BACKGROUND_E2E_EVIDENCE_DIR`, started at load ≤ 40 |
| API-02 | AC-001, AC-002, AC-003 | Live E2E | the AGY gate, the same way, after API-01 |
| API-R1 | AC-006, AC-007, AC-008, typecheck | Reused | IMP-01, IMP-02, IMP-09, IMP-10, IMP-12, 688's log |
| API-03 | REQ-003, REQ-007, QR-002 | Review | the review findings above |

- Test progress log needed: `Yes` (two long live runs)

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `No`
- Reroute Required: `No`
