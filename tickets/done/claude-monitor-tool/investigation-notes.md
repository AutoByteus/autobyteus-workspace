# Investigation Notes: the failing `Monitor` tool calls (autobyteus-622)

## Investigation Meta

- Package identifier: `claude-monitor-tool` (Project Task `autobyteus-622`)
- Worktree / branch: `/Users/normy/autobyteus_org/autobyteus-worktrees/claude-monitor-tool`, `codex/claude-monitor-tool`
- Base: `origin/personal` @ `0c7f18de9d` (moved from `390179a50f` on 2026-11-30, before any commit; includes autobyteus-546 Round B). Finalization target: `origin/personal`
- Status: investigation complete. The founder's decision (2026-11-23, in the Solution Designer conversation): "if this tool is actually useful then let's just unblock it". Option A chosen, TaskStop included.
- Authorities read: `references/requirements-engineering.md`, `references/ticket-scope.md` (2026-11-22/23)

## Summary for the founder

- **What Monitor is.** A built-in tool of the Claude runtime (Claude Code 2.1.280, in the Claude Agent SDK 0.3.280). It runs a script in the background and turns each line the script prints into a notification in the chat, so the agent can keep working while waiting. The runtime's own description: "Start a background monitor that streams events from a long-running script. Each stdout line is an event — you keep working and notifications arrive in the chat."
- **Why agents call it.**
  - An Anthropic feature flag, `tengu_amber_sentinel`, is on for these sessions. With it on, the runtime's Bash tool does two things:
    - it refuses a long foreground `sleep`;
    - its error says: "Blocked: sleep 280 … To wait for a condition, use Monitor with an until-loop … To wait for a command you started, use run_in_background: true."
  - Its Bash description also says "Foreground `sleep` is blocked; use Monitor with an until-loop to wait on a condition."
  - So the runtime itself sends the agent to Monitor.
- **Why it fails.**
  - Since autobyteus "claude-sdk-builtin-tool-restriction" (commit `12261026bd`, 2026-09-24), AutoByteus passes Claude an explicit list of built-in tools (`CLAUDE_BUILT_IN_TOOLS_ENABLED_BY_AUTOBYTEUS` in `autobyteus-server-ts/src/runtime-management/claude/client/claude-sdk-client.ts` L89-91): Bash, Read, Edit, Write, Glob, Grep, NotebookEdit, WebFetch, WebSearch, Skill.
  - Monitor is not on it, so Claude answers "No such tool available: Monitor. Monitor is disabled for this session, in subagents as well as here."
  - It is not a permission or policy rejection, and not a missing AutoByteus handler. The tool is simply not offered, while the runtime's Bash text advertises it.
- **How often.** 12 Monitor calls in all work journals since 2026-09-24:
  - 11 failed, in 11 different runs (delivery, implementation, API/E2E, product designer, solution designer, UI bootstrapper);
  - the 1 success was the same day as the restriction, before it took effect.

  Each time the agent recovered on its next call: autobyteus-621's delivery engineer used `nohup` Bash 3 s later. Cost: one wasted call each, no harm.
