# R3-J3-CX-A: AC-001, AC-015 from the message box, codex

- Command: `node probes/api-box-journeys.mjs a codex`
- Commit: `d1b4e0f508`
- Environment: isolated app `iso-49185-ae6f` built from this worktree, desktop window; codex `gpt-6.1-terra` medium; macOS arm64
- Date: 2026-12-25T06:59:26.964Z
- Result: **Fail** (16 of 18 checks)


## Checks

| Check | Result | Observed |
| --- | --- | --- |
| while the command runs, the empty box shows Stop | Pass | {"button":"Stop generation","status":"running"} |
| message 1: with text typed the button is Send | Pass | Send message |
| message 1: the box is empty after the send | Pass |  |
| message 1: the run still shows working and the button is Stop | Pass | {"status":"running","button":"Stop generation","sending":false} |
| message 2 (with a picture): with text typed the button is Send | Pass | Send message |
| message 2 (with a picture): the box is empty after the send | Pass |  |
| message 2 (with a picture): the run still shows working and the button is Stop | Pass | {"status":"running","button":"Stop generation","sending":false} |
| message 2 was sent into the same running turn | Pass | {"endsBetween":0} |
| empty box: Enter sends nothing and stops nothing | Fail | {"up":[],"status":"idle","button":"Send message (disabled)"} |
| AC-001: the answer appears within about 15 s | Pass | 4.1 s after Enter |
| AC-001: the command still runs when the answer appears | Pass | {"processes":1} |
| AC-001: the answer is in the turn that was running | Pass | {"runningAtSend":"e9457038f4bf","answeredIn":"e9457038f4bf"} |
| the agent reads the attached picture | Pass | KIWI-7305 said 3.0 s after the click |
| the picture is answered in the turn that was running | Pass | {"runningAtSend":"e9457038f4bf","answeredIn":"e9457038f4bf"} |
| the command still runs when both are answered | Pass | {"processes":1} |
| AC-001: the command ends with its full output and the agent reports it | Fail |  42. KIWI-7305 |
| both messages left once each, and no Stop was sent | Pass | {"sends":2,"stops":0} |
| neither message stopped a turn | Pass | ["TURN_COMPLETED"] |

## Timeline

- t+3.0 s run box_engineer_ccee4d364e5b4575b0e277ee0909eb03 opened in the chat view
- t+5.8 s the command ./job.sh 150 is running
- t+16.2 s message 1 sent with Enter: "What is 17 + 25? Answer now. Your command stays valid."
- t+16.9 s a picture attached (it shows a code word the text never says)
- t+17.4 s message 2 (with a picture) sent with the button: "Also, what is the code word in the attached picture? Answer with the word now. Y"
- t+157.8 s the command ended
- t+159.8 s turns after message 1: 0 started, TURN_COMPLETED ended

## Conversation at the end

```text
user: Run this command in the foreground and wait for it: `./job.sh 150` When it ends, tell me its last line.
agent: [run_bash executing]
user: What is 17 + 25? Answer now. Your command stays valid.
agent: 42.
user: Also, what is the code word in the attached picture? Answer with the word now. Your command stays valid.
agent: KIWI-7305
```

## Run stream frames (seconds after the run was opened)

```text
0.1 down AGENT_STATUS idle
0.1 down AGENT_STATUS idle
0.1 down AGENT_STATUS idle
0.5 down AGENT_STATUS idle
3.6 up SEND_MESSAGE "Run this command in the foreground and wait for it: `./job.sh 150` When it ends, tell me i"
3.7 down AGENT_STATUS initializing
3.7 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"initializing","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"box_e
3.7 down AGENT_STATUS running
3.8 down TURN_STARTED turn=…457038f4bf
5.8 down TOOL_EXECUTION_STARTED run_bash turn=…457038f4bf
16.2 up SEND_MESSAGE "What is 17 + 25? Answer now. Your command stays valid."
16.2 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"running","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"box_engine
17.4 up SEND_MESSAGE "Also, what is the code word in the attached picture? Answer with the word now. Your comman"
17.4 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"running","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"box_engine
19.1 down TURN_COMPLETED turn=…457038f4bf
19.1 down AGENT_STATUS idle
```
