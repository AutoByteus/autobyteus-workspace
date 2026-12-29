# Investigation Notes

## Investigation Meta

- Package identifier: `account-usage-switching-979`
- Request / ticket: Project Task `autobyteus-979`
- Workspace root: `/Users/normy/autobyteus_org/autobyteus-worktrees/account-usage-switching-979`
- Repository mode: `Git`; branch `codex/account-usage-switching-979`
- Resolved base: `origin/personal` at `0101ce414a`; finalization target `origin/personal`
- Bootstrap blocker: none. The merge hold ended with the v1.5.21 tag (`d6fab8c979`, 2026-12-27)
- Current solution revision ID: `SR-002`
- Authorities read, 2026-12-27: `references/requirements-engineering.md`, `ticket-scope.md`, `finding-the-cause.md`
- Architecture reading gate, 2026-12-27: `references/design-principles.md`, `DESIGN.md`, `docs/design-cases.md` Cases 80 and 86, `TESTING.md` (outline)
- Investigation status: complete

## Initial Request And Clarifications

- The user, 2026-12-27: "Currently I have to manually switch accounts. … if you are able to get the usage limit for different accounts, then you can do smart management, smart scheduling. … If you are able to even switch between different accounts for this node, it will make your smart management much better."
- The user's condition of 2026-11-16, as the Project Task Manager recorded it: he conforms to the provider's criteria; if a provider doesn't allow automatic moving to another account at a limit, it is not built.
- The user's answers, 2026-12-27: he mostly asks the manager to switch; it needs a tool for that and one for every account's limits; his example of about 30% that expired unused. Then: "basically just two tools … the key is … without the switch account, whether we can get the same data".
- Supplement: the other Mac's scheduling note (Task context file). It does not switch accounts today.

## Evidence

