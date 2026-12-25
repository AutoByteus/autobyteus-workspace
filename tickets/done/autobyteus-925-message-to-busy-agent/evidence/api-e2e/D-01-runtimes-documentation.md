# command: excerpt of autobyteus-server-ts/docs/modules/agent_execution.md, section 'When A Busy Agent Reads A Message' (table and notes)
# commit: 3d220edb446b5bde436bf842a33ad10dbfe0cbb0
# date: 2026-12-24T12:25:59Z
# case: D-01 (AC-014)

### When A Busy Agent Reads A Message

This holds for every sender: the user, another agent and the platform share one
queue.

| Runtime | While a shell command runs | While another long tool runs (web fetch, image generation, a tool of an MCP server) |
| --- | --- | --- |
| Codex | At once, in the same turn | At once, in the same turn |
| Claude | In the same turn, 3 to 6 seconds later: the command moves to the background | When the tool ends |
| Grok Build 2 or later | In the same turn, 3 to 6 seconds later: the command moves to the background | When the tool ends |
| Native AutoByteus | In the same turn, 3 to 6 seconds later: the command moves to the background | When the tool ends |
| Antigravity | After the turn ends | After the turn ends |
| DeepSeek Harness | After the turn ends | After the turn ends |
| Grok Build 1 | After the turn ends; a turn Grok started itself takes it, and Grok runs it after its current prompt | The same |

A move never stops the command. The command's result tells the agent that it
still runs, where its output goes and how to stop it, and the agent decides. A
command that ends within three seconds of the message returns its normal result.
The moved command is a background task: it is listed in Background Tasks
(Claude and AutoByteus) and its end is reported to the agent.

- **Who counts the three seconds.** One `UnreadMessageWatch`
  (`backends/shared/unread-message-watch.ts`) per owner: the Claude session, the
  ACP session and the AutoByteus backend. It tries again every second while a
  message is unread.
- **What is moved.** Claude: the main agent's `Bash` calls, not a subagent's
  (`ClaudeCommandBackgrounding`; a CLI with background tasks disabled refuses,
  and the message waits for the command). Grok: every running
  `run_terminal_command` call. AutoByteus: running `run_bash` commands
  ([Terminal Tools](../../../autobyteus-ts/docs/terminal_tools.md#a-message-moves-the-running-command)).
- **Held back.** Claude and AutoByteus do not start the agent's next command of
  the same step while the message is unread, and say so in its result.
- **`/compact`** to a busy Grok agent is not interjected. It runs as a prompt of
  its own.
- **Stop.** A message handed to the turn but not read ends with the turn on
  Claude and Grok; on AutoByteus it starts the next turn. A command already in
  the background keeps running, like every background task.

