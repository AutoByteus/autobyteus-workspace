# API/E2E Test Review Report — autobyteus-979

Test paths are under `autobyteus-server-ts/tests/`; `RM/` is `e2e/runtime/runtime-management/`.

## Review Meta

- Review Round: 1
- Trigger: API/E2E Pass, API-REV-001
- Context reviewed: `requirements-doc.md` (SR-009), `investigation-notes.md` (E-10), `design-spec.md` (SR-009), `follow-ups.md`; `solution-revision-record.md`, `architecture-review-revision-record.md` (ARCH-REV-003) and `implementation-revision-record.md` (IR-002) as in CRR-002
- Original Code Review Report: `code-review-report.md` (CRR-002, Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-003`
- Coverage Investigation: `api-e2e-coverage-investigation.md`
- Execution Coverage Report: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record: `api-e2e-revision-record.md` (API-REV-001)
- Delivery Revision Record: `N/A`
- API/E2E Result: `Pass`
- Final Validation Confidence: 95%
- Prior unresolved test-review findings rechecked: none
- Project testing guidelines applied: `TESTING.md`, `TEST-CATALOG.md`; conflicts or discrepancies: none for the changed tests
- Supported Product Scenario Basis Confirmed: `Yes`

Delta reviewed: `832d608a54..072ffa23ce`. No product source changed.

## Changed Durable Test Scope

| Durable Test Path | Change | Related Use Case / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `RM/runtime-account-switch-by-agent-members.e2e.test.ts` | Added | UC-003; AC-003 to AC-005 | Who asks: a Team member, an Org's agent, a manager with a delegated agent at work | E2E-01 to 03 |
| `RM/runtime-account-switch-by-agent-timing.e2e.test.ts` | Added | UC-003; AC-005, E-10 | How the asking agent's turn goes on: a minute, a background command, a further message | E2E-04 to 06 |
| `e2e/helpers/runtime-account-switch-by-agent.ts` | Added | — | What the three files share | |
| `RM/runtime-account-switch-by-agent.e2e.test.ts` | Updated | AC-007 | Its helpers moved out, its three cases unchanged; one case for the tool catalog | E2E-07 |
| `fixtures/agent-runtimes-fake-cli.mjs` | Updated | — | Antigravity: a turn the test releases, and a record of its tool server, as Codex already has | |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | One file by who asks, one by how the turn goes on |
| Assertions prove approved requirements instead of incidental implementation details | Pass | They read what the vendor program was given and on which account, the interrupted turns and the number of notices. E2E-06: see below |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | Pass | The moved helpers are the earlier ones; the copies are gone from the old file |
| Test isolation and determinism are appropriate for the exercised boundary | Pass | Own node, stand-ins and accounts per file; every case sets the account and turn state it needs and restores it in `finally`. The one-minute case runs 62 s on a real clock, with 15 s of room above |
| Large files remain coherent and navigable | Pass | |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | Pass | The two Antigravity cases run on macOS only; the reason is in the file |
| Added, updated, and removed coverage agrees with the coverage investigation and execution evidence | Pass | 10/10 in the final run; within the union of the group picks; catalog check passes |
| Each test passes the reality check and enters through its scenario's real trigger | Pass | At most one overlap each; the agent's own tool server over MCP, messages through the window's socket |

E2E-06's expected result was changed after its first run, so it was looked at for a weakened assertion. It is not one: a message written while an Antigravity agent still answers starts a turn that the stop cuts, as every account switch cuts a turn. The message stays in the chat once and in the journal the continued agent is told to read, and the case asserts both, with the program's own receipt as the other permitted outcome. The diagnosis has a control without a switch. The execution report names the rest as a residual risk: no real model was seen answering such a message from the journal. It concerns Antigravity, and Grok when its session takes nothing into a running turn; not Claude Code or Codex.

## Findings

None.

## Follow-ups

- Follow-ups this review added: None

## Latest Authoritative Result

- Result: `Pass`
- Changed durable test paths reviewed: the five above
- Unresolved finding IDs: None
- Recommended Recipient: `/delivery_engineer`
- Notes: nothing was run again. Committed evidence holds only invented and masked addresses; `scripts/check_secrets.sh origin/personal..HEAD` passes at `072ffa23ce`.
