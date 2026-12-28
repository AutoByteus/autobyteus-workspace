# R3-J3-PHONE: AC-015 at phone size

- Command: `node probes/api-box-journeys.mjs phone`
- Commit: `d1b4e0f508`
- Environment: isolated app `iso-49185-ae6f` built from this worktree, headless Chrome 390x844 with touch, paired to the app's node through Phone Access; autobyteus `gpt-6.1-terra` medium; macOS arm64
- Date: 2026-12-25T07:36:45.284Z
- Result: **Pass** (9 of 9 checks)


## Checks

| Check | Result | Observed |
| --- | --- | --- |
| while the command runs, the empty box shows Stop | Pass | {"button":"Stop generation","status":"running"} |
| message 1: with text typed the button is Send | Pass | Send message |
| message 1: the box is empty, the run working, the button Stop | Pass | {"box":"","status":"running","button":"Stop generation"} |
| message 2: with text typed the button is Send | Pass | Send message |
| message 2: the box is empty, the run working, the button Stop | Pass | {"box":"","status":"running","button":"Stop generation"} |
| both answered while the command runs | Pass | {"first":"5.8","processes":1} |
| answered in the turn that was running | Pass | {"runningAtSend":"turn_0001","answeredIn":"turn_0001"} |
| empty box: Enter sends nothing and stops nothing | Pass | Stop generation |
| the button stops the turn | Pass | {"stops":1,"status":"idle"} |

## Timeline

- t+2.9 s run box_engineer_1ccdebf9e84d49cc84a0feb95be2bcb2 opened on the phone page (390x844, paired through Phone Access)
- t+15.8 s message 1 sent with a tap on the button
- t+16.8 s message 2 sent with Enter

## Conversation at the end

```text
user: Run this command in the foreground and wait for it: ./job.sh 90 When it ends, tell me its last line.
agent: [run_bash success]
user: What is 17 + 25? Answer now. Your command stays valid.
user: Also, what is 100 - 1? Answer now. Your command stays valid.
agent: 17 + 25 = 42. 100 − 1 = 99. [run_bash interrupted]
```

## Run stream frames (seconds after the run was opened)

```text
0.2 down AGENT_STATUS idle
3.3 up SEND_MESSAGE "Run this command in the foreground and wait for it: ./job.sh 90 When it ends, tell me its "
3.4 down AGENT_STATUS initializing
3.4 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"initializing","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"box_e
3.4 down AGENT_STATUS running
3.4 down TURN_STARTED turn=…turn_0001
5.2 down TOOL_EXECUTION_STARTED run_bash turn=…turn_0001
5.2 down TOOL_LOG run_bash turn=…turn_0001
15.8 up SEND_MESSAGE "What is 17 + 25? Answer now. Your command stays valid."
15.8 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"running","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"box_engine
16.8 up SEND_MESSAGE "Also, what is 100 - 1? Answer now. Your command stays valid."
16.8 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"running","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"box_engine
18.8 down AGENT_STATUS running
18.8 down BACKGROUND_TASK_UPDATED running
18.9 down TOOL_LOG run_bash turn=…turn_0001
18.9 down TOOL_EXECUTION_SUCCEEDED run_bash turn=…turn_0001
18.9 down TOOL_LOG run_bash turn=…turn_0001
23.1 down TOOL_EXECUTION_STARTED run_bash turn=…turn_0001
23.1 down TOOL_LOG run_bash turn=…turn_0001
23.8 up INTERRUPT_GENERATION
23.8 down AGENT_COMMAND_ACK INTERRUPT_GENERATION accepted
23.8 down TOOL_EXECUTION_INTERRUPTED run_bash turn=…turn_0001
23.8 down TOOL_LOG run_bash turn=…turn_0001
23.8 down TOOL_LOG run_bash turn=…turn_0001
23.8 down TURN_INTERRUPTED turn=…turn_0001
23.8 down AGENT_STATUS idle
```
