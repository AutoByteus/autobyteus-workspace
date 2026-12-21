# Handoff: design delta SR-032 and SR-033, autobyteus-779 part 2 (Key Vault)

- Package `autobyteus-779-vault-server`; result `Architecture Design Complete` (delta after code review CRR-003, CR-005); `Large`, `High` as before; approved behavior unchanged
- Trigger: the failed turn's `message` for a key the provider refused was the provider's raw error (API-REV-001 API-F01, reproduction API-04h). The C11 text in its place would reach applications with a label and the sharing node's name and address

## Decision

1. With `key_problem`, `message` is always `keyProblemText` (complete English text); the provider's own text goes to the node's log
2. An application's `ERROR` for a key problem: `keyProblemTextForApplication`, "The {provider} key can't be used. The owner of this AutoByteus can fix it in Settings → Key Vault.", no label, node name or address, the same for all six problems. The projector uses it for a single agent and a team member; any other place where a run's error reaches an application too
3. Owner of both texts: `autobyteus-ts/src/secrets/key-problem.ts`

## Where

`data-contract.md` C11; `design-spec.md` "Where `key_problem` Travels" (rows Origin and Application), Off-Spine Concerns (`key-problem.ts`), the test line under it; `solution-revision-record.md` SR-032

## Code state

Product source unchanged since `306d6d04e7`; E2E changes `893692109b`; code review `a9d72ae6f6`. Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-779-vault-provider-discussion`, branch `codex/autobyteus-779-vault-provider-discussion`

## Next

Review of this delta. On Pass, implementation changes `AgentTurnFailures`, `key-problem.ts` and the application projector; API-04h is the failing reproduction.

## SR-033 (after ARCH-REV-004, AR-013)

All five places where an application reads a run's error are named in "Where `key_problem` Travels", each with its rule: the live stream, the conversation read back, `RUN_FAILED` and `lastErrorMessage` (through the run and team failure listeners), and a refused start. The `ERROR` that fails a turn now carries `key_problem` with the same `message` (`AgentTurnFailures`), so the failure listeners need no text parsing. One function, `applicationErrorText` in `key-problem.ts`. Test line extended.

## SR-034 (after ARCH-REV-005)

Every `ERROR` of a run that has a key problem at that moment, diagnostic ones too, carries `key_problem` and `message` = `keyProblemText`; set by the lifecycle-status transformer, which already asks `keyProblemOf(runId)` for each event. The team hops are in the table: `TeamAgentErrorDetails`, the presentation adapter's `ERROR`, and the presentation contract's `errorCommon` (optional field). The team listener stays as it is.

## SR-035 (after IR-003, IMP-24)

A team member's start on first input, the input refusal and a reopen gave applications the owner's text. Instead of naming sources one at a time, the design now has one rule at the application boundary (every application-facing text from a run's error, refusal or rejection goes through `applicationErrorText`) and three carriers of the key problem: events (SR-034), errors (`keyProblem` on the error or its `cause` chain, read by `keyProblemOfError`), and refusal results (optional `keyProblem`, `AgentOperationResult` included). Rows added: "Member start, owner side" and "Application, every refusal or error from a run" (host service inputs, continuation `RUN_NOT_RESTORED`, run control, recovery, reentry). Test line extended.

Route (SR-035): Architecture Design Complete, Large/High, sent to `/architecture_reviewer` on 2026-12-20.

## SR-036 (after CRR-007, API-F03)

A new MCP secret saved in Others did not reach the MCP gateway until restart. Rule: after every committed save of a server, McpConfigService closes the gateway's instance of it (new `McpServerInstanceManager.closeServerInstance`); running runs keep theirs, new runs get the new value; applications already read at each use. Contract C12 and design DS-008 changed. Route: Architecture Design Complete, Large/High, to `/architecture_reviewer`, 2026-12-21.