| ID | Finding | How established | Source |
| --- | --- | --- | --- |
| E-01 | No provider permits automatic switching; OpenAI now limits paid accounts per device | Read, primary pages | `evidence/terms-2026-12-27.md` |
| E-02 | The manager's tool `list_available_agent_runtimes` reports only the account in use | Read | `available-agent-runtimes-service.ts` `read`, `readTarget` without an id |
| E-03 | The server can already read the limits of a chosen account that is not in use; a failed turn's account is read this way after a switch. All four strategies' `readUsageLimits` take an account; it costs no tokens | Measured on his two Claude accounts, side by side, without a switch: 387 to 534 ms each, different percentages and resets (`evidence/claude-two-accounts-2026-12-27.txt`). Read for the other three | `available-agent-runtimes-service.ts` `readRuntime(kind, {accountId})`; `runtime-read-account.ts`; `docs/modules/agent_runtimes.md`, "Limits" |
| E-04 | A switch stops every agent of that runtime on the node; working ones continue in a new conversation with a hand-over from their work journal | Read | `docs/modules/agent_runtimes.md`, "The stop"; `restart_resume.md`, "After an account change" |
| E-05 | Agents have no tool to switch or suggest a switch; only the page and the phone do, through `useAgentRuntimeAccount` | Read | `src/agent-tools/` |
| E-07 | The page's Switch checks the chosen account's sign-in, writes it, then stops the outdated runs and answers how many could not be stopped. Refusals: `ACCOUNT_NOT_FOUND`, `ACCOUNT_NOT_SIGNED_IN`, `ACCOUNT_SIGN_IN_UNREADABLE`, `ACCOUNTS_UNREADABLE`, not installed, busy | Read | `agent-runtime-status-service.ts:222-235`; `runtime-account-actions.ts:13-21` |
| E-08 | The report's readers: the tool, GraphQL `availableAgentRuntimes`, Model Routing's checks and switch options, the usage-limit detector, and a peer's request, which calls the tool's inner function `listAvailableAgentRuntimes` | Read | `list-available-agent-runtimes-contract.ts:23-52`; `remote-collaboration-composition.ts:129`; `available-agent-runtimes.ts:11`; `conversation-switch-sources-composition.ts:27,54,59`; `model-routing-composition.ts:42`; `run-events-composition.ts:35` |
| E-09 | `restartOutdatedRuns` stops all outdated runs together, the calling agent included, and answers only when all stops ended. A tool that waits for it would wait for the end of its own run | Read | `runtime-account-restart.ts:53-60`, `:62-86` |
| E-10 | A message to a run being stopped for an account change waits and then starts it on the new account | Read | `configured-agent-execution-handle.ts:234-244`, `:346` |
| E-11 | A tool call over Agent Tools MCP knows its caller's run: `session.sender`, `senderRunId`. AutoByteus-runtime agents have no account | Read | `agent-tool-mcp-adapter.ts`; `agent-tool-mcp-session.ts`; `outdated-account.ts:5` |
| E-12 | The Project Task Manager's definition lists its tools; it is in the agents repository | Read | `autobyteus-agents/agents/project-task-manager/agent-config.json` |
| E-06 | autobyteus-498 REQ-005 says AutoByteus never switches or suggests an account by itself; REQ-007 says the usage-limit card offers none | Read | `tickets/done/runtime-accounts-498/requirements-doc.md`, D-2, D-7 |
| E-13 | `useAccount` refuses a runtime that nobody has checked since the start: a row starts as not installed, and only the page's check or the update pass (one to two minutes after a start, never with Update checks off) changes that. `startSignIn` reads the version first | Read, architecture review AR-001 | `agent-runtime-status-service.ts` `useAccount`, `startSignIn`; `update-check-scheduler.ts:4` |
| E-14 | The built-in Model Router calls the list tool, once in full and once per runtime it chooses, for each request. Corrects E-08's list | Read, AR-002 | `model-routing/services/runtime-request-text.ts:45-46`; `built-in-agents/templates/model-router/agent-config.json` |
| E-15 | A call knows its agent's other tools on both hosts: `session.enabledTools` (Agent Tools MCP), `runtimeToolExposure.requestedToolNames` (AutoByteus) | Read | `agent-tool-mcp-session.ts`; `autobyteus-agent-tool-resolver.ts:49` |
| E-16 | A stopped run whose last turn failed at the usage limit is found by `LimitStoppedRuns.find`, which skips live runs; `TurnFailureClaims` allows one continue per failure, so searching twice is safe | Read, AR-003 | `limit-stopped-runs.ts`; `turn-failure-claims.ts` |
| E-17 | The work journal prints the list tool's answer, is searched by this node's agents, and needs a line for each platform tool. No remote-collaboration code reads journals | Read and searched, AR-004 | `discovery-tool-converters.ts`; `platform-completeness.test.ts` |
| E-18 | Who reads limits on the by-runtime entry: the page and conversation cards (`availableAgentRuntimes` is passed on as JSON), peers (as JSON), and one server function. Reading writes them there directly | Searched and read | `available-agent-runtimes-service.ts` `readInstalledRuntime`; `api/graphql/types/available-agent-runtimes.ts`; `available-agent-runtimes-answer.ts`; `runtime-choice-check.ts:27`; `autobyteus-web/components/settings/model-routing/` |
| E-19 | Every failed turn is recorded at once, with `errorKind` null when the runtime doesn't name a cause. Codex names the limit in the error itself; for Claude, Grok and Antigravity `LateUsageLimitClassification` reads the limits afterwards, detached, up to 18 s, and only a live run gets its result. Corrects the premise of E-16 for the asking agent | Read; run on a built server by the code review: an asking Claude agent that failed at the limit was not continued | `turn-failure-records.ts`; `late-usage-limit-classification.ts`; `evidence/CRR-001-claude-asking-agent-at-limit.txt` |

## Unknowns

- Codex, Grok and Antigravity with a second real account: not measured, there is none on this node. Their readers take the account the same way.
- Whether OpenAI's device limit reaches the Codex program: not stated by OpenAI.

## Supplement Inventory

| Artifact | Purpose | Status |
| --- | --- | --- |
| `evidence/terms-2026-12-27.md` | Provider terms | Current; read again before a release |
| `evidence/claude-two-accounts-2026-12-27.txt`, `evidence/claude-usage-of-one-account.mjs` | Proof that an account not in use can be read | Current |
