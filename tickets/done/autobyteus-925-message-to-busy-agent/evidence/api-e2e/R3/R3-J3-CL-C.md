# R3-J3-CL-C: AC-015 Stop from the message box, claude

- Command: `node probes/api-box-journeys.mjs c claude`
- Commit: `d1b4e0f508`
- Environment: isolated app `iso-49185-ae6f` built from this worktree, desktop window; claude `sonnet`; macOS arm64
- Date: 2026-12-25T07:21:02.508Z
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

- t+2.6 s run box_engineer_b36827dcc1cb4a1a8d5b5b9956ca4af4 opened in the chat view
- t+5.9 s the command ./job.sh 120 is running
- t+18.6 s the button after the click: "Stopping… (disabled)"; when Enter was pressed: "Stopping… (disabled)"; right after: "Stopping… (disabled)"

## Conversation at the end

```text
user: Run this command in the foreground and wait for it: `./job.sh 120` When it ends, tell me its last line.
agent: [Bash error]
```

## Run stream frames (seconds after the run was opened)

```text
0.0 down AGENT_STATUS idle
0.1 down AGENT_STATUS idle
3.0 up SEND_MESSAGE "Run this command in the foreground and wait for it: `./job.sh 120` When it ends, tell me i"
3.1 down AGENT_STATUS initializing
3.1 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"initializing","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"box_e
3.1 down AGENT_STATUS running
3.1 down TURN_STARTED turn=…947495ca7e
4.5 down TOOL_EXECUTION_STARTED Bash turn=…947495ca7e
4.5 down TOOL_APPROVED Bash turn=…947495ca7e
18.6 up INTERRUPT_GENERATION
18.6 down TOOL_EXECUTION_FAILED Bash turn=…947495ca7e
18.6 down TURN_INTERRUPTED turn=…947495ca7e
18.6 down AGENT_STATUS idle
18.6 down AGENT_COMMAND_ACK INTERRUPT_GENERATION accepted
```
