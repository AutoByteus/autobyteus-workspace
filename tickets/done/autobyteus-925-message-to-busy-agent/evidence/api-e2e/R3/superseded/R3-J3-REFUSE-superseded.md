# R3-J3-REFUSE: a send the node refuses while the agent works (nine @ mentions)

- Command: `node probes/api-box-journeys.mjs refuse`
- Commit: `d1b4e0f508`
- Environment: isolated app `iso-49185-ae6f` built from this worktree, desktop window; autobyteus `gpt-6.1-terra` medium; macOS arm64
- Date: 2026-12-25T07:28:10.955Z
- Result: **Fail** (9 of 10 checks)


## Checks

| Check | Result | Observed |
| --- | --- | --- |
| the node refused it | Pass | ["10.2 up SEND_MESSAGE \"@Ash Reviewer @Birch Reviewer @Cedar Reviewer @Elm Reviewer @Fir Reviewer @Hazel Reviewer \"","10.2 down AGENT_COMMAND_ACK SEND_MESSAGE rejected rejected COLLABORATOR_MENTION_INVALID (Mentions must be at most 8 unique Agents or Agent Teams.)"] |
| the message and its error are shown | Pass | {"errors":["[error COLLABORATOR_MENTION_INVALID: Mentions must be at most 8 unique Agents or Agent Teams.]","[error LOCAL_SUBMISSION_ERROR: Mentions must be at most 8 unique Agents or Agent Teams.]"]} |
| the agent still shows working | Pass | running |
| the empty box shows Stop | Pass | {"button":"Stop generation","box":"","sending":false} |
| the command keeps running and no Stop was sent | Pass | {"processes":1,"stops":0} |
| the next message: with text typed the button is Send | Pass | Send message |
| the next message: the box is empty after the send | Pass |  |
| the next message: the run still shows working and the button is Stop | Pass | {"status":"running","button":"Stop generation","sending":false} |
| the next message is answered | Pass | {"seconds":"6.7"} |
| the next message is answered in the turn that was running | Fail | {"runningAtSend":"turn_0002","answeredIn":"turn_0001"} |

## Timeline

- t+2.6 s run box_engineer_27857dfad4c340049488f3253dfc4bcc opened in the chat view
- t+4.9 s the command ./job.sh 120 is running
- t+25.1 s one message with nine mentions sent with Enter
- t+28.3 s error rows shown: 2
- t+28.7 s the next message sent with Enter: "What is 17 + 25? Answer now. Your command stays valid."

## Conversation at the end

```text
user: Run this command in the foreground and wait for it: `./job.sh 120` When it ends, tell me its last line.
agent: [run_bash success]
agent: [error COLLABORATOR_MENTION_INVALID: Mentions must be at most 8 unique Agents or Agent Teams.]
user: @Ash Reviewer @Birch Reviewer @Cedar Reviewer @Elm Reviewer @Fir Reviewer @Hazel Reviewer @Larch Reviewer @Maple Reviewer @Oak Reviewer please all review the change.
agent: [error LOCAL_SUBMISSION_ERROR: Mentions must be at most 8 unique Agents or Agent Teams.]
user: What is 17 + 25? Answer now. Your command stays valid.
agent: 17 + 25 = 42. [run_bash interrupted]
```

## Run stream frames (seconds after the run was opened)

```text
0.0 down AGENT_STATUS idle
0.0 down AGENT_STATUS idle
0.0 down AGENT_STATUS idle
0.0 down AGENT_STATUS idle
0.1 down AGENT_STATUS idle
0.2 down AGENT_STATUS initializing
0.2 down AGENT_STATUS running
0.3 down TURN_STARTED turn=…turn_0002
3.0 up SEND_MESSAGE "Run this command in the foreground and wait for it: `./job.sh 120` When it ends, tell me i"
3.1 down AGENT_STATUS initializing
3.1 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"initializing","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"box_e
3.1 down AGENT_STATUS running
3.1 down TURN_STARTED turn=…turn_0001
3.3 down TURN_COMPLETED turn=…turn_0002
3.3 down AGENT_STATUS idle
3.3 down AGENT_STATUS initializing
3.3 down AGENT_STATUS idle
4.4 down TOOL_EXECUTION_STARTED run_bash turn=…turn_0001
4.4 down TOOL_LOG run_bash turn=…turn_0001
12.4 down AGENT_STATUS idle
12.4 down AGENT_STATUS idle
12.4 down BACKGROUND_TASK_UPDATED completed
14.4 down AGENT_STATUS initializing
14.4 down AGENT_STATUS initializing
14.4 down AGENT_STATUS running
14.4 down AGENT_STATUS running
14.4 down AGENT_STATUS running
14.4 down TURN_STARTED turn=…turn_0002
14.4 down AGENT_STATUS running
14.4 down AGENT_STATUS running
14.4 down AGENT_STATUS running
17.9 down AGENT_STATUS running
17.9 down AGENT_STATUS running
17.9 down AGENT_STATUS running
17.9 down AGENT_STATUS running
18.0 down AGENT_STATUS running
18.0 down AGENT_STATUS running
18.6 down AGENT_STATUS running
18.6 down AGENT_STATUS running
18.6 down AGENT_STATUS running
18.6 down AGENT_STATUS running
18.6 down AGENT_STATUS idle
18.6 down TURN_COMPLETED turn=…turn_0002
18.6 down AGENT_STATUS idle
18.6 down AGENT_STATUS initializing
18.6 down AGENT_STATUS idle
18.6 down AGENT_STATUS initializing
18.6 down AGENT_STATUS idle
25.1 up SEND_MESSAGE "@Ash Reviewer @Birch Reviewer @Cedar Reviewer @Elm Reviewer @Fir Reviewer @Hazel Reviewer "
25.1 down AGENT_COMMAND_ACK SEND_MESSAGE rejected rejected COLLABORATOR_MENTION_INVALID (Mentions must be at most 8 unique Agents or Agent Teams.)
28.7 up SEND_MESSAGE "What is 17 + 25? Answer now. Your command stays valid."
28.7 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"running","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"box_engine
31.7 down AGENT_STATUS running
31.7 down BACKGROUND_TASK_UPDATED running
31.8 down TOOL_LOG run_bash turn=…turn_0001
31.8 down TOOL_EXECUTION_SUCCEEDED run_bash turn=…turn_0001
31.8 down TOOL_LOG run_bash turn=…turn_0001
35.5 up INTERRUPT_GENERATION
35.6 down AGENT_COMMAND_ACK INTERRUPT_GENERATION accepted
35.6 down TURN_INTERRUPTED turn=…turn_0001
35.6 down AGENT_STATUS idle
```
