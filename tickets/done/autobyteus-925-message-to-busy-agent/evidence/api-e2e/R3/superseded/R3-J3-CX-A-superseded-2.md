# R3-J3-CX-A: AC-001, AC-015 from the message box, codex

- Command: `node probes/api-box-journeys.mjs a codex`
- Commit: `d1b4e0f508`
- Environment: isolated app `iso-49185-ae6f` built from this worktree, desktop window; codex `gpt-6.1-terra` medium; macOS arm64
- Date: 2026-12-25T07:08:23.240Z
- Result: **Fail** (17 of 19 checks)


## Checks

| Check | Result | Observed |
| --- | --- | --- |
| while the command runs, the empty box shows Stop | Pass | {"button":"Stop generation","status":"running"} |
| empty box: Enter sends nothing and stops nothing | Pass | {"up":[],"status":"running","button":"Stop generation"} |
| message 1: with text typed the button is Send | Pass | Send message |
| message 1: the box is empty after the send | Pass |  |
| message 1: the run still shows working and the button is Stop | Pass | {"status":"running","button":"Stop generation","sending":false} |
| message 2 (with a picture): with text typed the button is Send | Pass | Send message |
| message 2 (with a picture): the box is empty after the send | Pass |  |
| message 2 (with a picture): the run still shows working and the button is Stop | Pass | {"status":"running","button":"Stop generation","sending":false} |
| message 2 was sent into the same running turn | Fail | {"endsBetween":1} |
| AC-001: the answer appears within about 15 s | Pass | 2.1 s after Enter |
| AC-001: the command still runs when the answer appears | Pass | {"processes":1} |
| AC-001: the answer is in the turn that was running | Pass | {"runningAtSend":"ef87851c4176","answeredIn":"ef87851c4176"} |
| the agent reads the attached picture | Pass | KIWI-7305 said 1.4 s after the click |
| the picture is answered in the turn that was running | Fail | {"runningAtSend":"ef87851c4176","answeredIn":"b7c8059c80de"} |
| the command still runs when both are answered | Pass | {"processes":1} |
| AC-001: the command ran to its end | Pass | 152 s for 150 one-second lines |
| AC-001: the command's full output is there (asked afterwards) | Pass |  42. KIWI-7305 Yes. Its last line was: `JOB FINISHED 150` |
| both messages left once each, and no Stop was sent | Pass | {"sends":2,"stops":0} |
| neither message stopped a turn | Pass | ["TURN_COMPLETED","TURN_COMPLETED","TURN_COMPLETED"] |

## Timeline

- t+2.7 s run box_engineer_5dd4158978f74c28bb155ffcc9db467d opened in the chat view
- t+5.4 s the command ./job.sh 150 is running
- t+17.8 s message 1 sent with Enter: "What is 17 + 25? Answer now. Your command stays valid."
- t+18.6 s a picture attached (it shows a code word the text never says)
- t+19.1 s message 2 (with a picture) sent with the button: "Also, what is the code word in the attached picture? Answer with the word now. Y"
- t+157.6 s the command ended
- t+178.0 s the agent was not woken; the user asks for the last line
- t+183.0 s turns after message 1: 2 started, TURN_COMPLETED, TURN_COMPLETED, TURN_COMPLETED ended

## Conversation at the end

```text
user: Run this command in the foreground and wait for it: `./job.sh 150` When it ends, tell me its last line.
agent: [run_bash executing]
user: What is 17 + 25? Answer now. Your command stays valid.
agent: 42.
user: Also, what is the code word in the attached picture? Answer with the word now. Your command stays valid.
agent: KIWI-7305
user: Did the command finish? Tell me its last line.
agent: Yes. Its last line was: `JOB FINISHED 150`
```

## Run stream frames (seconds after the run was opened)

```text
0.0 down AGENT_STATUS idle
0.0 down AGENT_STATUS idle
0.0 down AGENT_STATUS idle
0.1 down AGENT_STATUS idle
3.2 up SEND_MESSAGE "Run this command in the foreground and wait for it: `./job.sh 150` When it ends, tell me i"
3.2 down AGENT_STATUS initializing
3.2 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"initializing","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"box_e
3.2 down AGENT_STATUS running
3.2 down TURN_STARTED turn=…87851c4176
5.5 down TOOL_EXECUTION_STARTED run_bash turn=…87851c4176
17.8 up SEND_MESSAGE "What is 17 + 25? Answer now. Your command stays valid."
17.9 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"running","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"box_engine
19.0 down TURN_COMPLETED turn=…87851c4176
19.0 down AGENT_STATUS idle
19.1 up SEND_MESSAGE "Also, what is the code word in the attached picture? Answer with the word now. Your comman"
19.1 down AGENT_STATUS initializing
19.1 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"initializing","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"box_e
19.1 down AGENT_STATUS running
19.1 down TURN_STARTED turn=…c8059c80de
20.3 down TURN_COMPLETED turn=…c8059c80de
20.3 down AGENT_STATUS idle
178.0 up SEND_MESSAGE "Did the command finish? Tell me its last line."
178.0 down AGENT_STATUS initializing
178.0 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"initializing","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"box_e
178.0 down AGENT_STATUS running
178.0 down TURN_STARTED turn=…7e8c854854
180.9 down TURN_COMPLETED turn=…7e8c854854
180.9 down AGENT_STATUS idle
```
