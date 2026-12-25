# R3-J3-CX-C: AC-015 Stop from the message box, codex

- Command: `node probes/api-box-journeys.mjs c codex`
- Commit: `d1b4e0f508`
- Environment: isolated app `iso-49185-ae6f` built from this worktree, desktop window; codex `gpt-6.1-terra` medium; macOS arm64
- Date: 2026-12-25T07:24:00.397Z
- Result: **Pass** (5 of 5 checks)


## Checks

| Check | Result | Observed |
| --- | --- | --- |
| with a draft the button is Send | Pass | Send message |
| the draft deleted: the button is Stop again | Pass | {"button":"Stop generation","box":""} |
| empty box: Enter sends nothing and stops nothing | Pass | {"up":[],"status":"running","button":"Stop generation"} |
| the button stopped the turn (one Stop) | Pass | {"stops":1,"status":"idle"} |
| during "Stopping…" Enter sends nothing and the text stays | Pass | {"sends":0,"box":"and then this"} |

## Timeline

- t+3.0 s run box_engineer_b28d36f1cd364e90b248cad065169387 opened in the chat view
- t+5.3 s the command ./job.sh 123 is running
- t+18.0 s the button after the click: "Stopping… (disabled)"; when Enter was pressed: "Stopping… (disabled)"; right after: "Stopping… (disabled)"
- t+51.6 s 30 s after Stop the command's process still runs (observed, not required: REQ-008 keeps Stop as it was)
- t+130.2 s the process ended 125 s after the command started

## Conversation at the end

```text
user: Run this command in the foreground and wait for it: `./job.sh 123` When it ends, tell me its last line.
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
0.5 down AGENT_STATUS idle
3.5 up SEND_MESSAGE "Run this command in the foreground and wait for it: `./job.sh 123` When it ends, tell me i"
3.5 down AGENT_STATUS initializing
3.5 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"initializing","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"box_e
3.5 down AGENT_STATUS running
3.5 down TURN_STARTED turn=…422cf1fdb8
5.4 down TOOL_EXECUTION_STARTED run_bash turn=…422cf1fdb8
18.0 up INTERRUPT_GENERATION
18.0 down AGENT_COMMAND_ACK INTERRUPT_GENERATION accepted
18.0 down TURN_INTERRUPTED turn=…422cf1fdb8
18.0 down AGENT_STATUS idle
```