- **Other built-ins with the same issue.** Real failed calls to tools not offered:

  | Count | Tool | Kind |
  | --- | --- | --- |
  | 11 | `Monitor` | Built-in, same cause |
  | 5 | `TaskStop` | Built-in that stops a background task; same cause (not on the list) |
  | 11 | `bash` (lower case) | The model's own slip |
  | 7 | `send_message_to` (bare name) | The model's own slip |
  | 1 each | `update_task`, `search_project_tasks`, `Grep`, `bash_placeholder` | The model's own slips |

  Agent, Task, Workflow, SendMessage, ListAgents and AskUserQuestion are deliberately off (AutoByteus's own delegation and messaging replace them), and agents did not actually call them.

## Evidence

| Source | Finding |
| --- | --- |
| `probe/monitor_calls.py` over `~/.autobyteus/server-data/memory/**/raw_traces*.jsonl` → `evidence/monitor-calls-20261123.txt` | Every Monitor call: time, run, input, error |
| autobyteus-621 delivery engineer, raw traces 2026-11-23 08:18:52–08:18:58 UTC | `Bash sleep 280; …` → "Blocked: sleep 280 … use Monitor with an until-loop"; 08:18:55 `Monitor` → "No such tool available: Monitor. Monitor is disabled for this session…"; 08:18:58 `Bash nohup …` (recovered) |
| `@anthropic-ai/claude-agent-sdk-darwin-arm64@0.3.280/claude` (strings) | Monitor tool `isEnabled(){return zF()&&ea()}`, `zF()` = flag `tengu_amber_sentinel`, `ea()` = bash available. The Bash sleep block and the "use Monitor" lines in Bash's description and error are also gated by `zF()`. |
| `claude-sdk-client.ts` L86-95, L339-340 | `tools:` explicit enabled list (no Monitor, no TaskStop); `disallowedTools:` multi-agent tools |
| `claude-background-task-registry.ts` L67 | AutoByteus's Claude background-task registry already reads `input.command` of "Bash, Monitor, …" tool-use blocks |
| Screenshot `evidence/*.jpg` | The founder's view of the 621 failure |

## Options

| Option | What | Pro | Con / work |
| --- | --- | --- | --- |
| **A. Offer Monitor (and TaskStop)** | Add them to the enabled built-in list | The runtime's own advice works: agents can wait for a condition or watch a log without sleeping. It matches what Claude is trained and told to do. | Each output line becomes a notification that wakes the agent. AutoByteus must show and record those like Claude's background-task completions, count a running monitor as a background task (status, restart reminder), and stop it at shutdown. Needs a real Claude probe; a Small/Medium ticket. |
| B. Keep it off, tell agents | One line in AutoByteus's Claude instructions: Monitor is not available, use `run_in_background` with an until-loop | Cheap | The runtime still blocks `sleep` and still advertises Monitor; agents may still try it |
| C. Leave as is | — | No work | About one wasted call a week |

Recommendation: A, since the founder asked to unblock it if it is useful, and it is the runtime's intended way to wait. TaskStop goes with it, because it has the same cause and stops a background task.

## Live probe of Monitor and TaskStop (2026-11-30)

`probe/claude-monitor-taskstop-probe.mjs`: a real Claude streaming-input session (SDK 0.3.280, CLI 2.1.280, the machine's Claude login, model `claude-haiku-4-5`), with `tools: [Bash, Read, Monitor, TaskStop]` and `canUseTool` allowing.

| Run | What happened | Frames AutoByteus already reads | Evidence |
| --- | --- | --- | --- |
| 1. Monitor on `for i in 1 2 3; do echo tick $i; sleep 3; done` | `tool_use Monitor {command, description, timeout_ms}`, then the tool result "Monitor started (task bk5uc64fo, expires in 20s …). You will be notified on each event." and the turn ends. Each output line started a **CLI turn of its own** (`result.origin = {kind: "task-notification"}`): three turns, one per tick. The stream ended with `task_updated {status: completed}` and `task_notification {status: completed, summary: 'Monitor "tick counter script" stream ended'}`, plus one more CLI turn. | `background_tasks_changed` and `task_started {task_type: "local_bash", is_backgrounded: true, tool_use_id}`. The registry records it as a running `shell` task with Monitor's `input.command` (registry L67-72, L136-144; test "gives a Monitor task its monitored command"). The turns the CLI starts itself go through `drainForProviderTurn` ("Claude started a turn on its own.", L206-210). The end goes through `finishTask`/`recordCompletion`. | `evidence/probe-monitor-events.jsonl` |
| 2. Monitor `while true; do echo beat; sleep 5; done`, then TaskStop | `tool_use TaskStop {task_id}`, then `task_updated {status: killed}`, `task_notification {status: stopped}`, and the tool result "Successfully stopped task: …". | `killed` → `stopped` (registry L50-54) | `evidence/probe-taskstop.jsonl` |

- The event line itself (e.g. "tick 1") reaches the model inside the CLI. No SDK frame carries it, so AutoByteus can show only that Claude started a turn of its own. The agent's reply shows what it saw.
- Approval: Claude built-ins reach AutoByteus's tool approval through `canUseTool` (`claude-session-query-options.ts` L71; `claude-session-tool-use-coordinator.ts` L248, `autoExecuteTools`). Monitor and TaskStop take the same path as Bash, with no special handling.
- Work journal: `claude-translation.ts` L222, L239 already render Monitor and TaskStop.
- Docs: `autobyteus-server-ts/docs/modules/agent_execution.md` L1043 states "AutoByteus does not enable `Monitor` for Claude sessions". To be updated.
- The probe session also listed the account's claude.ai connectors (`mcp__claude_ai_Claude_Docs__*`). That comes from the probe's own options, not from AutoByteus, and is not relevant here.
