# R3-J3-STOPQ-AGY: Stop while a message from the box waits, antigravity

- Command: `node probes/api-box-journeys.mjs stopq antigravity`
- Commit: `d1b4e0f508`
- Environment: isolated app `iso-54823-953d`, desktop window; antigravity `gemini-4-carbon-high`
- Date: 2026-12-25T07:41:26.741Z
- Result: **Fail** (4 of 5 checks)


## Checks

| Check | Result | Observed |
| --- | --- | --- |
| the message: with text typed the button is Send | Pass | Send message |
| the message: the box is empty after the send | Pass |  |
| the message: the run still shows working and the button is Stop | Pass | {"status":"running","button":"Stop generation","sending":false} |
| the message waits (shown in the tray) | Pass | {"tray":["What is 17 + 25? Answer now. Your command stays valid."]} |
| the waiting message is not lost: answered, still shown, or back in the box | Fail | {"answered":false,"shown":false,"box":"","errors":["[error AGENT_RUN_NOT_ACCEPTING_INPUT: AGY is unavailable or already running a turn.]"],"status":"offline"} |

## Timeline

- t+44.5 s the command ./job.sh 100 is running
- t+54.8 s the message sent with Enter: "What is 17 + 25? Answer now. Your command stays valid."
- t+55.6 s Stop pressed with the empty box

## Conversation at the end

```text
user: Run this command in the foreground and wait for it: `./job.sh 100` When it ends, tell me its last line.
agent: [read_file success] [run_command interrupted]
agent: [error AGENT_RUN_NOT_ACCEPTING_INPUT: AGY is unavailable or already running a turn.]
```

## Run stream frames (seconds after the run was opened)

```text
3.8 down AGENT_STATUS idle
6.8 up SEND_MESSAGE "Run this command in the foreground and wait for it: `./job.sh 100` When it ends, tell me i"
6.9 down AGENT_STATUS initializing
6.9 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"initializing","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"box_e
6.9 down AGENT_STATUS running
6.9 down TURN_STARTED turn=…2753f21452
13.2 down TOOL_EXECUTION_STARTED read_file turn=…2753f21452
13.3 down TOOL_EXECUTION_SUCCEEDED read_file turn=…2753f21452
44.2 down TOOL_EXECUTION_STARTED run_command turn=…2753f21452
54.8 up SEND_MESSAGE "What is 17 + 25? Answer now. Your command stays valid."
54.8 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"running","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"box_engine
55.6 up INTERRUPT_GENERATION
55.7 down TURN_INTERRUPTED turn=…2753f21452
55.7 down AGENT_STATUS offline
55.7 down AGENT_STATUS initializing
55.7 down ERROR AGENT_RUN_NOT_ACCEPTING_INPUT (AGY is unavailable or already running a turn.)
55.7 down AGENT_STATUS offline
55.8 down AGENT_COMMAND_ACK INTERRUPT_GENERATION accepted
```
