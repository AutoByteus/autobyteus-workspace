# R3-J3-AB-C: AC-015 Stop from the message box, autobyteus

- Command: `node probes/api-box-journeys.mjs c autobyteus`
- Commit: `d1b4e0f508`
- Environment: isolated app `iso-49185-ae6f` built from this worktree, desktop window; autobyteus `gpt-6.1-terra` medium; macOS arm64
- Date: 2026-12-25T07:20:40.043Z
- Result: **Pass** (6 of 6 checks)


## Checks

| Check | Result | Observed |
| --- | --- | --- |
| with a draft the button is Send | Pass | Send message |
| the draft deleted: the button is Stop again | Pass | {"button":"Stop generation","box":""} |
| empty box: Enter sends nothing and stops nothing | Pass | {"up":[],"status":"running","button":"Stop generation"} |
| the button stopped the turn (one Stop) | Pass | {"stops":1,"status":"idle"} |
| during "Stopping…" Enter sends nothing and the text stays | Pass | {"sends":0,"box":"and then this"} |
| the stopped turn's command is gone | Pass | {"processes":0} |

## Timeline

- t+2.6 s run box_engineer_3e8dff3cd9354168941a5716cb766da4 opened in the chat view
- t+5.7 s the command ./job.sh 120 is running
- t+18.4 s the button after the click: "Stopping… (disabled)"; when Enter was pressed: "Stopping… (disabled)"; right after: "Stopping… (disabled)"

## Conversation at the end

```text
user: Run this command in the foreground and wait for it: `./job.sh 120` When it ends, tell me its last line.
agent: [run_bash interrupted]
```

## Run stream frames (seconds after the run was opened)

```text
0.0 down AGENT_STATUS idle
0.1 down AGENT_STATUS idle
0.1 down AGENT_STATUS idle
0.1 down AGENT_STATUS idle
0.1 down AGENT_STATUS idle
0.1 down AGENT_STATUS idle
0.1 down AGENT_STATUS idle
3.1 up SEND_MESSAGE "Run this command in the foreground and wait for it: `./job.sh 120` When it ends, tell me i"
3.1 down AGENT_STATUS initializing
3.1 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"initializing","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"box_e
3.1 down AGENT_STATUS running
3.1 down TURN_STARTED turn=…turn_0001
5.2 down TOOL_EXECUTION_STARTED run_bash turn=…turn_0001
5.2 down TOOL_LOG run_bash turn=…turn_0001
18.4 up INTERRUPT_GENERATION
18.4 down AGENT_COMMAND_ACK INTERRUPT_GENERATION accepted
18.4 down TOOL_EXECUTION_INTERRUPTED run_bash turn=…turn_0001
18.4 down TOOL_LOG run_bash turn=…turn_0001
18.4 down TOOL_LOG run_bash turn=…turn_0001
18.4 down TURN_INTERRUPTED turn=…turn_0001
18.4 down AGENT_STATUS idle
```
