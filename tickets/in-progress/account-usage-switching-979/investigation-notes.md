# Investigation Notes

## Investigation Meta

- Package identifier: `account-usage-switching-979`
- Request / ticket: Project Task `autobyteus-979`
- Workspace root: `/Users/normy/autobyteus_org/autobyteus-worktrees/account-usage-switching-979`
- Repository mode: `Git`; branch `codex/account-usage-switching-979`
- Resolved base: `origin/personal` at `0101ce414a`; finalization target `origin/personal`
- Bootstrap blocker: none. Merging waits for the v1.5.21 tag (ask `/project_task_manager`)
- Current solution revision ID: `SR-001`
- Authorities read, 2026-12-27: `references/requirements-engineering.md`, `ticket-scope.md`, `finding-the-cause.md`
- Investigation status: enough for the user's decision DEC-001; more follows once it is made

## Initial Request And Clarifications

- The user, 2026-12-27: "Currently I have to manually switch accounts. … if you are able to get the usage limit for different accounts, then you can do smart management, smart scheduling. … If you are able to even switch between different accounts for this node, it will make your smart management much better."
- The user's condition of 2026-11-16, as the Project Task Manager recorded it: he conforms to the provider's criteria; if a provider doesn't allow automatic moving to another account at a limit, it is not built.
- Supplement: the other Mac's scheduling note (Task context file). It does not switch accounts today.

## Evidence

| ID | Finding | How established | Source |
| --- | --- | --- | --- |
| E-01 | No provider permits automatic switching; OpenAI now limits paid accounts per device | Read, primary pages | `evidence/terms-2026-12-27.md` |
| E-02 | The manager's tool `list_available_agent_runtimes` reports only the account in use | Read | `available-agent-runtimes-service.ts` `read`, `readTarget` without an id |
| E-03 | The server can already read the limits of a chosen account that is not in use; a failed turn's account is read this way after a switch. All four strategies' `readUsageLimits` take an account; it costs no tokens | Read; not yet measured on real accounts | `available-agent-runtimes-service.ts` `readRuntime(kind, {accountId})`; `runtime-read-account.ts`; `docs/modules/agent_runtimes.md`, "Limits" |
| E-04 | A switch stops every agent of that runtime on the node; working ones continue in a new conversation with a hand-over from their work journal | Read | `docs/modules/agent_runtimes.md`, "The stop"; `restart_resume.md`, "After an account change" |
| E-05 | Agents have no tool to switch or suggest a switch; only the page and the phone do, through `useAgentRuntimeAccount` | Read | `src/agent-tools/` |
| E-06 | autobyteus-498 REQ-005 says AutoByteus never switches or suggests an account by itself; REQ-007 says the usage-limit card offers none | Read | `tickets/done/runtime-accounts-498/requirements-doc.md`, D-2, D-7 |

## Unknowns

- Real answers of each vendor program for an account not in use, and how long four runtimes with several accounts take together (to measure before approval of REQ-001).
- Whether OpenAI's device limit reaches the Codex program: not stated by OpenAI.

## Supplement Inventory

| Artifact | Purpose | Status |
| --- | --- | --- |
| `evidence/terms-2026-12-27.md` | Provider terms | Current; read again before a release |
