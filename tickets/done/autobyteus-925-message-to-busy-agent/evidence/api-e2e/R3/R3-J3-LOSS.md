# R3-J3-LOSS: a send that fails: the phone loses its link while the agent works

- Command: `node probes/api-box-journeys.mjs phone`
- Commit: `d1b4e0f508`
- Environment: isolated app `iso-49185-ae6f` built from this worktree, headless Chrome 390x844 with touch, paired to the app's node through Phone Access; autobyteus `gpt-6.1-terra` medium; macOS arm64
- Date: 2026-12-25T07:37:11.351Z
- Result: **Pass** (12 of 12 checks)


## Checks

| Check | Result | Observed |
| --- | --- | --- |
| with the link gone and text typed the button is Send | Pass | Send message |
| the text is back in the box with a notice | Pass | {"box":"What is 17 + 25? Answer now. Your command stays valid.","notice":"Your message was not sent: not connected to the node. It is back in the message box; send it again."} |
| with the text back the button is Send | Pass | Send message |
| the agent is still shown working | Pass | running |
| the command keeps running | Pass | {"processes":1} |
| once the box is empty the button is Stop | Pass | Stop generation |
| after the link is back the run shows working | Pass | {"status":"running","button":"Stop generation"} |
| the message sent again: with text typed the button is Send | Pass | Send message |
| the message sent again: the box is empty, the run working, the button Stop | Pass | {"box":"","status":"running","button":"Stop generation"} |
| it is answered while the command runs | Pass | {"seconds":"7.2","processes":1} |
| it is answered in the turn that was running | Pass | {"runningAtSend":"turn_0001","answeredIn":"turn_0001"} |
| no Stop was sent | Pass | {"stops":0} |

## Timeline

- t+2.8 s run box_engineer_45e9ee6eb092447a81178b47c8ecbbf8 opened on the phone page (390x844, paired through Phone Access)
- t+15.2 s the link between the phone and the node is cut
- t+17.0 s send tapped
- t+32.0 s the link is back
- t+40.3 s the message sent again sent with a tap on the button

## Conversation at the end

```text
user: Run this command in the foreground and wait for it: ./job.sh 150 When it ends, tell me its last line.
agent: [run_bash success]
user: What is 17 + 25? Answer now. Your command stays valid.
agent: 17 + 25 = **42**. [run_bash interrupted]
```

## Run stream frames (seconds after the run was opened)

```text
0.2 down AGENT_STATUS idle
3.3 up SEND_MESSAGE "Run this command in the foreground and wait for it: ./job.sh 150 When it ends, tell me its"
3.4 down AGENT_STATUS initializing
3.4 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"initializing","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"box_e
3.4 down AGENT_STATUS running
3.4 down TURN_STARTED turn=…turn_0001
4.8 down TOOL_EXECUTION_STARTED run_bash turn=…turn_0001
4.8 down TOOL_LOG run_bash turn=…turn_0001
33.6 down AGENT_STATUS running
40.3 up SEND_MESSAGE "What is 17 + 25? Answer now. Your command stays valid."
40.3 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"running","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"box_engine
43.3 down AGENT_STATUS running
43.3 down BACKGROUND_TASK_UPDATED running
43.3 down TOOL_LOG run_bash turn=…turn_0001
43.3 down TOOL_EXECUTION_SUCCEEDED run_bash turn=…turn_0001
43.3 down TOOL_LOG run_bash turn=…turn_0001
47.6 up INTERRUPT_GENERATION
47.6 down AGENT_COMMAND_ACK INTERRUPT_GENERATION accepted
47.6 down TURN_INTERRUPTED turn=…turn_0001
47.6 down AGENT_STATUS idle
```
